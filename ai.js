let net;
export async function removeBackground(pic) {
  ort.env.wasm.numThreads = 1;
  // Keep the tab responsive while processing a batch of camera photos.
  ort.env.wasm.proxy =
    typeof Worker !== "undefined" && location.protocol !== "capacitor:";
  ort.env.wasm.wasmPaths = new URL("./", location.href).href;
  net ??= await ort.InferenceSession.create("u2netp.onnx", {
    executionProviders: ["wasm"],
  });
  const canvas = document.createElement("canvas"),
    ctx = canvas.getContext("2d", { willReadFrequently: true });
  canvas.width = canvas.height = 320;
  ctx.drawImage(pic, 0, 0, 320, 320);
  const frame = ctx.getImageData(0, 0, 320, 320),
    p = frame.data,
    n = 320 ** 2;
  const input = new Float32Array(3 * n);
  for (let c = 0; c < 3; c++)
    for (let i = 0; i < n; i++)
      input[c * n + i] =
        (p[4 * i + c] / 255 - [0.485, 0.456, 0.406][c]) /
        [0.229, 0.224, 0.225][c];
  const result = await net.run({
    [net.inputNames[0]]: new ort.Tensor("float32", input, [1, 3, 320, 320]),
  });
  const y = result[net.outputNames[0]].data;
  let low = Infinity,
    high = -Infinity;
  for (const x of y) {
    low = Math.min(low, x);
    high = Math.max(high, x);
  }
  if (!(high - low > 0.02)) throw Error("No clear foreground");
  let l = 320,
    r = 0,
    b = 0,
    t = 320;
  for (let i = 0; i < n; i++) {
    p[i * 4 + 3] = 255 * (((y[i] - low) / (high - low)) * 1.12 - 0.06);
    if (p[i * 4 + 3] > 16) {
      let x = i % 320,
        v = Math.floor(i / 320);
      l = Math.min(l, x);
      r = Math.max(r, x);
      b = Math.max(b, v);
      t = Math.min(t, v);
    }
  }
  // Exclude low coverage mask tails from the product bounding box.
  const rowSize = (row) => {
    let count = 0;
    for (let x = l; x <= r; x++) if (p[(row * 320 + x) * 4 + 3] > 160) count++;
    return count;
  };
  const floor = b;
  while (b > floor - (floor - t) * 0.22 && rowSize(b) < (r - l) * 0.08) b--;
  if (b < floor) b++;
  if (r <= l || b <= t) throw Error("Empty mask");
  ctx.putImageData(frame, 0, 0);
  const mask = await createImageBitmap(canvas);
  const scale = Math.min(1, 2400 / Math.max(pic.width, pic.height));
  canvas.width = Math.max(1, pic.width * scale);
  canvas.height = Math.max(1, pic.height * scale);
  ctx.drawImage(pic, 0, 0, canvas.width, canvas.height);
  ctx.globalCompositeOperation = "destination-in";
  ctx.drawImage(mask, 0, 0, canvas.width, canvas.height);
  mask.close();
  return createImageBitmap(
    canvas,
    (l * canvas.width) / 320,
    (t * canvas.height) / 320,
    Math.ceil(((r - l + 1) * canvas.width) / 320),
    Math.ceil(((b - t + 1) * canvas.height) / 320),
  );
}
export function generate(product, en, note) {
  return new Promise((resolve, reject) => {
    const worker = new Worker("writer.js", { type: "module" });
    const finish = (fn, value) => {
      worker.terminate();
      clearTimeout(timer);
      fn(value);
    };
    const timer = setTimeout(() => finish(reject, Error("Timeout")), 600000);
    worker.onerror = () => finish(reject, Error("Worker"));
    worker.onmessage = ({ data }) => {
      if (data.progress) note(data.progress);
      else if (data.lines) finish(resolve, data.lines);
      else finish(reject, Error(data.error));
    };
    worker.postMessage({ product, en });
  });
}
