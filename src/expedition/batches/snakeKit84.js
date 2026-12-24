import { strip } from '../creatureZone.js';
import { Faces, V, curve, decal, eyeOn, headKeys, mix, pathFrame, pit, settle, skin, span, surface, tongue, trunk } from './reptile84.js';

/**
 * 第84弾のヘビ12種の組み立て。体に沿った長さを1（s = 0 尾の先 〜 1 鼻先）とし、+X が頭、y = 0 が地面。
 * 種ごとの表：path 通り道（[x, z, 浮かせる高さ]）、R 太さ（[[s, 半径 1/1000]]）、wide 体の幅／高さ、head 頭 { L 長さ, w 半幅, t 背, b のど, type }、
 *   rings 体の輪切り、zones(ctx) 皮の色帯、eye 目、dress(ctx) 種の飾り
 */
export function snake(spec) {
  const { path, R, wide = 1.06, low = 0.85, head, n = 46, eye, lipHex = 0x14120e, tongueHex = 0x1a1614, ground = true } = spec;
  const hs = 1 - head.L;
  const r = curve([...R, [hs, head.neck]]);
  const rad = (s) => (s < hs ? r(s) : head.neck + (head.b - head.neck) * Math.min(1, (s - hs) / (head.L * 0.4)));
  const frame = pathFrame(path, ground ? (s) => (rad(s) * 0.9) / 1000 : undefined, spec.rev);
  const w = typeof wide === 'function' ? wide : () => wide;
  const at = spec.keys ?? [...R.map((k) => k[0]), hs];
  const keys = [...at.map((s) => [s, trunk(rad(s) * 0.95, rad(s) * 0.9, rad(s) * w(s), low, 0.95)]), ...headKeys(hs, 1, head.w, head.t, head.b, head.type, head.opt)];
  const { S, on, mouth } = surface(frame, keys);
  const HR = (head.rings ?? [0.12, 0.26, 0.4, 0.54, 0.68, 0.8, 0.9, 0.96, 1]).map((k) => hs + head.L * k);
  const body = spec.rings ?? span(0, hs, n);
  const h = (k) => hs + head.L * k; // 頭の中の位置（0 首 〜 1 鼻先）
  const ctx = { S, on, hs, h, frame, rad, parts: [], body };
  const { parts } = ctx;
  parts.push(skin(S, [...body, ...HR], spec.zones(ctx)));
  if (eye) for (const q of [1, -1]) {
    parts.push(...eyeOn(on(h(eye.k), eye.deg, q), eye.r / 1000, eye));
    const nose = head.nose ?? [0.94, 58];
    parts.push(pit(on(h(nose[0]), nose[1], q, 0.0001), (head.noseR ?? eye.r * 0.26) / 1000, eye.lid));
  }
  if (head.mouth !== false) parts.push(mouth([[1, 102], [h(0.95), 102], [h(0.82), 102], [h(0.66), 102], [h(0.5), 101], [h(head.gape ?? 0.36), 97]], head.w * 0.00009, lipHex, 0.0004));
  if (tongueHex != null) { const f = frame(1); parts.push(tongue(on(h(0.985), 118, 1).p.add(on(h(0.985), 118, -1).p).multiplyScalar(0.5), f.t, f.n, head.L * 0.5, head.w * 0.00011, tongueHex)); }
  spec.dress?.(ctx);
  return settle(parts, { ground });
}

/** 頭の横の帯（目の後ろの黒い筋など）。list：[頭の中の位置, 上の角度, 下の角度] */
export const cheek = ({ S, h, parts }, list, hex, lift = 0.0005) => {
  for (const side of [1, -1]) parts.push(strip(S, list.map(([k, a]) => [h(k), a]), list.map(([k, , b]) => [h(k), b]), { hex, side, lift, eps: 0.002 }));
};
/** 頭の上の、正中をはさむ左右対称の斑。pts：[頭の中の位置, 角度] を前から後ろへ（正中から外へふくらむ形） */
export const crown = ({ S, h, parts }, list, hex, lift = 0.0005) => {
  for (const side of [1, -1]) parts.push(strip(S, list.map(([k, a]) => [h(k), a ?? 0]), list.map(([k, , b]) => [h(k), b]), { hex, side, lift, eps: 0.002 }));
};
export { Faces, V, curve, decal, mix, span };
