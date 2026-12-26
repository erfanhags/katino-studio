import { refreshLetters } from "./lettering.js";
import {
  createElement,
  Lock,
  Clapperboard,
  Download,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Monitor,
  Frame,
  Music,
  Plus,
  Settings2,
  ImagePlus,
  Globe,
  CircleHelp,
  Pencil,
  Box,
  Images,
  Type,
  Orbit,
  RotateCcw,
  WandSparkles,
  Sparkles,
  Check,
  Pipette,
  Volume2,
  VolumeX,
  Undo2,
  Redo2,
  SkipBack,
  Play,
  Pause,
  SkipForward,
  Maximize,
  Minimize,
  X,
  User,
  AudioLines,
} from "lucide";
import { environment, themes, hue, glow } from "./worlds.js";
const icons = {
  lock: Lock,
  playSquare: Clapperboard,
  download: Download,
  "chevron-down": ChevronDown,
  "chevron-left": ChevronLeft,
  "chevron-right": ChevronRight,
  monitor: Monitor,
  frame: Frame,
  music: Music,
  plus: Plus,
  settings: Settings2,
  "image-plus": ImagePlus,
  globe: Globe,
  "circle-help": CircleHelp,
  pencil: Pencil,
  box: Box,
  images: Images,
  type: Type,
  orbit: Orbit,
  "rotate-ccw": RotateCcw,
  wand: WandSparkles,
  sparkles: Sparkles,
  check: Check,
  pipette: Pipette,
  volume: Volume2,
  muted: VolumeX,
  undo: Undo2,
  redo: Redo2,
  "skip-back": SkipBack,
  play: Play,
  pause: Pause,
  "skip-forward": SkipForward,
  expand: Maximize,
  shrink: Minimize,
  x: X,
  user: User,
  audio: AudioLines,
};
export function icon(name) {
  return createElement(icons[name], { class: "lucide-" + name });
}
const $ = (id) => document.getElementById(id);
const all = (q) => [...document.querySelectorAll(q)];
const clamp = (v, a, b) => Math.max(a, Math.min(v, b));
function lamp(az, power, hex) {
  const c = $("ball"),
    g = c.getContext("2d");
  c.setAttribute("aria-valuenow", az);
  const a = (-az * Math.PI) / 180,
    h = hue(hex);
  g.clearRect(0, 0, c.width, c.height);
  g.save();
  g.translate(160, 148);
  const path = (rx, ry, col, lw = 2, from = 0, to = 2 * Math.PI) => {
    g.strokeStyle = col;
    g.lineWidth = lw;
    g.beginPath();
    g.ellipse(0, 0, rx, ry, 0, from, to);
    g.stroke();
  };
  path(131, 131, "#454153", 1.8);
  for (let i = 0; i < 60; i++) {
    g.rotate(Math.PI / 30);
    g.fillStyle = i % 5 ? "#4c485c" : "#8c86a3";
    g.fillRect(0, -130, 2, i % 5 ? 5 : 10);
  }
  const shade = g.createRadialGradient(
    64 * Math.cos(a),
    64 * Math.sin(a),
    1,
    0,
    0,
    98,
  );
  for (const [x, col] of [
    [0, "#fff"],
    [0.11, "hsl(" + h + ",100%,88%)"],
    [0.38, hex],
    [0.72, "hsl(" + h + ",80%,23%)"],
    [0.94, "#0c0916"],
    [1, "#291c40"],
  ])
    shade.addColorStop(x, col);
  g.beginPath();
  g.arc(0, 0, 98, 0, Math.PI * 2);
  g.globalAlpha = 0.38 + 0.0062 * power;
  g.fillStyle = shade;
  g.fill();
  g.globalAlpha = 1;
  g.rotate(-0.3);
  path(149, 43, "#e3dbff66", 1.65, -0.74, Math.PI + 0.74);
  g.rotate(0.3);
  g.translate(Math.cos(a) * 131, Math.sin(a) * 131);
  glow(g, 0, 0, 28, 28, hex);
  g.beginPath();
  g.arc(0, 0, 11, 0, Math.PI * 2);
  g.fillStyle = "white";
  g.fill();
  g.restore();
}
const presetColors = [...themes, "#27dfb5", "#f5eede"];
const legacyColors = ["#ed9952", "#deb79d", "#4ac7ff", "#ed93ff"];
function oldTile(i) {
  const c = document.createElement("canvas");
  c.width = 300;
  c.height = 176;
  const g = c.getContext("2d"),
    h = legacyColors[i];
  g.fillStyle = "#100d13";
  g.fillRect(0, 0, 300, 176);
  glow(g, 154, 90, 192, 146, h);
  g.save();
  if (i === 0) {
    g.fillStyle = "#170d09";
    g.beginPath();
    g.ellipse(150, 139, 92, 16, 0, 0, Math.PI * 2);
    g.fill();
    g.fillRect(58, 139, 184, 30);
  } else if (i === 1) {
    for (let j = 0; j < 20; j++)
      glow(g, j * 16, 80 + Math.sin(j * 0.5) * 36, 80, 54, "#ffffff3d");
  } else if (i === 2) {
    for (let j = 1; j <= 16; j++) {
      g.beginPath();
      g.ellipse(150, 90, 16 * j, j * 4, 0, 0, Math.PI * 2);
      g.strokeStyle = "#e7ffff80";
      g.stroke();
    }
  } else {
    for (let j = 0; j < 200; j++) {
      g.fillStyle = "#fff9";
      g.beginPath();
      g.arc((j * 101) % 300, 88 + 80 * Math.sin(j), j % 4, 0, Math.PI * 2);
      g.fill();
    }
  }
  g.restore();
  return c;
}
export function setupUI(api) {
  const { say, getTime, getCuts, paint, jump, invalidate } = api;
  let page = 1,
    selected = "scene",
    timer,
    stored = [],
    pointer = -1;
  const mod = $("modal"),
    style = $("styleId");
  all("[data-icon]").forEach((n) => n.replaceWith(icon(n.dataset.icon)));
  all("[data-hint]").forEach((n) => (n.dataset.tip = n.title));
  $("ratio").before(
    Object.assign(document.createElement("span"), { id: "ratioText" }),
  );
  $("modelStatus").hidden = true;
  function dialog(which, label) {
    for (const n of [...mod.children].slice(1)) n.hidden = n.id !== which;
    $("modalTitle").textContent = label;
    mod.showModal();
  }
  $("close").onclick = () => mod.close();
  mod.onclick = (e) => {
    if (
      (e.target === mod && e.clientX < mod.getBoundingClientRect().left) ||
      (e.target === mod && e.clientX > mod.getBoundingClientRect().right)
    )
      mod.close();
  };
  mod.onclose = () => {
    const video = $("result");
    if (video.hasAttribute("src")) {
      video.pause();
      video.removeAttribute("src");
      video.load();
      if ($("save").href) URL.revokeObjectURL($("save").href);
      $("save").removeAttribute("href");
    }
  };
  $("help").onclick = () =>
    dialog("helpPage", say("راهنمای استودیو", "Studio guide"));
  $("account").onclick = () =>
    dialog("accountPage", say("حساب و اشتراک", "Membership"));
  $("rename").onclick = () => {
    dialog("renamePage", say("نام پروژه", "Project name"));
    $("newName").value = $("projectName").textContent;
    $("newName").select();
  };
  $("renamePage").onsubmit = (e) => {
    e.preventDefault();
    if (!$("newName").value.trim()) return;
    $("projectName").textContent = $("newName").value.trim();
    $("projectName").removeAttribute("data-en");
    mod.close();
  };
  function panel(id) {
    selected = id;
    all("[data-panel]").forEach((n) => {
      const on = n.dataset.panel === id;
      n.classList.toggle("on", on);
      n.setAttribute("aria-pressed", on);
      $(n.dataset.panel).hidden = !on;
    });
    document.querySelector("aside").scrollTop = 0;
    if (innerWidth <= 800 && innerHeight > 700)
      window.scrollTo(
        0,
        Math.min(window.scrollY, document.querySelector("header").offsetHeight),
      );
  }
  all("[data-panel]").forEach(
    (n) => (n.onclick = () => panel(n.dataset.panel)),
  );
  $("mode").onclick = () => {
    panel("settings");
    $("preview").focus({ preventScroll: true });
  };
  const snapshots = [
    "arabic",
    "latin",
    "ink",
    "finish",
    "letterSize",
    "styleId",
    "spin",
    "size",
    "az",
    "power",
    "lit",
    "dust",
    "warm",
    "showText",
    "customColor",
    "ratio",
    "duration",
    "brand",
    "line",
    "hook",
    "cta",
    "travel",
    "quality",
  ];
  const snap = () =>
    snapshots.map((id) =>
      $(id).type === "checkbox" ? $(id).checked : $(id).value,
    );
  function history() {
    const data = snap();
    if (JSON.stringify(data) === JSON.stringify(stored[pointer])) return;
    stored.splice(pointer + 1);
    stored.push(data);
    if (stored.length > 50) stored.shift();
    pointer = stored.length - 1;
    buttons();
  }
  function buttons() {
    $("undo").disabled = pointer < 1;
    $("redo").disabled = pointer >= stored.length - 1;
  }
  function move(step) {
    if (!stored[pointer + step]) return;
    const values = stored[(pointer += step)];
    snapshots.forEach((id, i) => {
      $(id)[$(id).type === "checkbox" ? "checked" : "value"] = values[i];
    });
    page = +(style.selectedIndex >= 4);
    api.restartSound();
    refresh();
  }
  $("undo").onclick = () => move(-1);
  $("redo").onclick = () => move(1);
  function newMedia(name) {
    $("projectName").textContent = name.replace(/\.(jpe?g|webp|png)$/i, "");
    $("projectName").removeAttribute("data-en");
    stored = [];
    pointer = -1;
    queueMicrotask(history);
  }
  function pick(i) {
    $("place").value = -1;
    $("placeLabel").textContent = "";
    style.selectedIndex = i;
    $("customColor").value =
      i === 8 ? api.color() : i < 4 ? legacyColors[i] : themes[i - 4];
    if (i < 4) {
      $("travel").selectedIndex = 0;
      jump(0.62);
    } else jump(0.16);
    history();
    refresh();
  }
  function tiles() {
    const container = $("looks");
    container.replaceChildren();
    for (let n = 0; n < 4; n++) {
      const i = page * 4 + n,
        btn = document.createElement("button");
      btn.className = "tile";
      const label = document.createElement("span");
      label.textContent = style.options[i].textContent;
      btn.append(
        page ? environment(n, themes[n], 320, true) : oldTile(n),
        label,
        icon("check"),
      );
      btn.classList.toggle("on", style.selectedIndex === i);
      btn.setAttribute("aria-pressed", i === style.selectedIndex);
      btn.onclick = () => pick(i);
      btn.onpointermove = (e) => {
        if (
          e.pointerType === "touch" ||
          matchMedia("(prefers-reduced-motion: reduce)").matches
        )
          return;
        const b = btn.getBoundingClientRect();
        btn.style.setProperty(
          "--rx",
          (0.5 - (e.clientY - b.top) / b.height) * 14 + "deg",
        );
        btn.style.setProperty(
          "--ry",
          ((e.clientX - b.left) / b.width - 0.5) * 16 + "deg",
        );
      };
      btn.onpointerleave = () => btn.removeAttribute("style");
      container.append(btn);
    }
  }
  $("prevSet").onclick = $("nextSet").onclick = () => {
    page = 1 - page;
    tiles();
  };
  const swatches = [
    themes[0],
    themes[2],
    presetColors[4],
    themes[1],
    themes[3],
    presetColors[5],
  ];
  swatches.forEach((hex) => {
    const btn = document.createElement("button");
    btn.style.setProperty("--swatch", hex);
    btn.title = hex;
    btn.onclick = () => {
      $("customColor").value = hex;
      update();
      history();
      timeline();
    };
    $("colors").append(btn);
  });
  $("smartScene").onclick = () => pick(8);
  $("resetScene").onclick = () => {
    page = 1;
    $("lit").checked = $("dust").checked = $("warm").checked = true;
    $("az").value = 45;
    $("power").value = 75;
    pick(8);
  };
  function update() {
    refreshLetters();
    const color = $("customColor").value;
    all("#colors button").forEach((el, i) =>
      el.classList.toggle("on", swatches[i] === color),
    );
    document
      .querySelector(".picker")
      .classList.toggle("on", !swatches.includes(color));
    $("turn").value = $("spin").value;
    $("dialValue").textContent = $("spin").value + "°";
    $("smartScene").classList.toggle("accent", style.selectedIndex === 8);
    $("grade").hidden = style.selectedIndex !== 0 || !api.single();
    $("travel").disabled = style.selectedIndex < 4 && api.single();
    $("lightbox").classList.toggle("off", !$("lit").checked);
    for (const id of ["az", "power", "spin", "size"]) {
      const el = $(id);
      el.style.setProperty(
        "--progress",
        ((+el.value - el.min) / (el.max - el.min)) * 100 + "%",
      );
      $(id + "Out").textContent =
        el.value + (["az", "spin"].includes(id) ? "°" : "%");
    }
    lamp(+$("az").value, +$("power").value, color);
    $("ratioText").textContent = $("ratio").selectedOptions[0].textContent;
    $("screen").style.setProperty("--format", 720 + "/" + $("ratio").value);
    $("screen").style.setProperty("--ar", 720 / +$("ratio").value);
    $("previewName").textContent = $("preview").selectedOptions[0].textContent;
    $("length").textContent = "00:" + $("duration").value.padStart(2, "0");
    invalidate();
  }
  function drag(el, fn) {
    let id,
      initial = 0,
      base;
    function set(e) {
      if (id !== e.pointerId || e.buttons === 0) return;
      fn(e, initial, base);
      update();
    }
    el.onpointerdown = (e) => {
      if (e.button !== 0) return;
      id = e.pointerId;
      el.setPointerCapture(id);
      initial = e.clientX;
      base = +$("spin").value;
      set(e);
    };
    el.onpointermove = set;
    el.onlostpointercapture = () => {
      id = null;
      history();
      timeline();
    };
  }
  drag($("screen"), (e, x, v) => {
    const a = (e.clientX - x) / $("screen").getBoundingClientRect().width;
    $("spin").value = clamp(v + a * 72, -24, 24);
  });
  drag($("ball"), (e) => {
    const r = $("ball").getBoundingClientRect();
    $("az").value = Math.round(
      (Math.atan2(
        r.top + r.height / 2 - e.clientY,
        e.clientX - r.left - r.width / 2,
      ) *
        180) /
        Math.PI,
    );
  });
  $("turn").ondblclick = () => {
    $("spin").value = 0;
    update();
    timeline();
    history();
  };
  $("ball").onkeydown = (e) => {
    if (e.key.startsWith("Arrow")) {
      e.preventDefault();
      $("az").value =
        +$("az").value + (["ArrowRight", "ArrowUp"].includes(e.key) ? 5 : -5);
      history();
      update();
      timeline();
    }
  };
  const position = (t) => {
    const pos = t * +$("duration").value;
    $("time").textContent =
      "00:" +
      Math.floor(pos).toString().padStart(2, "0") +
      "." +
      Math.floor((pos % 1) * 10);
    $("head").style.left = t * 100 + "%";
    const cuts = getCuts();
    Array.from($("strip").children).forEach((c, i) =>
      c.classList.toggle(
        "current",
        t >= cuts[i] && (t < cuts[i + 1] || (t === 1 && i === cuts.length - 2)),
      ),
    );
  };
  function timeline() {
    clearTimeout(timer);
    timer = setTimeout(() => {
      const cuts = getCuts(),
        h = +$("ratio").value,
        strip = $("strip"),
        width = strip.clientWidth;
      if (!width) return;
      strip.replaceChildren();
      const duration = +$("duration").value;
      const ticks = $("ticks");
      ticks.replaceChildren();
      ticks.style.setProperty("--tick", 100 / (duration * 5) + "%");
      for (let j = 0; j <= duration; j++) {
        if (j > 0 && j < duration && width / duration < 38 && j % 2) continue;
        const n = document.createElement("span");
        n.textContent = "00:" + ("0" + j).slice(-2);
        n.style.left = (j / duration) * 100 + "%";
        ticks.append(n);
      }
      const shot = document.createElement("canvas");
      shot.width = 192;
      shot.height = Math.round((h * 192) / 720);
      const g = shot.getContext("2d");
      for (let i = 0; i < cuts.length - 1; i++) {
        const c = document.createElement("canvas"),
          len = cuts[i + 1] - cuts[i];
        c.width = Math.round(width * len * 2);
        c.height = strip.clientHeight * 2;
        c.style.flexGrow = len;
        strip.append(c);
        const ctx = c.getContext("2d"),
          count = Math.max(1, Math.round((c.width / c.height) * 0.74));
        for (let j = 0; j < count; j++) {
          g.setTransform(shot.width / 720, 0, 0, shot.height / h, 0, 0);
          paint(g, h, cuts[i] + (len * (j + 0.5)) / count, true);
          const w = c.width / count,
            k = Math.max(w / shot.width, c.height / shot.height);
          ctx.save();
          ctx.beginPath();
          ctx.rect(Math.floor(w * j), 0, Math.ceil(w) + 1, c.height);
          ctx.clip();
          ctx.drawImage(
            shot,
            w * (j + 0.5) - shot.width * k * 0.5,
            (c.height - shot.height * k) * 0.5,
            shot.width * k,
            shot.height * k,
          );
          ctx.restore();
        }
      }
      position(getTime());
    }, 105);
  }
  function refresh() {
    document
      .querySelectorAll("[data-hint]")
      .forEach((n) => (n.title = say(n.dataset.tip, n.dataset.hint)));
    tiles();
    update();
    timeline();
    buttons();
  }
  $("styleId").onchange = () => {
    page = +(style.selectedIndex >= 4);
    pick(style.selectedIndex);
  };
  document.addEventListener("input", (e) => {
    if (e.target.closest("#start")) return;
    if (e.target.id === "turn") $("spin").value = e.target.value;
    if (e.target.id === "seek" || e.target.type === "file") return;
    if (e.target.id === "duration") {
      api.restartSound();
      api.redrawWave();
    }
    if (["brand", "line", "hook", "cta"].includes(e.target.id)) {
      const shots =
        style.selectedIndex === 0
          ? { brand: 0.87, line: 0.88, cta: 0.9, hook: 0.11 }
          : style.selectedIndex < 4
            ? { brand: 0.92, line: 0.67, cta: 0.92, hook: 0.11 }
            : { brand: 0.16, line: 0.16, hook: 0.61, cta: 0.87 };
      const cuts = getCuts();
      const i =
        e.target.id === "cta"
          ? cuts.length - 2
          : e.target.id === "hook"
            ? 1
            : 0;
      jump(
        style.selectedIndex < 4 && api.single()
          ? shots[e.target.id]
          : (cuts[i] + cuts[i + 1]) / 2,
      );
    }
    update();
    timeline();
  });
  document.addEventListener("change", (e) => {
    if (snapshots.includes(e.target.id) || e.target.id === "turn") history();
  });
  $("back").onclick = () =>
    jump(
      getCuts()
        .filter((x) => x < getTime() - 0.012)
        .pop() || 0,
    );
  $("forward").onclick = () =>
    jump(getCuts().find((x) => x > getTime() + 0.012 && x < 1) || 0);
  $("sound").onclick = () => {
    $("sound").replaceChildren(icon(api.mute() ? "muted" : "volume"));
  };
  $("audioLane").onclick = () => {
    panel("audio");
    if ($("wave").hidden) $("music").click();
  };
  function music(track, name) {
    const wave = $("wave");
    wave.hidden = !track;
    wave.nextElementSibling.hidden = !!track;
    $("trackName").textContent = name || "";
    $("mute").disabled = !track;
    if (!track) return;
    const g = wave.getContext("2d"),
      data = track.getChannelData(0);
    g.clearRect(0, 0, 1400, 64);
    g.fillStyle = "#b295ff";
    for (let i = 0; i < 1400; i += 4) {
      const j = Math.round(
        (i / 1400) * track.sampleRate * +$("duration").value,
      );
      let peak = 0;
      for (let k = 0; k < 200; k++)
        peak = Math.max(peak, Math.abs(data[(j + k) % data.length]));
      g.fillRect(i, 31 - peak * 30, 2, 2 + peak * 60);
    }
  }
  all(".drop").forEach(
    (n) =>
      (n.onkeydown = (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          n.querySelector("input").click();
        }
      }),
  );
  $("full").onclick = async () => {
    if (document.fullscreenElement) {
      await document.exitFullscreen();
      return;
    }
    if (!$("desk").classList.contains("big") && $("desk").requestFullscreen) {
      try {
        await $("desk").requestFullscreen();
        return;
      } catch {}
    }
    $("desk").classList.toggle("big");
    $("full").replaceChildren(
      icon($("desk").classList.contains("big") ? "shrink" : "expand"),
    );
  };
  document.onfullscreenchange = () =>
    $("full").replaceChildren(
      icon(document.fullscreenElement ? "shrink" : "expand"),
    );
  document.addEventListener("keydown", (e) => {
    if (
      mod.open ||
      $("letters").open ||
      $("locations").open ||
      document.querySelector("main").hidden ||
      document.querySelector("main").inert ||
      /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)
    )
      return;
    if (e.key === "Escape") {
      $("desk").classList.remove("big");
      $("full").replaceChildren(icon("expand"));
    }
    if (e.code === "Space" && !document.querySelector("main").hidden) {
      e.preventDefault();
      $("play").click();
    }
    if (e.key === "z" && (e.ctrlKey || e.metaKey)) {
      e.preventDefault();
      move(e.shiftKey ? 1 : -1);
    }
  });
  new ResizeObserver(timeline).observe($("strip"));
  panel(selected);
  history();
  return { refresh, position, timeline, dialog, newMedia, music, history };
}
