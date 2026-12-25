// Each set is drawn at a fixed resolution once. Camera drift and lighting run on the live canvas.
const { sin, cos, PI } = Math;
export const themes = ["#9355ff", "#ff9042", "#32b9ff", "#fa5489"];
export function hue(hex) {
  const [r, g, b] = hex
      .slice(1)
      .match(/../g)
      .map((x) => parseInt(x, 16)),
    v = Math.max(r, g, b),
    d = v - Math.min(r, g, b);
  return !d
    ? 0
    : (60 *
        ((v === r ? (g - b) / d : v === g ? (b - r) / d + 2 : (r - g) / d + 4) +
          6)) %
        360;
}
export function glow(g, x, y, w, h, color) {
  g.save();
  g.translate(x, y);
  g.scale(w, h);
  const grad = g.createRadialGradient(0, 0, 0, 0, 0, 1);
  grad.addColorStop(0, color);
  grad.addColorStop(1, "transparent");
  g.fillStyle = grad;
  g.fillRect(-1, -1, 2, 2);
  g.restore();
}
const surface = (w, h) => {
  const a = document.createElement("canvas");
  a.width = w;
  a.height = h;
  return a;
};
export function environment(index, hex, width = 1600, thumb = false) {
  const c = surface(width, Math.round(width * 0.5625)),
    g = c.getContext("2d");
  g.scale(width / 1000, c.height / 562);
  const H = hue(hex),
    sat = hex === "#f5eede" ? 3 : 95;
  const hue1 = (l, a = 1, d = 0) =>
    "hsla(" + (H + d) + "," + sat + "%," + l + "%," + a + ")";
  let seed = 728;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  g.fillStyle = "#080710";
  g.fillRect(0, 0, 1000, 562);
  const cx = thumb ? 520 : 684;
  glow(g, cx, 255, 620, 605, hue1(54, 0.74, -12));
  if (index === 0) {
    glow(g, cx, 287, 389, 351, hue1(70, 0.84, 0));
    glow(g, cx - 18, 244, 268, 236, hue1(80, 0.82, 8));
    glow(g, cx + 42, 348, 328, 122, hue1(70, 0.78, -8));
    glow(g, 320, 568, 416, 288, hue1(41, 0.49, -15));
    // Intersecting sheets of filaments. Stroke density creates specular folds.
    function sheet(a, b, base, weight, col) {
      g.save();
      g.globalCompositeOperation = "lighter";
      for (let i = 0; i < 100; i++) {
        const k = i / 100,
          hi = sin(k * PI),
          p = 1 - k;
        const y = base + (thumb ? -95 : 0);
        g.beginPath();
        g.moveTo(-20, y + a * p);
        g.bezierCurveTo(
          240,
          y + a * p + 200 * k + 14,
          280,
          y + 196 + 80 * k,
          566,
          y + 100 - 60 * k,
        );
        g.bezierCurveTo(
          810,
          y + 36 - 130 * k,
          875,
          y - 22 + b * k,
          1030,
          y - 57 + b * k,
        );
        g.lineWidth = 0.48 + weight * k ** 7 * 1.25;
        g.strokeStyle = hue1(
          52 + 19 * k,
          (0.065 + 0.52 * k ** 8 + 0.082 * hi) * weight,
          col + 15 * k,
        );
        g.stroke();
      }
      g.restore();
    }
    sheet(-88, 130, 332, 0.9, -24);
    sheet(145, -125, 366, 0.83, -10);
    g.save();
    g.globalCompositeOperation = "screen";
    glow(g, 920, 339, 340, 65, hue1(63, 0.36, 9));
    glow(g, 17, 350, 195, 77, hue1(65, 0.3, 7));
    g.restore();
    for (let j = 0; j < 4900; j++) {
      const u = rnd(),
        x = u * 1000,
        y =
          421 +
          sin((u - 0.1) * 5) * 80 +
          cos(u * 3) * 12 +
          (rnd() + rnd() - 1) * 125;
      const r = 0.1 + rnd() ** 6 * 1.6;
      g.fillStyle = hue1(72, rnd() * 0.62);
      g.fillRect(x, y, r, r);
    }
  } else if (index === 1) {
    glow(g, cx, 288, 800, 400, hue1(47, 0.95, -10));
    glow(g, cx, 292, 330, 300, hue1(79, 1, 7));
    g.fillStyle = "#fff3c9";
    g.beginPath();
    g.arc(cx, 256, thumb ? 113 : 149, 0, 2 * PI);
    g.fill();
    for (let l = 0; l < 9; l++) {
      const path = new Path2D();
      path.moveTo(0, 562);
      let noise = 0;
      for (let x = 0; x <= 1000; x++) {
        noise = noise * 0.91 + (rnd() - 0.5) * 2.65;
        const y =
          261 +
          34 * l +
          53 * sin(x * 0.006 + l * 8) +
          21 * sin(x * 0.012 + l * 0.8) +
          noise;
        path.lineTo(x, y);
      }
      path.lineTo(1000, 562);
      path.closePath();
      const fill = g.createLinearGradient(0, 204 + 34 * l, 0, 380 + l * 34);
      fill.addColorStop(0, hue1(45 - l * 5, 1, -10));
      fill.addColorStop(1, hue1(20 - l * 2, 1, -15));
      g.fillStyle = fill;
      g.fill(path);
      g.strokeStyle = hue1(72, 0.45);
      g.stroke(path);
    }
  } else if (index === 2) {
    g.save();
    g.translate(cx, 269);
    for (let j = 0; j < 39; j++) {
      const r = 760 - j * 18;
      g.rotate(0.052);
      const grad = g.createLinearGradient(-r, 0, r, 0);
      grad.addColorStop(0, hue1(55));
      grad.addColorStop(0.28, hue1(8, 1, 20));
      grad.addColorStop(0.74, hue1(5));
      grad.addColorStop(1, hue1(84));
      g.strokeStyle = grad;
      g.lineWidth = 19;
      g.beginPath();
      g.ellipse(0, 0, r, r * 0.69, 0, 0, PI * 2);
      g.stroke();
      g.lineWidth = 1.6;
      g.strokeStyle = hue1(74, 0.86);
      g.stroke();
    }
    g.restore();
    glow(g, cx, 270, 218, 206, hue1(56, 0.75));
  } else {
    g.fillStyle = hue1(12);
    g.fillRect(0, 0, 1000, 562);
    for (let i = 0; i < 8; i++) {
      const p = new Path2D(),
        dy = i * 87 - 136;
      p.moveTo(-2, dy + 224);
      p.bezierCurveTo(
        280,
        dy - 213 + 100 * cos(i * 0.77),
        665,
        dy + 410 - 70 * i,
        1002,
        dy - 34,
      );
      p.lineTo(1002, 650);
      p.lineTo(-2, 650);
      p.closePath();
      const shine = g.createLinearGradient(0, dy + 110, 1000, dy + 66);
      for (const [x, v] of [
        [0, 12],
        [0.19, 42],
        [0.28, 70],
        [0.37, 36],
        [0.54, 10],
        [0.72, 37],
        [0.79, 79],
        [0.86, 40],
        [1, 8],
      ])
        shine.addColorStop(x, hue1(v, 1, i * 2 - 6));
      g.fillStyle = shine;
      g.shadowColor = "#080210";
      g.shadowBlur = 22;
      g.fill(p);
      g.shadowBlur = 0;
      g.strokeStyle = hue1(85, 0.8);
      g.lineWidth = 2;
      g.stroke(p);
    }
  }
  if (!thumb) {
    glow(g, 209, 211, 377, 266, "#04040caa");
    glow(g, 572, 675, 692, 270, "#060311bd");
  }
  return c;
}
let cached, key;
// Keep only the visible lighting pass in memory. Thumbnails use the source directly.
let lit, litPic, settings;
function relight(pic, az, power, hex, demo) {
  const k = [az, power, hex, demo].join(":");
  if (litPic === pic && settings === k) return lit;
  litPic = pic;
  settings = k;
  const factor = Math.min(1, 1820 / Math.max(pic.width, pic.height));
  if (!lit) lit = surface(1, 1);
  lit.width = Math.max(1, Math.round(pic.width * factor));
  lit.height = Math.max(1, Math.round(pic.height * factor));
  const g = lit.getContext("2d");
  if (demo && hex !== "#9355ff")
    g.filter =
      hex === "#f5eede"
        ? "saturate(.07)"
        : "hue-rotate(" + (hue(hex) - 263) + "deg)";
  g.drawImage(pic, 0, 0, lit.width, lit.height);
  g.filter = "none";
  if (power) {
    g.globalCompositeOperation = "source-atop";
    g.globalAlpha = power * 0.0048;
    const rad = (az * Math.PI) / 180;
    glow(
      g,
      lit.width * (0.5 + 0.47 * Math.cos(rad)),
      lit.height * (0.5 - 0.47 * Math.sin(rad)),
      lit.width * 0.5,
      lit.height * 0.5,
      hex,
    );
  }
  return lit;
}
export function worldShot(g, h, o) {
  const {
    t,
    cuts,
    pic,
    labels,
    color,
    scene,
    power,
    az,
    size,
    travel,
    angle,
    particles,
    demo,
  } = o;
  const idx = cuts.slice(1, -1).filter((x) => t >= x).length;
  const shot = travel ? 0 : idx,
    u = travel ? t : (t - cuts[idx]) / (cuts[idx + 1] - cuts[idx]);
  const e = travel === 2 ? 0.5 : u * u * (3 - 2 * u),
    w = 720;
  const wide = h < 630,
    square = h === 720,
    sub = Math.min(720, h);
  const mark = scene + color;
  if (mark !== key) {
    key = mark;
    cached = environment(scene, color);
  }
  g.save();
  const bgW = Math.max(w, h * 1.778) * (1.07 + 0.048 * e),
    bgH = bgW / 1.778;
  g.drawImage(
    cached,
    wide ? (w - bgW) * (0.42 + 0.24 * e) : w * 0.5 - bgW * (0.65 + 0.02 * e),
    (h - bgH) * 0.5,
    bgW,
    bgH,
  );
  const xBase = wide ? 483 : 360,
    yBase = h * (wide ? 0.488 : 0.458);
  const a = (az * PI) / 180;
  if (power > 0) {
    g.save();
    g.globalCompositeOperation = "screen";
    glow(
      g,
      xBase + cos(a) * sub * 0.28,
      yBase - sin(a) * sub * 0.34,
      sub * 0.68,
      sub * 0.68,
      color +
        Math.round(power * 1.54)
          .toString(16)
          .padStart(2, "0"),
    );
    g.restore();
  }
  if (particles) {
    g.save();
    g.globalCompositeOperation = "lighter";
    for (let i = 1; i <= 128; i++) {
      const x = ((i * 167.28 + 17 * sin(i + 6 * t)) % 752) - 16,
        y = (i * 43.74 + 2 * h - 116 * t) % h;
      const r = ((0.33 + 1.12 * ((i % 13) / 13) ** 4) * sub) / 510;
      g.globalAlpha =
        (0.44 + 0.32 * sin(t * 16 + i)) * Math.min(1, y / 32, (h - y) / 32);
      g.fillStyle = i % 3 ? "#e4d7ff" : color;
      g.beginPath();
      g.arc(x, y, r, 0, 2 * PI);
      g.fill();
    }
    g.restore();
  }
  const factor = demo ? 1.19 : 1;
  const baseScale =
    Math.min(
      (wide ? 304 : 540) / pic.width,
      (h * (wide ? 0.72 : square ? 0.51 : 0.5)) / pic.height,
    ) * factor;
  const zoom =
    travel === 1
      ? 0.9 + 0.2 * e
      : [0.985 + 0.046 * e, 1.98 + 0.26 * e, 1.23 - 0.13 * e, 0.94 + 0.06 * e][
          shot
        ];
  const pw = baseScale * pic.width * zoom * size,
    ph = baseScale * pic.height * zoom * size;
  const x =
    shot === 1
      ? w * 0.5 + pw * (0.105 - 0.19 * e)
      : shot === 2
        ? wide
          ? 226
          : 360
        : xBase;
  const y =
    shot === 1
      ? h * 0.49 - ph * (0.13 + 0.045 * e)
      : yBase + (travel === 2 ? 0 : h * 0.012 * cos(t * PI * 6));
  if (shot !== 1)
    glow(g, x, h * (wide ? 0.918 : 0.751), pw * 0.5, ph * 0.062, "#01000bb0");
  g.save();
  g.translate(x, y);
  g.rotate(
    ((demo ? 0 : angle) * PI) / 180 +
      (shot === 1
        ? -0.13 + 0.1 * e
        : shot === 2
          ? 0.15 - 0.1 * e
          : 0.025 - 0.05 * e),
  );
  g.drawImage(
    o.mini ? pic : relight(pic, az, power, color, demo),
    -pw / 2,
    -ph / 2,
    pw,
    ph,
  );
  g.restore();
  if (power < 62) {
    g.fillStyle = "rgba(5,2,17," + (0.55 - power * 0.0088) + ")";
    g.fillRect(0, 0, w, h);
  }
  const titleX = wide ? (shot === 2 ? 506 : 202) : 360,
    top = wide ? h * 0.465 : h * 0.805;
  const fontScale = wide ? 1 : square ? 1.08 : 1.28;
  function type(s, ty, sz, weight, tracking, max, alpha = 1) {
    if (!s) return;
    g.save();
    g.globalAlpha = Math.max(0, Math.min(1, alpha));
    g.textAlign = "center";
    g.textBaseline = "middle";
    const rtl = /[\u0600-\u06ff]/.test(s);
    g.direction = rtl ? "rtl" : "ltr";
    g.fillStyle = "white";
    g.shadowColor = "#08041f90";
    g.shadowBlur = 6;
    const spacing = rtl ? 0 : tracking * fontScale;
    g.font =
      weight + " " + sz * fontScale + "px Manrope,Vazir,Arial,sans-serif";
    if ("letterSpacing" in g) g.letterSpacing = spacing + "px";
    g.fillText(s, titleX + spacing / 2, ty, max);
    g.restore();
  }
  if (shot !== 1) {
    const alpha = travel
      ? 1
      : Math.min(1, (1 - u) * 10 + 0.12, shot === 0 ? 1 : u * 9);
    const width = wide ? 280 : 610;
    if (shot === 2) type(labels.hook, top, 29, 500, 0, width, alpha);
    else {
      type(labels.brand, top, 64, 540, 10, width, alpha);
      const line = shot === 3 && labels.cta ? labels.cta : labels.line;
      type(
        line,
        top + (labels.brand ? 52 : 0) * fontScale,
        16,
        480,
        1.1,
        width,
        alpha * 0.91,
      );
    }
  }
  g.restore();
}
