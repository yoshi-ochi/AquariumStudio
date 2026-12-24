import { FIN } from '../finTag.js';
import { Mesh, makeBody, rgb } from './goldfishKit.js';
import { SHAPES } from './goldfishShapes.js';
import { blob, bubbles, eyes, hood, pairedTail, poms, wen } from './goldfishParts.js';
import { FINS, anal, dorsal, headSkin, oneTail, scaleSkin, sidePair } from './goldfishBody.js';
import { pearlSkin } from './goldfishPearl.js';
import { finTone } from './goldfishPaint.js';

/**
 * 金魚の品種（第95弾）を1匹組み立てる。s は goldfishLong.js・goldfishRound.js・goldfishEgg.js の表の1行。
 *   shape 体形の名前 / D 体高（標準体長比）/ W 幅（体高比）/ low・box 断面 / paint 体の色 / pearl パールうろこ（粒の数）
 *   fin ひれの色 [根元, 先, finTone の設定]（tailC・dorC・anaC・pecC・pelC で部位ごとに変える）
 *   tail { one: true, … } 一枚尾 / { type, … } 開き尾　dor・ana・pec・pel ひれの寸法（省くと goldfishBody.js の FINS。丸い体で dor が無ければ背びれ無し）
 *   eye 目　hood 肉瘤（範囲と厚み）　domes 浜錦の2つのこぶ　pom 鼻の房　bag 水泡　lip 口の色
 */
export function goldfish(s) {
  const b = makeBody({ ...SHAPES[s.shape], SL: 1, D: s.D, W: s.D * s.W, low: s.low, box: s.box });
  const slim = s.shape === 'wakin' || s.shape === 'stout';
  const F = FINS[slim ? 'slim' : 'round'];
  const tone = (c) => { const [root, tip, o] = c ?? s.fin; return finTone(root, tip, o); };
  const body = new Mesh(FIN.BODY);
  if (s.pearl) pearlSkin(body, b, s.paint, s.pearl);
  else scaleSkin(body, b, s.paint, { N: slim ? 16 : 20, rows: slim ? 36 : 24, contrast: s.contrast });
  headSkin(body, b, s.paint, { lip: s.lip ?? 0xe8a898, dark: s.gillDark, lite: !!(s.hood || s.pearl || s.bag) });
  if (s.hood) wen(body, b, s.hood.col ?? s.paint, { ...s.hood, cap: hood(s.hood) });
  for (const side of s.domes ? [1, -1] : []) {
    const { t, r, out, col } = s.domes;
    const p = b.out(t, 0.42, side, out);
    p[2] = side * r * 0.86; // 細い頭の上でも、左右の2つに分けて見せる
    blob(body, p, [r * 1.12, r, r * 0.95], (h, u) => rgb(col).map((v) => v * (0.88 + 0.1 * h + 0.08 * u)), { nu: 11, nv: 7, rough: 0.03, seed: side + 9 });
  }
  if (s.pom) poms(body, b, s.pom.col, s.pom);
  eyes(body, b, s.eye?.skin ?? s.paint, s.eye ?? {});

  const parts = [body];
  const add = (kind, make, color) => { const m = new Mesh(kind); make(m, tone(color)); parts.push(m); };
  add(FIN.CAUDAL, (m, c) => (s.tail.one ? oneTail : pairedTail)(m, b, c, s.tail), s.tailC);
  if (s.dor || slim) add(FIN.DORSAL, (m, c) => dorsal(m, b, c, { ...F.dor, ...s.dor }), s.dorC);
  add(FIN.ANAL, (m, c) => anal(m, b, c, { ...F.ana, ...s.ana }), s.anaC);
  add(FIN.PAIRED, (m, c) => sidePair(m, b, c, { ...F.pec, ...s.pec }), s.pecC);
  add(FIN.PELVIC, (m, c) => sidePair(m, b, c, { ...F.pel, ...s.pel }), s.pelC);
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
