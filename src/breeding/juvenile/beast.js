import { Mesh, both, lerp, mix, rand } from './kit.js';
import { skin, eyesOn, mouthOn, leg, flipZ } from './skin.js';
import { LIMB } from '../../expedition/creaturePose.js';

const gait = (s, front) => ((s > 0) === front ? LIMB.LEG : LIMB.LEG_R);

/**
 * 四つ足の獣の子（カワウソ・カピバラ・ビーバー・カバ・クマ・カモノハシ・ラッコ）。
 *   body [[x, y, 上, 下, 半幅], …] 尻 → 鼻先 / legs [[t, z, 太さ, 前へのずれ]…]（前・後ろ） / feet 足の形 [指, 長さ, 水かき色, 爪の色]
 *   ear [t, v, 半径, 色] / nose [半径, 色] / tail [[x, y, 上, 下, 半幅], …] / tailC / muzzle 口まわりの色 / whisk ひげの色 / bill くちばし [長さ, 幅, 色]
 */
export function beast(c, S) {
  const m = new Mesh();
  const sk = skin(m, S.body, S, { sub: S.sub ?? 1 });
  if (S.tail) skin(m, S.tail, { c: S.tailC ?? S.c }, { rows: [0, 0.35, 0.7, 1] });
  const lh = S.legC ?? [S.c].flat()[1] ?? [S.c].flat()[0];
  const [tn = 4, tl = 0.03, web = null, nail = lh] = S.feet ?? [];
  for (const [i, L] of (S.legs ?? []).entries()) both((s) => {
    const [t, z, r, dx = 0, dy = 0] = L;
    const front = i === 0;
    const h = sk.seat(t);
    const top = [h[0], h[1] - h[3] * 0.25, h[4] * 0.55];
    const pts = S.pose === 'float' ? [top, [h[0] + dx * 0.5, h[1] - h[3] * 0.5 + dy * 0.5, z], [h[0] + dx, h[1] + dy, z]] : [top, [h[0] + (front ? -0.012 : 0.02) + dx * 0.4, h[1] * 0.5, z], [h[0] + dx, r * 0.45, z * 0.98]];
    leg(m, flipZ(pts, s), [r * 1.5, r * 1.05, r * (S.ankle ?? 0.95)], lh, { n: 5, toes: tn, toe: r + tl, spread: 0.55, dir: S.pose === 'float' && !front ? [-1, 0, s * 0.3] : [1, 0, s * 0.1], web, toeHex: nail, k: gait(s, front) });
  });
  for (const e of S.ear ? [S.ear] : []) both((s) => { const o = sk.at(e[0], e[1], s, -0.004); const r = e[2]; m.ball([o[0], o[1] + r * 0.6, o[2]], [r * 0.45, r, r * 0.9], e[3], { n: 6, m: 3 }); if (e[4]) m.ball([o[0] + r * 0.32, o[1] + r * 0.6, o[2]], [r * 0.2, r * 0.6, r * 0.55], e[4], { n: 5, m: 2 }); });
  const end = S.body.at(-1);
  if (S.muzzle) { const p = S.body.at(-2); both((s) => m.ball([lerp(p[0], end[0], 0.85), end[1] - p[3] * 0.3, s * p[4] * 0.36], [p[4] * 0.55, p[3] * 0.62, p[4] * 0.56], S.muzzle, { n: 6, m: 4 })); }
  if (S.bill) { const [bl, bw, bh] = S.bill; m.loft([[end[0] - 0.02, 0.6, 0.024], [end[0] + bl * 0.45, 0.88, 0.017], [end[0] + bl * 0.8, 1, 0.013], [end[0] + bl, 0.62, 0.007]].map(([x, w, h], j) => [[x, end[1] + h - j * 0.004, 0], [x, end[1] + h * 0.6 - j * 0.004, bw * w * 0.7], [x, end[1] - j * 0.004, bw * w], [x, end[1] - h - j * 0.004, 0], [x, end[1] - j * 0.004, -bw * w], [x, end[1] + h * 0.6 - j * 0.004, -bw * w * 0.7]]), bh); }
  if (S.nose) m.ball([end[0] + S.nose[0] * 0.25, end[1] + (S.nose[2] ?? end[2] * 0.5), 0], [S.nose[0] * 0.8, S.nose[0] * 0.7, S.nose[0] * 1.15], S.nose[1], { n: 6, m: 3 });
  if (S.eye) eyesOn(m, sk, S.eye, { iris: S.iris ?? 0x2a1c14 });
  if (S.mouth) mouthOn(m, sk, S.mouth[0], S.mouth[1], S.mouth[2] ?? 0x2a1a16, 0.025);
  if (S.whisk) both((s) => { for (let i = 0; i < 4; i++) { const o = sk.at(0.985, 0.55 + i * 0.05, s); m.sheet([o[0], o[1] + 0.002, o[2]], [o[0], o[1] - 0.002, o[2]], [o[0] - 0.01, o[1] - 0.01 - i * 0.012, o[2] + s * 0.075], S.whisk); } });
  if (S.fluff) for (let i = 0; i < S.fluff[0]; i++) { const t = 0.05 + ((i * 0.618) % 1) * 0.9; const v = 0.1 + ((i * 0.37) % 1) * 0.64; const s = i % 2 ? 1 : -1; const o = sk.at(t, v, s, -0.004); const n = sk.normal(t, Math.max(0.05, v), s); m.cone(o, [o[0] + n[0] * S.fluff[1] * 0.42 - S.fluff[1] * 1.1, o[1] + n[1] * S.fluff[1] * 0.42, o[2] + n[2] * S.fluff[1] * 0.42], S.fluff[1] * 0.62, i % 3 ? S.fluff[2] : mix(S.fluff[2], 0xffffff, 0.07 + rand(i) * 0.05), 3); }
  return { parts: [m.build()], mode: S.mode ?? 3 };
}

/**
 * アザラシ・アシカ・セイウチ・クジラ類の子（輪郭のデータが無い種）。body は beast と同じ。
 *   flip 前ひれ [t, v, 長さ, 幅, 下げ角, 広げ角, 色] / hind 後ろ（尾）ひれ 'seal' 後ろへ伸びる2枚・'fluke' 水平の尾びれ・'paddle' うちわ形 [種類, 長さ, 幅, 色] / dorsal 背びれ [t, 高さ, 幅, 後ろへ] / fluff 産毛
 */
export function marine(c, S) {
  const m = new Mesh();
  const sk = skin(m, S.body, S, { sub: S.sub ?? 1 });
  const base = [S.c].flat()[0];
  if (S.flip) both((s) => {
    const [t, v, L, w, down = 0.6, out = 0.7, hex = base, hex2 = hex] = S.flip;
    const o = sk.at(t, v, s, -0.008);
    const d = [-Math.cos(down) * Math.cos(out), -Math.sin(down), s * Math.sin(out) * Math.cos(down)];
    const at = (u, e, h) => [o[0] + d[0] * L * u + e * w * (1 - u * 0.45), o[1] + d[1] * L * u + h, o[2] + d[2] * L * u];
    const prof = [[0, 0.5], [0.45, 0.52], [0.8, 0.42], [1, 0.12]];
    m.loft(prof.map(([u, k], j) => { const th = 0.018 * (1 - u * 0.75) * (S.flipT ?? 1); return [at(u, k, 0), at(u, 0, th), at(u, -k - (j === 3 ? 0.12 : 0), 0), at(u, 0, -th)]; }), (j) => (j === 2 ? hex2 : hex));
  });
  const e = S.body[0];
  if (S.hind) {
    const [type, L, w, hex = base] = S.hind;
    if (type === 'seal') both((s) => m.loft([[0, 0.35], [0.5, 0.6], [1, 1]].map(([u, k]) => { const o = [e[0] - u * L + 0.02, e[1] - u * L * 0.08, s * (0.012 + u * w * 0.55)]; return [[o[0], o[1] + w * k * 0.5, o[2]], [o[0], o[1], o[2] + 0.012], [o[0], o[1] - w * k * 0.5, o[2]], [o[0], o[1], o[2] - 0.012]]; }), hex));
    else if (type === 'paddle') both((s) => { const o = (u, k) => [e[0] + 0.03 - u * L, e[1] + 0.004, s * w * k]; const row = [[0, 0.3], [0.3, 0.82], [0.62, 1], [0.88, 0.68], [1, 0.04]]; for (const h of [0.012, -0.012]) m.strip(row.map(([u]) => [o(u, 0)[0], e[1] + h * (1 - u), 0]), row.map(([u, k]) => o(u, k)), hex); });
    else both((s) => { const y = e[1]; const root = [[e[0] + 0.055, y + 0.006, 0], [e[0] - 0.012, y, 0]]; m.strip([root[0], [e[0] + 0.012, y + 0.004, s * w * 0.4], [e[0] - L * 0.75, y, s * w]], [root[1], [e[0] - L * 0.5, y, s * w * 0.42], [e[0] - L, y, s * w * 1.02]], hex); m.strip([root[0], [e[0] + 0.012, y - 0.012, s * w * 0.4], [e[0] - L * 0.75, y, s * w]], [root[1], [e[0] - L * 0.5, y - 0.004, s * w * 0.42], [e[0] - L, y, s * w * 1.02]], S.hind[4] ?? hex); });
  }
  if (S.dorsal) { const [t, h, w, back = 0.6, hex = base] = S.dorsal; const [a, b, mid] = [sk.at(t + w / 2, 0, 1, -0.006), sk.at(t - w / 2, 0, 1, -0.006), sk.at(t, 0, 1, -0.006)]; const tip = [b[0] - h * back * 0.4, mid[1] + h, 0]; both((s) => { const p = [mid[0], mid[1], s * 0.014]; m.sheet(a, p, tip, hex); m.sheet(p, b, tip, hex); }); }
  if (S.muzzle) { const p = S.body.at(-1); const [r, hex] = S.muzzle; both((s) => m.ball([p[0] - r * 0.35, p[1] - r * 0.18, s * r * 0.62], [r * 0.9, r * 0.78, r * 0.82], hex, { n: 6, m: 4 })); }
  if (S.nose) { const p = S.body.at(-1); m.ball([p[0] + (S.nose[2] ?? 0.012), p[1] + (S.nose[3] ?? 0.018), 0], [S.nose[0] * 0.7, S.nose[0] * 0.65, S.nose[0]], S.nose[1], { n: 6, m: 3 }); }
  if (S.ear) both((s) => { const o = sk.at(S.ear[0], S.ear[1], s); m.cone(o, [o[0] - 0.03, o[1] - 0.012, o[2] + s * 0.012], [0.009, 0.007], S.ear[2] ?? base, 4); });
  if (S.eye) eyesOn(m, sk, S.eye, { iris: S.iris ?? 0x1c1614 });
  if (S.mouth) mouthOn(m, sk, S.mouth[0], S.mouth[1], S.mouth[2] ?? 0x2a2624, 0.018);
  if (S.whisk) both((s) => { for (let i = 0; i < (S.whiskN ?? 4); i++) { const p = S.body.at(-1); const o = [p[0] - 0.008, p[1] - 0.006 - i * 0.006, s * (S.muzzle ? S.muzzle[0] * 1.2 : p[4] * 0.9)]; m.sheet([o[0], o[1] + 0.0022, o[2]], [o[0], o[1] - 0.0022, o[2]], [o[0] - 0.012, o[1] - 0.022 - i * 0.008, o[2] + s * 0.055], S.whisk); } });
  if (S.fluff) for (let i = 0; i < S.fluff[0]; i++) { const t = 0.08 + ((i * 0.618) % 1) * 0.76; const v = 0.12 + ((i * 0.37) % 1) * 0.66; const s = i % 2 ? 1 : -1; const o = sk.at(t, v, s, -0.004); const n = sk.normal(t, Math.max(0.05, v), s); m.cone(o, [o[0] + n[0] * S.fluff[1] * 0.3 - S.fluff[1] * 1.1, o[1] + n[1] * S.fluff[1] * 0.3, o[2] + n[2] * S.fluff[1] * 0.3], S.fluff[1] * 0.6, i % 3 ? S.fluff[2] : S.fluff[3] ?? S.fluff[2], 3); }
  return { parts: [m.build()], mode: S.mode ?? 5 };
}
