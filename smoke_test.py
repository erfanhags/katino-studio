from playwright.sync_api import sync_playwright
import wave
with wave.open('/tmp/pulse.wav','w') as w:
 w.setparams((1,2,16000,0,'NONE',''))
 w.writeframes((b'\x00\x40\x00\xc0'*320+bytes(14720))*14)
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox','--enable-unsafe-swiftshader'])
 a=b.new_page();a.on('console',lambda msg:print(msg.text[:160]) if msg.type=='error' else None);a.on('pageerror',lambda e:print(e));a.goto('http://127.0.0.1:8766');a.set_default_timeout(90000)
 a.click('#cut');a.wait_for_function('document.querySelector("#modelStatus").textContent==="✓"')
 for i in range(4):
  a.select_option('#styleId',index=i)
  if i==1:
   a.click('#lang');a.set_input_files('#music','/tmp/pulse.wav');a.wait_for_function('document.querySelector("#modelStatus").textContent.includes("onsets")')
   print(a.inner_text('#modelStatus'))
  if i==2:a.click('#mute')
  with a.expect_download() as d:a.click('#render')
  print(d.value.suggested_filename);d.value.save_as('/tmp/'+d.value.suggested_filename)
