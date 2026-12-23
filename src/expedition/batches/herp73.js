import { body, spine } from '../creatureKit.js';
import { finish, gaitLeg, hash3 } from '../creatureHerpKit.js';
import { Faces, V } from '../creatureSpineKit.js';

/**
 * 第73弾の爬虫類3種（ミシシッピワニ・カミツキガメ・アルダブラゾウガメ）で共有する、あしの部品。
 * あしは「付け根 → ひじ・ひざ → 手首・足首 → 足の甲」を1本の皮で作り、2節の指（まん中を浮かせて先を地面につける）と曲がった爪を付ける。
 */
const UP = V(0, 1, 0);

/** 曲がった爪：根元 p から向き d へ伸び、先が下がる。r 根元の太さ */
export function claw(f, p, d, len, r, hex) {
  const side = d.clone().cross(UP).normalize();
  const ring = (c, k) => [c.clone().addScaledVector(UP, k), c.clone().addScaledVector(side, k * 0.8).addScaledVector(UP, -k * 0.5), c.clone().addScaledVector(side, -k * 0.8).addScaledVector(UP, -k * 0.5)];
  const m = p.clone().addScaledVector(d, len * 0.55).addScaledVector(UP, r * 0.35);
  const tip = p.clone().addScaledVector(d, len).setY(Math.max(0.0006, p.y - len * 0.3));
  const [A, B] = [ring(p, r), ring(m, r * 0.68)];
  for (let i = 0; i < 3; i++) {
    const j = (i + 1) % 3;
    const out = A[i].clone().add(A[j]).multiplyScalar(0.5).sub(p);
    f.tri(A[i], A[j], B[i], hex, out);
    f.tri(A[j], B[j], B[i], hex, out);
    f.tri(B[i], B[j], tip, hex, B[i].clone().add(B[j]).multiplyScalar(0.5).sub(m));
    f.tri(A[i], A[j], p, hex, d.clone().negate());
  }
}

/**
 * あし1本。pts・radii は付け根から足の甲の先まで（radii は [前後・上下の面内, 左右] か数値）。hexFn(j, i, t) 皮の色。
 * toes：{ n 本数, len 長さ, spread 開き（度）, dir 向き [x, z], r 太さ, hex 色, claw 爪の長さ, clawHex, clawed(i), short 端の指の短さ, web 水かきの色, reach 水かきの届く割合 }
 * extra：あしと一緒に動かす部品（前面のうろこなど）
 */
export function limb(pts, radii, hexFn, toes, { steps = 9, seg = 8, extra = [] } = {}) {
  const parts = [body(spine(pts, radii, steps), hexFn, seg)];
  const foot = V(...pts[pts.length - 1]);
  const d0 = V(toes.dir[0], 0, toes.dir[1]).normalize();
  const { n, r } = toes;
  const nails = new Faces();
  const tips = [];
  for (let i = 0; i < n; i++) {
    const k = n > 1 ? i / (n - 1) - 0.5 : 0;
    const d = d0.clone().applyAxisAngle(UP, k * toes.spread * (Math.PI / 180));
    const len = toes.len * (1 - Math.abs(k) * 2 * (toes.short ?? 0.3));
    const base = foot.clone().addScaledVector(d, -r * 0.6).setY(Math.max(r, foot.y * 0.95));
    const knee = foot.clone().addScaledVector(d, len * 0.55).setY(r * 1.45);
    const tip = foot.clone().addScaledVector(d, len).setY(r * 0.72);
    tips.push([foot.clone().addScaledVector(d, r * 0.8), knee, tip]);
    parts.push(body(spine([base, knee, tip].map((p) => p.toArray()), [r * 1.15, r, r * 0.68], 4), (j) => (typeof toes.hex === 'function' ? toes.hex(i, j) : toes.hex), 5));
    if (toes.claw && (toes.clawed?.(i) ?? true)) claw(nails, tip.clone().addScaledVector(d, -r * 0.2), d, toes.claw, r * 0.62, toes.clawHex);
  }
  if (nails.pos.length) parts.push(nails.build(true));
  if (toes.web) { // 水かき：となり合う指のあいだの膜（表と裏）
    const f = new Faces();
    const q = toes.reach ?? 0.85;
    for (let i = 0; i < n - 1; i++) for (const s of [1, -1]) {
      const at = ([b, m, t]) => [b, m, m.clone().lerp(t, Math.max(0, q * 2 - 1))].map((p) => p.clone().setY(Math.max(0.0008, r * 0.6 + s * r * 0.12)));
      const [[a0, a1, a2], [b0, b1, b2]] = [at(tips[i]), at(tips[i + 1])];
      const mid = a2.clone().add(b2).multiplyScalar(0.5).lerp(a0, 0.16);
      const out = V(0, s, 0);
      f.tri(a0, a1, b1, toes.web, out);
      f.tri(a0, b0, b1, toes.web, out);
      f.tri(a1, a2, mid, toes.web, out);
      f.tri(a1, mid, b1, toes.web, out);
      f.tri(b1, mid, b2, toes.web, out);
    }
    parts.push(f.build(true));
  }
  parts.push(...extra);
  finish(parts);
  return gaitLeg(parts, pts[0], pts[pts.length - 1]);
}

/** 足の裏を y=0 にそろえ、全部の部品を外向きにし、暗い色が陰影で濁らない印を付ける */
export function done(parts) {
  finish(parts);
  for (const g of parts) {
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) if (p.getY(i) < 0) p.setY(i, 0);
    g.userData.photo = true;
  }
  return parts;
}
export { Faces, V, hash3 };
