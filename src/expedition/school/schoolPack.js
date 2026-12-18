// 群れの計算結果（schoolSim.js）を描画に渡す形に詰める。THREE を使わないので Worker でも動く

/** 1匹ぶんの Int16 の数：位置3・速度3・尾の振りの進み・体の曲がり */
export const STRIDE = 8;
/** 尾の振りの進み（秒）を Int16 にする細かさ。65536 / 250 = 約 262 秒で一巡する（差は schoolMesh.js のシェーダーで直す） */
export const BEAT = 250;

/** 詰める範囲：位置は水槽の箱（中心と半幅）、速度は vs（m/秒）を 1 として Int16 にする（逃げる速さは巡航の約7倍まで） */
export const packScale = (box, cruise) => ({ center: [box.cx, (box.y0 + box.y1) / 2, 0], half: [box.hx, Math.max(1e-3, (box.y1 - box.y0) / 2), box.hz], vs: cruise * 8 });

/** 位置・速度などを Int16（STRIDE 個ずつ）に詰める */
export function packSchool(s, out) {
  const { n, p, v, beat, bend } = s;
  const { center, half, vs } = packScale(s.box, s.cruise);
  const q = (x) => Math.max(-32767, Math.min(32767, Math.round(x * 32767)));
  for (let i = 0; i < n; i++) {
    const i3 = i * 3;
    const o = i * STRIDE;
    out[o] = q((p[i3] - center[0]) / half[0]);
    out[o + 1] = q((p[i3 + 1] - center[1]) / half[1]);
    out[o + 2] = q((p[i3 + 2] - center[2]) / half[2]);
    out[o + 3] = q(v[i3] / vs);
    out[o + 4] = q(v[i3 + 1] / vs);
    out[o + 5] = q(v[i3 + 2] / vs);
    out[o + 6] = (Math.round(beat[i] * BEAT) << 16) >> 16;
    out[o + 7] = q(bend[i]);
  }
  return out;
}

/**
 * 群れのまとめ（海鳥・ナブラ用）：[中心 x, y, z, 上側の高さ（上から 1 割の深さ）, 驚きの平均, 広がり（中心からの平均の距離）]。
 * 全部は見ず、最大 256 匹を間引いて見る
 */
export function summarize(s) {
  const { n, p, al } = s;
  const step = Math.max(1, Math.floor(n / 256));
  let [x, y, z, a, k] = [0, 0, 0, 0, 0];
  const ys = [];
  for (let i = 0; i < n; i += step) {
    const i3 = i * 3;
    x += p[i3];
    y += p[i3 + 1];
    z += p[i3 + 2];
    a += al[i];
    ys.push(p[i3 + 1]);
    k++;
  }
  [x, y, z, a] = [x / k, y / k, z / k, a / k];
  let r = 0;
  for (let i = 0; i < n; i += step) r += Math.hypot(p[i * 3] - x, p[i * 3 + 2] - z);
  ys.sort((u, v) => v - u);
  return [x, y, z, ys[Math.floor(ys.length * 0.1)] ?? y, a, r / k];
}
