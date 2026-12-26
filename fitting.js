const $ = (id) => document.getElementById(id);
export function wearableName(name) {
  const s = name.toLowerCase();
  if (/عینک|عينک|glasses|eyewear|spectacles/.test(s)) return "eyes";
  if (/ایرپاد|ایرباد|هندزفری|airpod|earbud|earphone/.test(s)) return "buds";
  if (/هدفون|هدست|headphone|headset/.test(s)) return "phones";
}
export function classifyShape(pic) {
  const c = document.createElement("canvas");
  c.width = c.height = 64;
  const g = c.getContext("2d");
  g.drawImage(pic, 0, 0, 64, 64);
  const p = g.getImageData(0, 0, 64, 64).data;
  function area(x, y, w, h) {
    let n = 0;
    for (let i = x; i < x + w; i++)
      for (let j = y; j < y + h; j++) if (p[(i + 64 * j) * 4 + 3] > 100) n++;
    return n / (w * h);
  }
  const ratio = pic.width / pic.height;
  if (
    ratio > 1.92 &&
    ratio < 3.7 &&
    area(28, 38, 8, 21) < 0.14 &&
    area(2, 12, 23, 36) > 0.23 &&
    area(39, 12, 23, 36) > 0.23
  )
    return "eyes";
  if (
    ratio > 0.69 &&
    ratio < 1.38 &&
    area(19, 1, 26, 10) > 0.22 &&
    area(25, 20, 14, 43) < 0.05 &&
    area(0, 30, 18, 27) > 0.4 &&
    area(46, 30, 18, 27) > 0.4
  )
    return "phones";
}
let detector, portrait;
const sample = new Image();
sample.src = "show/portrait.jpg";
const base = {
  image: sample,
  pts: [
    [0.4, 0.323],
    [0.615, 0.323],
    [0.5, 0.4],
    [0.5, 0.48],
    [0.25, 0.39],
    [0.744, 0.39],
  ],
};
export function fitting(api, rows, freeze) {
  $("portrait").onchange = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    e.target.value = "";
    freeze(true);
    let image;
    try {
      image = await createImageBitmap(file, { imageOrientation: "from-image" });
      if (!detector) {
        const lib = "./vision_bundle.mjs";
        const { FaceDetector, FilesetResolver } = await import(lib);
        detector = await FaceDetector.createFromOptions(
          await FilesetResolver.forVisionTasks("."),
          {
            baseOptions: { modelAssetPath: "face.tflite" },
            minDetectionConfidence: 0.52,
          },
        );
      }
      const faces = detector.detect(image).detections;
      if (faces.length !== 1) throw Error("single face required");
      portrait?.image.close();
      portrait = { image, pts: faces[0].keypoints.map((p) => [p.x, p.y]) };
      $("faceNote").textContent = api.say("چهره شناسایی شد", "Face detected");
      api.jump(0.12);
    } catch (e) {
      image?.close();
      $("faceNote").textContent = api.say(
        "تشخیص انجام نشد. یک عکس روشن، روبه‌رو و تک‌نفره امتحان کن.",
        "Detection failed. Try one clear frontal face.",
      );
    } finally {
      freeze(false);
    }
  };
  $("resetFace").onclick = () => {
    portrait?.image.close();
    portrait = null;
    $("faceNote").textContent = "";
    api.jump(0.12);
  };
  $("wear").onchange = () => {
    api.jump(0.12);
    api.ui.refresh();
  };
  for (const id of ["dx", "dy", "fitScale", "roll"])
    $(id).oninput = () => api.jump(0.12);
  return function sync() {
    const kind = $("category").value;
    const show = ["eyes", "phones", "buds"].includes(kind);
    $("wearTools").hidden = !show;
    $("wear").checked = show && !!rows[0]?.isolated;
    $("wear").disabled = !rows[0]?.isolated;
    $("faceNote").textContent =
      show && !rows[0]?.isolated
        ? api.say("اول پس‌زمینه را حذف کن", "Remove the background first")
        : "";
    if (!rows.length) {
      portrait?.image.close();
      portrait = null;
      for (const id of ["dx", "dy", "roll"]) $(id).value = 0;
      $("fitScale").value = 100;
    }
  };
}
export function tryOn(g, h, row, t) {
  const { image, pts } = portrait || base;
  if (!$("wear").checked || !image.width || !row?.isolated || t >= 0.48)
    return false;
  const kind = $("category").value,
    pic = row.piece || row.pic,
    W = image.width,
    H = image.height;
  const pt = (i) => [pts[i][0] * W, pts[i][1] * H];
  const [l, r, n, m, a, b] = [0, 1, 2, 3, 4, 5].map(pt);
  const D = Math.hypot(r[0] - l[0], r[1] - l[1]);
  const turn = Math.atan2(r[1] - l[1], r[0] - l[0]);
  const x = (l[0] + r[0]) / 2,
    y = (l[1] + r[1]) / 2;
  const factor = +$("fitScale").value / 100;
  const k = Math.max(
    720 / W,
    h / H,
    (Math.min(720, h) * (0.26 + 0.15 * t)) / D,
  );
  const cx = kind === "buds" ? a[0] : x,
    cy = kind === "buds" ? a[1] : y;
  const X = Math.max(720 - W * k, Math.min(0, 360 - cx * k)),
    Y = Math.max(h - H * k, Math.min(0, h * 0.45 - cy * k));
  g.save();
  g.translate(X, Y);
  g.scale(k, k);
  g.drawImage(image, 0, 0);
  const draw = (x, y, w, flip = false) => {
    const v = (w * pic.height) / pic.width;
    g.save();
    g.translate(x + (D * $("dx").value) / 100, y + (D * $("dy").value) / 100);
    g.rotate(turn + (Math.PI * $("roll").value) / 180);
    g.scale(flip ? -factor : factor, factor);
    g.shadowColor = "#180d0b72";
    g.shadowBlur = 6;
    g.shadowOffsetY = 3;
    g.drawImage(pic, -w / 2, -v / 2, w, v);
    g.restore();
  };
  if (kind === "eyes") draw(x, y + 0.045 * D, D * 2.26);
  else if (kind === "phones") draw((a[0] + b[0]) / 2, y - 0.46 * D, 2.88 * D);
  else {
    draw(...a, D * 0.32);
    draw(...b, D * 0.32, true);
  }
  g.restore();
  return true;
}

// Connected components on a reduced alpha mask. Reapply labels to original
// pixels so separated parts retain their native resolution and alpha edges.
export function parts(pic) {
  const scale = Math.min(1, 420 / Math.max(pic.width, pic.height));
  const w = Math.ceil(pic.width * scale),
    h = Math.ceil(pic.height * scale);
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const g = c.getContext("2d");
  g.drawImage(pic, 0, 0, w, h);
  const p = g.getImageData(0, 0, w, h).data,
    ids = new Int32Array(w * h),
    items = [];
  for (let i = 0; i < ids.length; i++) {
    if (ids[i] || p[4 * i + 3] < 45) continue;
    const q = [i],
      id = items.length + 1;
    ids[i] = id;
    let l = w,
      r = 0,
      t = h,
      b = 0;
    for (let j = 0; j < q.length; j++) {
      const z = q[j],
        x = z % w,
        y = Math.floor(z / w);
      l = Math.min(l, x);
      r = Math.max(r, x);
      t = Math.min(t, y);
      b = Math.max(b, y);
      for (const a of [z - 1, z + 1, z - w, z + w])
        if (
          a >= 0 &&
          a < ids.length &&
          Math.abs((a % w) - x) <= 1 &&
          !ids[a] &&
          p[4 * a + 3] >= 45
        ) {
          ids[a] = id;
          q.push(a);
        }
    }
    items.push({ id, l, r, t, b, n: q.length });
  }
  const groups = items
    .filter((v) => v.n > w * h * 0.006)
    .sort((a, b) => b.n - a.n)
    .slice(0, 8);
  if (groups.length < 2) return [];
  return groups.map(({ id, l, r, t, b }) => {
    const x = Math.floor((l * pic.width) / w),
      y = Math.floor((t * pic.height) / h);
    const part = document.createElement("canvas");
    part.width = Math.ceil(((r + 1) * pic.width) / w) - x;
    part.height = Math.ceil(((b + 1) * pic.height) / h) - y;
    const ctx = part.getContext("2d");
    ctx.drawImage(pic, -x, -y);
    const frame = ctx.getImageData(0, 0, part.width, part.height);
    for (let j = 0; j < part.height; j++)
      for (let i = 0; i < part.width; i++) {
        const index =
          Math.floor(((j + y) * h) / pic.height) * w +
          Math.floor(((i + x) * w) / pic.width);
        if (ids[index] !== id) frame.data[4 * (j * part.width + i) + 3] = 0;
      }
    ctx.putImageData(frame, 0, 0);
    return part;
  });
}
