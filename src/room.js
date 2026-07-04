import * as THREE from 'three';

// 部屋の3Dモデルを組み立てる。壁・天井は内向きの片面メッシュにしてあるので、
// 俯瞰視点では手前の壁が自動的に透けて中が見える(ドールハウス表示)。
export function buildRoom({ width: w, depth: d, height: h }) {
  const g = new THREE.Group();

  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(w, d),
    new THREE.MeshStandardMaterial({ color: 0xc9b088, roughness: 0.9 })
  );
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  g.add(floor);

  const wallMat = new THREE.MeshStandardMaterial({
    color: 0xf3efe7,
    roughness: 0.95,
    side: THREE.FrontSide,
  });
  const mkWall = (pw, x, z, ry) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(pw, h), wallMat);
    m.position.set(x, h / 2, z);
    m.rotation.y = ry;
    m.receiveShadow = true;
    g.add(m);
  };
  mkWall(w, 0, -d / 2, 0);            // 北
  mkWall(w, 0, d / 2, Math.PI);       // 南
  mkWall(d, -w / 2, 0, Math.PI / 2);  // 西
  mkWall(d, w / 2, 0, -Math.PI / 2);  // 東

  const ceil = new THREE.Mesh(
    new THREE.PlaneGeometry(w, d),
    new THREE.MeshStandardMaterial({ color: 0xf8f6f1, side: THREE.FrontSide })
  );
  ceil.rotation.x = Math.PI / 2;
  ceil.position.y = h;
  g.add(ceil);

  // 窓(北壁の中央)
  const winW = Math.min(1.65, w - 1);
  const winCy = 1.45;
  const frame = new THREE.Mesh(
    new THREE.PlaneGeometry(winW + 0.12, 1.22),
    new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.6 })
  );
  frame.position.set(0, winCy, -d / 2 + 0.006);
  g.add(frame);
  const glass = new THREE.Mesh(
    new THREE.PlaneGeometry(winW, 1.1),
    new THREE.MeshStandardMaterial({
      color: 0xbfdff2,
      emissive: 0x9cc4de,
      emissiveIntensity: 0.6,
      roughness: 0.2,
    })
  );
  glass.position.set(0, winCy, -d / 2 + 0.012);
  g.add(glass);

  // ドア(東壁の南寄り)
  const doorZ = d / 2 - 0.8;
  const door = new THREE.Mesh(
    new THREE.PlaneGeometry(0.78, 1.96),
    new THREE.MeshStandardMaterial({ color: 0x9c7a52, roughness: 0.8 })
  );
  door.position.set(w / 2 - 0.008, 0.98, doorZ);
  door.rotation.y = -Math.PI / 2;
  g.add(door);
  const knob = new THREE.Mesh(
    new THREE.SphereGeometry(0.025, 12, 12),
    new THREE.MeshStandardMaterial({ color: 0xcfcfcf, roughness: 0.3 })
  );
  knob.position.set(w / 2 - 0.03, 1.0, doorZ + 0.3);
  g.add(knob);

  return g;
}

export function disposeRoom(group) {
  group.traverse((o) => {
    if (o.geometry) o.geometry.dispose();
    if (o.material) o.material.dispose();
  });
}
