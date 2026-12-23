import * as THREE from 'three';
import { loft, lump, mix, smooth } from './creatureKit.js';
import { curve, finish, hash3 } from './creatureHerpKit.js';

/**
 * エラブウミヘビ Laticauda semifasciata（c.kind = 'seakrait'）。参照なし型：写真をなぞらず、記載の数値と文から作る。
 * 全長を1、+X が頭、y = 0 が腹。体をゆるい S 字に置き、泳ぎと這いのくねりは lifeHerp.js が足す。
 * 体は輪を順につないだ一枚の面。横帯の境目に輪を置き、帯は背で太く、腹へ向かって細くする。
 *
 * | 項目 | 値 | 出典 |
 * | 全長 | オス 74〜133 cm、メス 83〜141 cm | Wikipedia 日本語版「エラブウミヘビ」（https://ja.wikipedia.org/wiki/エラブウミヘビ） |
 * | 頭胴長・尾長 | オス 805・115 mm、メス 1,190・115 mm（尾／全長 0.09〜0.125） | The Reptile Database（https://reptile-database.reptarium.cz/species?genus=Laticauda&species=semifasciata） |
 * | 体形 | 属の中では太く短い。胴の前は断面が円く、後ろほど左右に平たい。尾は櫂の形で先が丸い | Wikipedia 日本語版 |
 * | 横帯 | 胴に 35〜45本、尾に 5〜7本の暗褐色。腹では細く、成体では不明瞭になる | Wikipedia 日本語版 |
 * | 色 | 背は青色、腹は青みの黄色〜クリーム色 | Wikipedia 日本語版 |
 * | 頭 | 小さく平たく、首とのくびれは目立たない。上面は暗色で、目の前に淡い黄色の横帯 | △Snakes of Taiwan（Gemini の調査） |
 * | 腹板 | 陸を這える幅の広い板 | Wikipedia 日本語版、The Reptile Database（195〜205 枚） |
 * △ は Gemini の調査だけで、本文は開いていない（ページは 404 だった）。
 * 推定で決めた値：胴の太さ（全長の 0.05）、尾／全長 0.12、頭長 0.045・頭幅 0.038、尾の高さ 0.058、帯は胴40本・尾6本、
 *   帯の幅（背で1区切りの 0.6、腹で 0.3）、S 字の振れ（全長の 0.04）、目の大きさ。
 */
const D = Math.PI / 180;
const HALF = [0, 30, 60, 92, 125, 155, 180];
const DEGS = [...HALF, ...HALF.slice(1, -1).reverse().map((d) => -d)];
// [x, 値]：尾の先（−0.5）→ 吻（0.5）
const HT = curve([[-0.5, 0.008], [-0.488, 0.026], [-0.462, 0.038], [-0.425, 0.037], [-0.38, 0.025], [-0.3, 0.027], [-0.15, 0.027], [0.08, 0.026], [0.28, 0.022], [0.4, 0.017], [0.44, 0.015], [0.464, 0.0165], [0.482, 0.0145], [0.494, 0.01], [0.5, 0.004]]); // 上下の半径
const WD = curve([[-0.5, 0.002], [-0.488, 0.0032], [-0.46, 0.0045], [-0.42, 0.007], [-0.38, 0.014], [-0.3, 0.022], [-0.15, 0.026], [0.08, 0.025], [0.28, 0.021], [0.4, 0.016], [0.44, 0.015], [0.464, 0.0195], [0.482, 0.0165], [0.494, 0.01], [0.5, 0.005]]); // 左右の半径
const CY = curve([[-0.5, 0.036], [-0.425, 0.035], [-0.38, 0.027], [-0.1, 0.027], [0.28, 0.023], [0.4, 0.02], [0.45, 0.022], [0.5, 0.022]]); // 中心の高さ
/** 体の芯の左右の位置（ゆるい S 字。頭はまっすぐ） */
const bend = (x) => 0.042 * Math.sin((x - 0.4) * Math.PI * 2 * 1.3) * smooth(0.02, 0.25, 0.46 - x);

/** 面の上の点。deg は背 0°〜腹 180°（負は反対側） */
const at = (x, deg, lift = 0) => {
  const a = deg * D;
  const c = Math.cos(a);
  const s = Math.sin(a);
  const flat = c < -0.7 ? 0.9 : 1; // 腹は少し平ら
  return [x, CY(x) + (HT(x) + lift) * c * flat, bend(x) + (WD(x) + lift) * s];
};

const BODY_BANDS = 40;
const TAIL_BANDS = 6;
const [NECK, VENT, TIP] = [0.425, -0.38, -0.49];

/** 胴と尾の帯の輪（前 → 後ろ）。暗い帯は背で太く腹で細いので、輪を角度ごとに前後へずらす */
function rings() {
  const list = [];
  const run = (from, to, n) => {
    const step = (from - to) / n;
    for (let i = 0; i < n; i++) {
      const mid = from - step * (i + 0.5 + (hash3(i, n, 1) - 0.5) * 0.24); // 帯の間隔と太さは少しずつ違う
      const wide = 0.86 + 0.3 * hash3(i, n, 2);
      const edge = (dir) => DEGS.map((deg) => {
        const w = (0.3 - 0.15 * smooth(45, 150, Math.abs(deg))) * wide; // 帯の半分の幅（1区切りに対する割合）
        return at(mid + dir * w * step, deg);
      });
      list.push({ dark: false, ring: edge(1) }, { dark: true, ring: edge(-1) }); // その輪から次の輪までの色
    }
  };
  run(NECK, VENT, BODY_BANDS);
  run(VENT, TIP, TAIL_BANDS);
  return list;
}

function seakrait(c, { solid }) {
  const ground = mix(c.colors.body, 0x3a6a9a, 0.35); // 青い地色
  const cream = 0xd8d2a6;
  const band = mix(c.colors.fin, 0x1a120e, 0.5);
  const deg = (i) => { const [a, b] = [Math.abs(DEGS[i]), Math.abs(DEGS[(i + 1) % DEGS.length])]; return (a + b) / 2; }; // 面の角度（背 0°〜腹 180°）
  const belly = (i) => i >= 4 && i < 8; // 腹側の面（背の中央 → 腹の中央 → 反対側の順）
  const side = (i) => i === 3 || i === 8;
  const skinOf = (dark, i, j) => {
    const h = hash3(j * 0.37, i < 6 ? i : 11 - i, 0.5);
    if (dark) return belly(i) ? mix(band, cream, 0.22) : mix(band, ground, h * 0.16);
    if (belly(i)) return mix(cream, 0xb8b080, h * 0.5);
    if (side(i)) return mix(ground, cream, 0.45 + h * 0.15);
    return mix(ground, deg(i) < 35 ? 0x1c3450 : 0x8ab0c8, deg(i) < 35 ? 0.2 + h * 0.15 : h * 0.18);
  };
  const body = rings();
  const tipRing = DEGS.map((d) => at(-0.5, d));
  const list = [...body, { ring: tipRing, dark: true }];
  const trunk = loft(list.map((r) => r.ring), (j, i) => skinOf(list[j].dark, i, j), { capStart: false });

  // 頭：首 → 吻。上面は暗色、目の前に淡い黄色の帯、下あごは黄色に暗色が混じる
  const HX = [NECK + 0.3 * ((NECK - VENT) / BODY_BANDS), 0.433, 0.445, 0.456, 0.465, 0.473, 0.48, 0.487, 0.493, 0.498, 0.5];
  const neckRing = body[0].ring;
  const headRings = [neckRing, ...HX.slice(1).map((x) => DEGS.map((d) => at(x, d)))];
  const head = loft(headRings, (j, i) => {
    const x = (HX[j] + HX[j + 1]) / 2;
    const h = hash3(x, i < 6 ? i : 11 - i, 0.2);
    const d = deg(i);
    if (j === 0) return skinOf(false, i, 99);
    if (x > 0.478 && x < 0.49 && d < 95) return mix(0xd8c868, ground, h * 0.2); // 目の前の帯
    if (d > 100) return belly(i) && h < 0.6 ? mix(cream, 0xc8a850, 0.5) : mix(cream, band, 0.35);
    if (d > 80) return x > 0.445 ? mix(band, 0xb89c50, 0.3 + h * 0.3) : mix(band, ground, 0.3); // 上くちびる
    return mix(band, ground, h * 0.14);
  }, { capStart: false });

  const parts = [trunk, head];
  for (const s of [-1, 1]) {
    const eye = at(0.47, s * 60, -0.0012);
    parts.push(lump(solid, 0.0046, 0x0c0a08, new THREE.Matrix4().makeTranslation(...eye)));
    parts.push(lump(solid, 0.0015, 0xc8d0d8, new THREE.Matrix4().makeTranslation(eye[0] + 0.0015, eye[1] + 0.0025, eye[2] + s * 0.0034)));
    parts.push(lump(solid, 0.0018, 0x0c0a08, new THREE.Matrix4().makeTranslation(...at(0.494, s * 45, 0.0004)))); // 鼻の孔
  }
  // 口の合わせ目（吻端から口の角まで、途切れない帯）
  const lip = [];
  const LX = [0.4992, 0.492, 0.482, 0.472, 0.462, 0.452];
  for (const s of [-1, 1]) for (let i = 0; i < LX.length - 1; i++) {
    const [a, b, c, d] = [at(LX[i], s * 96, 0.0007), at(LX[i + 1], s * 96, 0.0007), at(LX[i], s * 103, 0.0007), at(LX[i + 1], s * 103, 0.0007)];
    lip.push([a, b, c], [c, b, d]);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(lip.flat(2), 3));
  const col = new THREE.Color(0x140e0a);
  g.setAttribute('color', new THREE.Float32BufferAttribute(lip.flat().flatMap(() => [col.r, col.g, col.b]), 3));
  g.userData.wound = true;
  parts.push(g);
  parts.forEach((p) => (p.userData.photo = true)); // 腹のクリーム色が影で赤茶にならないよう、色相を動かさない
  return finish(parts);
}

export const seakraitKind = (c, helpers) => (c.kind === 'seakrait' ? seakrait(c, helpers) : null);
