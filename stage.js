import * as T from "three";
let renderer, scene, camera, ring, base;
function setup() {
  renderer = new T.WebGLRenderer({ alpha: true, antialias: true });
  scene = new T.Scene();
  camera = new T.PerspectiveCamera(42, 1, 0.1, 80);
  const mat = new T.MeshStandardMaterial({
    color: 0xc2aca0,
    metalness: 0.63,
    roughness: 0.36,
  });
  ring = new T.Mesh(new T.TorusGeometry(2.05, 0.042, 12, 100), mat);
  base = new T.Mesh(new T.CylinderGeometry(1.43, 1.55, 0.65, 96), mat);
  base.position.y = -1.87;
  const key = new T.DirectionalLight(0xffead5, 4);
  key.position.set(3, 4, 2);
  scene.add(key, new T.AmbientLight(0xffffff, 0.55), base, ring);
}
export function stage(g, h, t, mode, dust = true) {
  if (renderer === undefined)
    try {
      setup();
    } catch {
      renderer = null;
    }
  if (renderer) {
    if (
      renderer.domElement.height !== Math.ceil(h / 2) ||
      renderer.domElement.width !== 360
    ) {
      renderer.setSize(360, Math.ceil(h / 2));
      camera.aspect = 720 / h;
      camera.updateProjectionMatrix();
    }
    camera.position.set(Math.sin(t * 5) * 1.2, 0.65, 6);
    camera.lookAt(0, 0, 0);
    ring.rotation.set(0.35, t * 2 - 0.8, 0.2);
    renderer.render(scene, camera);
    g.drawImage(renderer.domElement, 0, 0, 720, h);
  }
  g.save();
  g.globalCompositeOperation = "screen";
  if (mode === 0) {
    for (let j = 0; j < 52; j++) {
      let p = (j * 0.618 + t * 0.7) % 1,
        x = 360 + Math.sin(j * 0.5 + p * 6) * 315,
        y = h * (1 - p),
        r = 65 + p * 178;
      let fog = g.createRadialGradient(x, y, 0, x, y, r);
      fog.addColorStop(0, "#e6d9cd22");
      fog.addColorStop(1, "#ffffff00");
      g.globalAlpha = Math.sin(p * Math.PI);
      g.fillStyle = fog;
      g.fillRect(x - r, y - r, 2 * r, 2 * r);
    }
  } else if (mode === 1) {
    for (let j = 0; j < 35; j++) {
      let p = (j / 35 + t * 1.7) % 1;
      g.strokeStyle = "rgba(180,235,255," + 0.35 * (1 - p) + ")";
      g.lineWidth = 1 + Math.sin(p * 43);
      g.beginPath();
      g.ellipse(360, h * 0.79, 650 * p, h * 0.17 * p, 0, 0, Math.PI * 2);
      g.stroke();
    }
  } else if (dust) {
    g.fillStyle = "#ffeac7";
    for (let j = 0; j < 130; j++) {
      let p = (j * 0.731 + t * 0.65) % 1;
      g.globalAlpha = 0.56 * Math.sin(Math.PI * p);
      g.beginPath();
      g.arc(
        ((j * 137) % 720) + 22 * Math.sin(p * 6 + j),
        h * (1 - p),
        0.6 + (j % 4) * 0.6,
        0,
        7,
      );
      g.fill();
    }
  }
  g.restore();
}
