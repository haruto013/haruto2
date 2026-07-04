import * as THREE from 'three';

function box(w, h, d, color, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(
    new THREE.BoxGeometry(w, h, d),
    new THREE.MeshStandardMaterial({ color, roughness: 0.85 })
  );
  m.position.set(x, y, z);
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}

// 実寸ベース(m)の家具カタログ。w=幅(x)、d=奥行(z)、h=高さ(y)。原点は床面の中心。
export const CATALOG = {
  bedSingle: {
    name: 'シングルベッド', w: 0.97, d: 1.95, h: 0.45,
    build(g, { w, d }) {
      g.add(box(w, 0.22, d, 0x8a6a48, 0, 0.11, 0));
      g.add(box(w - 0.06, 0.18, d - 0.06, 0xf1ede2, 0, 0.31, 0));
      g.add(box(0.5, 0.09, 0.32, 0xffffff, 0, 0.44, -(d / 2 - 0.28)));
    },
  },
  bedDouble: {
    name: 'ダブルベッド', w: 1.4, d: 1.95, h: 0.45,
    build(g, { w, d }) {
      g.add(box(w, 0.22, d, 0x8a6a48, 0, 0.11, 0));
      g.add(box(w - 0.06, 0.18, d - 0.06, 0xf1ede2, 0, 0.31, 0));
      g.add(box(0.5, 0.09, 0.32, 0xffffff, -0.33, 0.44, -(d / 2 - 0.28)));
      g.add(box(0.5, 0.09, 0.32, 0xffffff, 0.33, 0.44, -(d / 2 - 0.28)));
    },
  },
  sofa2: {
    name: '2人掛けソファ', w: 1.6, d: 0.85, h: 0.75,
    build(g, { w, d }) {
      const c = 0x5f7387;
      g.add(box(w, 0.36, d - 0.16, c, 0, 0.18, 0.08));
      g.add(box(w, 0.46, 0.2, c, 0, 0.52, -(d / 2 - 0.1)));
      g.add(box(0.16, 0.54, d, c, -(w / 2 - 0.08), 0.27, 0));
      g.add(box(0.16, 0.54, d, c, w / 2 - 0.08, 0.27, 0));
    },
  },
  lowTable: {
    name: 'ローテーブル', w: 1.0, d: 0.5, h: 0.4,
    build(g, { w, d, h }) {
      g.add(box(w, 0.04, d, 0x9a7648, 0, h - 0.02, 0));
      for (const sx of [-1, 1])
        for (const sz of [-1, 1])
          g.add(box(0.05, h - 0.04, 0.05, 0x6e5232,
            sx * (w / 2 - 0.06), (h - 0.04) / 2, sz * (d / 2 - 0.06)));
    },
  },
  diningTable: {
    name: 'ダイニングテーブル', w: 1.35, d: 0.8, h: 0.72,
    build(g, { w, d, h }) {
      g.add(box(w, 0.04, d, 0xa8834f, 0, h - 0.02, 0));
      for (const sx of [-1, 1])
        for (const sz of [-1, 1])
          g.add(box(0.06, h - 0.04, 0.06, 0x77592f,
            sx * (w / 2 - 0.08), (h - 0.04) / 2, sz * (d / 2 - 0.08)));
    },
  },
  chair: {
    name: '椅子', w: 0.45, d: 0.5, h: 0.8,
    build(g, { w, d }) {
      g.add(box(w, 0.05, 0.45, 0x9a7648, 0, 0.44, 0.02));
      for (const sx of [-1, 1])
        for (const sz of [-1, 1])
          g.add(box(0.04, 0.42, 0.04, 0x6e5232,
            sx * (w / 2 - 0.05), 0.21, sz * 0.18 + 0.02));
      g.add(box(w, 0.38, 0.05, 0x9a7648, 0, 0.65, -(d / 2 - 0.05)));
    },
  },
  desk: {
    name: 'デスク', w: 1.2, d: 0.6, h: 0.72,
    build(g, { w, d, h }) {
      g.add(box(w, 0.04, d, 0xb08d5f, 0, h - 0.02, 0));
      g.add(box(0.04, h - 0.04, d - 0.05, 0x8f6f45, -(w / 2 - 0.04), (h - 0.04) / 2, 0));
      g.add(box(0.04, h - 0.04, d - 0.05, 0x8f6f45, w / 2 - 0.04, (h - 0.04) / 2, 0));
    },
  },
  shelf: {
    name: '本棚', w: 0.6, d: 0.3, h: 1.8,
    build(g, { w, d, h }) {
      const c = 0x8a6a48;
      g.add(box(0.025, h, d, c, -(w / 2 - 0.0125), h / 2, 0));
      g.add(box(0.025, h, d, c, w / 2 - 0.0125, h / 2, 0));
      g.add(box(w, 0.025, d, c, 0, h - 0.0125, 0));
      g.add(box(w, 0.05, d, c, 0, 0.025, 0));
      g.add(box(w, h, 0.02, 0x5c452c, 0, h / 2, -(d / 2 - 0.01)));
      g.add(box(w - 0.05, 0.02, d - 0.02, c, 0, h / 3, 0));
      g.add(box(w - 0.05, 0.02, d - 0.02, c, 0, (h / 3) * 2, 0));
    },
  },
  tvBoard: {
    name: 'テレビ台+TV', w: 1.2, d: 0.4, h: 1.15,
    build(g, { w, d }) {
      g.add(box(w, 0.45, d, 0x5b4a38, 0, 0.225, 0));
      g.add(box(1.0, 0.58, 0.05, 0x14171b, 0, 0.45 + 0.34, 0));
    },
  },
  fridge: {
    name: '冷蔵庫', w: 0.6, d: 0.65, h: 1.7,
    build(g, { w, d, h }) {
      g.add(box(w, h, d, 0xdfe3e6, 0, h / 2, 0));
      g.add(box(0.03, 0.5, 0.03, 0x8d9399, -(w / 2 - 0.09), 1.15, d / 2 + 0.01));
    },
  },
  rug: {
    name: 'ラグ', w: 1.9, d: 1.3, h: 0.02,
    build(g, { w, d }) {
      const m = box(w, 0.02, d, 0xb9c4b1, 0, 0.01, 0);
      m.castShadow = false;
      g.add(m);
    },
  },
};

export function createFurniture(type) {
  const def = CATALOG[type];
  if (!def) return null;
  const g = new THREE.Group();
  def.build(g, def);
  g.userData = {
    isFurniture: true,
    type,
    name: def.name,
    w: def.w,
    d: def.d,
    h: def.h,
  };
  return g;
}
