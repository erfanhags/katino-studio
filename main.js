import "./accounts.js";
import { atelier } from "./atelier.js";
import { exportFilm } from "./encoder.js";
import { removeBackground, generate } from "./ai.js";
import { Capacitor } from "@capacitor/core";
import { Filesystem, Directory } from "@capacitor/filesystem";
import { Share } from "@capacitor/share";
if (!Capacitor.isNativePlatform() && "serviceWorker" in navigator)
  navigator.serviceWorker.register("./sw.js");
import { stage } from "./stage.js";

const $ = (id) => document.getElementById(id),
  c = $("screen"),
  g = c.getContext("2d"),
  seek = $("seek"),
  play = $("play"),
  save = $("save");
let en = false,
  img = null,
  t = 0.74,
  playing = true,
  busy = false,
  last = performance.now(),
  rec,
  stream;
const say = (fa, eng) => (en ? eng : fa),
  seconds = () => +$("duration").value;
function info() {
  $("status").textContent = say(
    "عکس روی دستگاه شما می‌ماند. چهار سبک را جداگانه خروجی بگیر.",
    "Photos stay on your device. Export each style separately.",
  );
}
info();
document
  .querySelectorAll("[data-en]")
  .forEach((x) => (x.dataset.fa = x.textContent));
$("lang").onclick = () => {
  en = !en;
  document.documentElement.dir = en ? "ltr" : "rtl";
  document.documentElement.lang = en ? "en" : "fa";
  document.querySelectorAll("[data-en]").forEach((x) => {
    if (x.id != "filename" || !img)
      x.textContent = en ? x.dataset.en : x.dataset.fa;
  });
  $("lang").textContent = en ? "فارسی" : "English";
  for (let [id, a, b] of [
    ["hook", "ردی از یاس", "A trace of jasmine"],
    ["line", "ادو پرفیوم", "Eau de parfum"],
    ["cta", "کشف رایحه", "Shop now"],
  ])
    if ($(id).value === (en ? a : b)) $(id).value = en ? b : a;
  info();
  save.hidden = true;
};
$("file").onchange = async (e) => {
  const f = e.target.files[0];
  if (!f) return;
  const url = URL.createObjectURL(f),
    pic = new Image();
  try {
    pic.src = url;
    await pic.decode();
    original = img = pic;
    isolated = f.type === "image/png";
    $("brand").value = "";
    $("hook").value = "";
    $("line").value = "";
    $("cta").value = "";
    $("filename").textContent = f.name;
    t = 0.72;
    dirty = true;
    info();
  } catch {
    $("status").textContent = say("تصویر باز نشد", "Invalid image");
  } finally {
    URL.revokeObjectURL(url);
  }
};
const clamp = (x) => Math.min(1, Math.max(0, x)),
  ease = (x) => 1 - (1 - clamp(x)) ** 3;
function title(s, y, size, color, width) {
  g.direction = /[\u0600-\u06ff]/.test(s) ? "rtl" : "ltr";
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.font = "bold " + size + "px Arial, sans-serif";
  if (g.measureText(s).width > width)
    g.font =
      "bold " +
      (size * width) / g.measureText(s).width +
      "px Arial, sans-serif";
  g.fillStyle = color;
  g.fillText(s, 360, y);
}
function draw() {
  const h = +$("ratio").value;
  const scale = busy ? +$("quality").value : +$("preview").value;
  const w = Math.round(360 * scale) * 2,
    v = Math.round((w * h) / 1440) * 2;
  if (c.width !== w || c.height !== v) {
    c.width = w;
    c.height = v;
  }
  g.setTransform(w / 720, 0, 0, v / h, 0, 0);
  paint(h);
  seek.value = t * 1000;
  $("time").value = (t * seconds()).toFixed(1) + "/" + seconds();
}
function run(v) {
  playing = v;
  last = performance.now();
  dirty = true;
  play.textContent = v ? "Ⅱ" : "▶";
}
play.onclick = () => run(!playing);
seek.oninput = () => {
  run(false);
  t = seek.value / 1000;
};
let encoding = false,
  dirty = true;
if (navigator.hardwareConcurrency <= 4 || navigator.deviceMemory <= 4)
  $("preview").selectedIndex = 1;
document.addEventListener("visibilitychange", () => {
  if (!busy) last = performance.now();
});
document.addEventListener("input", () => (dirty = true));
document.addEventListener("click", () => (dirty = true));
function loop(now) {
  if (
    encoding ||
    (!busy &&
      (document.hidden ||
        now - last < ($("preview").selectedIndex === 1 ? 64 : 39) ||
        (!playing && !dirty)))
  ) {
    requestAnimationFrame(loop);
    return;
  }
  dirty = false;
  if (playing) {
    t += Math.max(0, now - last) / (seconds() * 1000);
    if (t >= 1) {
      if (busy) {
        t = 1;
        run(false);
        if (rec.state === "recording") rec.stop();
      } else t %= 1;
    }
  }
  last = now;
  draw();
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
function lock(v) {
  busy = v;
  for (let id of ["formBox", "play", "seek", "lang"]) $(id).disabled = v;
}
function publish(blob, ext) {
  if (save.href) URL.revokeObjectURL(save.href);
  save.href = URL.createObjectURL(blob);
  save.download = "Katino-" + $("styleId").selectedIndex + "." + ext;
  save.textContent = say("دانلود دوباره", "Download again") + " · " + ext;
  save.hidden = false;
  info();
  if (Capacitor.isNativePlatform()) {
    save.onclick = async (e) => {
      e.preventDefault();
      try {
        const reader = new FileReader();

        const data = await new Promise((ok, no) => {
          reader.onload = () => ok(reader.result.split(",")[1]);
          reader.onerror = no;
          reader.readAsDataURL(blob);
        });
        const { uri } = await Filesystem.writeFile({
          path: save.download,
          data,
          directory: Directory.Cache,
        });
        await Share.share({ files: [uri] });
      } catch {
        note(say("اشتراک‌گذاری انجام نشد", "Sharing cancelled or unavailable"));
      }
    };
    save.textContent = say("ذخیره یا اشتراک", "Save or share");
  }
  save.click();
}
$("render").onclick = async () => {
  if (
    window.VideoEncoder &&
    window.VideoFrame &&
    (!track || window.AudioEncoder)
  ) {
    save.hidden = true;
    lock(true);
    run(false);
    encoding = true;
    t = 0;
    draw();
    try {
      const result = await exportFilm(c, seconds(), track, (p) => {
        t = p;
        draw();
        $("render").textContent =
          say("رندر ", "Rendering ") + Math.round(p * 100) + "%";
      });
      publish(result, result.type.split("/")[1]);
      return;
    } catch (e) {
      console.warn("Using MediaRecorder", e);
    } finally {
      encoding = false;
      lock(false);
      dirty = true;
      $("render").textContent = en
        ? $("render").dataset.en
        : $("render").dataset.fa;
    }
  }

  save.hidden = true;
  const fail = () => {
    source?.stop();
    stream?.getTracks().forEach((x) => x.stop());
    lock(false);
    $("status").textContent = say(
      "ضبط انجام نشد. کروم دسکتاپ را امتحان کنید.",
      "Recording failed. Try desktop Chrome.",
    );
  };
  try {
    if (track) await ctx.resume();
    const mimeType = (
      track
        ? [
            "video/mp4;codecs=avc1.42001f,mp4a.40.2",
            "video/webm;codecs=vp8,opus",
          ]
        : [
            "video/mp4;codecs=avc1.42001f",
            "video/webm;codecs=vp8",
            "video/webm",
          ]
    ).find((x) => MediaRecorder.isTypeSupported(x));
    if (!mimeType) return fail();
    const chunks = [],
      ext = mimeType.includes("mp4") ? "mp4" : "webm";
    lock(true);
    run(false);
    t = 0;
    draw();
    stream = c.captureStream(30);
    attachAudio(stream);
    rec = new MediaRecorder(stream, { mimeType, videoBitsPerSecond: 8500000 });
    rec.ondataavailable = (e) => {
      if (e.data.size) chunks.push(e.data);
    };
    rec.onerror = () => {
      rec.onstop = null;
      fail();
    };
    rec.onstop = () => {
      if (!chunks.length) return fail();
      source?.stop();
      stream.getTracks().forEach((x) => x.stop());
      lock(false);
      publish(new Blob(chunks, { type: mimeType }), ext);
    };
    rec.start();
    if (track) source.start();
    last = performance.now();
    run(true);
    $("status").textContent = say(
      "در حال ضبط، همین تب را باز نگه دارید…",
      "Recording, keep this tab active…",
    );
  } catch {
    fail();
  }
};

let original = new Image(),
  isolated = true,
  ctx,
  track,
  source,
  peaks = [];
original.src = "demo.jpg";
img = new Image();
img.src = "demo.png";
const note = (s) => ($("modelStatus").textContent = s);
$("reset").onclick = () => {
  img = original;
  isolated = false;
  t = 0;
};
async function task(fn) {
  $("formBox").disabled = true;
  $("lang").disabled = true;
  note(say("پردازش روی دستگاه…", "Processing on device…"));
  try {
    const message = await fn();
    note(message || "✓");
  } catch (e) {
    console.error(e);
    note(
      say(
        "پردازش ناموفق بود، حافظه یا اتصال دانلود مدل را بررسی کن",
        "Model failed. Check memory or download access.",
      ),
    );
  } finally {
    $("formBox").disabled = false;
    $("lang").disabled = false;
  }
}
$("cut").onclick = () =>
  task(async () => {
    img = await removeBackground(original);
    isolated = true;
    t = 0.72;
    dirty = true;
  });
$("scriptBtn").onclick = () =>
  task(async () => {
    const product = [$("brand").value, $("line").value].join(" ").trim();
    if (!product)
      return alert(say("نام محصول را بنویس", "Enter a product name"));
    let fallback = false;
    let lines = en
      ? ["Take a closer look", product, "Explore the collection"]
      : ["از نزدیک ببین", product, "مشاهده مجموعه"];
    if ($("model").selectedIndex) {
      try {
        lines = await generate(product, en, note);
      } catch {
        fallback = true;
      }
    }
    if ($("line").value.trim()) lines[1] = $("line").value;
    dirty = true;
    ["hook", "line", "cta"].forEach((id, i) => ($(id).value = lines[i]));
    if (fallback)
      return say(
        "خروجی مدل آماده نشد. قالب آماده اعمال شد.",
        "AI unavailable. Applied template.",
      );
  });
$("mute").onclick = () => {
  track = null;
  peaks = [];
  $("music").value = "";
  note("");
};
$("music").onchange = async (e) => {
  const file = e.target.files[0];
  if (!file) return;
  $("formBox").disabled = true;
  try {
    ctx ??= new AudioContext();
    track = await ctx.decodeAudioData(await file.arrayBuffer());
    const a = track.getChannelData(0),
      n = Math.round(track.sampleRate * 0.02);
    peaks = [];
    let prev = 0;
    for (let i = 0; i < Math.min(a.length, 16 * track.sampleRate); i += n) {
      let p = 0;
      for (let j = i; j < Math.min(i + n, a.length); j++) p += a[j] ** 2;
      p = Math.sqrt(p / n);
      if (p > prev * 1.25 + 0.008) peaks.push([i / track.sampleRate, p - prev]);
      prev = p;
    }
    note(say("ضرب‌های شناسایی شده ", "Detected onsets ") + peaks.length);
  } catch {
    $("mute").onclick();
    note(say("صدا باز نشد", "Audio decoding failed"));
  } finally {
    $("formBox").disabled = false;
  }
};
function attachAudio(s) {
  if (!track) return;
  const dest = ctx.createMediaStreamDestination(),
    gain = ctx.createGain();
  source = ctx.createBufferSource();
  source.buffer = track;
  source.loop = true;
  source.connect(gain).connect(dest);
  gain.gain.setValueAtTime(0.9, ctx.currentTime + seconds() - 0.5);
  gain.gain.linearRampToValueAtTime(0, ctx.currentTime + seconds());
  s.addTrack(dest.stream.getAudioTracks()[0]);
}
function snap(f) {
  let best = f,
    score = 0;
  for (const [p, v] of peaks)
    for (let q = p; q < seconds(); q += Math.max(0.15, track.duration)) {
      const rank = v * (1 - Math.abs(q - f * seconds()) / 0.32);
      if (rank > score) {
        best = q / seconds();
        score = rank;
      }
    }
  return best;
}
function paint(h) {
  if ($("styleId").selectedIndex === 0) {
    if (!img?.width || img.complete === false) return;
    const labels = {};
    for (const id of ["hook", "brand", "line", "cta"]) labels[id] = $(id).value;
    atelier(
      g,
      h,
      img,
      t,
      [0, ...[0.19, 0.37, 0.56].map(snap), 1],
      labels,
      busy ? Math.round(c.width * 2.2) : Math.round(c.width * 1.6),
      $("warm").checked,
    );
    return;
  }
  const mode = $("styleId").selectedIndex - 1,
    m = Math.min(720, h);
  const cuts = [
    0,
    ...[
      [0.21, 0.43, 0.78],
      [0.27, 0.49, 0.8],
      [0.17, 0.39, 0.74],
    ][mode].map(snap),
    1,
  ];
  const i = cuts.slice(1, 4).filter((x) => t >= x).length,
    u = (t - cuts[i]) / (cuts[i + 1] - cuts[i]);
  const paper = ["#efe7dc", "#ddebee", "#eeeae4"][mode];
  g.fillStyle = paper;
  g.fillRect(0, 0, 720, h);
  if (!img?.width) return;
  if (i === 3) {
    g.globalAlpha = ease(u * 3);
    title($("brand").value, h * 0.4, m * 0.118, "#191817", 610);
    title($("line").value, h * 0.54, m * 0.042, "#34302d", 600);
    g.fillRect(336, h * 0.65, 48, 1.5);
    title($("cta").value, h * 0.74, m * 0.034, "#34302d", 550);
    g.globalAlpha = 1;
    return;
  }
  const dark = ["#241914", "#081d29", "#1b1922"][mode];
  const bg = g.createRadialGradient(360, h * 0.44, 0, 360, h * 0.5, h * 0.76);
  bg.addColorStop(0, ["#ac8266", "#547f89", "#766556"][mode]);
  bg.addColorStop(1, dark);
  g.fillStyle = bg;
  g.fillRect(0, 0, 720, h);
  stage(g, h, t, mode);
  let k = Math.min(570 / img.width, (h * 0.62) / img.height);
  const shot = [
    [0, 1, 2],
    [1, 0, 2],
    [2, 1, 2],
  ][mode][i];
  let z = [2.5 + 0.25 * u, 1.95 - 0.28 * u, 1.08 - 0.09 * u][shot];
  let w = k * img.width * z,
    v = k * img.height * z;
  let x = 360 - w / 2 + (shot === 1 ? (u - 0.5) * 140 : 0),
    y = h * 0.48 - v / 2 + (shot === 0 ? v * (0.35 - 0.14 * u) : 0);
  if (!isolated && shot !== 2) {
    const r = Math.max(880 / w, h / v) * 1.12;
    w *= r;
    v *= r;
    x = 360 - w / 2;
    y = (h - v) * (shot === 0 ? 0.12 + 0.1 * u : 0.5);
  }
  if (shot === 2) {
    g.save();
    g.translate(x, y + v);
    g.scale(1, -0.28);
    g.globalAlpha = 0.13;
    g.drawImage(img, 0, 0, w, v);
    g.restore();
  }
  g.drawImage(img, x, y, w, v);
  let dx = (u * 1.6 - 0.3) * 900;
  const flare = g.createLinearGradient(dx - 220, 0, dx + 220, -80);
  flare.addColorStop(0, "#fff0");
  flare.addColorStop(0.5, "#fff3");
  flare.addColorStop(1, "#fff0");
  g.fillStyle = flare;
  g.fillRect(0, 0, 720, h);
  const shade = g.createLinearGradient(0, h * 0.61, 0, h);
  shade.addColorStop(0, "#0000");
  shade.addColorStop(1, "#000b");
  g.fillStyle = shade;
  g.fillRect(0, 0, 720, h);
  if (i === 0 && shot === 0) {
    g.fillStyle = "#100c0888";
    g.fillRect(0, h * 0.8, 720, h * 0.2);
  }
  if (i !== 1) {
    g.globalAlpha = ease(u * 5);
    title($(i ? "line" : "hook").value, h * 0.875, m * 0.046, "white", 610);
    g.globalAlpha = 1;
  }
}
