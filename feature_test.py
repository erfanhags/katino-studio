"""Integration checks for scenes, component extraction and automatic export."""
from playwright.sync_api import sync_playwright
from pathlib import Path
import base64, json, os, struct

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path='/usr/bin/chromium',
        args=['--no-sandbox','--enable-unsafe-swiftshader'])
    page = browser.new_page(viewport={'width': 390, 'height': 844})
    errors=[]
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.set_default_timeout(120000)
    page.goto(os.getenv('KATINO_URL', 'http://127.0.0.1:3000'))
    page.click('#choosePlace')
    assert page.locator('#places button').count()==24
    page.locator('#places button').nth(4).click()
    data=page.evaluate("""()=>{
      const c=document.createElement('canvas');c.width=280;c.height=460
      const g=c.getContext('2d')
      g.fillStyle='#ffae30';g.fillRect(90,10,100,80)
      g.fillStyle='#b283ff';g.fillRect(30,140,220,310)
      return c.toDataURL()
    }""")
    photos=[dict(name=f'{i}.png',mimeType='image/png',buffer=base64.b64decode(data.split(',')[1])) for i in range(6)]
    page.set_input_files('#file',photos)
    page.wait_for_selector('#pieces button')
    assert page.locator('#pieces button').count()==3
    assert page.evaluate('document.body.scrollWidth')<=390
    page.select_option('#category','perfume')
    page.select_option('#resolution','.66667')
    page.select_option('#seconds','6')
    page.click('#make')
    page.wait_for_selector('#modal[open] #result')
    page.click('#close')
    with page.expect_download() as download:
        page.click('#save3d')
    glb=download.value.path().read_bytes()
    length=struct.unpack_from('<I',glb,12)[0]
    doc=json.loads(glb[20:20+length])
    print("Mesh count",len(doc['meshes']))
    assert len(doc['meshes'])==2
    page.click('#flat')
    page.select_option('#category','eyes')
    page.set_input_files('#portrait',Path(__file__).parent/'show'/'portrait.jpg')
    page.wait_for_function("document.querySelector('#faceNote').textContent.length>0")
    assert page.text_content('#faceNote') in ('چهره شناسایی شد','Face detected')
    assert not errors,errors
    print('Automatic 3D, six input photos, multi-part GLB, mobile layout and local landmarks passed')
    browser.close()
