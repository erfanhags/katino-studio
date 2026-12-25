# Katino Studio

استودیوی محلی تیزر محصول برای فارسی و انگلیسی. عکس وسط کادر را انتخاب کنید، پس‌زمینه را حذف کنید و نام و متن محصول را بنویسید. هر سبک را جداگانه خروجی بگیرید. هنگام ضبط تب را فعال نگه دارید. صدا در فایل نهایی پخش می‌شود.

## Local setup

Use Python 3.11 or 3.12 and Node 20+. In the project folder run

    python -m venv .venv
    source .venv/bin/activate
    python -m pip install -r requirements.txt
    npm ci
    npm start

On Windows replace the activation line with `.venv\Scripts\activate.bat` in cmd. Visit http://127.0.0.1:8765 in desktop Chrome. For the prebuilt ZIP, skip Node and use `python server.py` after installing Python dependencies. No cloud API keys. Only run on your own computer.

- First background removal downloads U²-Net small (~4.6 MB, danielgatis/rembg release) if absent. Runs locally with ONNX Runtime. Review edges on glass. Original restores your photo.
- For optional copywriting install Ollama, run `ollama pull qwen2.5:1.5b` and keep Ollama running locally. Provide product name and description in Tagline. The script button replaces the three editable captions. Verify generated claims before publication.
- Smoke, ripples and particles are procedural effects. Three.js renders the camera, ring and platform when WebGL2 is available. The product remains a flat image. For each cut the editor looks for sudden energy increases within 320 ms of its target. Short audio loops. Preview is silent. Export is real-time MP4 or WebM depending on browser codecs.
- Demo photo from [Unsplash](https://images.unsplash.com/photo-1541643600914-78b084683601?w=1600&q=90), cutout generated locally. Unofficial technical demo. Replace with your own product and use cleared music.
- Linux smoke test with server running requires Python playwright and /usr/bin/chromium. Run `python smoke_test.py` to test segmentation and save all three exports in /tmp using a synthetic audio test signal.
