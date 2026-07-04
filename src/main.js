import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { buildRoom, disposeRoom } from './room.js';
import { CATALOG, createFurniture } from './furniture.js';

const STORAGE_KEY = 'room-viewer-state-v1';
const EYE_HEIGHT = 1.4;

// ---------- 基本セットアップ ----------
const wrap = document.getElementById('canvas-wrap');
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
wrap.appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0xdfe6ec);

const camera = new THREE.PerspectiveCamera(62, 1, 0.05, 100);

scene.add(new THREE.HemisphereLight(0xffffff, 0xb8a88f, 0.85));
const sun = new THREE.DirectionalLight(0xfff2dd, 1.4);
sun.position.set(4, 7, 3);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.camera.left = -8;
sun.shadow.camera.right = 8;
sun.shadow.camera.top = 8;
sun.shadow.camera.bottom = -8;
sun.shadow.camera.near = 1;
sun.shadow.camera.far = 25;
scene.add(sun);

// ---------- 状態 ----------
let roomConfig = { width: 3.6, depth: 2.7, height: 2.4 };
let roomGroup = null;
const furnitureGroup = new THREE.Group();
scene.add(furnitureGroup);

let mode = 'orbit'; // 'orbit' | 'walk'
let selected = null;
let selHelper = null;
let dragging = null;
const dragOffset = new THREE.Vector3();
const walk = { yaw: 0, pitch: 0, pos: new THREE.Vector3(0, EYE_HEIGHT, 0), looking: false, lastX: 0, lastY: 0 };
const keys = new Set();

const orbit = new OrbitControls(camera, renderer.domElement);
orbit.target.set(0, 0.7, 0);
orbit.maxPolarAngle = Math.PI * 0.495;
orbit.enableDamping = true;

const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();
const floorPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
const clock = new THREE.Clock();

// ---------- UI要素 ----------
const el = (id) => document.getElementById(id);
const inWidth = el('in-width');
const inDepth = el('in-depth');
const inHeight = el('in-height');

// ---------- 部屋 ----------
function rebuildRoom() {
  if (roomGroup) {
    scene.remove(roomGroup);
    disposeRoom(roomGroup);
  }
  roomGroup = buildRoom(roomConfig);
  scene.add(roomGroup);
  furnitureGroup.children.forEach(clampToRoom);
  el('room-info').textContent =
    `${roomConfig.width.toFixed(1)}m × ${roomConfig.depth.toFixed(1)}m` +
    `(約${(roomConfig.width * roomConfig.depth / 1.62).toFixed(1)}畳)`;
}

function applyRoomInputs() {
  inWidth.value = roomConfig.width;
  inDepth.value = roomConfig.depth;
  inHeight.value = roomConfig.height;
}

// ---------- 家具 ----------
function addFurniture(type, x = 0, z = 0, ry = 0) {
  const g = createFurniture(type);
  if (!g) return null;
  g.position.set(x, 0, z);
  g.rotation.y = ry;
  clampToRoom(g);
  furnitureGroup.add(g);
  return g;
}

function clampToRoom(g) {
  const { w, d } = g.userData;
  const ry = g.rotation.y;
  const halfX = (Math.abs(Math.cos(ry)) * w + Math.abs(Math.sin(ry)) * d) / 2;
  const halfZ = (Math.abs(Math.sin(ry)) * w + Math.abs(Math.cos(ry)) * d) / 2;
  const mx = Math.max(0, roomConfig.width / 2 - halfX);
  const mz = Math.max(0, roomConfig.depth / 2 - halfZ);
  g.position.x = THREE.MathUtils.clamp(g.position.x, -mx, mx);
  g.position.z = THREE.MathUtils.clamp(g.position.z, -mz, mz);
}

function select(g) {
  if (selected === g) return;
  deselect();
  selected = g;
  selHelper = new THREE.BoxHelper(g, 0xffaa33);
  scene.add(selHelper);
  const u = g.userData;
  el('sel-info').textContent =
    `${u.name}(幅${Math.round(u.w * 100)} × 奥行${Math.round(u.d * 100)} × 高さ${Math.round(u.h * 100)} cm)`;
  el('sel-section').hidden = false;
}

function deselect() {
  if (selHelper) {
    scene.remove(selHelper);
    selHelper.geometry.dispose();
    selHelper.material.dispose();
    selHelper = null;
  }
  selected = null;
  el('sel-section').hidden = true;
}

function rotateSelected() {
  if (!selected) return;
  selected.rotation.y += Math.PI / 12;
  clampToRoom(selected);
  saveState();
}

function deleteSelected() {
  if (!selected) return;
  const g = selected;
  deselect();
  furnitureGroup.remove(g);
  g.traverse((o) => {
    if (o.geometry) o.geometry.dispose();
    if (o.material) o.material.dispose();
  });
  saveState();
}

// ---------- 視点 ----------
function setMode(next) {
  mode = next;
  el('btn-orbit').classList.toggle('active', mode === 'orbit');
  el('btn-walk').classList.toggle('active', mode === 'walk');
  orbit.enabled = mode === 'orbit';
  if (mode === 'walk') {
    walk.pos.set(0, EYE_HEIGHT, Math.max(0, roomConfig.depth / 2 - 0.5));
    walk.yaw = 0;
    walk.pitch = 0;
    el('mode-hint').textContent = 'ドラッグ:見回す / WASD・矢印キー:移動';
  } else {
    resetOrbitView();
    el('mode-hint').textContent = 'ドラッグ:回転 / ホイール:ズーム / 家具はドラッグで移動、Rキーで回転';
  }
}

function resetOrbitView() {
  camera.position.set(
    roomConfig.width * 1.1 + 1.2,
    roomConfig.height * 2.2,
    roomConfig.depth * 1.2 + 1.2
  );
  orbit.target.set(0, 0.7, 0);
  orbit.update();
}

// ---------- 保存・復元 ----------
function saveState() {
  const items = furnitureGroup.children.map((g) => ({
    type: g.userData.type,
    x: +g.position.x.toFixed(3),
    z: +g.position.z.toFixed(3),
    ry: +g.rotation.y.toFixed(4),
  }));
  localStorage.setItem(STORAGE_KEY, JSON.stringify({ roomConfig, items }));
}

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return false;
    const data = JSON.parse(raw);
    if (data.roomConfig) roomConfig = { ...roomConfig, ...data.roomConfig };
    (data.items || []).forEach((it) => addFurniture(it.type, it.x, it.z, it.ry));
    return true;
  } catch {
    return false;
  }
}

function defaultLayout() {
  const { width: w, depth: d } = roomConfig;
  addFurniture('bedSingle', -(w / 2) + 0.55, -(d / 2) + 1.05, 0);
  addFurniture('desk', 0.75, -(d / 2) + 0.35, 0);
  addFurniture('shelf', w / 2 - 0.2, 0.45, -Math.PI / 2);
  addFurniture('rug', 0, 0.55, 0);
  saveState();
}

function resetAll() {
  deselect();
  [...furnitureGroup.children].forEach((g) => furnitureGroup.remove(g));
  localStorage.removeItem(STORAGE_KEY);
  roomConfig = { width: 3.6, depth: 2.7, height: 2.4 };
  applyRoomInputs();
  rebuildRoom();
  defaultLayout();
  resetOrbitView();
}

// ---------- ポインタ操作 ----------
function setPointer(e) {
  const rect = renderer.domElement.getBoundingClientRect();
  pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
  pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
}

function findFurnitureRoot(obj) {
  while (obj && obj.parent !== furnitureGroup) obj = obj.parent;
  return obj && obj.parent === furnitureGroup ? obj : null;
}

renderer.domElement.addEventListener('pointerdown', (e) => {
  renderer.domElement.setPointerCapture(e.pointerId);
  if (mode === 'walk') {
    walk.looking = true;
    walk.lastX = e.clientX;
    walk.lastY = e.clientY;
    return;
  }
  setPointer(e);
  raycaster.setFromCamera(pointer, camera);
  const hits = raycaster.intersectObjects(furnitureGroup.children, true);
  const root = hits.length ? findFurnitureRoot(hits[0].object) : null;
  if (root) {
    select(root);
    const pt = new THREE.Vector3();
    if (raycaster.ray.intersectPlane(floorPlane, pt)) {
      dragging = root;
      dragOffset.subVectors(root.position, pt);
      orbit.enabled = false;
    }
  } else {
    deselect();
  }
});

renderer.domElement.addEventListener('pointermove', (e) => {
  if (mode === 'walk' && walk.looking) {
    walk.yaw -= (e.clientX - walk.lastX) * 0.005;
    walk.pitch = THREE.MathUtils.clamp(
      walk.pitch - (e.clientY - walk.lastY) * 0.005, -1.4, 1.4);
    walk.lastX = e.clientX;
    walk.lastY = e.clientY;
    return;
  }
  if (dragging) {
    setPointer(e);
    raycaster.setFromCamera(pointer, camera);
    const pt = new THREE.Vector3();
    if (raycaster.ray.intersectPlane(floorPlane, pt)) {
      dragging.position.x = pt.x + dragOffset.x;
      dragging.position.z = pt.z + dragOffset.z;
      clampToRoom(dragging);
    }
  }
});

function endPointer() {
  walk.looking = false;
  if (dragging) {
    dragging = null;
    saveState();
  }
  orbit.enabled = mode === 'orbit';
}
renderer.domElement.addEventListener('pointerup', endPointer);
renderer.domElement.addEventListener('pointercancel', endPointer);

// ---------- キーボード ----------
window.addEventListener('keydown', (e) => {
  if (document.activeElement && document.activeElement.tagName === 'INPUT') return;
  const k = e.key.toLowerCase();
  if (k === 'r') rotateSelected();
  if (e.key === 'Delete' || e.key === 'Backspace') deleteSelected();
  keys.add(k);
});
window.addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase()));

function updateWalk(dt) {
  const speed = 1.6 * dt;
  const fx = -Math.sin(walk.yaw), fz = -Math.cos(walk.yaw);
  const rx = Math.cos(walk.yaw), rz = -Math.sin(walk.yaw);
  let mx = 0, mz = 0;
  if (keys.has('w') || keys.has('arrowup')) { mx += fx; mz += fz; }
  if (keys.has('s') || keys.has('arrowdown')) { mx -= fx; mz -= fz; }
  if (keys.has('d') || keys.has('arrowright')) { mx += rx; mz += rz; }
  if (keys.has('a') || keys.has('arrowleft')) { mx -= rx; mz -= rz; }
  walk.pos.x = THREE.MathUtils.clamp(
    walk.pos.x + mx * speed, -(roomConfig.width / 2 - 0.25), roomConfig.width / 2 - 0.25);
  walk.pos.z = THREE.MathUtils.clamp(
    walk.pos.z + mz * speed, -(roomConfig.depth / 2 - 0.25), roomConfig.depth / 2 - 0.25);
}

// ---------- UI 配線 ----------
function initUI() {
  el('btn-orbit').addEventListener('click', () => setMode('orbit'));
  el('btn-walk').addEventListener('click', () => setMode('walk'));
  el('btn-rotate').addEventListener('click', rotateSelected);
  el('btn-delete').addEventListener('click', deleteSelected);
  el('btn-reset').addEventListener('click', resetAll);

  const buttons = el('furniture-buttons');
  for (const [type, def] of Object.entries(CATALOG)) {
    const b = document.createElement('button');
    b.innerHTML = `${def.name}<span>${Math.round(def.w * 100)}×${Math.round(def.d * 100)}cm</span>`;
    b.addEventListener('click', () => {
      const g = addFurniture(type, (Math.random() - 0.5) * 0.6, (Math.random() - 0.5) * 0.6);
      if (g) {
        select(g);
        saveState();
      }
    });
    buttons.appendChild(b);
  }

  const onRoomInput = () => {
    roomConfig.width = parseFloat(inWidth.value) || roomConfig.width;
    roomConfig.depth = parseFloat(inDepth.value) || roomConfig.depth;
    roomConfig.height = parseFloat(inHeight.value) || roomConfig.height;
    rebuildRoom();
    saveState();
  };
  [inWidth, inDepth, inHeight].forEach((i) => i.addEventListener('change', onRoomInput));

  const presets = { 6: [3.6, 2.7], 8: [3.6, 3.6], 10: [4.5, 3.6] };
  document.querySelectorAll('[data-preset]').forEach((b) => {
    b.addEventListener('click', () => {
      const [w, d] = presets[b.dataset.preset];
      roomConfig.width = w;
      roomConfig.depth = d;
      applyRoomInputs();
      rebuildRoom();
      resetOrbitView();
      saveState();
    });
  });
}

// ---------- リサイズ・描画ループ ----------
function resize() {
  const w = wrap.clientWidth, h = wrap.clientHeight;
  renderer.setSize(w, h);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
}
window.addEventListener('resize', resize);

function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.1);
  if (mode === 'walk') {
    updateWalk(dt);
    camera.position.copy(walk.pos);
    camera.rotation.set(walk.pitch, walk.yaw, 0, 'YXZ');
  } else {
    orbit.update();
  }
  if (selHelper) selHelper.update();
  renderer.render(scene, camera);
}

// ---------- 起動 ----------
initUI();
const restored = loadState();
applyRoomInputs();
rebuildRoom();
if (!restored) defaultLayout();
setMode('orbit');
resize();
animate();
