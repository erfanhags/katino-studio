import { glow, hue, environment } from "./worlds.js";
import { stage } from "./stage.js";

// The first view bookends a film. Keep every other angle on screen even
// when several intended transitions are near the same audio transient.
export function plan(count, duration, snap) {
  const middle = Math.max(1, count - 1);
  const weights = [
    1.42,
    ...Array.from({ length: middle }, (_, i) => (i % 2 ? 0.94 : 1.04)),
    1.52,
  ];
  const total = weights.reduce((a, b) => a + b, 0);
  let cursor = 0;
  const cuts = [0];
  for (let i = 0; i < weights.length - 1; i++) {
    cursor += weights[i] / total;
    const margin = Math.min(0.32 / duration, 0.25 / total);
    cuts.push(
      Math.max(cursor - margin, Math.min(cursor + margin, snap(cursor))),
    );
  }
  cuts.push(1);
  return cuts;
}
export function shotNumber(cuts, t) {
  return cuts.slice(1, -1).filter((boundary) => t >= boundary).length;
}
const { sin, cos, PI } = Math;
const clip = (x) => Math.max(0, Math.min(1, x));
const smooth = (x) => clip(x) ** 2 * (3 - 2 * clip(x));
function gradient(g, coords, colors) {
  const grad = g.createLinearGradient(...coords);
  for (const [p, c] of colors) grad.addColorStop(p, c);
  g.fillStyle = grad;
}
let cached, cacheKey;
function set(g, h, o, u, hero, index) {
  const { t, style, color, az, power, particles } = o;
  const H = hue(color);
  const sat = color === "#f5eede" ? 6 : 86;
  const light = (v, alpha = 1, shift = 0) =>
    "hsla(" + (H + shift) + "," + sat + "%," + v + "%," + alpha + ")";
  const wide = h < 640;
  const x = hero && wide ? 485 : 360;
  const a = (az * PI) / 180;
  if (style >= 4 && style < 8) {
    if (cacheKey !== style + color) {
      cached = environment(style - 4, color);
      cacheKey = style + color;
    }
    const w = Math.max(720, (h * 16) / 9) * (1.08 + 0.05 * u);
    g.drawImage(
      cached,
      wide ? (720 - w) * (0.36 + 0.24 * u) : 360 - w * 0.67,
      (h - (w * 9) / 16) / 2,
      w,
      (w * 9) / 16,
    );
  } else {
    const strength = power / 100;
    const end = style < 4 ? 12 : 36;
    gradient(
      g,
      [0, h * 0.8, 720, h * 0.12],
      [
        [0, light(5, 1, -12)],
        [0.48, light(end * 0.82, 1, -7)],
        [1, light(end + 5, 1, 1)],
      ],
    );
    g.fillRect(0, 0, 720, h);
    // Move the key light independently of the camera for each angle.
    const sweep = (index % 2 ? 1 - u : u) - 0.5;
    const dir = index % 3 === 1 ? -1 : 1;
    const key = x + dir * 94 * cos(a) + sweep * 123;
    glow(
      g,
      key,
      h * (0.52 - 0.17 * sin(a)),
      h * 0.31 + 292,
      h * 0.89,
      light(54, strength * 1.24, 2),
    );
    glow(g, key, h * 0.55, 340, h * 0.75, light(59, 0.84 * strength, 6));
    glow(
      g,
      x + 42 * cos(a),
      h * 0.53,
      262,
      h * 0.56,
      light(76, 0.78 * strength, 10),
    );
    if (style >= 8 || style === 0) {
      // Wide softbox streaks sweep behind the isolated silhouette.
      g.save();
      g.translate(x - dir * 76 + 133 * sweep, h * 0.48);
      g.rotate(dir * (-0.64 + 0.07 * (t - 0.5)));
      const streaks = [
        [0, "#0000"],
        [0.25, "#0000"],
        [0.43, light(86, 0.13 * strength, 16)],
        [0.51, light(92, 0.26 * strength, 23)],
        [0.54, light(82, 0.05 * strength, 22)],
        [0.61, "#0000"],
        [0.83, light(78, 0.16 * strength)],
        [1, "#0000"],
      ];
      gradient(g, [-340, 0, 340, 0], streaks);
      g.fillRect(-342, -1400, 684, 2800);
      g.restore();
      gradient(
        g,
        [0, h * 0.71, 0, h],
        [
          [0, "#12030200"],
          [0.36, "#0f03023a"],
          [1, "#050209bf"],
        ],
      );
      g.fillRect(0, h * 0.71, 720, h * 0.29);
      glow(g, x, h * 0.855, 338, h * 0.079, light(63, 0.31 * strength));
    } else if (!o.mini) stage(g, h, t, style - 1, particles);
  }
  if (particles && style >= 4) {
    g.save();
    g.globalCompositeOperation = "screen";
    for (let j = 0; j < 68; j++) {
      const px = ((j * 172.3 + 13 * sin(PI * 2 * t + j)) % 744) - 8,
        py = (j * 77.89 + h * (2 - t * 0.36)) % h;
      g.fillStyle = light(
        79,
        (0.22 + 0.2 * sin(t * 9 + j)) * Math.min(1, py / 40, (h - py) / 40),
      );
      g.beginPath();
      g.arc(px, py, 0.38 + (j % 17 === 2 ? 1.12 : 0.17), 0, 2 * PI);
      g.fill();
    }
    g.restore();
  }
}
// Confine the softbox reflection to opaque pixels of the photographed
// subject. Reuse one surface per shot and keep the preview inexpensive.
let surface;
function illuminate(pic, power, az, phase, scale) {
  const k = Math.min(1, scale / Math.max(pic.width, pic.height));
  const w = Math.max(1, Math.round(pic.width * k)),
    h = Math.max(1, Math.round(pic.height * k));
  surface ??= document.createElement("canvas");
  if (surface.width !== w || surface.height !== h) {
    surface.width = w;
    surface.height = h;
  }
  const g = surface.getContext("2d");
  g.clearRect(0, 0, w, h);
  g.drawImage(pic, 0, 0, w, h);
  g.save();
  g.globalCompositeOperation = "source-atop";
  g.globalAlpha = power / 100;
  if (cos((az * PI) / 180) < 0) {
    g.translate(w, 0);
    g.scale(-1, 1);
  }
  const x = w * (phase * 1.8 - 0.4);
  const width = w * 0.34;
  gradient(
    g,
    [x - width, h * 0.43, x + width, h * 0.43 + width * 0.29],
    [
      [0, "#ffffff00"],
      [0.32, "#fffada0f"],
      [0.48, "#ffffff3c"],
      [0.58, "#fff9ec20"],
      [1, "#ffffff00"],
    ],
  );
  g.fillRect(0, 0, w, h);
  gradient(
    g,
    [0, 0, w, h * 0.065],
    [
      [0, "#05041152"],
      [0.29, "#09061914"],
      [0.6, "#0e071000"],
      [1, "#ffe7ba1c"],
    ],
  );
  g.fillRect(0, 0, w, h);
  g.restore();
  return surface;
}
function caption(g, text, x, y, size, weight, space, max, alpha) {
  if (!text.trim()) return;
  g.save();
  const rtl = /[\u0600-\u06ff]/.test(text);
  g.globalAlpha = clip(alpha);
  g.direction = rtl ? "rtl" : "ltr";
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillStyle = "#fffcf6";
  g.shadowColor = "#08031980";
  g.shadowBlur = 6;
  const track = rtl ? 0 : space;
  g.font = weight + " " + size + "px Manrope,Vazir,Arial,sans-serif";
  if ("letterSpacing" in g) g.letterSpacing = track + "px";
  const fit = Math.min(1, max / Math.max(1, g.measureText(text).width));
  g.translate(x, y);
  g.scale(fit, fit);
  g.fillText(text, track / 2, 0);
  g.restore();
}
export function commercial(g, h, o) {
  const { t, cuts, labels, travel, size, angle, isolated } = o;
  const pic = o.model || o.pic;
  const index = shotNumber(cuts, t),
    first = index === 0,
    last = index === cuts.length - 2;
  const u = clip((t - cuts[index]) / (cuts[index + 1] - cuts[index]));
  const e = travel === 2 ? 0.5 : smooth(u);
  const wide = h < 640,
    mid = !first && !last;
  const text = last ? labels.cta || labels.line : labels.line;
  const hasTitle = mid ? !!labels.hook : !!(labels.brand || text);
  const split = hasTitle && wide;
  const f = wide ? 1 : h === 720 ? 1.12 : 1.4;
  const hero = !mid && hasTitle;
  const near = mid && index % 2 === 1 && travel === 0;
  g.save();
  set(g, h, o, e, hero, index);
  const frameW = split ? 320 : wide ? 580 : 610;
  const frameH = h * (wide ? 0.72 : hasTitle ? 0.545 : 0.67);
  const k = Math.min(frameW / pic.width, frameH / pic.height);
  // First, middle and last shots use three different camera paths.
  // Full views alternate with detail shots, so a close crop is intentional
  // only during a push-in. Keep uncut backgrounds and text inside the frame.
  const macro = near && isolated && !hasTitle && index % 4 === 1;
  const zoom =
    travel === 2
      ? 1
      : travel === 1
        ? 0.92 + 0.14 * e
        : macro
          ? 0.99 + 0.73 * (0.35 * u + 0.65 * u ** 3)
          : near
            ? 1.02 + 0.21 * e
            : mid
              ? 1.23 - 0.29 * (1 - (1 - u) ** 3)
              : last
                ? 1.15 - 0.16 * (1 - (1 - u) ** 3)
                : 0.928 + 0.144 * e;
  const w = pic.width * k * zoom * size,
    v = pic.height * k * zoom * size;
  const x =
    (split ? (mid ? 203 : 495) : 360) +
    (travel === 0 && mid ? (e - 0.5) * (near ? 43 : -37) : 0);
  const y =
    h * (wide ? 0.483 : hasTitle ? 0.433 : 0.485) +
    (travel === 0
      ? near
        ? 12 * (e - 0.5)
        : h * 0.012 * sin(e * PI + index)
      : 0);
  const tilt =
    (angle * PI) / 180 +
    (travel === 0
      ? near
        ? 0.12 - 0.2 * e
        : mid
          ? -0.105 + 0.16 * e
          : 0.035 - 0.065 * e
      : 0);
  if (!isolated) {
    // Use the photograph itself as a full-bleed set. Never crop the source
    // subject to fill a mismatched screen ratio.
    const ratio = Math.max(720 / pic.width, h / pic.height) * 1.13;
    g.save();
    g.globalAlpha = 0.19;
    g.drawImage(
      o.soft,
      (720 - pic.width * ratio) / 2,
      (h - pic.height * ratio) / 2,
      pic.width * ratio,
      pic.height * ratio,
    );
    g.restore();
  }
  if (!near)
    glow(
      g,
      x,
      Math.min(h * 0.89, y + v * 0.54),
      Math.max(50, w * 0.7),
      h * 0.047,
      "#080307ad",
    );
  g.save();
  g.translate(x, y);
  g.rotate(tilt);
  if (!isolated) {
    g.beginPath();
    g.roundRect(-w / 2, -v / 2, w, v, Math.min(w, v) * 0.042);
    g.clip();
  }
  if (o.model) {
    const turn = travel === 2 ? 0 : smooth(t);
    const yaw = turn * 2 * PI + ((o.model.offset || 0) * PI) / 180;
    const pitch =
      ((o.model.pitch || 0) * PI) / 180 +
      (travel === 2 ? 0 : 0.19 * sin(turn * PI));
    o.model.draw(g, w, v, yaw, pitch, o.power, o.az, o.mini);
  } else {
    const relight = isolated && o.power && !o.mini && g.canvas.width > 640;
    const shot = relight
      ? illuminate(
          pic,
          o.power,
          o.az,
          index % 2 ? 1 - e : e,
          Math.max(g.canvas.width, g.canvas.height),
        )
      : pic;
    g.drawImage(shot, -w / 2, -v / 2, w, v);
  }
  g.restore();
  if (hasTitle) {
    const tx = wide ? (mid ? 510 : 204) : 360;
    const ty = wide ? h * 0.475 : h * 0.806;
    const alpha =
      travel === 2
        ? 1
        : (last ? 1 : smooth((1 - u) * 7)) * (first ? 1 : smooth(u * 5));
    const dy = travel === 2 ? 0 : 12 * (1 - smooth(u * 3.4));
    glow(g, tx, ty, wide ? 230 : 385, h * 0.32, "#0803084a");
    if (mid)
      caption(
        g,
        labels.hook,
        tx,
        ty + dy,
        30 * f,
        550,
        1,
        wide ? 257 : 596,
        alpha,
      );
    else {
      caption(
        g,
        labels.brand,
        tx,
        ty + dy,
        65 * f,
        720,
        1.3,
        wide ? 276 : 580,
        alpha,
      );
      caption(
        g,
        text,
        tx,
        ty + (labels.brand ? 52 : 0) * f + dy,
        16 * f,
        520,
        1.9,
        wide ? 270 : 584,
        alpha * 0.95,
      );
    }
  }
  if (!last && u > 0.9 && travel === 0 && o.power && mid) {
    g.save();
    g.globalCompositeOperation = "screen";
    g.globalAlpha = 0.16 * smooth((u - 0.9) * 10);
    glow(g, index % 2 ? 645 : 70, h * 0.42, 470, h, "#ffded0");
    g.restore();
  }
  if (!first && u < 0.12 && travel === 0 && o.power) {
    g.save();
    g.globalCompositeOperation = "screen";
    g.globalAlpha = 0.22 * (1 - smooth(u / 0.12));
    glow(g, index % 2 ? 70 : 645, h * 0.52, 630, h, "#ffecdb");
    g.restore();
  }
  g.restore();
}
