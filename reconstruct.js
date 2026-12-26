import * as T from "three";
import { MarchingCubes } from "three/examples/jsm/objects/MarchingCubes.js";
import { GLTFExporter } from "three/examples/jsm/exporters/GLTFExporter.js";
const limit = (x) => Math.min(0.988, Math.max(0.012, x));
const lite = navigator.deviceMemory <= 4 || navigator.hardwareConcurrency <= 4;
const wait = () => new Promise((r) => setTimeout(r, 0));

// Adjacent triangles share a grid edge before atlas seams duplicate vertices.
// Relax the shared positions and normals together to suppress voxel stair steps.
function relax(positions, normals, size) {
  const ids = new Map(),
    vertices = new Uint32Array(positions.length / 3);
  const stride = size * 2 + 2;
  for (let i = 0; i < positions.length; i += 3) {
    const key =
      Math.round((positions[i] + 1) * size) +
      stride *
        (Math.round((positions[i + 1] + 1) * size) +
          stride * Math.round((positions[i + 2] + 1) * size));
    if (!ids.has(key)) ids.set(key, ids.size);
    vertices[i / 3] = ids.get(key);
  }
  const sums = new Float32Array(ids.size * 3),
    counts = new Uint32Array(ids.size);
  for (const j of vertices) counts[j] += 2;
  for (const values of [positions, normals]) {
    for (let pass = 0; pass < 4; pass++) {
      sums.fill(0);
      for (let i = 0; i < vertices.length; i += 3) {
        for (let j = 0; j < 3; j++) {
          const id = vertices[i + j] * 3;
          for (let d = 0; d < 3; d++)
            sums[id + d] +=
              values[(i + ((j + 1) % 3)) * 3 + d] +
              values[(i + ((j + 2) % 3)) * 3 + d];
        }
      }
      for (let i = 0; i < vertices.length; i++) {
        const id = vertices[i];
        for (let d = 0; d < 3; d++)
          values[i * 3 + d] =
            0.4 * values[i * 3 + d] + (0.6 * sums[id * 3 + d]) / counts[id];
      }
    }
  }
}

// Group disconnected triangle islands before export. UV seams duplicate
// vertices, so weld by the exact shared position for connectivity only.
function islands(mesh) {
  const { position, normal, uv } = mesh.geometry.attributes;
  const parents = Int32Array.from({ length: position.count / 3 }, (_, i) => i),
    seen = new Map();
  function root(i) {
    while (parents[i] !== i) {
      parents[i] = parents[parents[i]];
      i = parents[i];
    }
    return i;
  }
  const bits = new Uint32Array(
    position.array.buffer,
    position.array.byteOffset,
    position.array.length,
  );
  for (let i = 0; i < position.count; i++) {
    const k = i * 3,
      key = bits[k] + "," + bits[k + 1] + "," + bits[k + 2],
      triangle = Math.floor(i / 3);
    if (seen.has(key)) parents[root(triangle)] = root(seen.get(key));
    else seen.set(key, triangle);
  }
  const parts = new Map();
  for (let i = 0; i < parents.length; i++) {
    const id = root(i);
    if (!parts.has(id)) parts.set(id, []);
    parts.get(id).push(i);
  }
  const sorted = [...parts.values()].sort((a, b) => b.length - a.length);
  if (sorted.length < 2 || sorted[1].length < parents.length * 0.003)
    return mesh;
  const group = new T.Group();
  for (let i = sorted.length - 1; i > 0; i--)
    if (i > 15 || sorted[i].length < parents.length * 0.003) {
      for (const tri of sorted.pop()) sorted[0].push(tri);
    }
  for (const triangles of sorted) {
    const geo = new T.BufferGeometry();
    for (const [name, attr] of Object.entries({ position, normal, uv })) {
      const step = attr.itemSize * 3,
        a = new Float32Array(triangles.length * step);
      triangles.forEach((tri, j) =>
        a.set(attr.array.subarray(tri * step, tri * step + step), j * step),
      );
      geo.setAttribute(name, new T.BufferAttribute(a, attr.itemSize));
    }
    const piece = new T.Mesh(geo, mesh.material);
    piece.name = "Part " + (group.children.length + 1);
    group.add(piece);
  }
  return group;
}

// Level, equally spaced orthographic turntable views. Trimmed silhouette height
// supplies the scale. The optional last pair looks down and up respectively.
export async function reconstruct(rows, caps, progress) {
  const count = rows.length - (caps ? 2 : 0);
  if (count < 4 || rows.some((r) => !r.isolated)) throw Error("input");
  const ratios = rows.slice(0, count).map((r) => r.pic.width / r.pic.height);
  const scale = 1.58 / Math.max(1, ...ratios);
  const N = lite ? 64 : 100,
    side = lite ? 448 : 896,
    cols = Math.ceil(Math.sqrt(rows.length));
  const atlas = document.createElement("canvas");
  atlas.width = cols * side;
  atlas.height = Math.ceil(rows.length / cols) * side;
  const ctx = atlas.getContext("2d");
  const views = rows.map(({ pic }, i) => {
    const a = (2 * Math.PI * i) / count,
      cap = i < count ? 0 : i === count ? 1 : -1;
    const x = (i % cols) * side,
      y = Math.floor(i / cols) * side;
    const mask = document.createElement("canvas");
    mask.width = mask.height = 256;
    const m = mask.getContext("2d");
    m.drawImage(pic, 0, 0, 256, 256);
    const pixels = m.getImageData(0, 0, 256, 256).data;
    ctx.fillStyle = rows[0].color;
    ctx.fillRect(x, y, side, side);
    ctx.drawImage(pic, x, y, side, side);
    return {
      x,
      y,
      pixels,
      cap,
      s: Math.sin(a),
      c: Math.cos(a),
      w: scale * ratios[cap ? 0 : i],
      h: cap ? (scale * ratios[0] * pic.height) / pic.width : scale,
    };
  });
  const material = new T.MeshStandardMaterial({
    roughness: 0.48,
    metalness: 0.06,
  });
  const budget = lite ? 80000 : 170000;
  const field = new MarchingCubes(N, material, false, false, budget);
  field.isolation = 0.5;
  let occupied = 0;
  for (let z = 2; z < N - 2; z++) {
    const Z = (z * 2) / N - 1;
    for (let y = 2; y < N - 2; y++) {
      const Y = (y * 2) / N - 1;
      if (Math.abs(Y) > scale / 2) continue;
      for (let x = 2; x < N - 2; x++) {
        const X = (x * 2) / N - 1;
        let inside = true;
        for (const v of views) {
          const u = 0.5 + (v.cap ? X : X * v.c - Z * v.s) / v.w;
          const t = 0.5 + (v.cap ? Z * v.cap : -Y) / v.h;
          if (
            u < 0 ||
            u >= 1 ||
            t < 0 ||
            t >= 1 ||
            v.pixels[4 * (((u * 256) | 0) + 256 * ((t * 256) | 0)) + 3] < 110
          ) {
            inside = false;
            break;
          }
        }
        if (inside) {
          field.field[x + N * (y + N * z)] = 1;
          occupied++;
        }
      }
    }
    if (z % 10 === 0) {
      progress(10 + (z / N) * 55);
      await wait();
    }
  }
  if (occupied < 120) throw Error("empty");
  field.blur(0.86);
  field.blur(0.75);
  field.update();
  if (!field.count || field.count >= budget * 3) throw Error("mesh");
  progress(73);
  await wait();
  const geometry = new T.BufferGeometry();
  for (const key of ["position", "normal"])
    geometry.setAttribute(
      key,
      new T.BufferAttribute(
        field.geometry.attributes[key].array.slice(0, field.count * 3),
        3,
      ),
    );
  field.geometry.dispose();
  relax(
    geometry.attributes.position.array,
    geometry.attributes.normal.array,
    N,
  );
  geometry.normalizeNormals();
  const p = geometry.attributes.position.array,
    n = geometry.attributes.normal.array;
  const uv = new Float32Array(field.count * 2);
  // Select one source camera per triangle to keep each face in one atlas tile.
  for (let i = 0; i < p.length; i += 9) {
    const nx = n[i] + n[i + 3] + n[i + 6],
      ny = n[i + 1] + n[i + 4] + n[i + 7],
      nz = n[i + 2] + n[i + 5] + n[i + 8];
    let best = -Infinity,
      v;
    for (const candidate of views) {
      const score = candidate.cap
        ? ny * candidate.cap
        : nx * candidate.s + nz * candidate.c;
      if (score > best) {
        best = score;
        v = candidate;
      }
    }
    for (let j = i; j < i + 9; j += 3) {
      const u = 0.5 + (v.cap ? p[j] : p[j] * v.c - p[j + 2] * v.s) / v.w;
      const t = 0.5 + (v.cap ? p[j + 2] * v.cap : -p[j + 1]) / v.h;
      uv[(j / 3) * 2] = (v.x + side * limit(u)) / atlas.width;
      uv[(j / 3) * 2 + 1] = 1 - (v.y + side * limit(t)) / atlas.height;
    }
  }
  geometry.setAttribute("uv", new T.BufferAttribute(uv, 2));
  geometry.computeBoundingBox();
  const dims = geometry.boundingBox.getSize(new T.Vector3());
  geometry.center();
  const texture = new T.CanvasTexture(atlas);
  texture.colorSpace = T.SRGBColorSpace;
  material.map = texture;
  const mesh = new T.Mesh(geometry, material);
  mesh.name = "Katino product";
  const scene = new T.Scene(),
    camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 10);
  camera.position.z = 4;
  const key = new T.DirectionalLight(0xfff7f1, 1.9);
  const rim = new T.DirectionalLight(0xffe6c6, 2.4);
  rim.position.set(3, 2, -3);
  scene.add(mesh, new T.HemisphereLight(0xffffff, 0xddd8ee, 2.05), key, rim);
  progress(90);
  await wait();
  const renderer = new T.WebGLRenderer({
    alpha: true,
    antialias: true,
    preserveDrawingBuffer: true,
  });
  // Softer moving key and a rear strip light keep form legible during orbit.
  const strip = new T.DirectionalLight(0xffefcf, 1.05);
  scene.add(strip);
  const width = Math.max(dims.x, dims.z),
    height = dims.y;
  function draw(g, w, h, yaw, pitch, power, az, mini) {
    const pixel = mini
      ? 152
      : Math.min(
          lite ? 1024 : 1800,
          Math.ceil((Math.max(g.canvas.width, g.canvas.height) * 0.72) / 64) *
            64,
        );
    const length = Math.max(width, height) * 1.32;
    if (renderer.domElement.width !== pixel)
      renderer.setSize(pixel, pixel, false);
    camera.left = camera.bottom = -length / 2;
    camera.right = camera.top = length / 2;
    camera.updateProjectionMatrix();
    key.position.set(Math.sin(az * 0.01745) * 4, 3, 4);
    key.intensity = power * 0.025;
    strip.position.set(-4, 1.5 + Math.cos(yaw), -1 + 2 * Math.sin(yaw));
    strip.intensity = power * 0.013;
    rim.intensity = power * 0.032;
    rim.position.set(3 * Math.cos(0.4 * yaw), 2, -3);
    mesh.rotation.set(pitch, -yaw, 0, "XYZ");
    renderer.render(scene, camera);
    const d = length * Math.min(w / width, h / height);
    g.drawImage(renderer.domElement, -d / 2, -d / 2, d, d);
  }
  return {
    width,
    height,
    count,
    draw,
    async save() {
      const product = mesh.clone();
      product.rotation.set(0, 0, 0);
      const data = await new GLTFExporter().parseAsync(islands(product), {
        binary: true,
      });
      return new Blob([data], { type: "model/gltf-binary" });
    },
    dispose() {
      renderer.dispose();
      renderer.forceContextLoss();
      texture.dispose();
      material.dispose();
      geometry.dispose();
    },
  };
}
