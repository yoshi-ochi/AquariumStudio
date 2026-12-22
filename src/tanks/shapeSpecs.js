/**
 * 建造できる「通路のある水槽・円窓・見上げ型」の仕様（customTanks.js から使う）。寸法は cm。
 *   tunnel : 通路（アーチ）が奥行方向に抜ける。r＝通路の半径
 *   cross  : 通路が十字に交わる。R＝交わる所をくり抜くドームの半径（0 はドームなし）
 *   disc   : 横から見ると円形に見える水槽（寝かせた円筒）。w＝h＝直径
 *   up     : 見上げ型。底が下の階の天井になる（room/skyTanks.js）
 * ID：cx_tunnel_幅_高さ_奥行_r ／ cx_cross_幅_高さ_奥行_r_R ／ cx_disc_直径_直径_奥行 ／ cx_up_幅_高さ_奥行
 */
import { t } from '../i18n/i18n.js';

/** 通路の壁のまっすぐな部分の高さ */
export const STRAIGHT = 90;
const CROWN = 50; // 通路の頂から水槽の上端まで残す高さ
const R_MIN = 80; // 通路の半径の下限（頂の高さ 1.7m）
const DOME = 1.45; // ドームの半径は通路の半径のこの倍率以上（交わる所の角 √2 r を覆う）

export const SHAPE_SPECS = {
  tunnel: { label: t('トンネル'), limits: { w: [260, 4000], h: [220, 1500], d: [100, 3000] }, first: { w: 400, h: 300, d: 500, r: 112 } },
  cross: { label: t('十字トンネル'), limits: { w: [360, 4000], h: [220, 1500], d: [360, 3000] }, first: { w: 700, h: 360, d: 700, r: 120, R: 220 } },
  disc: { label: t('円窓'), limits: { w: [60, 1500], h: [60, 1500], d: [30, 3000] }, first: { w: 300, h: 300, d: 150 } },
  up: { label: t('見上げ型'), limits: { w: [60, 4000], h: [30, 1500], d: [60, 3000] }, first: { w: 300, h: 120, d: 300 } },
};
export const hasBore = (shape) => shape === 'tunnel' || shape === 'cross';

const SHAPE_RE = /^cx_(tunnel|cross|disc|up)_(\d+)_(\d+)_(\d+)(?:_(\d+))?(?:_(\d+))?$/;
const PARTS = { tunnel: 5, cross: 6, disc: 4, up: 4 };
const clamp = (v, [lo, hi]) => Math.min(hi, Math.max(lo, Math.round(Number(v) || lo)));

/** 通路の半径の範囲（通路の外側に 50cm 以上、頂の上に CROWN 以上の水を残す） */
const boreRange = (s) => [R_MIN, Math.max(R_MIN, Math.floor(Math.min(s.w / 2 - 50, s.shape === 'cross' ? s.d / 2 - 50 : Infinity, s.h - STRAIGHT - CROWN)))];
/** ドームの半径の範囲。入らない大きさなら null */
function domeRange(s) {
  const lo = Math.ceil((s.r * DOME) / 5) * 5;
  const hi = Math.floor(Math.min(s.w / 2 - 30, s.d / 2 - 30, s.h - STRAIGHT - CROWN));
  return hi >= lo ? [lo, hi] : null;
}

/** 範囲内に丸める。rad（円窓の半径）は直径に直す */
export function normalizeShape({ shape, w, h, d, r, R, rad }) {
  const L = SHAPE_SPECS[shape].limits;
  if (shape === 'disc') {
    const D = clamp(rad !== undefined ? rad * 2 : w, L.w);
    return { shape, w: D, h: D, d: clamp(d, L.d) };
  }
  const s = { shape, w: clamp(w, L.w), h: clamp(h, L.h), d: clamp(d, L.d) };
  if (!hasBore(shape)) return s;
  s.r = clamp(r, boreRange(s));
  if (shape !== 'cross') return s;
  const range = domeRange(s);
  s.R = range && Number(R) > 0 ? clamp(R, range) : 0;
  return s;
}

export function parseShapeId(id) {
  const m = SHAPE_RE.exec(id ?? '');
  if (!m || m.slice(1).filter((v) => v !== undefined).length !== PARTS[m[1]]) return null;
  return normalizeShape({ shape: m[1], w: +m[2], h: +m[3], d: +m[4], r: +m[5], R: +m[6] });
}

export const shapeId = (s) => `cx_${s.shape}_${s.w}_${s.h}_${s.d}${hasBore(s.shape) ? `_${s.r}` : ''}${s.shape === 'cross' ? `_${s.R}` : ''}`;

/** 水量の目安（m³）。通路のある水槽は、既製のトンネル水槽と同じく外形で数える（通路のぶんは引かない） */
export const shapeVolume = (s) => (s.shape === 'disc' ? (Math.PI * (s.w / 200) ** 2 * s.d) / 100 : (s.w * s.h * s.d) / 1e6);

export function shapeName(s) {
  if (s.shape === 'tunnel') return t('特注トンネル {0}×{1}×{2}cm・通路の半径{3}cm', [s.w, s.d, s.h, s.r]);
  if (s.shape === 'cross') return s.R ? t('特注十字トンネル {0}×{1}×{2}cm・通路の半径{3}cm・ドーム{4}cm', [s.w, s.d, s.h, s.r, s.R]) : t('特注十字トンネル {0}×{1}×{2}cm・通路の半径{3}cm', [s.w, s.d, s.h, s.r]);
  if (s.shape === 'disc') return t('特注円窓 半径{0}×奥行{1}cm', [s.w / 2, s.d]);
  return t('特注見上げ型 {0}×{1}×{2}cm', [s.w, s.d, s.h]);
}

/** 所持品のブロックに収まる短い名前 */
export function shapeShortName(s) {
  if (s.shape === 'tunnel') return t('トンネル {0}×{1}×{2}', [s.w, s.d, s.h]);
  if (s.shape === 'cross') return t('十字トンネル {0}×{1}×{2}', [s.w, s.d, s.h]);
  if (s.shape === 'disc') return t('円窓 半径{0}×{1}', [s.w / 2, s.d]);
  return t('見上げ型 {0}×{1}×{2}', [s.w, s.d, s.h]);
}

/** 定義に足す項目（customTanks.js の customDef） */
export const shapeExtra = (s) => ({ volume: shapeVolume(s), ...(hasBore(s.shape) && { bore: { r: s.r / 100, R: (s.R ?? 0) / 100 } }), ...(s.shape === 'up' && { lookUp: true }) });

/** 通路のある水槽の掃除：既製のトンネル水槽（60m³ で 80,000コイン・180秒）を水量に合わせて増減する */
export function boreDiver(v) {
  return { cost: Math.round((80000 * (v / 60) ** 0.8) / 100) * 100, seconds: Math.round(180 * Math.sqrt(v / 60)) };
}

/** 寸法のスライダー：[{ k, label, min, max, step, value }]。範囲はほかの寸法で変わる */
export function shapeFields(s) {
  const L = SHAPE_SPECS[s.shape].limits;
  const f = (k, label, [min, max], step, value = s[k]) => ({ k, label, min, max, step, value });
  if (s.shape === 'disc') return [f('rad', t('半径'), [L.w[0] / 2, L.w[1] / 2], 5, s.w / 2), f('d', t('奥行'), L.d, 5)];
  const out = [f('w', t('幅'), L.w, 5), f('d', hasBore(s.shape) ? t('長さ（奥行）') : t('奥行'), L.d, 5), f('h', t('高さ'), L.h, 5)];
  if (hasBore(s.shape)) out.push(f('r', t('通路の半径'), boreRange(s), 2));
  // ドームの半径：いちばん左は「なし」
  const range = s.shape === 'cross' ? domeRange(s) : null;
  if (range) out.push({ ...f('R', t('ドームの半径'), [range[0] - 5, range[1]], 5, s.R || range[0] - 5), off: range[0] - 5 });
  return out;
}
