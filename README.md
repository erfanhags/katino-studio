# Katino Studio 3

استودیو را انتخاب کن، عکس باکیفیت محصول را وارد کن و پس‌زمینه را حذف کن. برای موبایل ضعیف پیش‌نمایش اقتصادی و خروجی HD پیشنهاد می‌شود. رنگ گرم اختیاری است. برای نمایش رنگ واقعی محصول آن را خاموش کن.

## Web and PWA
Node 22 or 24. Run `npm ci --ignore-scripts` then `npm start`. Visit http://127.0.0.1:8766. No Python or Ollama needed. For static hosting run `npm run build` and serve the contents of dist via HTTPS with correct .wasm and .mjs MIME types. Install from the browser menu. The service worker caches the app and U²-Net after first load. The optional writer separately downloads Qwen2.5-0.5B-Instruct int8 for the opening slogan from Hugging Face on first use. Check generated copy. Use templates on low-memory devices. Model downloads may fail on restricted networks.

Atelier relights a flat cutout using composited studio lighting. Use a high-resolution upright photo. Smoke, water and dust modes use a 3D stage when available. Previews are silent. Supported browsers encode at 24 fps with WebCodecs, H.264 MP4 for silent video when available, VP8/Opus WebM with audio. MediaRecorder fallback is real time. Short tracks loop. Keep the tab active. Rendering can be slower than playback. Use cleared audio and product photos.

## Android
Run `npm run android` after installing dependencies. Open android/ in Android Studio (JDK 17, SDK 34), build debug APK or run `./gradlew assembleDebug` inside android. Output is app/build/outputs/apk/debug/app-debug.apk. Use a modern Android System WebView. Export opens the share sheet. Release signing and store setup are separate.

## Optional accounts
Use a dedicated Supabase project. Run accounts.sql once, enable email login and set the confirmation URL. Set SUPABASE_URL and SUPABASE_ANON_KEY (public client key only) before building. Never bundle a service key. Promote a confirmed account by UUID in SQL editor with `update public.katino_members set manager=true where id='YOUR-UUID';`. Managers can grant 30 days or revoke access. No automatic billing or paid export enforcement. Without configuration the editor runs as guest.

## Checks and credits
smoke_test.py is an optional Linux Playwright test with Chromium and a local running site. It exports all four looks using a synthetic audio test signal. Demo image from [Unsplash](https://images.unsplash.com/photo-1541643600914-78b084683601?w=1600&q=90), unofficial demo only. [U²-Net](https://github.com/xuebinqin/U-2-Net) weights via [rembg](https://github.com/danielgatis/rembg/releases/download/v0.0.0/u2netp.onnx). [Qwen ONNX](https://huggingface.co/onnx-community/Qwen2.5-0.5B-Instruct).
