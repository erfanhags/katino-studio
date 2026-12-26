"""Exercise the built site in Chromium. Start the server with npm start."""
import json
import struct
import os
import wave
from pathlib import Path
from tempfile import TemporaryDirectory

from playwright.sync_api import sync_playwright


ROOT = Path(__file__).parent
VIEWS = [ROOT / "show" / f"{index}.webp" for index in range(4)]


def smoke(page, folder):
    errors = []
    page.on("pageerror", lambda exc: errors.append(str(exc)))
    page.set_default_timeout(60_000)
    page.goto(os.getenv("KATINO_URL", "http://127.0.0.1:8766"))
    page.wait_for_function("navigator.serviceWorker.controller != null")
    page.click("#playDemo")
    page.wait_for_function("document.querySelector('#sampleMovie').currentTime > 0")
    page.context.set_offline(True)
    page.reload()
    assert page.is_visible("#example") and not page.is_visible("#advanced")
    with page.expect_file_chooser():
        page.click("#make")

    def count(n):
        page.wait_for_function(
            """n => document.querySelectorAll('#gallery .photo').length === n
            && !document.querySelector('#start').inert""", arg=n
        )
        assert page.text_content("#counter") == f"{n} / 10"

    def render(button, edit=False):
        page.click(button)
        page.wait_for_selector("#modal[open] #result")
        page.wait_for_function("document.querySelector('#result').readyState >= 2")
        width, height, duration = page.locator("#result").evaluate(
            "v => [v.videoWidth, v.videoHeight, v.duration]"
        )
        print("Export", width, height, duration, flush=True)
        assert abs(duration - 6) < 0.3
        with page.expect_download() as file:
            page.click("#save")
        assert file.value.path().stat().st_size > 10000
        page.click("#editAgain" if edit else "#close")
        return width, height

    page.set_input_files("#file", {"name": "bad.jpg","mimeType":"image/jpeg","buffer":b"invalid"})
    page.wait_for_selector("#warning")
    count(0)
    page.set_input_files("#file", VIEWS)
    count(4)
    assert page.is_hidden("#example")
    page.fill("#productName", "محصول من")
    page.click("#fontsQuick")
    assert page.locator("#typeGrid button").count() == 30
    page.fill("#findFont","Lalezar")
    page.click("#typeGrid button")
    assert page.input_value("#arabic") == "lalezar"
    page.click("#latinTab")
    assert page.locator("#typeGrid button").count() == 34
    page.fill("#findFont","Cinzel")
    page.click("#typeGrid button")
    assert page.input_value("#latin") == "cinzel"
    page.locator("#inks button").nth(1).click()
    assert page.input_value("#ink") == "#f4ce86"
    page.click("#applyFonts")
    page.locator(".photo").first.locator("div button").last.click()
    assert page.locator(".photo").first.locator("button").first.get_attribute("title") == "1.webp"
    page.locator(".photo").last.locator("button").nth(1).click()
    count(3)
    page.select_option("#seconds", "6")
    page.select_option("#resolution", ".66667")
    page.click("#quickPlay")
    page.wait_for_timeout(300)
    page.click("#quickPlay")
    width, height = render("#make", edit=True)
    assert width > height
    page.wait_for_selector("#strip canvas")
    assert page.locator("#strip canvas").count() == 4
    page.locator("#turn").press("ArrowRight")
    assert page.input_value("#spin") == "2"
    page.click("#undo")
    assert page.input_value("#spin") == "0"
    assert page.input_value("#duration") == "6"
    assert page.input_value("#quality") == ".66667"
    page.click("#lang")
    page.click("#manage")
    assert page.input_value("#productName") == "محصول من"
    for n in range(2, -1, -1):
        page.locator(".photo").last.locator("button").nth(1).click()
        count(n)
    assert page.input_value("#productName") == ""
    assert page.is_visible("#example")
    page.set_input_files("#file", ROOT / "demo.jpg")
    count(1)
    assert page.text_content("#modelStatus") == "✓"
    page.click("#advanced")
    page.click('[data-panel="product"]')
    page.click("#reset")
    page.wait_for_function("!document.querySelector('main').inert")
    page.click("#cut")
    page.wait_for_function("!document.querySelector('main').inert")
    assert page.text_content("#modelStatus") == "✓"
    page.click('[data-panel="copy"]')
    page.fill("#brand", "N°5")
    page.fill("#line", "ادو پرفیوم")
    page.click('[data-panel="scene"]')
    for button in page.locator(".tile").all():
        button.click()
    page.click("#smartScene")
    page.click("#manage")
    page.set_input_files("#file", VIEWS[:2])
    count(3)
    page.select_option("#format", "1280")
    page.click("#advanced")
    page.click('[data-panel="audio"]')
    with wave.open(str(folder / "pulse.wav"), "w") as w:
        w.setparams((1, 2, 16000, 0, "NONE", ""))
        w.writeframes((b"\x00\x40\x00\xc0" * 320 + bytes(14720)) * 14)
    page.set_input_files("#music", folder / "pulse.wav")
    page.wait_for_selector("#wave")
    width, height = render("#render")
    assert height > width
    page.set_viewport_size({"width": 390, "height": 844})
    page.click('[data-panel="scene"]')
    page.click("#nextSet")
    for button in page.locator(".tile").all():
        button.click()
        page.wait_for_timeout(300)
    assert page.evaluate("document.body.scrollWidth") <= 390
    page.click("#manage")
    page.select_option("#format","720")
    page.set_input_files("#file", VIEWS * 2)
    count(10)
    assert page.is_visible("#warning")
    assert page.is_hidden("#uploadZone")
    assert page.evaluate("document.body.scrollWidth") <= 390
    page.click("#lang")
    assert page.evaluate("document.body.scrollWidth") <= 390
    page.reload()
    page.click("#demo3d")
    page.wait_for_selector("#modelTools")
    assert page.evaluate("document.body.scrollWidth") <= 390
    before = page.locator("#screen").screenshot()
    page.locator("#orbit").evaluate("el=>{el.value=120; el.dispatchEvent(new Event('input',{bubbles:true}))}")
    page.wait_for_timeout(450)
    assert before != page.locator("#screen").screenshot()
    with page.expect_download() as file:
        page.click("#save3d")
    data = file.value.path().read_bytes()
    magic, version, size, length = struct.unpack_from("<4sIII", data)
    assert (magic, version, size) == (b"glTF", 2, len(data))
    gltf = json.loads(data[20:20+length])
    primitive = gltf["meshes"][0]["primitives"][0]
    assert gltf["images"] and "TEXCOORD_0" in primitive["attributes"]
    positions = gltf["accessors"][primitive["attributes"]["POSITION"]]
    assert positions["count"] > 1000 and positions["max"][2] > positions["min"][2]
    page.click("#flat")
    assert page.is_hidden("#modelTools")
    with page.expect_file_chooser():
        page.click("#newProduct")
    count(0)
    assert page.is_visible("#example")
    assert not errors, errors
    print("Offline uploads, background removal, editing, downloads and mobile layout passed")


if __name__ == "__main__":
    with sync_playwright() as pw, TemporaryDirectory() as folder:
        browser = pw.chromium.launch(
            executable_path="/usr/bin/chromium",
            args=["--no-sandbox", "--enable-unsafe-swiftshader"],
        )
        smoke(browser.new_page(), Path(folder))
        browser.close()
