import * as THREE from 'three';

/** シンプルなボックス台・ひな壇（steps 段。手前（+z）が低い）。白い箱に、少し明るい天板を載せただけの形 */
const shared = (m) => ((m.userData.shared = true), m);
const BODY = shared(new THREE.MeshStandardMaterial({ color: 0xd9dcde, roughness: 0.85 }));
const TOP = shared(new THREE.MeshStandardMaterial({ color: 0xf4f5f4, roughness: 0.6 }));

export function buildStandBox(g, def) {
  const { w, h, d } = def.size;
  const n = def.steps ?? 1;
  const run = d / n;
  const topT = Math.min(0.03, h / n / 2);
  const box = (bw, bh, bd, material, y, z) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, bd), material);
    m.position.set(0, y, z);
    m.castShadow = m.receiveShadow = true;
    g.add(m);
  };
  for (let k = 0; k < n; k++) {
    const top = (h * (k + 1)) / n;
    const z = d / 2 - run * (k + 0.5);
    box(w - 0.02, top - topT, run - (n > 1 ? 0 : 0.02), BODY, (top - topT) / 2, z - (n > 1 ? 0.01 : 0));
    box(w, topT, run, TOP, top - topT / 2, z);
  }
}
