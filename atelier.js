// Fixed virtual coordinates. Cache the colour pass and relight just the silhouette.
let last, plate, layer, shadow, back, key, rim;
function surface(w, h) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return c.getContext("2d");
}
function prepare(pic, quality, warm) {
  const k = Math.min(1, quality / Math.max(pic.width, pic.height));
  plate = surface(Math.max(1, pic.width * k), Math.max(1, pic.height * k));
  const { width: w, height: h } = plate.canvas;
  plate.drawImage(pic, 0, 0, w, h);
  const pixels = plate.getImageData(0, 0, w, h).data;
  // Reject faint isolated mask tails along the floor, retaining a small feather.
  let floor = h;
  for (let row = h - 1; row > h * 0.78; row--) {
    let solid = 0;
    for (let x = 0; x < w; x++)
      if (pixels[(row * w + x) * 4 + 3] > 180) solid++;
    if (solid > w * 0.09) break;
    floor = row;
  }
  if (floor < h && floor > h * 0.78) {
    const cropped = surface(w, Math.min(h, floor + 2));
    cropped.drawImage(plate.canvas, 0, 0);
    plate = cropped;
  }
  if (warm) {
    const frame = plate.getImageData(0, 0, w, h),
      d = frame.data;
    for (let i = 0; i < d.length; i += 4) {
      const r = d[i],
        g = d[i + 1],
        b = d[i + 2],
        a = Math.max(0, Math.min(1, (b - r + 10) / 36)),
        v = r * 0.3 + g * 0.6 + b * 0.1;
      d[i] = r * (1 - a) + v * a * 1.04;
      d[i + 1] = g * (1 - a) + v * a * 0.98;
      d[i + 2] = b * (1 - a) + v * a * 0.86;
    }
    plate.putImageData(frame, 0, 0);
  }
  layer = surface(w, plate.canvas.height);
  rim = surface(w, plate.canvas.height);
  rim.drawImage(plate.canvas, 0, 0);
  rim.globalCompositeOperation = "destination-out";
  rim.drawImage(plate.canvas, Math.max(1, w * 0.008), Math.max(1, w * 0.005));
  rim.globalCompositeOperation = "source-in";
  rim.fillStyle = "#ffdda5";
  rim.fillRect(0, 0, w, h);
  shadow = surface(360, 38);
  const grad = shadow.createRadialGradient(180, 19, 0, 180, 19, 180);
  grad.addColorStop(0, "#000");
  grad.addColorStop(0.58, "#000c");
  grad.addColorStop(1, "#0000");
  shadow.scale(1, 19 / 180);
  shadow.translate(0, 161);
  shadow.fillStyle = grad;
  shadow.fillRect(0, -161, 360, 360);
}
function light(ctx, x, y, r, color) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, color);
  g.addColorStop(1, "#0000");
  ctx.fillStyle = g;
  ctx.fillRect(x - r, y - r, 2 * r, 2 * r);
}
function ramp(ctx, a, b, c, d, stops) {
  const g = ctx.createLinearGradient(a, b, c, d);
  for (const [p, col] of stops) g.addColorStop(p, col);
  ctx.fillStyle = g;
}
function backdrop(h) {
  back = surface(720, h);
  back.fillStyle = "#0c0806";
  back.fillRect(0, 0, 720, h);
  light(back, 488, h * 0.54, h * 0.72, "#e2944a");
  light(back, 565, h * 0.55, h * 0.29, "#ffe7b0");
  ramp(back, 0, 0, 620, 340, [
    [0, "#090607"],
    [0.46, "#100703bd"],
    [0.525, "#10070300"],
    [0.66, "#ffe1a934"],
    [0.77, "#0e070600"],
    [1, "#0a040580"],
  ]);
  back.fillRect(0, 0, 720, h);
  const y = 0.762 * h;
  ramp(back, 0, y, 0, h, [
    [0, "#d49962"],
    [0.024, "#835337"],
    [0.13, "#442714"],
    [0.61, "#1b0e08"],
    [1, "#070504"],
  ]);
  back.fillRect(0, y, 720, h - y);
  ramp(back, 0, 0, 720, 0, [
    [0, "#100906"],
    [0.35, "#13090877"],
    [0.7, "#160a0600"],
    [1, "#150805ca"],
  ]);
  back.fillRect(0, y, 720, h - y);
}
const smooth = (v) => ((v = Math.max(0, Math.min(1, v))), v * v * (3 - 2 * v));
export function atelier(g, h, pic, t, cuts, labels, quality, warm) {
  const id = quality + ":" + warm;
  if (last !== pic || key !== id) {
    prepare(pic, quality, warm);
    last = pic;
    key = id;
  }
  if (back?.canvas.height !== h) backdrop(h);
  const i = cuts.slice(1, -1).filter((x) => t >= x).length;
  const u = (t - cuts[i]) / (cuts[i + 1] - cuts[i]),
    e = smooth(u);
  const { width: w, height: v } = plate.canvas;
  const fit = Math.min(510 / w, (h * 0.52) / v);
  const scale =
    [1.33 + 0.13 * u, 3.55 + 0.48 * u, 2.4 - 0.29 * u, 1 + 0.17 * (1 - u) ** 3][
      i
    ] * fit;
  const W = w * scale,
    H = v * scale;
  const x = [355, 265 + 188 * u, 395 - 65 * u, 360][i];
  const y = [
    h * 0.46,
    h * 0.41 + H * (0.39 - 0.035 * u),
    h * 0.51 - H * 0.025,
    h * 0.788 - H / 2,
  ][i];
  const angle = [0, -0.21 + 0.052 * u, 0.108 - 0.055 * u, 0][i];
  g.drawImage(back.canvas, 0, 0);
  g.save();
  g.globalCompositeOperation = "screen";
  light(g, 130 + 490 * t, h * 0.53, h * 0.42, "#ffb05250");
  g.restore();
  if (i === 0) {
    g.fillStyle = "rgba(8,4,3," + (0.78 - 0.42 * e) + ")";
    g.fillRect(0, 0, 720, h);
  }
  layer.globalCompositeOperation = "copy";
  layer.drawImage(plate.canvas, 0, 0);
  layer.globalCompositeOperation = "source-atop";
  const black =
    i === 0 ? 0.995 - 0.23 * e : i === 1 ? 0.26 : i === 2 ? 0.1 : 0.05;
  layer.fillStyle = "rgba(12,5,2," + black + ")";
  layer.fillRect(0, 0, w, v);
  const dx = (-0.35 + 1.75 * u) * w;
  ramp(layer, dx - w * 0.38, v * 0.36, dx + w * 0.38, v * 0.46, [
    [0, "#ffdda000"],
    [0.36, "#ffe2ac22"],
    [0.48, "#fff7dd68"],
    [0.56, "#fff9ed22"],
    [1, "#fffffe00"],
  ]);
  layer.fillRect(0, 0, w, v);
  ramp(layer, 0, 0, w, 0, [
    [0, "#fffad4e0"],
    [0.024, "#ffefcc26"],
    [0.07, "#20100655"],
    [0.25, "#4d250300"],
    [0.77, "#21100200"],
    [0.945, "#35140255"],
    [0.989, "#fff6b8bf"],
    [1, "#fffaf5"],
  ]);
  layer.fillRect(0, 0, w, v);
  layer.globalCompositeOperation = "source-over";
  layer.globalAlpha = i === 0 ? 0.84 : 0.28;
  layer.drawImage(rim.canvas, 0, 0);
  layer.globalAlpha = 1;
  if (i === 3) {
    g.save();
    g.translate(x, y + H / 2);
    g.scale(1, -0.74);
    g.globalAlpha = 0.29;
    g.drawImage(layer.canvas, -W / 2, 0, W, H);
    g.restore();
    ramp(g, 0, y + H / 2, 0, h, [
      [0, "#10070500"],
      [0.58, "#100705ec"],
      [1, "#090504"],
    ]);
    g.fillRect(0, y + H / 2, 720, h * 0.22);
    g.drawImage(
      shadow.canvas,
      x - W * 0.86,
      y + H / 2 - h * 0.019,
      W * 1.72,
      h * 0.047,
    );
  }
  g.save();
  g.translate(x, y);
  g.rotate(angle);
  g.drawImage(layer.canvas, -W / 2, -H / 2, W, H);
  g.restore();
  const vignette = g.createRadialGradient(
    360,
    h * 0.47,
    h * 0.18,
    360,
    h * 0.5,
    Math.hypot(360, h / 2),
  );
  vignette.addColorStop(0, "#09030300");
  vignette.addColorStop(1, "#090302c9");
  g.fillStyle = vignette;
  g.fillRect(0, 0, 720, h);
  if (i === 1 || i === 3) {
    const a =
      i === 1
        ? smooth(u * 4) * smooth((1 - u) * 3)
        : Math.exp(-((u - 0.34) ** 2) * 98);
    g.save();
    g.globalCompositeOperation = "screen";
    g.globalAlpha = a;
    const px = x - W * 0.41,
      py = y - H * 0.19;
    light(g, px, py, 74, "#ffd392bd");
    g.translate(px, py);
    g.scale(1, 0.044);
    light(g, 0, 0, 110, "#fff8dfeb");
    g.restore();
  }
  if (i === 0 || i === 3) {
    const m = Math.min(720, h);
    const type = (text, pos, size, alpha, serif = false) => {
      if (!text) return;
      g.save();
      g.globalAlpha = alpha;
      g.fillStyle = "#fff3dc";
      g.textAlign = "center";
      g.textBaseline = "middle";
      g.direction = /[\u0600-\u06ff]/.test(text) ? "rtl" : "ltr";
      g.font =
        size * m + "px " + (serif ? "Georgia,serif" : "Arial,sans-serif");
      g.shadowColor = "#160904";
      g.shadowBlur = 6;
      g.fillText(text, 360, h * pos, 605);
      g.restore();
    };
    if (i === 0)
      type(labels.hook, 0.879, 0.049, smooth(u * 4) * smooth((1 - u) * 5));
    else {
      type(labels.brand, 0.131, 0.114, smooth(u * 4), true);
      type(labels.line, 0.205, 0.037, smooth((u - 0.09) * 4));
      type(labels.cta, 0.897, 0.043, smooth((u - 0.31) * 4));
    }
  }
  if (t < 0.035) {
    g.fillStyle = "rgba(5,3,2," + (1 - smooth(t / 0.035)) + ")";
    g.fillRect(0, 0, 720, h);
  }
}
