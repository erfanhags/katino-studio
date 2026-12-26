import faces from "./faces.json";
const $ = (id) => document.getElementById(id);
const fa = (t) => /[\u0600-\u06ff]/.test(t);
const label = (n) =>
  n.replaceAll("-", " ").replace(/\b\w/g, (c) => c.toUpperCase());
const available = new Map();
let language = "arabic";
export const room = new Image();
room.src = "show/set.webp";
export function setupLetters(ui) {
  for (const [name, lang] of faces) {
    const face = new FontFace("K-" + name, "url(fonts/" + name + ".woff2)");
    document.fonts.add(face);
    available.set(name, face);
    $(lang).add(new Option(label(name), name));
  }
  $("arabic").value = "vazirmatn";
  $("latin").value = "bodoni-moda";
  const palette = [
    "#fffaf0",
    "#f4ce86",
    "#d69568",
    "#f7a5bc",
    "#cbadff",
    "#a2d7ff",
    "#b3fdec",
    "#ddff54",
    "#fe5433",
    "#a73049",
    "#263a58",
    "#19131a",
  ];
  for (const hex of palette) {
    const b = document.createElement("button");
    b.style.background = hex;
    b.title = hex;
    b.onclick = () => {
      $("ink").value = hex;
      updateInk();
    };
    $("inks").append(b);
  }
  function updateInk() {
    for (const id of ["ink", "finish", "arabic", "latin", "letterSize"]) {
      $(id).dispatchEvent(new Event("input", { bubbles: true }));
      $(id).dispatchEvent(new Event("change", { bubbles: true }));
    }
    refreshLetters();
    ui.refresh();
    paint();
  }
  function paint() {
    const sample =
      $("tryText").value.trim() ||
      (language === "arabic" ? "روایت یک رایحه" : "Maison");
    const host = $("typeGrid");
    host.replaceChildren();
    for (const [name, lang] of faces) {
      if (
        lang !== language ||
        !label(name)
          .toLowerCase()
          .includes($("findFont").value.trim().toLowerCase())
      )
        continue;
      const btn = document.createElement("button"),
        text = document.createElement("span"),
        tag = document.createElement("small");
      text.dir = "auto";
      text.style.fontSize = Number($("letterSize").value) * 0.3 + "px";
      text.style.textShadow =
        $("finish").value === "clean"
          ? "none"
          : $("finish").value === "glow"
            ? "0 0 10px currentColor"
            : "0 2px 6px #0009";
      text.style.fontFamily =
        "K-" +
        name +
        ",K-" +
        $(language === "arabic" ? "latin" : "arabic").value +
        ",Vazir";
      text.textContent = sample;
      tag.textContent = label(name);
      btn.style.color = $("ink").value;
      const color = parseInt($("ink").value.slice(1), 16);
      if (
        (color >> 16) * 0.3 +
          ((color >> 8) & 255) * 0.59 +
          (color & 255) * 0.11 <
        100
      ) {
        btn.style.background = "#f0eee7";
        tag.style.color = "#544a64";
      }
      btn.classList.toggle("picked", $(language).value === name);
      btn.append(text, tag);
      host.append(btn);
      btn.onclick = () => {
        $(language).value = name;
        updateInk();
        for (const b of host.children) b.classList.toggle("picked", b === btn);
      };
    }
  }
  function show(lang) {
    language = lang;
    $("findFont").value = "";
    $("tryText").value =
      ["brand", "line", "hook", "cta", "productName"]
        .map((id) => $(id).value)
        .find((t) => t && fa(t) === (lang === "arabic")) || "";
    for (const id of ["arabic", "latin"])
      $(id + "Tab").classList.toggle("picked", lang === id);
    paint();
  }
  for (const id of ["arabic", "latin"]) $(id + "Tab").onclick = () => show(id);
  for (const id of ["fontsQuick", "fontsEdit"])
    $(id).onclick = () => {
      $("letters").showModal();
      show(
        fa($("brand").value || $("productName").value || "فارسی")
          ? "arabic"
          : "latin",
      );
    };
  $("tryText").oninput = $("findFont").oninput = paint;
  $("applyFonts").onclick = () => $("letters").close();
  $("ink").oninput = () => {
    for (const b of $("typeGrid").children) b.style.color = $("ink").value;
    ui.refresh();
  };
  $("ink").onchange = paint;
  $("finish").onchange = () => {
    paint();
    ui.refresh();
  };
  $("letterSize").oninput = () => {
    paint();
    ui.refresh();
  };
  refreshLetters();
}
export function refreshLetters() {
  if (!available.size) return;
  for (const id of ["arabic", "latin"]) {
    const face = available.get($(id).value);
    if (face && face.status === "unloaded")
      face
        .load()
        .then(() => document.dispatchEvent(new Event("click")))
        .catch(() => {});
  }
}
export async function readyLetters() {
  await Promise.all(
    ["arabic", "latin"].map((id) => available.get($(id).value).load()),
  );
  await room.decode().catch(() => {});
}
export function typeset(g, text, size) {
  const rtl = fa(text),
    px = (size * Number($("letterSize").value)) / 100;
  g.font =
    px +
    "px K-" +
    $(rtl ? "arabic" : "latin").value +
    ",K-" +
    $(rtl ? "latin" : "arabic").value +
    ",Vazir,Manrope,sans-serif";
  const mode = $("finish").value;
  g.fillStyle = $("ink").value;
  g.shadowColor = mode === "clean" ? "transparent" : "#05020abd";
  g.shadowBlur = mode === "clean" ? 0 : Math.min(16, px * 0.13);
  g.shadowOffsetY = mode === "clean" ? 0 : 2;
  if (mode === "glow") {
    g.shadowColor = g.fillStyle;
    g.shadowBlur = px * 0.24;
  }
}
