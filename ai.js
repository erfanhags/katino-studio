let net;
function configure() {
  ort.env.wasm.numThreads = 1;
  // Keep the tab responsive while processing a batch of camera photos.
  ort.env.wasm.proxy =
    typeof Worker !== "undefined" && location.protocol !== "capacitor:";
  ort.env.wasm.wasmPaths = new URL("./", location.href).href;
}
export async function removeBackground(pic) {
  configure();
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
  const original = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
  ctx.globalCompositeOperation = "destination-in";
  ctx.drawImage(mask, 0, 0, canvas.width, canvas.height);
  mask.close();
  refine(ctx, canvas.width, canvas.height, original);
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

let classifier;
// ImageNet-1K categories relevant to the available lighting setups.
const groups = {
  glass: [711, 720, 631, 898, 907, 440, 737, 455, 966, 968, 967],
  tech: [487, 620, 531, 650, 826, 664, 681, 673, 713, 754, 782, 527],
  fashion: [770, 836, 837, 636, 414, 515, 652, 841, 834, 655, 452, 808],
  food: [...Array.from({ length: 62 }, (_, i) => 924 + i)],
};
export async function recognize(pic) {
  configure();
  classifier ??= await ort.InferenceSession.create("product.onnx", {
    executionProviders: ["wasm"],
  });
  const c = document.createElement("canvas");
  c.width = c.height = 224;
  const g = c.getContext("2d");
  g.fillStyle = "#dedbd7";
  g.fillRect(0, 0, 224, 224);
  const k = 211 / Math.max(pic.width, pic.height);
  g.drawImage(
    pic,
    (224 - k * pic.width) / 2,
    (224 - k * pic.height) / 2,
    k * pic.width,
    k * pic.height,
  );
  const p = g.getImageData(0, 0, 224, 224).data,
    n = 224 ** 2,
    x = new Float32Array(3 * n);
  for (let j = 0; j < 3; j++)
    for (let i = 0; i < n; i++)
      x[j * n + i] =
        (p[4 * i + j] / 255 - [0.485, 0.456, 0.406][j]) /
        [0.229, 0.224, 0.225][j];
  const result = await classifier.run({
    [classifier.inputNames[0]]: new ort.Tensor("float32", x, [1, 3, 224, 224]),
  });
  const scores = result[classifier.outputNames[0]].data,
    top = Math.max(...scores),
    id = scores.indexOf(top);
  const probability = 1 / scores.reduce((a, b) => a + Math.exp(b - top), 0);
  if (probability < 0.09) return "general";
  if (id === 836 || id === 837) return "eyes";
  if (id === 711) return "perfume";
  return (
    Object.keys(groups).find((key) => groups[key].includes(id)) || "general"
  );
}

// Joint bilateral refinement restricted to the transition band of the matte.
function refine(ctx, w, h, original) {
  const frame = ctx.getImageData(0, 0, w, h),
    p = frame.data;
  const r = Math.max(1, Math.round(Math.max(w, h) / 520));
  for (let y = 2 * r; y < h - 2 * r; y++)
    for (let x = 2 * r; x < w - 2 * r; x++) {
      const i = 4 * (y * w + x),
        a = p[i + 3];
      if (a < 3 || a > 252) continue;
      let sum = 0,
        total = 0;
      for (let dy = -2; dy <= 2; dy++)
        for (let dx = -2; dx <= 2; dx++) {
          const j = i + 4 * r * (dy * w + dx);
          const distance =
            (original[i] - original[j]) ** 2 +
            (original[i + 1] - original[j + 1]) ** 2 +
            (original[i + 2] - original[j + 2]) ** 2;
          const weight =
            1 / (1 + distance / 480 + 0.24 * (dx * dx + dy * dy)) ** 2;
          sum += weight * p[j + 3];
          total += weight;
        }
      original[i + 3] = (sum / total - 137) * 1.62 + 128;
    }
  for (let i = 3; i < p.length; i += 4)
    p[i] = p[i] < 3 ? 0 : p[i] > 252 ? 255 : original[i];
  ctx.putImageData(frame, 0, 0);
}
