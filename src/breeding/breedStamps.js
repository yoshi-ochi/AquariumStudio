/**
 * 繁殖ロードマップのスタンプ（スタンプラリー式）。段階ごとに絵柄を変える。
 * 押したスタンプは段階の色のインクで少し傾けて押し、まだの段階は点線の枠に薄い絵柄だけ出す。
 */
const ink = (body, color) => `<svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="21" fill="none" stroke="${color}" stroke-width="3"/><circle cx="24" cy="24" r="17" fill="none" stroke="${color}" stroke-width="1.200" stroke-dasharray="2 2"/><g fill="${color}" stroke="${color}">${body}</g></svg>`;

/** 段階 → [絵柄, インクの色] */
const STAMPS = {
  // ペア：寄りそう2匹
  pair: ['<path d="M12 21c3-4 9-4 12 0-3 4-9 4-12 0z" stroke="none"/><path d="M24 21l3-2v4z" stroke="none"/><path d="M24 29c3-4 9-4 12 0-3 4-9 4-12 0z" stroke="none"/><path d="M24 29l-3-2v4z" stroke="none"/><path d="M22 13c1.400-2 4-1 2 1.600L22 16.500l-2-1.900c-2-2.600.6-3.600 2-1.600z" stroke="none"/>', '#e0507a'],
  // 産卵（妊娠）：卵のつぶ
  spawn: ['<circle cx="18" cy="20" r="4.200" stroke="none"/><circle cx="28" cy="18" r="4.200" stroke="none"/><circle cx="23" cy="28" r="4.200" stroke="none"/><circle cx="32" cy="27" r="3.200" stroke="none"/><circle cx="15" cy="29" r="3" stroke="none"/>', '#e08a1e'],
  // ふ化（出産）：割れた卵から顔を出す
  hatch: ['<path d="M14 26a10 10 0 0 0 20 0l-3-3-3 3-4-3-4 3-3-3z" stroke="none"/><path d="M17 21c2-6 12-6 14 0" fill="none" stroke-width="2.400"/><circle cx="21" cy="19" r="1.300" stroke="none"/><circle cx="27" cy="19" r="1.300" stroke="none"/>', '#2f9fd0'],
  // 保育：小さな稚魚たち
  raise: ['<path d="M11 18c2-3 7-3 9 0-2 3-7 3-9 0zM20 18l2.400-1.800v3.600z" stroke="none"/><path d="M26 24c2-3 7-3 9 0-2 3-7 3-9 0zM35 24l2.400-1.800v3.600z" stroke="none"/><path d="M14 31c2-3 7-3 9 0-2 3-7 3-9 0zM23 31l2.400-1.800v3.600z" stroke="none"/>', '#2aa05a'],
  // 繁殖の名人：王冠
  master: ['<path d="M12 31l-2-14 8 6 6-9 6 9 8-6-2 14z" stroke="none"/><path d="M12 34h24" fill="none" stroke-width="2.600"/>', '#c9930c'],
  // アルビノ・変色：きらめき
  morph: ['<path d="M24 9l3 9 9 3-9 3-3 9-3-9-9-3 9-3z" stroke="none"/><path d="M34 29l1.400 3.600L39 34l-3.600 1.400L34 39l-1.400-3.600L29 34l3.600-1.400z" stroke="none"/>', '#8a5ad8'],
};

/** スタンプ1つ。ok：押してあるか。label：段階の名前。sub：回数など */
export function stamp(key, ok, label, sub = '') {
  const [body, color] = STAMPS[key];
  const tilt = { pair: -8, spawn: 6, hatch: -4, raise: 9, master: -6, morph: 5 }[key];
  return `<li class="bs ${ok ? 'ok' : ''}" style="--tilt:${tilt}deg"><span class="bs-mark">${ink(body, ok ? color : '#b9c6cf')}</span><b>${label}</b>${sub ? `<small>${sub}</small>` : ''}</li>`;
}
