import { glow } from "./worlds.js";
const $ = (id) => document.getElementById(id);
const titles = [
  "موج بنفش|Violet tide",
  "ابریشم آبی|Blue silk",
  "شفق قطبی|Aurora",
  "روبان آتش|Fire ribbon",
  "غروب کویر|Desert sunset",
  "دریای مرجان|Coral sea",
  "کوهستان|Alpine dusk",
  "خورشید سرخ|Red sun",
  "طاق طلایی|Golden arch",
  "تالار یخی|Ice hall",
  "سفال|Terracotta",
  "مرمر سبز|Jade",
  "مدار|Orbit",
  "تونل|Tunnel",
  "کسوف|Eclipse",
  "حلقه‌های مسی|Copper rings",
  "سحابی|Nebula",
  "کهکشان|Galaxy",
  "غبار طلا|Gold dust",
  "عمق دریا|Deep ocean",
  "لیزر|Laser",
  "نور پنجره|Window light",
  "منشور|Prism",
  "نور صحنه|Stage lights",
];
const tones = [
  268, 220, 165, 14, 24, 344, 205, 5, 39, 200, 18, 158, 248, 184, 313, 28, 276,
  215, 37, 190, 340, 43, 223, 174,
];
const { sin, cos, PI } = Math;
function plate(i, width) {
  const c = document.createElement("canvas");
  c.width = width;
  c.height = (width * 9) / 16;
  const g = c.getContext("2d");
  g.scale(width / 960, width / 960);
  const m = i % 4,
    H = tones[i],
    group = i >> 2;
  const col = (l, a = 1, d = 0) =>
    "hsla(" + (H + d) + ",81%," + l + "%," + a + ")";
  function wash(x, y, w, h, stops, horizontal = false) {
    const gr = g.createLinearGradient(
      x,
      y,
      x + (horizontal ? w : 0),
      y + (horizontal ? 0 : h),
    );
    stops.forEach((v, j) => gr.addColorStop(j / (stops.length - 1), v));
    g.fillStyle = gr;
    g.fillRect(x, y, w, h);
  }
  wash(0, 0, 960, 540, [col(4), col(17), col(3)]);
  glow(g, 550, 238, 560, 334, col(49, 0.65, 19));
  if (group === 0) {
    for (let layer = 0; layer < 3; layer++) {
      g.globalCompositeOperation = "lighter";
      for (let n = 0; n < 75; n++) {
        g.beginPath();
        for (let x = 0; x <= 970; x += 6) {
          const y =
            275 +
            100 * sin(x / (174 - 17 * m) + layer * 2 + m + n * 0.009) +
            n * 0.7 +
            26 * cos(x * 0.011 + n * 0.025 + layer);
          g.lineTo(x, y);
        }
        g.strokeStyle = col(56, n === 0 ? 0.8 : 0.037, layer * 38);
        g.lineWidth = n === 0 ? 2 : 1;
        g.stroke();
      }
    }
    g.globalCompositeOperation = "source-over";
  } else if (group === 1) {
    wash(0, 0, 960, 400, [col(9, 1, -62), col(55, 1, -30), col(78, 1, 16)]);
    const x = [625, 340, 580, 415][m],
      y = 244 - m * 10;
    glow(g, x, y, 277, 277, "#ffb474");
    g.fillStyle = "#ffe2a6";
    g.beginPath();
    g.arc(x, y, 68 + m * 16, 0, 7);
    g.fill();
    for (let n = 0; n < 6; n++) {
      g.beginPath();
      g.moveTo(0, 540);
      for (let j = 0; j <= 962; j += 2)
        g.lineTo(
          j,
          288 +
            32 * n +
            (m === 1 ? 1 : 1 + m * 0.37) *
              (44 * sin(j * 0.009 + n * 2) +
                11 * cos(j * 0.018 + n) +
                3 * sin(j * 0.062)),
        );
      g.lineTo(962, 540);
      g.fillStyle = col(36 - n * 6, 0.86, -22);
      g.fill();
    }
    if (m === 1)
      for (let n = 0; n < 220; n++) {
        g.fillStyle = col(86, 0.55, 46);
        g.fillRect(x + sin(n * 33) * n * 0.58, 291 + n, 15 + cos(n) * 14, 1);
      }
  } else if (group === 2) {
    for (let n = 0; n < 6; n++) {
      const w = 840 - n * 118,
        y = -130 + n * 45;
      g.beginPath();
      g.roundRect(480 - w / 2, y, w, 800, m === 1 ? 6 : m === 2 ? 65 : w / 2);
      g.save();
      g.clip();
      wash(480 - w / 2, y, w, 810, [col(9), col(43), col(68), col(22)], true);
      g.restore();
    }
    wash(0, 411, 960, 129, [col(62), col(27), col(7)]);
    glow(g, 460, 440, 355, 36, col(85, 0.8));
  } else if (group === 3) {
    for (let n = 0; n < [5, 18, 2, 9][m]; n++) {
      g.beginPath();
      g.ellipse(
        510 + (m === 1 ? 10 * n : 0),
        252,
        105 + n * 28,
        130 + n * 24,
        m * 0.43 + n * 0.09,
        0,
        7,
      );
      g.strokeStyle = col(77, 0.93, n * 3);
      g.lineWidth = m === 2 ? 8 : 2;
      g.shadowBlur = width / 42;
      g.shadowColor = col(57);
      g.stroke();
      if (m === 2) {
        g.fillStyle = "#080514";
        g.fill();
      }
    }
  } else if (group === 4) {
    for (let j = 0; j < 1750; j++) {
      const r = 510 * Math.sqrt(j / 1750),
        a = j * 2.39996,
        x = 480 + r * cos(a + r * 0.011),
        y = 270 + (m === 1 ? 0.44 : 1) * r * sin(a + r * 0.011) + x * 0.19 - 90;
      if (j % 38 === 0) glow(g, x, y, 31, 31, col(71, 0.17, 30));
      g.beginPath();
      g.arc(x, y, 0.35 + (j % 17 === 0 ? 2 : m * 0.18), 0, 7);
      g.fillStyle = col(78, 0.48 + 0.4 * sin(j), j % 42);
      g.fill();
    }
  } else {
    for (let j = 0; j < [12, 5, 8, 3][m]; j++) {
      g.save();
      g.translate(m === 3 ? 480 : 40 + j * 165, 0);
      g.rotate(m === 3 ? j * 0.46 - 0.46 : 0.43 + m * 0.13);
      const w = [12, 135, 90, 248][m];
      wash(
        -w / 2,
        -700,
        w,
        1600,
        ["#0000", col(88, 0.62, j * 11), "#0000"],
        true,
      );
      g.restore();
    }
  }
  wash(0, 374, 960, 166, ["#04030800", "#06041654", "#040308d4"]);
  return c;
}
let cached,
  previous = -1;
export function backdrop(g, h, i, t) {
  if (previous !== i) {
    cached = plate(i, 1600);
    previous = i;
  }
  const w = Math.max(720, (h * 16) / 9) * (1.07 + 0.06 * t);
  g.drawImage(
    cached,
    (720 - w) * (0.46 + 0.09 * t),
    (h - (w * 9) / 16) / 2,
    w,
    (w * 9) / 16,
  );
}
export function locations(api) {
  const host = $("places");
  function open() {
    host.replaceChildren();
    titles.forEach((t, i) => {
      const b = document.createElement("button"),
        label = document.createElement("span");
      label.textContent = api.say(...t.split("|"));
      b.append(plate(i, 256), label);
      b.classList.toggle("picked", +$("place").value === i);
      b.onclick = () => {
        $("styleId").selectedIndex = 8;
        $("place").value = i;
        $("placeLabel").textContent = label.textContent;
        $("locations").close();
        api.ui.refresh();
        api.jump(0.13);
      };
      host.append(b);
    });
    $("locations").showModal();
  }
  $("choosePlace").onclick = $("morePlaces").onclick = open;
  $("useDefault").onclick = () => {
    $("place").value = -1;
    $("placeLabel").textContent = "";
    $("locations").close();
    api.ui.refresh();
  };
  $("closePlaces").onclick = () => $("locations").close();
}
