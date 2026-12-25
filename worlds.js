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
