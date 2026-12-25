from http.server import BaseHTTPRequestHandler,ThreadingHTTPServer
import io,json,hashlib,urllib.request as web
from pathlib import Path
from functools import lru_cache

@lru_cache
def model():
    import onnxruntime as rt
    rt.disable_telemetry_events()
    p=Path('u2netp.onnx')
    data=p.read_bytes() if p.exists() else web.urlopen('https://github.com/danielgatis/rembg/releases/download/v0.0.0/u2netp.onnx',timeout=60).read()
    if hashlib.sha256(data).hexdigest()!='309c8469258dda742793dce0ebea8e6dd393174f89934733ecc8b14c76f4ddd8':
        raise ValueError('Check model file')
    if not p.exists(): p.write_bytes(data)
    opt=rt.SessionOptions()
    opt.intra_op_num_threads=3
    return rt.InferenceSession(data,opt,providers=['CPUExecutionProvider'])

def cut(data):
    import numpy as np
    from PIL import Image,ImageOps
    im=ImageOps.exif_transpose(Image.open(io.BytesIO(data))).convert('RGBA')
    im.thumbnail((2400,2400))
    x=np.asarray(im.convert('RGB').resize((320,320)),dtype=np.float32)/255
    x=((x-[.485,.456,.406])/[.229,.224,.225]).transpose(2,0,1)[None].astype('float32')
    net=model()
    y=net.run(None,{net.get_inputs()[0].name:x})[0].squeeze()
    mask=np.clip((y-y.min())/max(np.ptp(y),1e-6)*1.12-.06,0,1)
    alpha=Image.fromarray((255*mask).astype('uint8')).resize(im.size)
    im.putalpha(alpha)
    out=io.BytesIO()
    im.crop(alpha.getbbox()).save(out,'PNG')
    return out.getvalue()

def script(data):
    d=json.loads(data)
    lang='English' if d['en'] else 'Persian'
    prompt=f"Write a three-shot product film in {lang} for {d['product']}. Return JSON with keys hook, line, cta. Each is a distinct onscreen caption under 6 words. No camera instructions or invented claims."
    body=json.dumps(dict(model='qwen2.5:1.5b',prompt=prompt,format={'type':'object','properties':{k:{'type':'string'} for k in ('hook','line','cta')},'required':['hook','line','cta']},stream=False)).encode()
    req=web.Request('http://127.0.0.1:11434/api/generate',body,{'Content-Type':'application/json'})
    result=json.loads(json.load(web.urlopen(req,timeout=150))['response'])
    return json.dumps([str(result[k])[:55] for k in ('hook','line','cta')]).encode()

class Studio(BaseHTTPRequestHandler):
    def send(self,data,mime):
        self.send_response(200)
        self.send_header('Content-Type',mime)
        self.send_header('Content-Length',str(len(data)))
        self.end_headers()
        self.wfile.write(data)
    def do_GET(self):
        files={'/':('index.html','text/html; charset=utf-8'),'/app.js':('app.js','text/javascript'),'/demo.png':('demo.png','image/png'),'/demo.jpg':('demo.jpg','image/jpeg')}
        if self.path not in files:return self.send_error(404)
        name,mime=files[self.path]
        self.send(Path(name).read_bytes(),mime)
    def do_POST(self):
        if self.headers.get('Origin') not in ('http://127.0.0.1:8765','http://localhost:8765') or self.headers.get('X-Studio')!='1':return self.send_error(403)
        n=int(self.headers.get('Content-Length',0))
        if not 0<n<25000000:return self.send_error(413)
        try:
            data=self.rfile.read(n)
            if self.path=='/cut':self.send(cut(data),'image/png')
            elif self.path=='/script':self.send(script(data),'application/json')
            else:self.send_error(404)
        except Exception as e:
            print(type(e).__name__)
            self.send_error(503)
if __name__=='__main__':
    ThreadingHTTPServer(('127.0.0.1',8765),Studio).serve_forever()
