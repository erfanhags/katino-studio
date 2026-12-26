import { build } from "esbuild";
import {
  mkdirSync,
  cpSync,
  copyFileSync,
  readFileSync,
  writeFileSync,
  readdirSync,
} from "node:fs";
import { createHash } from "node:crypto";
mkdirSync("dist", { recursive: true });
const hash = (data) => createHash("sha256").update(data).digest("hex");
const model = readFileSync("u2netp.onnx");
if (
  hash(model) !==
  "309c8469258dda742793dce0ebea8e6dd393174f89934733ecc8b14c76f4ddd8"
)
  throw Error("Invalid U2Net weights");
const files = [
  "index.html",
  "studio.css",
  "intake.css",
  "writer.js",
  "manifest.webmanifest",
  "192.png",
  "512.png",
  "u2netp.onnx",
  "product.onnx",
  "face.tflite",
];
for (const name of files) copyFileSync(name, "dist/" + name);
for (const [folder, names] of [
  [
    "onnxruntime-web",
    [
      "ort.wasm.min.js",
      "ort-wasm-simd-threaded.wasm",
      "ort-wasm-simd-threaded.mjs",
    ],
  ],
  [
    "@huggingface/transformers",
    [
      "transformers.min.js",
      "ort-wasm-simd-threaded.jsep.mjs",
      "ort-wasm-simd-threaded.jsep.wasm",
    ],
  ],
]) {
  for (const name of names)
    copyFileSync("node_modules/" + folder + "/dist/" + name, "dist/" + name);
}
await build({
  entryPoints: ["main.js"],
  outfile: "dist/app.js",
  minify: true,
  bundle: true,
  define: {
    SUPA_URL: JSON.stringify(process.env.SUPABASE_URL || ""),
    SUPA_PUBLIC: JSON.stringify(process.env.SUPABASE_ANON_KEY || ""),
  },
});
mkdirSync("dist/assets", { recursive: true });
cpSync("show", "dist/show", { recursive: true });
for (const [family, part, name] of [
  ["vazirmatn", "arabic", "vazir"],
  ["manrope", "latin", "manrope"],
])
  copyFileSync(
    "node_modules/@fontsource-variable/" +
      family +
      "/files/" +
      family +
      "-" +
      part +
      "-wght-normal.woff2",
    "dist/assets/" + name + ".woff2",
  );
for (const name of [
  "lucide",
  "@fontsource-variable/manrope",
  "@fontsource-variable/vazirmatn",
])
  copyFileSync(
    "node_modules/" + name + "/LICENSE",
    "dist/assets/" + name.split("/").pop() + "-license.txt",
  );
cpSync("fonts", "dist/fonts", { recursive: true });
const vision = "node_modules/@mediapipe/tasks-vision/";
copyFileSync(vision + "vision_bundle.mjs", "dist/vision_bundle.mjs");
for (const name of readdirSync(vision + "wasm"))
  copyFileSync(vision + "wasm/" + name, "dist/" + name);
const assets = readdirSync("dist")
  .filter(
    (n) =>
      !["fonts", "show", "assets", "sw.js", "demo.png", "demo.jpg"].includes(n),
  )
  .concat(
    readdirSync("dist/assets")
      .filter((n) => !n.startsWith("aura"))
      .map((n) => "assets/" + n),
  );
assets.push(...readdirSync("dist/fonts").map((n) => "fonts/" + n));
assets.push(...readdirSync("dist/show").map((n) => "show/" + n));
const version = hash(
  hash(readFileSync("sw.js")) +
    assets.map((n) => hash(readFileSync("dist/" + n))).join(""),
).slice(0, 14);
writeFileSync(
  "dist/sw.js",
  'const version="katino-' +
    version +
    '",assets=' +
    JSON.stringify(assets) +
    ";\n" +
    readFileSync("sw.js"),
);
