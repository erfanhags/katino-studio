import { pipeline, env } from "./transformers.min.js";
env.allowLocalModels = false;
env.useBrowserCache = true;
env.backends.onnx.wasm.numThreads = 1;
env.backends.onnx.wasm.wasmPaths = new URL("./", self.location.href).href;
self.onmessage = async ({ data: { product, en } }) => {
  try {
    const write = await pipeline(
      "text-generation",
      "onnx-community/Qwen2.5-0.5B-Instruct",
      {
        device: "wasm",
        dtype: "q4",
        progress_callback: (x) => {
          if (x.progress)
            postMessage({
              progress: x.file + " " + Math.round(x.progress) + "%",
            });
        },
      },
    );
    postMessage({ progress: en ? "Writing…" : "در حال نوشتن…" });
    const prompt =
      "Write exactly three short product ad captions in " +
      (en ? "English" : "Persian (فارسی)") +
      " for " +
      product +
      ". One per line: hook, feature, call to action. No headings or numbers. Do not invent claims.";
    const [out] = await write([{ role: "user", content: prompt }], {
      max_new_tokens: 100,
      do_sample: false,
    });
    const lines = out.generated_text
      .at(-1)
      .content.split(/\n+/)
      .map((s) =>
        s
          .trim()
          .replace(/^[\d.* -]+/, "")
          .slice(0, 55),
      )
      .filter(Boolean);
    if (lines.length < 3) throw Error("Invalid response");
    postMessage({ lines: lines.slice(0, 3) });
  } catch (e) {
    postMessage({ error: e.message });
  }
};
