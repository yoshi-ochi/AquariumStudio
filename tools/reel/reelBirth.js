/**
 * 「光が集まって生き物が生まれる」演出（新しい仲間の紹介のはじめに使う）。
 * まわりに散った光の粒が、渦を巻きながら1点へ集まり、最後に白く光って消える。
 * 動きは進み具合 u（0 集まり始め → 1 姿が出来上がる）だけで決まる（撮影の速さに左右されない）。
 */
import * as THREE from 'three';

// 0〜1 の乱数（seed で決まる。撮り直しても同じ粒になる）
const rng = (seed) => () => {
  seed = (seed * 1664525 + 1013904223) >>> 0;
  return seed / 4294967296;
};
const clamp01 = (x) => Math.min(1, Math.max(0, x));

let glowTex = null;
function glow() {
  if (glowTex) return glowTex;
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d');
  const rg = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  rg.addColorStop(0, 'rgba(255,255,255,1)');
  rg.addColorStop(0.25, 'rgba(200,235,255,0.75)');
  rg.addColorStop(1, 'rgba(120,190,255,0)');
  g.fillStyle = rg;
  g.fillRect(0, 0, 64, 64);
  glowTex = new THREE.CanvasTexture(c);
  return glowTex;
}

/**
 * @param {{ n: number, spread: number, seed: number, at: THREE.Vector3, size?: number }} o n 粒の数、spread 散らばる半径、at 集まる点、size 粒の大きさ（大きい水槽では大きくする）
 * @returns {{ group: THREE.Group, update: (u: number, t: number) => void }}
 */
export function createBirth({ n, spread, seed, at, size = 0.05 }) {
  const rand = rng(seed);
  const group = new THREE.Group();
  group.position.copy(at);
  const pos = new Float32Array(n * 3);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  // 粒ごと：初めの向き（経度・高さ）、半径、遅れ、回る量
  const P = Array.from({ length: n }, () => ({
    a: rand() * Math.PI * 2,
    h: (rand() - 0.5) * 1.5,
    r: spread * (0.45 + 0.55 * rand()),
    d: rand() * 0.38,
    spin: 2.2 + rand() * 2.6,
  }));
  const mat = new THREE.PointsMaterial({
    map: glow(), color: 0xcdeaff, size, sizeAttenuation: true, transparent: true, opacity: 0,
    blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false,
  });
  const points = new THREE.Points(geo, mat);
  points.frustumCulled = false;
  points.renderOrder = 20;
  const flash = new THREE.Sprite(new THREE.SpriteMaterial({
    map: glow(), color: 0xffffff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false,
  }));
  flash.renderOrder = 21;
  group.add(points, flash);
  group.visible = false;

  function update(u, t) {
    group.visible = u > 0 && u < 1.35;
    if (!group.visible) return;
    P.forEach((p, i) => {
      const k = clamp01((u - p.d) / (0.92 - p.d)); // 粒ごとの進み具合
      const e = 1 - (1 - k) ** 2.2; // はじめ速く、近づくほどゆっくり
      const r = p.r * (1 - e) + 0.24 * size * Math.sin(t * 5 + i);
      const a = p.a + p.spin * e;
      pos[i * 3] = Math.cos(a) * r;
      pos[i * 3 + 1] = p.h * p.r * (1 - e) * 0.7;
      pos[i * 3 + 2] = Math.sin(a) * r;
    });
    geo.attributes.position.needsUpdate = true;
    mat.opacity = clamp01(u / 0.12) * (1 - clamp01((u - 0.9) / 0.2));
    // 集まりきる瞬間に白く光る
    const f = Math.max(0, 1 - Math.abs(u - 0.92) / 0.22);
    flash.material.opacity = f * 0.95;
    flash.scale.setScalar(spread * (0.25 + 1.1 * f));
  }
  return { group, update };
}
