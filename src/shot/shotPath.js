/** ベストショットの形と、撮っている間のカメラの動き（画面に依存しない計算だけ。決まりは docs/best-shot.md） */

/** 動画の大きさ（16の倍数。端末の H.264 の書き出しで端が欠けないように）・コマ数・長さ */
export const VIDEO = { w: 720, h: 896, fps: 24, sec: 5, bitrate: 1_500_000, maxBytes: 2_000_000 };
/** 動画を作れない端末の写真 */
export const PHOTO = { w: 1080, h: 1344, maxBytes: 500_000 };
/** 一覧に出す小さい静止画 */
export const THUMB = { w: 360, h: 448, maxBytes: 60_000 };
export const FRAMES = VIDEO.fps * VIDEO.sec;

const RATIO = VIDEO.w / VIDEO.h;
/** 枠の高さの上限（画面の高さに対する割合）。上の表示と下の操作に重ならないように */
const GUIDE_H = 0.64;

/** 画面（w×h）の中央に出す枠。写るのはこの中 */
export function guideRect(w, h) {
  const gw = Math.min(w, h * GUIDE_H * RATIO);
  const gh = gw / RATIO;
  return { x: (w - gw) / 2, y: (h - gh) / 2, w: gw, h: gh };
}

/** 画面の縦の画角（度）から、枠の中だけを写す縦の画角（度）を求める */
export function guideFov(fov, w, h) {
  const k = Math.tan((fov * Math.PI) / 360) * (guideRect(w, h).h / h);
  return (Math.atan(k) * 360) / Math.PI;
}

const KEYS = ['x', 'z', 'yaw', 'pitch'];
/** 手ぶれを均す幅（コマ） */
const SMOOTH = 3;

/**
 * 記録した動き [{ t, x, z, yaw, pitch }]（t は撮り始めからの秒。間隔は不ぞろい）を、
 * 動画の1コマずつの位置と向きに直す。間は直線でつなぎ、前後のコマでならす。
 */
export function resamplePath(samples, frames = FRAMES, fps = VIDEO.fps) {
  if (!samples.length) return [];
  const raw = [];
  let j = 0;
  for (let i = 0; i < frames; i++) {
    const t = i / fps;
    while (j < samples.length - 2 && samples[j + 1].t <= t) j++;
    const a = samples[j];
    const b = samples[Math.min(j + 1, samples.length - 1)];
    const k = b.t > a.t ? Math.min(1, Math.max(0, (t - a.t) / (b.t - a.t))) : 0;
    raw.push(Object.fromEntries(KEYS.map((n) => [n, a[n] + (b[n] - a[n]) * k])));
  }
  return raw.map((_, i) => {
    const out = { x: 0, z: 0, yaw: 0, pitch: 0 };
    let sum = 0;
    // 端では幅を左右同じだけ狭める（始まりと終わりの位置がずれない）
    const r = Math.min(SMOOTH * 2, i, raw.length - 1 - i);
    for (let d = -r; d <= r; d++) {
      const g = Math.exp(-(d * d) / (2 * SMOOTH * SMOOTH));
      for (const n of KEYS) out[n] += raw[i + d][n] * g;
      sum += g;
    }
    for (const n of KEYS) out[n] /= sum;
    return out;
  });
}
