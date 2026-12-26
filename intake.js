import { locations } from "./locations.js";
import { parts, fitting, wearableName, classifyShape } from "./fitting.js";
import { reconstruct } from "./reconstruct.js";
import { recognize, removeBackground } from "./ai.js";
import { icon } from "./ui.js";

const $ = (id) => document.getElementById(id);
const buffer = (w, h) => {
  const a = document.createElement("canvas");
  a.width = w;
  a.height = h;
  return a.getContext("2d", { willReadFrequently: true });
};
const isRTL = () => document.documentElement.dir === "rtl";
const maxViews = 10;
const maxPixels =
  navigator.deviceMemory <= 4 || navigator.hardwareConcurrency <= 4
    ? 1700000
    : 3100000;

// Decode one original at a time. Keep only the working image, thumbnail and
// original File handle so switching masks doesn't double the entire batch.
async function imageOf(file) {
  let src;
  try {
    src = await createImageBitmap(file, { imageOrientation: "from-image" });
  } catch {
    const url = URL.createObjectURL(file);
    try {
      src = new Image();
      src.src = url;
      await src.decode();
    } finally {
      URL.revokeObjectURL(url);
    }
  }
  const scale = Math.min(
    1,
    2200 / Math.max(src.width, src.height),
    Math.sqrt(maxPixels / (src.width * src.height)),
  );
  if (scale >= 1 && src.close) return src;
  const ctx = buffer(
    Math.max(1, Math.round(src.width * scale)),
    Math.max(1, Math.round(src.height * scale)),
  );
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(src, 0, 0, ctx.canvas.width, ctx.canvas.height);
  src.close?.();
  return createImageBitmap(ctx.canvas);
}
function inspect(src) {
  const ctx = buffer(90, 90);
  ctx.drawImage(src, 0, 0, 90, 90);
  const pixels = ctx.getImageData(0, 0, 90, 90).data;
  let holes = 0,
    visible = 0,
    best = 0,
    color = "#9355ff";
  const bins = Array.from({ length: 24 }, () => [0, 0, 0, 0]);
  for (let i = 0; i < pixels.length; i += 4) {
    const [r, g, b, a] = pixels.subarray(i, i + 4);
    if (a < 30) {
      holes++;
      continue;
    }
    visible++;
    const max = Math.max(r, g, b),
      min = Math.min(r, g, b);
    if (max - min < 32 || max < 52) continue;
    const angle = Math.atan2(Math.sqrt(3) * (g - b), 2 * r - g - b);
    const bin = bins[Math.floor(((angle + Math.PI) * 24) / (Math.PI * 2)) % 24];
    bin[0]++;
    bin[1] += r;
    bin[2] += g;
    bin[3] += b;
  }
  for (const [n, ...rgb] of bins)
    if (n > best && n > visible * 0.035) {
      best = n;
      color =
        "#" +
        rgb
          .map((v) =>
            Math.round(v / n)
              .toString(16)
              .padStart(2, "0"),
          )
          .join("");
    }
  if (visible < 30) throw Error("Empty image");
  return { alpha: holes > 70, color };
}
async function trim(pic) {
  const ctx = buffer(pic.width, pic.height);
  ctx.drawImage(pic, 0, 0);
  const w = pic.width,
    h = pic.height,
    p = ctx.getImageData(0, 0, w, h).data;
  let x1 = w,
    y1 = h,
    x2 = 0,
    y2 = 0;
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      if (p[(x + y * w) * 4 + 3] < 35) continue;
      x1 = Math.min(x, x1);
      x2 = Math.max(x, x2);
      y1 = Math.min(y, y1);
      y2 = Math.max(y, y2);
    }
  if (x1 >= x2 || y1 >= y2) return pic;
  const result = await createImageBitmap(pic, x1, y1, x2 - x1 + 1, y2 - y1 + 1);
  pic.close();
  return result;
}
async function prepare(file, cut) {
  let pic = await imageOf(file);
  let { alpha } = inspect(pic),
    failed = false;
  if (alpha) pic = await trim(pic);
  else if (cut) {
    try {
      const mask = await removeBackground(pic);
      if (mask.width < 16 || mask.height < 16 || !inspect(mask).alpha) {
        mask.close();
        throw Error("Uncertain mask");
      }
      pic.close();
      pic = mask;
      alpha = true;
    } catch {
      failed = true;
    }
  }
  const soft = buffer(20, 20);
  soft.drawImage(pic, 0, 0, 20, 20);
  return {
    pic,
    isolated: alpha,
    failed,
    file,
    soft: soft.canvas,
    color: inspect(pic).color,
  };
}
export function createIntake(api) {
  const rows = [];
  let active = 0,
    processing = false,
    previousColor = null;
  const { say, ui } = api;
  const zone = $("uploadZone"),
    start = $("start"),
    movie = $("sampleMovie"),
    main = document.querySelector("main");
  function progress(msg, n) {
    $("working").hidden = !msg;
    $("working").querySelector("output").textContent = msg;
    $("working").querySelector("progress").value = n;
    if (msg && main.hidden) $("make").querySelector("span").textContent = msg;
    else
      $("make").querySelector("span").textContent = say(
        "ساخت تیزر",
        "Create video",
      );
  }
  function freeze(value) {
    processing = value;
    start.inert = value;
    main.inert = value;
    document.querySelector("header").inert = value;
    if (value) {
      api.pause();
      movie.pause();
    } else progress("", 0);
  }
  function error(s) {
    $("warning").textContent = s;
    $("warning").hidden = !s;
  }
  function action(title, name, cb) {
    const btn = document.createElement("button");
    btn.title = title;
    btn.setAttribute("aria-label", title);
    btn.append(icon(name));
    btn.onclick = cb;
    return btn;
  }
  function jump(index) {
    active = index;
    const cuts = api.cuts();
    if (model) {
      const yaw = index < model.count ? (index * 360) / model.count : 0;
      $("orbit").value = model.offset = yaw;
      $("pitch").value = model.pitch =
        index < model.count ? 0 : index === model.count ? 90 : -90;
      api.jump(0);
    } else api.jump((cuts[index] + cuts[index + 1]) / 2);
    Array.from($("angleList").children).forEach((el, i) =>
      el.classList.toggle("chosen", index === i),
    );
  }
  function drawRows() {
    const n = rows.length;
    $("gallery").replaceChildren();
    $("angleList").replaceChildren();
    $("counter").textContent = n + " / " + maxViews;
    $("instant").classList.toggle("tall", +$("ratio").value >= 720);
    zone.hidden = n >= maxViews;
    zone.classList.toggle("compact", !!n);
    $("orderHint").hidden = !n;
    $("advanced").hidden = !n;
    $("example").hidden = !!n;
    $("yourFilm").hidden = !n;
    $("screenLabel").textContent = n
      ? say("پیش‌نمایش تیزر", "Video preview")
      : say("نمونه تیزر", "Sample video");
    $("spec").textContent = n
      ? { 1: "HD", 1.5: "1080p", ".66667": "SD" }[$("quality").value] +
        " · 00:" +
        $("duration").value.padStart(2, "0")
      : "1080p · 00:10";
    $("sourceNote").textContent = n
      ? say(
          "برای تغییر متن، نور یا موسیقی، ویرایش پیشرفته را باز کن.",
          "Open Edit to adjust captions, lighting or music.",
        )
      : "";
    rows.forEach(({ pic, file }, i) => {
      const card = document.createElement("div");
      card.className = "photo";
      const thumb = buffer(224, 175),
        k = Math.min(206 / pic.width, 156 / pic.height);
      thumb.drawImage(
        pic,
        (224 - pic.width * k) / 2,
        (175 - pic.height * k) / 2,
        pic.width * k,
        pic.height * k,
      );
      const photo = document.createElement("button");
      photo.title = file.name;
      photo.append(thumb.canvas);
      photo.onclick = () => jump(i);
      const badge = document.createElement("b");
      badge.textContent = i + 1;
      const del = action(
        say("حذف عکس", "Remove view") + " " + (i + 1),
        "x",
        () => {
          rows.splice(i, 1)[0].pic.close();
          active = Math.min(active, rows.length - 1);
          if (!rows.length) {
            $("newProduct").hidden = true;
            $("caps").checked = false;
            $("autoCut").checked = true;
            active = 0;
            showForm();
            api.clear();
            error("");
          }
          change();
        },
      );
      const move = (step) => {
        [rows[i], rows[i + step]] = [rows[i + step], rows[i]];
        change();
        jump(i + step);
      };
      const arrows = document.createElement("div");
      const earlier = action(
        say("جلوتر", "Move earlier"),
        isRTL() ? "chevron-right" : "chevron-left",
        () => move(-1),
      );
      const later = action(
        say("عقب‌تر", "Move later"),
        isRTL() ? "chevron-left" : "chevron-right",
        () => move(1),
      );
      earlier.disabled = !i;
      later.disabled = i === n - 1;
      arrows.append(earlier, later);
      card.append(photo, badge, del, arrows);
      $("gallery").append(card);
      const entry = document.createElement("button");
      const preview = new Image();
      preview.src = thumb.canvas.toDataURL();
      entry.classList.toggle("chosen", i === active);
      const label = document.createElement("span");
      label.textContent = i + 1 + " · " + file.name;
      entry.append(preview, label);
      entry.onclick = () => jump(i);
      $("angleList").append(entry);
    });
  }
  let model = null;
  locations(api);
  const syncFit = fitting(api, rows, freeze);
  function separate() {
    const row = rows[0],
      host = $("pieces");
    host.replaceChildren();
    const pieces = row?.isolated ? parts(row.pic) : [];
    $("partsBox").hidden = !pieces.length;
    if (!pieces.length) return;
    row.piece = null;
    for (const [i, pic] of [row.pic, ...pieces].entries()) {
      const btn = document.createElement("button"),
        thumb = buffer(96, 96);
      const k = 90 / Math.max(pic.width, pic.height);
      thumb.drawImage(
        pic,
        48 - (pic.width * k) / 2,
        48 - (pic.height * k) / 2,
        pic.width * k,
        pic.height * k,
      );
      btn.append(thumb.canvas);
      btn.classList.toggle("picked", i === 0);
      btn.onclick = () => {
        row.piece = i ? pic : null;
        for (const el of host.children)
          el.classList.toggle("picked", el === btn);
        if (i) {
          $("autoModel").checked = false;
          resetModel();
        }
        api.jump(0.09);
        ui.refresh();
      };
      if (i)
        btn.ondblclick = () => {
          const a = document.createElement("a");
          a.href = pic.toDataURL();
          a.download = "part-" + i + ".png";
          a.click();
        };
      host.append(btn);
    }
  }
  $("demo3d").onclick = async () => {
    if (rows.length || processing) return;
    freeze(true);
    let files;
    try {
      files = await Promise.all(
        Array.from({ length: 10 }, async (_, i) => {
          const res = await fetch("show/scan-" + i + ".webp");
          if (!res.ok) throw Error();
          return new File([await res.blob()], i + ".webp", {
            type: "image/webp",
          });
        }),
      );
    } catch {
      error(say("نمونه در دسترس نیست", "Sample unavailable"));
      return;
    } finally {
      freeze(false);
    }
    await collect(files);
    if (rows.length !== 10) return;
    $("newProduct").hidden = false;
    $("caps").checked = true;
    $("modelLab").open = true;
    $("brand").value = $("productName").value = "ZEST";
    $("build3d").click();
  };
  $("newProduct").onclick = () => {
    for (const row of rows) row.pic.close();
    rows.length = 0;
    active = 0;
    $("newProduct").hidden = true;
    $("caps").checked = false;
    $("autoCut").checked = true;
    api.clear();
    change();
    showForm();
    $("file").click();
  };
  function resetModel() {
    model?.dispose();
    model = null;
    $("modelTools").hidden = true;
    $("caps").disabled = false;
    $("build3d").disabled = false;
    $("modelNote").textContent = "";
  }
  $("flat").onclick = () => {
    $("autoModel").checked = false;
    resetModel();
    ui.refresh();
    jump(0);
  };
  $("build3d").onclick = async () => {
    if (
      rows.length - ($("caps").checked ? 2 : 0) < 4 ||
      rows.some((r) => !r.isolated)
    ) {
      $("modelNote").textContent = say(
        "حداقل ۴ نمای دور محصول و حذف پس‌زمینه همه عکس‌ها لازمه.",
        "Provide at least four side views with backgrounds removed on every photo.",
      );
      return;
    }
    freeze(true);
    try {
      model = await reconstruct(rows, $("caps").checked, (n) =>
        progress(say("بازسازی سه‌بعدی", "Building model"), n),
      );
      $("caps").disabled = $("build3d").disabled = true;
      $("modelTools").hidden = false;
      $("modelNote").textContent = say(
        "مدل آماده است. تیزر با چرخش سه‌بعدی ساخته می‌شه.",
        "Model ready. Video now uses the 3D orbit.",
      );
      $("orbit").value = $("pitch").value = 0;
      api.jump(0);
      ui.refresh();
      $("yourFilm").scrollIntoView({ block: "center", behavior: "smooth" });
    } catch (e) {
      resetModel();
      $("modelNote").textContent = say(
        "بازسازی نشد. زاویه‌ها، برش عکس‌ها و پشتیبانی WebGL 2 رو بررسی کن.",
        "Check silhouettes, capture angles and WebGL 2 support.",
      );
      console.warn(e);
    } finally {
      freeze(false);
    }
  };
  $("orbit").oninput = () => {
    if (model) {
      model.offset = +$("orbit").value;
      api.jump(0);
    }
  };
  $("pitch").oninput = () => {
    if (model) {
      model.pitch = +$("pitch").value;
      api.pause();
    }
  };
  $("save3d").onclick = async () => {
    freeze(true);
    try {
      const a = document.createElement("a");
      a.href = URL.createObjectURL(await model.save());
      a.download = "Katino-Product.glb";
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 60000);
    } catch (e) {
      api.notify(say("ذخیره مدل ناموفق بود", "Model export failed"));
      console.warn(e);
    } finally {
      freeze(false);
    }
  };
  $("category").onchange = () => {
    rows[0].category = $("category").value;
    syncFit();
    api.jump(0.1);
    ui.refresh();
  };
  $("creative").onchange = () => ui.refresh();
  $("cutout").onclick = () => {
    const { pic } = rows[0],
      c = buffer(pic.width, pic.height);
    c.drawImage(pic, 0, 0);
    c.canvas.toBlob((blob) => {
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = "Katino-Cutout.png";
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 60000);
    });
  };
  function change() {
    $("direction").hidden = !rows.length;
    $("category").value = rows[0]?.category || "general";
    $("cutout").hidden = !rows[0]?.isolated;
    syncFit();
    separate();
    $("automatic").hidden = rows.length < 5;
    if (!rows.length) $("autoModel").checked = true;
    resetModel();
    const n = rows.length;
    if (
      n &&
      (!previousColor || previousColor === $("customColor").value) &&
      $("styleId").selectedIndex === 8
    ) {
      previousColor = rows[0].color;
      $("customColor").value = previousColor;
    }
    if (!n) previousColor = null;
    api.setReady(!!n);
    const title = $("brand").value.trim() || say("تیزر محصول", "Product film");
    ui.newMedia(title);
    drawRows();
    ui.refresh();
    jump(0);
  }
  async function collect(
    files,
    replace = false,
    one = -1,
    cut = $("autoCut").checked,
  ) {
    if (processing || api.busy()) return;
    if (!replace) $("newProduct").hidden = true;
    const slots = replace ? maxViews : maxViews - rows.length;
    const offered = Array.from(files),
      batch = offered.slice(0, slots);
    if (!batch.length) return;
    freeze(true);
    error("");
    let skipped = offered.length - batch.length,
      badMask = 0;
    try {
      for (let i = 0; i < batch.length; i++) {
        const file = batch[i];
        const msg =
          say("پردازش عکس ", "Preparing photo ") +
          (i + 1) +
          " / " +
          batch.length;
        progress(msg, (i / batch.length) * 100);
        if (!main.hidden) api.notify(msg);
        await new Promise((resolve) => requestAnimationFrame(resolve));
        try {
          if (
            !/\.(jpe?g|png|webp)$/i.test(file.name) &&
            !/^image\/(jpeg|png|webp)$/.test(file.type)
          )
            throw Error("Format");
          const entry = await prepare(file, cut);
          entry.category =
            rows[0]?.category ||
            wearableName(file.name) ||
            (entry.isolated && classifyShape(entry.pic)) ||
            (await recognize(entry.pic).catch((e) => {
              console.warn(e);
              return "general";
            }));
          if (entry.failed) badMask++;
          if (replace) {
            const j = one >= 0 ? one : i;
            rows[j].pic.close();
            rows[j] = entry;
          } else rows.push(entry);
        } catch {
          skipped++;
        }
      }
      const msg = [
        skipped
          ? say(
              "عکس‌های اضافه یا ناخوانا: ",
              "Skipped extra or invalid files: ",
            ) + skipped
          : "",
        badMask
          ? say("پس‌زمینه بعضی عکس‌ها حفظ شد.", "Some backgrounds were kept.")
          : "",
      ]
        .filter(Boolean)
        .join(" · ");
      error(msg);
      if (msg && !main.hidden) api.notify(msg);
      if (badMask || skipped) $("modelStatus").textContent = msg;
      else $("modelStatus").textContent = "✓";
      change();
      if (one >= 0) jump(one);
    } finally {
      freeze(false);
    }
  }
  $("file").onchange = (e) => {
    collect(e.target.files);
    e.target.value = "";
  };
  $("autoCut").onchange = () =>
    collect(
      rows.map((row) => row.file),
      true,
    );
  $("cut").onclick = () => collect([rows[active].file], true, active, true);
  $("reset").onclick = () => collect([rows[active].file], true, active, false);
  zone.ondragover = (e) => {
    e.preventDefault();
    zone.classList.add("over");
  };
  zone.ondragleave = () => zone.classList.remove("over");
  zone.ondrop = (e) => {
    e.preventDefault();
    zone.classList.remove("over");
    collect(e.dataTransfer.files);
  };
  zone.onkeydown = (e) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      $("file").click();
    }
  };
  $("playDemo").onclick = () => {
    movie.controls = true;
    movie
      .play()
      .then(() => ($("playDemo").hidden = true))
      .catch(() => (movie.controls = true));
  };
  movie.onpause = () => {
    $("playDemo").hidden = false;
  };
  movie.onplaying = () => {
    $("playDemo").hidden = true;
  };
  function showForm() {
    api.pause();
    document.body.classList.add("intake");
    main.hidden = true;
    start.hidden = false;
    $("instant").append($("screen"));
    $("productName").value = $("brand").value;
    for (const [local, remote] of pairs) $(local).value = $(remote).value;
    drawRows();
    ui.refresh();
    window.scrollTo(0, 0);
  }
  function edit() {
    if (!rows.length) return;
    api.pause();
    movie.pause();
    document.body.classList.remove("intake");
    start.hidden = true;
    main.hidden = false;
    $("viewer").append($("screen"));
    ui.history();
    ui.refresh();
    window.scrollTo(0, 0);
  }
  const pairs = [
    ["format", "ratio"],
    ["seconds", "duration"],
    ["resolution", "quality"],
  ];
  for (const [local, remote] of pairs)
    $(local).onchange = () => {
      $(remote).value = $(local).value;
      $(remote).dispatchEvent(new Event("input", { bubbles: true }));
      drawRows();
      ui.refresh();
    };
  $("productName").oninput = (e) => {
    $("brand").value = e.target.value;
    const inferred = wearableName(e.target.value);
    if (rows.length && inferred && $("category").value !== inferred) {
      $("category").value = inferred;
      $("category").onchange();
    }
    $("projectName").textContent =
      e.target.value.trim() || say("تیزر محصول", "Product film");
    if (rows.length && !model) jump(0);
  };
  async function exportProject() {
    if (!rows.length) return;
    if (!processing && !model && rows.length >= 5 && $("autoModel").checked) {
      await $("build3d").onclick();
      if (!model) {
        showForm();
        $("modelLab").open = true;
        $("autoModel").checked = false;
        error(
          say(
            "مدل ساخته نشد. برای خروجی با عکس‌ها دوباره ساخت تیزر را بزن.",
            "3D unavailable. Click Create video again for photo mode.",
          ),
        );
        return;
      }
    }
    if (!processing) api.render();
  }
  $("make").onclick = async () => {
    if (!rows.length) {
      $("file").click();
      return;
    }
    await exportProject();
  };
  $("render").addEventListener(
    "click",
    (e) => {
      if (!model && rows.length >= 5 && $("autoModel").checked) {
        e.stopImmediatePropagation();
        exportProject();
      }
    },
    true,
  );
  $("manage").onclick = $("more").onclick = showForm;
  $("advanced").onclick = edit;
  $("editAgain").onclick = () => {
    $("modal").close();
    edit();
  };
  $("quickPlay").onclick = () => $("play").click();
  $("progressBar").oninput = (e) => api.jump(+e.target.value / 1000);
  $("lang").addEventListener("click", () => {
    $("productName").placeholder = say(
      "مثلاً عطر نارنج",
      "e.g. Orange blossom",
    );
    drawRows();
  });
  showForm();
  return {
    get model() {
      return model;
    },
    rows,
    progress,
    freeze,
    showForm,
    drawRows,
  };
}
