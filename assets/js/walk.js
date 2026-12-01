// First-person walk through a dig site. Original code using the vendored three.js (MIT, see THREE-LICENSE.txt).
import * as THREE from "./three.module.js";

const box = document.getElementById("walk-box");
const hint = document.getElementById("walk-hint");
const DATA = window.WALK_DATA || [];

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
box.appendChild(renderer.domElement);
renderer.domElement.style.width = "100%";
renderer.domElement.style.height = "100%";
renderer.domElement.style.display = "block";

const scene = new THREE.Scene();
scene.background = new THREE.Color("#101614");
scene.fog = new THREE.Fog("#101614", 60, 220);
const camera = new THREE.PerspectiveCamera(70, 16 / 9, 0.1, 400);
camera.position.set(0, 1.7, 14);

scene.add(new THREE.HemisphereLight("#e7ecd8", "#1b1712", 1.1));
const sun = new THREE.DirectionalLight("#fff0d0", 0.8);
sun.position.set(-20, 30, 10);
scene.add(sun);

const ground = new THREE.Mesh(
  new THREE.PlaneGeometry(400, 400),
  new THREE.MeshLambertMaterial({ color: "#2a2118" })
);
ground.rotation.x = -Math.PI / 2;
scene.add(ground);

// Each silhouette: tinted to cream from its alpha, so it reads on dark ground.
const CREAM = [231, 220, 192];
function sprite(src, metres) {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      // Draw the whole file, then crop to the animal's own outline (drop empty margins),
      // so the plane's width is the body length and its bottom edge is the feet.
      const W0 = 1024, H0 = Math.round(W0 * img.naturalHeight / img.naturalWidth);
      const full = document.createElement("canvas");
      full.width = W0; full.height = H0;
      const fg = full.getContext("2d");
      fg.drawImage(img, 0, 0, W0, H0);
      const d0 = fg.getImageData(0, 0, W0, H0).data;
      let x0 = W0, x1 = 0, y0 = H0, y1 = 0;
      for (let y = 0; y < H0; y++) for (let x = 0; x < W0; x++) {
        if (d0[(y * W0 + x) * 4 + 3] > 40) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
      }
      const cw = Math.max(1, x1 - x0 + 1), ch = Math.max(1, y1 - y0 + 1);
      const W = 512, H = Math.round(W * ch / cw);
      const c = document.createElement("canvas");
      c.width = W; c.height = H;
      const g = c.getContext("2d");
      g.drawImage(full, x0, y0, cw, ch, 0, 0, W, H);
      const d = g.getImageData(0, 0, W, H);
      for (let i = 0; i < d.data.length; i += 4) {
        d.data[i] = CREAM[0]; d.data[i + 1] = CREAM[1]; d.data[i + 2] = CREAM[2];
      }
      g.putImageData(d, 0, 0);
      const tex = new THREE.CanvasTexture(c);
      tex.colorSpace = THREE.SRGBColorSpace;
      const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, alphaTest: 0.4, side: THREE.DoubleSide });
      const h = metres * (H / W);
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(metres, h), mat);
      mesh.userData.h = h;
      resolve(mesh);
    };
    img.onerror = () => resolve(null);
    img.src = "/assets/silhouettes/" + src;
  });
}

const animals = [];
// A 1.7 m person-height post at the front, so sizes read against something human.
const post = new THREE.Mesh(new THREE.BoxGeometry(0.3, 1.7, 0.3), new THREE.MeshBasicMaterial({ color: "#9E3B2A" }));
post.position.set(0, 0.85, 6);
scene.add(post);
const COLS = 5, GAP = 24;
DATA.forEach((row, i) => {
  const col = i % COLS, line = Math.floor(i / COLS);
  const x = (col - (COLS - 1) / 2) * GAP;
  const z = -20 - line * 26;
  sprite(row.img, row.m).then((mesh) => {
    if (!mesh) return;
    mesh.position.set(x, mesh.userData.h / 2, z);
    scene.add(mesh);
    animals.push(mesh);
  });
});

// Look and walk
let yaw = 0, pitch = 0, locked = false;
const keys = {};
const SPEED = 7;
function resize() {
  const w = box.clientWidth, h = box.clientHeight;
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
}
window.addEventListener("resize", resize);
resize();

function start() {
  hint.textContent = "Esc frees the mouse. WASD or arrow keys walk.";
  renderer.domElement.requestPointerLock && renderer.domElement.requestPointerLock();
}
box.addEventListener("click", start);
document.addEventListener("pointerlockchange", () => { locked = document.pointerLockElement === renderer.domElement; });
document.addEventListener("mousemove", (e) => {
  if (!locked) return;
  yaw -= e.movementX * 0.002;
  pitch = Math.max(-1.2, Math.min(1.2, pitch - e.movementY * 0.002));
});
document.addEventListener("keydown", (e) => { keys[e.code] = true; });
document.addEventListener("keyup", (e) => { keys[e.code] = false; });

let last = performance.now(), t = 0;
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now; t += dt;
  const fwd = (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0);
  const side = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0);
  if (fwd || side) {
    const sin = Math.sin(yaw), cos = Math.cos(yaw);
    camera.position.x += (-sin * fwd + cos * side) * SPEED * dt;
    camera.position.z += (-cos * fwd - sin * side) * SPEED * dt;
  }
  camera.position.x = Math.max(-190, Math.min(190, camera.position.x));
  camera.position.z = Math.max(-190, Math.min(190, camera.position.z));
  camera.rotation.set(pitch, yaw, 0, "YXZ");
  // Silhouettes turn to face the viewer, with a slow sway so the field is not frozen.
  animals.forEach((m) => { m.rotation.y = Math.atan2(camera.position.x - m.position.x, camera.position.z - m.position.z); });
  renderer.render(scene, camera);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
