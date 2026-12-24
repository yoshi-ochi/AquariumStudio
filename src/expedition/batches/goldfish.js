import { FIN } from '../finTag.js';
import { Mesh, makeBody, rgb, scales } from './goldfishKit.js';
import { SHAPES } from './goldfishShapes.js';
import { anal, blob, bubbles, dorsal, eyes, face, hood, paired, pairedTail, poms, singleTail, wen } from './goldfishParts.js';
import { finTone } from './goldfishPaint.js';
import { SLIM, SLIM_FINS, slimAnal, slimBody, slimDorsal, slimHead, slimPair, slimScales, slimTail } from './goldfishSlim.js';

/**
 * 金魚の品種（第95弾）を1匹組み立てる。s は goldfishLong.js・goldfishRound.js・goldfishEgg.js の表の1行。
 *   shape 体形の名前 / D 体高（標準体長比）/ W 幅（体高比）/ low・box 断面 / paint 体の色 / pearl うろこの盛り上がり
 *   fin ひれの色 [根元, 先, finTone の設定]（tailC・dorC・anaC・pecC・pelC で部位ごとに変える）
 *   tail { one: true, … } 一枚尾 / { type, … } 開き尾　dor・ana・pec・pel ひれの寸法（dor が無ければ背びれ無し）
 *   eye 目　hood 肉瘤（範囲と厚み）　domes 浜錦の2つのこぶ　pom 鼻の房　bag 水泡　lip・lipSize 口の色と大きさ
 */
export function goldfish(s) {
  const slim = s.shape in SLIM; // 紡錘形（和金型）は、頭・うろこ・ひれを goldfishSlim.js で張る
  const size = { SL: 1, D: s.D, W: s.D * s.W, low: s.low, box: s.box };
  const b = slim ? slimBody({ ...size, shape: s.shape }) : makeBody({ ...SHAPES[s.shape], ...size });
  const tone = (c) => { const [root, tip, o] = c ?? s.fin; return finTone(root, tip, o); };
  const body = new Mesh(FIN.BODY);
  if (slim) {
    slimScales(body, b, s.paint, { contrast: s.contrast });
    slimHead(body, b, s.paint, { lip: s.lip ?? 0xe8a898, dark: s.gillDark });
  } else {
    scales(body, b, s.paint, { N: s.N ?? 24, pearl: s.pearl ?? 0, contrast: s.contrast ?? 0.07 });
    face(body, b, s.paint, { lip: s.lip ?? 0xe8a898, size: s.lipSize, dark: s.gillDark ?? 0.78 });
  }
  if (s.hood) wen(body, b, s.hood.col ?? s.paint, { ...s.hood, cap: hood(s.hood) });
  for (const side of s.domes ? [1, -1] : []) {
    const { t, r, out, col } = s.domes;
    const p = b.out(t, 0.42, side, out);
    blob(body, p, [r * 1.12, r, r * 0.95], (h, u) => rgb(col).map((v) => v * (0.88 + 0.1 * h + 0.08 * u)), { nu: 12, nv: 8, rough: 0.03, seed: side + 9 });
  }
  if (s.pom) poms(body, b, s.pom.col, s.pom);
  eyes(body, b, s.eye?.skin ?? s.paint, s.eye ?? {});

  const parts = [body];
  const add = (kind, make, color) => { const m = new Mesh(kind); make(m, tone(color)); parts.push(m); };
  add(FIN.CAUDAL, (m, c) => (!s.tail.one ? pairedTail : slim ? slimTail : singleTail)(m, b, c, s.tail), s.tailC);
  if (slim) {
    const F = SLIM_FINS;
    add(FIN.DORSAL, (m, c) => slimDorsal(m, b, c, { ...F.dor, ...s.dor }), s.dorC);
    add(FIN.ANAL, (m, c) => slimAnal(m, b, c, { ...F.ana, ...s.ana }), s.anaC);
    add(FIN.PAIRED, (m, c) => slimPair(m, b, c, { ...F.pec, ...s.pec }), s.pecC);
    add(FIN.PELVIC, (m, c) => slimPair(m, b, c, { ...F.pel, ...s.pel }), s.pelC);
  } else {
    if (s.dor) add(FIN.DORSAL, (m, c) => dorsal(m, b, c, s.dor), s.dorC);
    add(FIN.ANAL, (m, c) => anal(m, b, c, { h: 0.18, ...s.ana }), s.anaC);
    add(FIN.PAIRED, (m, c) => paired(m, b, c, { t: 0.29, a: 1.98, dir: [-0.8, -0.42, 0.62], h: 0.2, ...s.pec }), s.pecC);
    add(FIN.PELVIC, (m, c) => paired(m, b, c, { t: 0.47, a: 2.72, dir: [-0.62, -0.85, 0.34], h: 0.19, ...s.pel }), s.pelC);
  }
  let film = null;
  if (s.bag) { film = new Mesh(FIN.BODY); bubbles(film, b, s.bag.col, s.bag); parts.push(film); }

  // 吻端から尾の先までを、全長1にそろえる
  let [lo, hi] = [Infinity, -Infinity];
  for (const { pos } of parts) for (let i = 0; i < pos.length; i += 3) { lo = Math.min(lo, pos[i]); hi = Math.max(hi, pos[i]); }
  const made = parts.map((m) => {
    const g = m.build(1 / (hi - lo), -(hi + lo) / 2);
    if (m === film) Object.assign(g.userData, { clear: true, opacity: s.bag.opacity ?? 0.62 });
    return g;
  });
  return { parts: made, mode: 0 };
}
