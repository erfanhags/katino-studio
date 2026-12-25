"""Run against the static site after npm start. Optional URL via KATINO_URL."""
import os
import wave
from pathlib import Path
from tempfile import TemporaryDirectory
from playwright.sync_api import sync_playwright


def smoke(page, folder):
    errors = []
    page.on("pageerror", lambda exc: errors.append(str(exc)))
    page.set_default_timeout(120_000)
    page.goto(os.getenv("KATINO_URL", "http://127.0.0.1:8766"))
    page.wait_for_function("navigator.serviceWorker.controller != null")
    page.context.set_offline(True)
    page.reload()
    page.wait_for_selector("#strip canvas")
    page.locator("#turn").press("ArrowRight")
    assert page.input_value("#spin") == "2"
    page.click("#undo")
    assert page.input_value("#spin") == "0"
    page.click("#lang")
    page.click('[data-panel="settings"]')
    page.select_option("#quality", index=2)
    page.click('[data-panel="motion"]')
    page.select_option("#duration", "6")

    def render():
        page.click("#render")
        page.wait_for_selector("#modal[open] #result")
        page.wait_for_function('document.querySelector("#result").readyState>=2')
        w,h,d = page.locator("#result").evaluate("v=>[v.videoWidth,v.videoHeight,v.duration]")
        print("Export", w, h, d, flush=True)
        assert abs(d-6)<0.3
        with page.expect_download() as file:
            page.click("#save")
        assert file.value.path().stat().st_size>10000
        page.click("#close")
        return w,h

    width,height=render()
    assert width>height
    page.click('[data-panel="product"]')
    page.set_input_files("#file", Path(__file__).with_name("demo.jpg"))
    page.wait_for_function('document.querySelector("#filename").textContent==="demo.jpg"')
    page.click("#cut")
    page.wait_for_function('document.querySelector("#modelStatus").textContent==="✓"')
    page.click('[data-panel="copy"]')
    page.fill("#brand","N°5")
    page.fill("#line","ادو پرفیوم")
    page.click('[data-panel="scene"]')
    for button in page.locator(".tile").all()[1:]:
        button.click()
    page.select_option("#ratio", "1280")
    page.click('[data-panel="audio"]')
    with wave.open(str(folder/"pulse.wav"),"w") as w:
        w.setparams((1,2,16000,0,"NONE",""))
        w.writeframes((b"\x00\x40\x00\xc0"*320+bytes(14720))*14)
    page.set_input_files("#music",folder/"pulse.wav")
    page.wait_for_selector("#wave")
    width,height=render()
    assert height>width
    page.set_viewport_size({"width":390,"height":844})
    page.click('[data-panel="scene"]')
    page.click("#nextSet")
    for button in page.locator(".tile").all():
        button.click()
        page.wait_for_timeout(300)
    assert page.evaluate("document.body.scrollWidth")<=390
    assert not errors,errors


if __name__=="__main__":
    with sync_playwright() as pw, TemporaryDirectory() as folder:
        browser=pw.chromium.launch(executable_path="/usr/bin/chromium", args=["--no-sandbox","--enable-unsafe-swiftshader"])
        smoke(browser.new_page(),Path(folder))
        browser.close()
