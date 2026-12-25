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
        dtype: "int8",
        progress_callback: (x) => {
          if (x.progress)
            postMessage({
              progress: x.file + " " + Math.round(x.progress) + "%",
            });
        },
      },
    );
    postMessage({ progress: en ? "Writing…" : "در حال نوشتن…" });
    const prompt = en
      ? "Write one elegant English slogan of up to five words for this product. Return only the slogan. Product: " +
        product
      : "برای این محصول فقط یک شعار کوتاه فارسی حداکثر پنج کلمه بنویس. توضیح اضافه نده. محصول " +
        product;
    const [out] = await write([{ role: "user", content: prompt }], {
      max_new_tokens: 32,
      do_sample: false,
    });
    const hook = out.generated_text
      .at(-1)
      .content.trim()
      .split(/[\n.!؟]/)[0]
      .replace(/[«»"*]/g, "")
      .trim()
      .slice(0, 55);
    if (!hook || (!en && !/[آ-ی]/.test(hook))) throw Error("Invalid response");
    if (hook.split(/\s+/).length > 6) {
      postMessage({ error: "Review needed" });
      return;
    }
    postMessage({
      lines: [hook, product.slice(0, 55), en ? "Discover more" : "بیشتر ببین"],
    });
  } catch (e) {
    postMessage({ error: e.message });
  }
};
