import * as THREE from 'three';
import { mulberry32 } from '../../src/tanks/random.js';

/**
 * 苔の断面の画像（実行時に手続きで作る。素材のファイルは無い）。
 * 一株 = 細い茎 + 茎から斜め上へ出る葉。これを水平に切ると、茎は点、葉は短い線になる。
 * 高さ t（0 = 根元、1 = 葉先）ごとに 32 枚を Canvas へ描き、1 つの配列テクスチャ（DataArrayTexture）にまとめる。
 *   R：茎や葉がこの高さを通るか（0〜1）　G：株ごとの色味（0〜1。R に掛かっているので G/R で取り出す）
 * 継ぎ目なく繰り返せるよう、端をまたぐ形は反対側にも描く。
 */
export const SLICES = 32;

/** 株の一覧（位置は 0〜1 のタイル座標、高さは 0〜1） */
function makePlants(count, rand) {
  const plants = [];
  for (let i = 0; i < count; i++) {
    const top = 0.45 + rand() * 0.55; // 株の背丈（葉先の高さ）
    const leaves = [];
    const n = 4 + Math.floor(rand() * 4);
    for (let k = 0; k < n; k++) {
      const t0 = (k / n) * top * 0.9 + rand() * 0.04; // 葉の付け根の高さ
      leaves.push({
        t0,
        span: 0.16 + rand() * 0.14, // 葉が付け根から先まで上る高さ
        ang: k * 2.4 + rand() * 0.8, // 茎のまわりに、ずらしながら出る
        len: (0.03 + rand() * 0.03) * (1 - 0.4 * (t0 / top)), // 上の葉ほど短い
        wid: 0.014 + rand() * 0.01,
      });
    }
    const lean = rand() * Math.PI * 2;
    plants.push({ x: rand(), y: rand(), top, tint: rand(), r: 0.012 + rand() * 0.006, lx: Math.cos(lean) * 0.03 * rand(), ly: Math.sin(lean) * 0.03 * rand(), leaves });
  }
  return plants;
}

/** 高さ t の断面を描く（size ピクセル四方） */
function drawSlice(g, size, plants, t) {
  g.fillStyle = '#000';
  g.fillRect(0, 0, size, size);
  g.lineCap = 'round';
  for (const p of plants) {
    if (t > p.top) continue;
    const col = `rgb(255,${Math.round(p.tint * 255)},0)`;
    g.fillStyle = g.strokeStyle = col;
    // 茎：高くなるほど少し傾き、細くなる
    const cx = p.x + p.lx * t * t;
    const cy = p.y + p.ly * t * t;
    const shapes = [{ dot: true, x: cx, y: cy, r: p.r * (1 - 0.5 * (t / p.top)) }];
    for (const l of p.leaves) {
      const u = (t - l.t0) / l.span;
      if (u < 0 || u > 1) continue;
      // 斜め上へ伸びる葉を水平に切る → 茎から離れた所に、葉の幅ぶんの短い線。先ほど細い
      const d = p.r + l.len * u;
      const dx = Math.cos(l.ang);
      const dy = Math.sin(l.ang);
      const half = l.wid * (1 - 0.75 * u);
      shapes.push({ x: cx + dx * d, y: cy + dy * d, hx: -dy * half, hy: dx * half, w: 0.011 * (1 - 0.4 * u) });
    }
    for (const s of shapes) {
      // 端をまたぐ形は反対側にも描く
      for (const ox of s.x < 0.1 ? [0, 1] : s.x > 0.9 ? [0, -1] : [0]) {
        for (const oy of s.y < 0.1 ? [0, 1] : s.y > 0.9 ? [0, -1] : [0]) {
          const x = (s.x + ox) * size;
          const y = (s.y + oy) * size;
          g.beginPath();
          if (s.dot) {
            g.arc(x, y, s.r * size, 0, Math.PI * 2);
            g.fill();
          } else {
            g.lineWidth = s.w * size;
            g.moveTo(x - s.hx * size, y - s.hy * size);
            g.lineTo(x + s.hx * size, y + s.hy * size);
            g.stroke();
          }
        }
      }
    }
  }
}

/**
 * 32 枚の断面を焼く。戻り値 { texture, canvases }（canvases：確認用に各層の絵を残す。keep を付けたときだけ）
 * size：1 枚の辺のピクセル数、stems：タイル 1 枚あたりの株の数
 */
export function bakeMossSlices({ size = 128, stems = 44, seed = 7, keep = false } = {}) {
  const plants = makePlants(stems, mulberry32(seed));
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const g = canvas.getContext('2d', { willReadFrequently: true });
  const data = new Uint8Array(size * size * 4 * SLICES);
  const canvases = [];
  for (let k = 0; k < SLICES; k++) {
    drawSlice(g, size, plants, (k + 1) / SLICES);
    data.set(g.getImageData(0, 0, size, size).data, k * size * size * 4);
    if (keep) {
      const c = document.createElement('canvas');
      c.width = c.height = size;
      c.getContext('2d').drawImage(canvas, 0, 0);
      canvases.push(c);
    }
  }
  const texture = new THREE.DataArrayTexture(data, size, size, SLICES);
  texture.format = THREE.RGBAFormat;
  texture.type = THREE.UnsignedByteType;
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.magFilter = THREE.LinearFilter;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.needsUpdate = true;
  return { texture, canvases, size };
}
