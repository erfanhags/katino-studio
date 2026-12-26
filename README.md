# Katino Studio

از یک محصول ۲ تا ۱۰ عکس با نور مشابه بگیر. بهترین نما را اول بگذار و ترتیب عکس‌ها را با فلش‌های زیرشان عوض کن. نام محصول اختیاری است. ابعاد، مدت و کیفیت را انتخاب کن و «ساخت تیزر» را بزن. بعد از پخش نتیجه، «دانلود ویدیو» فایل را ذخیره می‌کند.

برای تغییر نور صحنه، متن فارسی یا انگلیسی و افزودن موسیقی به «ویرایش پیشرفته» برو. اگر بخشی از محصول اشتباهی حذف شد، در پنل محصول عکس مورد نظر را انتخاب کن و «عکس اصلی» را بزن. برای حذف آسان‌تر پس‌زمینه، از زمینهٔ ساده و رنگ متضاد با محصول استفاده کن.

پردازش ویدیو و عکس روی دستگاه انجام می‌شود. در تب فعلی بمان و پیش از بستن آن خروجی را دانلود کن. برای دستگاه‌های ضعیف پیش‌نمایش اقتصادی و خروجی HD مناسب‌تر است. برای امتحان کردن مدل‌سازی روی «تست بازسازی سه‌بعدی با ۱۰ عکس نمونه» بزن. برای شروع دوباره، «حذف نمونه و انتخاب محصول خودم» را انتخاب کن.

## بازسازی سه‌بعدی

۸ عکس با گام ۴۵ درجه از روبه‌رو، سمت راست، پشت و سمت چپ به ترتیب دور محصول بگیر. دوربین را در ارتفاع مرکز محصول نگه دار. زاویه و فاصلهٔ دوربین نباید تغییر کند. برای پوشش بیشتر دو عکس از بالا و زیر را به ترتیب آخر بگذار. در نمای بالا لبهٔ جلویی محصول پایین عکس باشد و در نمای زیر بالای عکس. پس‌زمینه را حذف کن و در «مدل سه‌بعدی محصول» گزینهٔ دو عکس آخر را مطابق ورودی بزن. «بازسازی از عکس‌ها» مدل قابل چرخش را می‌سازد. می‌توانی مدل GLB را بگیری یا روی «ساخت تیزر» بزنی.

## Local 3D reconstruction

Use 4–10 equally spaced level views around one upright subject, starting at the front and moving towards the right side. The optional top and bottom pair counts towards the ten-image limit. WebGL 2 is required for 3D. Katino intersects silhouettes on a voxel grid, extracts a triangle mesh with marching cubes, smooths shared vertices and projects photos onto a UV atlas. It exports a textured GLB in relative units and renders the orbit into the video. Editing the input set invalidates the model.

The visual hull assumes orthographic projection and centered masks. Use a longer focal length from a distance. Inconsistent angles, occlusions, asymmetry and poor background removal can cause distortion. Recesses invisible in outline, reflective or transparent materials and fine details may be inaccurate. Lighting differences may cause texture seams. No camera pose estimation or metric calibration is included.

## Multi-angle product films

Select up to ten JPG, PNG or WebP photos of the same product. The first shot returns at the end. Every other angle appears in the selected order. A single upload also works. In photo mode the studio animates and lights the supplied views. Use similar exposure and focal lengths for consistent cuts.

- Choose landscape, portrait or square, then 6, 10 or 15 seconds. Full HD is the default. Review the final encoded file before downloading.
- Background removal runs locally on opaque images. Transparent assets keep their own masks. To retain a photo’s background, turn off automatic removal or restore the individual original in Edit → Product.
- Adjust the product color palette, drag the lighting control, add captions and upload your own audio in Edit. The scene arrows switch between sets. Dragging the image tilts the photo in its plane.
- The [sample](show/showreel.mp4) was made in the browser with four original beverage renders. The files in `show/` are separate from the user’s project. No photo upload service, Ollama or paid API is needed.

## Web and PWA
Node 22 or 24. Run `npm ci --ignore-scripts` then `npm start`. Visit http://127.0.0.1:8766. No Python or Ollama needed. For static hosting run `npm run build` and serve the contents of dist via HTTPS with correct .wasm and .mjs MIME types. Install from the browser menu. The service worker caches the app and U²-Net after first load. The optional writer separately downloads Qwen2.5-0.5B-Instruct int8 for the opening slogan from Hugging Face on first use. Check generated copy. Use templates on low-memory devices. Model downloads may fail on restricted networks.

Atelier relights a flat cutout using composited studio lighting. Use a high-resolution upright photo. Smoke, water and dust modes use a 3D stage when available. The speaker control mutes monitoring only. Remove the track for silent export. Supported browsers encode at 24 fps with WebCodecs, H.264 MP4 for silent video when available, VP8/Opus WebM with audio. MediaRecorder fallback is real time. Short tracks loop. Keep the tab active. Rendering can be slower than playback. Use cleared audio and product photos.

## Android
Run `npm run android` after installing dependencies. Open android/ in Android Studio (JDK 17, SDK 34), build debug APK or run `./gradlew assembleDebug` inside android. Output is app/build/outputs/apk/debug/app-debug.apk. Use a modern Android System WebView. Save in the output dialog opens the share sheet. Release signing and store setup are separate.

## Optional accounts
Use a dedicated Supabase project. Run accounts.sql once, enable email login and set the confirmation URL. Set SUPABASE_URL and SUPABASE_ANON_KEY (public client key only) before building. Never bundle a service key. Promote a confirmed account by UUID in SQL editor with `update public.katino_members set manager=true where id='YOUR-UUID';`. Managers can grant 30 days or revoke access. No automatic billing or paid export enforcement. Without configuration the editor runs as guest.

## Checks and credits
smoke_test.py is an optional Linux Playwright test with Chromium and a local running site. Run it with python smoke_test.py while npm start is serving the app, or set KATINO_URL. It exercises offline reload, multi-file upload, reordering and removal, segmentation, both editors, undo, mobile layout, audio and downloads. Segmentation fixture from [Unsplash](https://images.unsplash.com/photo-1541643600914-78b084683601?w=1600&q=90), unofficial demo only. [U²-Net](https://github.com/xuebinqin/U-2-Net) weights via [rembg](https://github.com/danielgatis/rembg/releases/download/v0.0.0/u2netp.onnx). [Qwen ONNX](https://huggingface.co/onnx-community/Qwen2.5-0.5B-Instruct).

## Cinematic edit

The Studio scene with Cinematic motion and a cutout uses a close-up reveal, oversized brand type, alternating product rows, a detail pass and a reflective end frame. Four views give the complete five-shot edit. With a reconstructed model the middle array rotates through a full turn. Choose Slow push for the simpler orbit. In Edit → Music, select transition sound effects to generate air and impact sounds locally, or use an uploaded track. Selecting one replaces the other. The site sample uses the four original renders, captions and generated sound effects, with audio converted to AAC for MP4 playback.

## Fonts, color and product lighting

«۶۴ فونت و رنگ نوشته‌ها» را در صفحه اول باز کن. برای نام لاتین و شعار فارسی می‌توانی دو فونت جدا انتخاب کنی. متن کادر نمونه فقط برای مقایسه است. نام و شعار واقعی را در بخش «متن» بنویس. رنگ، اندازه و افکت برای همه نوشته‌های تیزر اعمال می‌شوند.

The offline type library contains 30 Arabic-script faces checked for Persian letters and 34 Latin faces from Fontsource. Individual license notices live alongside the WOFF2 files in fonts/. The opening sample shows the Graphic option. Studio lighting uses a pre-rendered Cycles set, contact shading and category-specific grading on cutouts. Its geometry and camera motion are approximations. The 3D option still uses the mesh renderer.

The first input uses the [ONNX Model Zoo quantized MobileNetV2](https://github.com/onnx/models/tree/main/validated/vision/classification/mobilenet) ImageNet classifier locally. A subset of class IDs maps to lighting categories. Unsupported or uncertain predictions default to General. Edit the category if the prediction is wrong. The classifier does not identify exact brands. The U²-Net mask is refined with a color-guided filter on uncertain pixels. The PNG button downloads the first cutout before grading. Transparent and reflective objects may retain some background spill.

## ۳۶۰ درجه، قطعات و چهره

برای ۵ تا ۱۰ عکس، ساخت مدل هنگام خروجی به‌صورت پیش‌فرض فعال است. این گزینه برای نماهای هم‌فاصله و مرتب دور محصول است. اگر عکس‌ها زاویه‌های نامنظم دارند، گزینه را خاموش کن. اگر دو عکس آخر از بالا و زیر هستند، آن را در تنظیمات مدل مشخص کن. اگر بازسازی شکست خورد، می‌توانی با یک کلیک دیگر خروجی عکسی بگیری.

پس از حذف پس‌زمینه، قطعات جدا در عکس اول به شکل تصویر کوچک ظاهر می‌شوند. انتخاب هر قطعه آن را در نمای اول نشان می‌دهد و ساخت خودکار مدل کامل را خاموش می‌کند. با دوبار کلیک می‌توانی PNG بگیری. هندسه‌های جدا در مدل خروجی نیز به صورت مش‌های جدا ذخیره می‌شوند. بخش‌های چسبیده به هم به صورت معنایی تفکیک نمی‌شوند.

برای عینک و هدفون نمای اول باید روبه‌رو باشد. برای ایرباد در نمای اول یک گوشی جداشده را وارد کن. نوع محصول را بررسی کن و در صورت نیاز تغییر بده. عکس چهره را با رضایت صاحب عکس انتخاب کن. نور مناسب و گوش‌های نمایان نتیجه بهتری می‌دهند. اندازه، شیب و جای محصول قابل تنظیم هستند.

## Wearable preview and scene library

The 24 procedural sets are six families with four variations each. Backgrounds use cached artwork and camera movement. WebGL product meshes use orbit lighting. The portrait segment uses a 2D composite of the first cutout on a still image, with mirrored earbuds. It does not simulate physical fit, hair occlusion or moving faces. Suggestions combine ImageNet sunglasses classes, silhouette heuristics and product or file names. Earbuds rely on names or manual selection. Transparent holes in frames and headphones must be preserved in the input mask.

[Sample portrait](https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=1500&q=93) via [Unsplash](https://unsplash.com/license), used as an illustrative model without endorsement. Sample alignment is preset. User portraits are processed in the browser with [MediaPipe Face Detector](https://ai.google.dev/edge/mediapipe/solutions/vision/face_detector), [BlazeFace short range](https://storage.googleapis.com/mediapipe-models/face_detector/blaze_face_short_range/float16/1/blaze_face_short_range.tflite) and the Apache-2.0 MediaPipe Tasks Vision runtime. The runtime loads on the first custom portrait, which requires access to the site. No face matching or identity recognition is performed.

Run feature_test.py with KATINO_URL pointing at the built site to check six-photo automatic export, two separate GLB meshes, 24 scenes and local face detection.
