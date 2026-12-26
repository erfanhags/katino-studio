import { backdrop } from "./locations.js";
import { typeset, room } from "./lettering.js";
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
  if (o.place >= 0) {
    backdrop(g, h, o.place, t);
  } else if (style >= 4 && style < 8) {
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
  typeset(g, text, size);
  if ("letterSpacing" in g) g.letterSpacing = track + "px";
  const fit = Math.min(1, max / Math.max(1, g.measureText(text).width));
  g.translate(x, y);
  g.scale(fit, fit);
  g.fillText(text, track / 2, 0);
  g.restore();
}
// Alternate a low-key reveal, a graphic wide shot, a diagonal array,
// a near-lens pass and a reflective packshot. All times are shot-relative.
function campaign(g, h, o, index, u, last) {
  const { model, pic, labels, color, power, angle, size, az, mini } = o;
  const H = hue(color),
    wide = h < 640,
    unit = Math.min(720, h),
    a = power / 100;
  const scene = last ? 4 : index === 0 ? 0 : 1 + ((index - 1) % 3);
  const ease = 1 - (1 - u) ** 4,
    ramp = smooth(u),
    push = 0.6 * ease + 0.4 * u;
  const tone = (l, d = 0) => "hsl(" + (H + d) + " 94% " + l + "%)";
  const light = scene === 2;
  g.save();
  gradient(
    g,
    [0, h, 720, 0],
    light
      ? [
          [0, tone(78, 8)],
          [0.48, "#fff6df"],
          [1, tone(88, 10)],
        ]
      : scene === 1
        ? [
            [0, tone(36, -12)],
            [0.64, tone(54)],
            [1, tone(71, 12)],
          ]
        : [
            [0, "#070507"],
            [0.46, tone(scene === 0 ? 6 : 15, -12)],
            [1, tone(scene === 0 ? 22 : 39)],
          ],
  );
  g.fillRect(0, 0, 720, h);
  const title = labels.brand.trim(),
    line = labels.cta || labels.line;
  const split = wide && !!(title || line);
  const cx = split ? 494 : 360;
  if (scene !== 2) {
    g.save();
    g.globalAlpha = a;
    glow(
      g,
      scene === 4 ? cx : 240 + 260 * push,
      h * 0.43,
      490,
      h * 0.84,
      tone(scene === 0 ? 44 : 62, 5),
    );
    glow(g, scene === 4 ? cx : 420, h * 0.51, 270, h * 0.57, tone(78, 12));
    g.translate(360 + 120 * (ramp - 0.5), h * 0.5);
    g.rotate(-0.53);
    gradient(
      g,
      [-470, 0, 470, 0],
      [
        [0, "#0000"],
        [0.24, "#ffecb52b"],
        [0.25, "#0000"],
        [0.69, "#0000"],
        [0.75, "#fff3d436"],
        [0.88, "#0000"],
      ],
    );
    g.fillRect(-470, -1400, 940, 2800);
    g.restore();
  }
  if (scene === 1 && title) {
    g.save();
    g.translate(360, h * 0.49);
    g.rotate(-0.095);
    caption(g, title, 0, 0, Math.min(h * 0.67, 284), 800, -5, 681, 0.97);
    g.restore();
  }
  if (scene === 4) {
    gradient(
      g,
      [0, h * 0.72, 0, h],
      [
        [0, "#0000"],
        [0.32, "#14080a88"],
        [1, "#08050afb"],
      ],
    );
    g.fillRect(0, h * 0.72, 720, h * 0.28);
    glow(g, cx, h * 0.818, 369, h * 0.068, tone(48));
  }
  const obj = model || pic;
  function take(
    x,
    y,
    height,
    rotation,
    yaw,
    pitch,
    opacity = 1,
    reflect = false,
  ) {
    const k = (height / obj.height) * size,
      w = obj.width * k,
      v = obj.height * k;
    g.save();
    g.translate(x, y);
    g.globalAlpha = opacity;
    if (reflect) g.scale(1, -1);
    g.rotate(rotation + (angle * PI) / 180);
    if (model)
      model.draw(
        g,
        w,
        v,
        yaw + ((model.offset || 0) * PI) / 180,
        pitch + ((model.pitch || 0) * PI) / 180,
        power,
        az,
        mini,
      );
    else g.drawImage(pic, -w / 2, -v / 2, w, v);
    g.restore();
  }
  const fit = Math.min(h, ((split ? 330 : 610) * obj.height) / obj.width);
  if (scene === 0) {
    take(
      385 - 62 * u,
      h * (0.87 - 0.21 * u),
      Math.min(1.95 * h, (990 * obj.height) / obj.width) * (1.08 - 0.13 * u),
      -0.32 + 0.15 * u,
      -0.45 + 0.65 * u,
      0.08,
    );
    g.save();
    g.translate(720 * push + 70 * Math.cos((az * PI) / 180), h / 2);
    g.rotate(-0.34);
    gradient(
      g,
      [-670, 0, 670, 0],
      [
        [0, "#070409f7"],
        [0.26, "#080309da"],
        [0.42, "#10050753"],
        [0.5, "#ffebc20f"],
        [0.59, "#0c02032a"],
        [0.78, "#080407ed"],
        [1, "#040204"],
      ],
    );
    g.globalAlpha = 0.95 - 0.54 * ramp;
    g.fillRect(-1500, -1500, 3000, 3000);
    g.restore();
  } else if (scene === 1) {
    const z = Math.min(h, (600 * obj.height) / obj.width);
    glow(g, 360, h * 0.895, 180, 22, "#36060899");
    take(
      360 + 35 * (u - 0.5),
      h * (0.47 + 0.15 * (1 - ease)),
      z * (0.65 + 0.21 * push),
      0.37 - 0.58 * push,
      0.94 - 1.42 * push,
      0.68 - 0.56 * push,
    );
    if (labels.line)
      caption(g, labels.line, 360, h * 0.938, unit * 0.039, 750, 3, 614, ease);
  } else if (scene === 2) {
    const z = Math.min(h * 0.75, (310 * obj.height) / obj.width),
      gap = Math.max(182, (z * obj.width) / obj.height + 28);
    g.save();
    g.translate(360, h * 0.5);
    g.rotate(-0.35);
    for (const i of [-2, -1, 1, 2, 0]) {
      if (Math.abs(i * gap) > 630) continue;
      const dy = (i % 2 ? -1 : 1) * (push - 0.55) * h * 0.47;
      take(i * gap, dy, z, 0, model ? 2 * PI * ramp : 0.32 - 0.65 * u, 0.014);
    }
    g.restore();
  } else if (scene === 3) {
    take(
      labels.hook && wide ? 226 : 360,
      h * 0.52,
      Math.min(h * 1.14, (644 * obj.height) / obj.width) * (1.22 - 0.48 * push),
      0.44 - 0.49 * push,
      -0.56 + 0.9 * push,
      -0.24 + 0.32 * u,
    );
    if (labels.hook)
      caption(
        g,
        labels.hook,
        wide ? 518 : 360,
        h * (wide ? 0.5 : 0.865),
        unit * 0.076,
        750,
        0,
        wide ? 305 : 600,
        ease,
      );
  } else {
    const z =
      fit *
      (wide ? 0.69 : title || line ? 0.54 : 0.69) *
      (1 + 0.12 * (1 - push));
    const floor = h * (wide || (!title && !line) ? 0.823 : 0.677);
    const tilt = 0.085 * (1 - ease),
      yaw = 0.38 * (1 - push);
    if (!model) take(cx, floor + (z * size) / 2, z, -tilt, yaw, 0, 0.14, true);
    glow(
      g,
      cx,
      floor,
      Math.max(92, ((z * obj.width) / obj.height) * 0.88),
      h * 0.029,
      "#090406f7",
    );
    take(cx, floor - (z * size) / 2, z, tilt, yaw, 0.035);
    const tx = wide ? 194 : 360,
      ty = h * (wide ? 0.454 : 0.788);
    caption(
      g,
      title,
      tx,
      ty + 14 * (1 - ease),
      wide ? 93 : 108,
      800,
      -1,
      wide ? 292 : 615,
      ease,
    );
    caption(
      g,
      line,
      tx,
      ty + (title ? (wide ? 65 : 92) : 0),
      wide ? 18 : 32,
      620,
      1.3,
      wide ? 286 : 615,
      smooth(u * 4),
    );
  }
  if (o.particles && !light) {
    for (let j = 1; j <= 52; j++) {
      const p = (j * 0.618 + o.t * 0.19) % 1;
      g.fillStyle = "#ffedbd";
      g.globalAlpha = 0.24 * sin(p * PI);
      g.beginPath();
      g.arc((j * 193.3 + u * 12) % 720, h * (1 - p), j % 9 ? 0.68 : 2, 0, 7);
      g.fill();
    }
  }
  g.restore();
}

export function commercial(g, h, o) {
  const { t, cuts, labels, travel, size, angle, isolated } = o;
  const pic = o.model || o.pic;
  const index = shotNumber(cuts, t),
    first = index === 0,
    last = index === cuts.length - 2;
  const u = clip((t - cuts[index]) / (cuts[index + 1] - cuts[index]));
  if (
    o.place < 0 &&
    o.style === 8 &&
    isolated &&
    travel === 0 &&
    o.studio &&
    room.naturalWidth &&
    !o.model
  )
    return maison(g, h, o, index, u, last);
  if (o.place < 0 && o.style === 8 && isolated && travel === 0)
    return campaign(g, h, o, index, u, last);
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

// Camera and product share the pedestal's contact point, at 76% of the plate.
let lastBottle, balanced;
function bottle(pic) {
  if (lastBottle === pic) return balanced;
  const canvas = document.createElement("canvas");
  canvas.width = pic.width;
  canvas.height = pic.height;
  const c = canvas.getContext("2d");
  c.drawImage(pic, 0, 0);
  const frame = c.getImageData(0, 0, pic.width, pic.height),
    d = frame.data;
  // Neutralize only bright, low-saturation blue reflections in glass.
  for (let i = 0; i < d.length; i += 4) {
    const r = d[i],
      g = d[i + 1],
      b = d[i + 2];
    if (r < 132 || b < g || g < r || b - r > 86) continue;
    const mix =
      clip((b - r) / 22) * clip((r - 132) / 40) * clip((86 - b + r) / 24);
    d[i] += mix * (g * 1.04 - r);
    d[i + 2] += mix * (g * 0.95 - b);
  }
  c.putImageData(frame, 0, 0);
  lastBottle = pic;
  balanced = canvas;
  return canvas;
}
function maison(g, h, o, index, u, last) {
  const { pic, category, labels, power, angle, size, az, mini } = o;
  const glass = category === "perfume" || category === "glass";
  const tech = category === "tech";
  const wide = h < 640,
    heading = labels.brand,
    tag = labels.cta || labels.line;
  const hasCopy = last && (heading || tag);
  const detail = !last && index % 2 === 1;
  const e = 0.45 * u + 0.55 * smooth(u);
  const drift = (e - 0.5) * (detail ? 53 : 22);
  const zoom = detail ? 1.88 - 0.32 * e : last ? 1.12 - 0.12 * e : 1 + 0.16 * e;
  const x = (hasCopy && wide ? 502 : 360) + drift;
  const floor =
    h * (detail ? 1.19 - 0.11 * e : hasCopy && !wide ? 0.657 : 0.77);
  const rh = Math.max(h, 405) * zoom,
    rw = Math.max((rh * 16) / 9, 2 * Math.max(x, 720 - x) + 2);
  const k =
    Math.min(
      (h * (glass ? 0.63 : category === "fashion" ? 0.65 : 0.59)) / pic.height,
      (wide ? (hasCopy ? 285 : 435) : 565) / pic.width,
    ) *
    size *
    zoom;
  const w = pic.width * k,
    v = pic.height * k;
  g.save();
  g.fillStyle = "#160f10";
  g.fillRect(0, 0, 720, h);
  g.drawImage(room, x - rw * 0.5, floor - rh * 0.762, rw, rh);
  if (tech || category === "fashion") {
    g.save();
    g.globalCompositeOperation = "color";
    g.fillStyle = tech ? "#4a627c" : "#977469";
    g.fillRect(0, 0, 720, h);
    g.restore();
  }
  gradient(
    g,
    [0, 0, 720, h * 0.36],
    [
      [0, "#1b08058a"],
      [0.46, "#40130800"],
      [1, "#29140a6b"],
    ],
  );
  g.fillRect(0, 0, 720, h);
  const shadowDir = Math.cos((az * PI) / 180);
  glow(
    g,
    x + shadowDir * w * 0.32,
    floor - 3,
    w * 0.83,
    Math.max(7, h * 0.024),
    "#230901ab",
  );
  glow(g, x, floor, w * 0.63, Math.max(4, h * 0.016), "#160803ec");
  if (glass) glow(g, x + 12, floor + 5, w * 0.44, h * 0.027, "#ffb34182");
  g.save();
  g.translate(x, floor);
  g.rotate((angle * PI) / 180);
  const source = category === "perfume" ? bottle(pic) : pic;
  const lit = mini
    ? source
    : illuminate(
        source,
        power,
        az,
        index % 2 ? 1 - e : e,
        Math.max(900, g.canvas.height * 1.35),
      );
  g.drawImage(lit, -w / 2, -v, w, v);
  g.restore();
  g.save();
  g.globalCompositeOperation = "multiply";
  g.translate(x + (0.45 - e) * 312, h / 2);
  g.rotate(-0.53);
  gradient(
    g,
    [-420, 0, 420, 0],
    [
      [0, "#27131991"],
      [0.31, "#461d095c"],
      [0.49, "#ffedd506"],
      [0.7, "#ffc47120"],
      [0.95, "#36120670"],
    ],
  );
  g.fillRect(-1800, -1800, 3600, 3600);
  g.restore();
  if (hasCopy) {
    const tx = wide ? 211 : 360,
      ty = h * (wide ? 0.44 : 0.796);
    gradient(
      g,
      wide ? [0, 0, 429, 0] : [0, h * 0.64, 0, h],
      wide
        ? [
            [0, "#190907db"],
            [0.6, "#28120690"],
            [1, "#11050000"],
          ]
        : [
            [0, "#12040000"],
            [1, "#170700ed"],
          ],
    );
    g.fillRect(0, 0, 720, h);
    caption(
      g,
      heading,
      tx,
      ty + 6 * (1 - e),
      wide ? 93 : 108,
      600,
      1,
      wide ? 291 : 580,
      smooth(u * 4),
    );
    caption(
      g,
      tag,
      tx,
      ty + (heading ? (wide ? 76 : 99) : 0),
      wide ? 18 : 32,
      550,
      2,
      wide ? 286 : 590,
      smooth(u * 3),
    );
  } else if (!last && labels.hook && detail) {
    caption(
      g,
      labels.hook,
      360,
      h * 0.88,
      wide ? 27 : 40,
      600,
      0,
      600,
      smooth(u * 5) * smooth((1 - u) * 5),
    );
  }
  g.restore();
}
