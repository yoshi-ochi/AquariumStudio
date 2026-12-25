import { V, mixHex, rnd, feeler, finish } from './kit106.js';

/**
 * 第106弾：タイヘイヨウアオミノウミウシ（Glaucilla marginata）。海面に腹を上にして浮く。全長1、+X が頭。上の面が腹、下の面が背。
 * 既存のアオミノウミウシ（Glaucus atlanticus）との違い：体が太く短い。ミノは短く、1つの腕に何列も重なる（第1群3列・第2群2列・第3・4群1列）。
 * 上の面（腹）は淡いウルトラマリン、中央の足は深く暗い青で、黒青の細い縁とさらに外の淡い縁で囲まれる。下の面（背）は銀白。ミノは上が淡い青で中央に暗い青の条、下は銀白。
 */
const H = 0.085;

/** ミノ：断面は五角。上の3面が 淡青・暗い条・淡青、下の2面が銀白。先は後ろ（bend）へ流れる */
function finger(out, base, dir, len, r, bend, fine) {
  const d = dir.clone().normalize();
  const c = (u) => base.clone().addScaledVector(d, len * u).addScaledVector(bend, len * u * u);
  const w = V(-d.z, 0, d.x).normalize();
  const ring = (u, k) => [[-1, 0], [-0.4, 0.62], [0.4, 0.62], [1, 0], [0, -0.62]].map(([a, b]) => c(u).addScaledVector(w, r * k * a).add(V(0, r * k * b, 0)));
  const rows = (fine ? [[0, 0.62], [0.42, 1], [0.74, 0.62]] : [[0, 0.62], [0.5, 1]]).map(([u, k]) => ring(u, k));
  const tip = c(1);
  const [B, D, S] = [mixHex(0x7ea4e4, 0x94b4ea, rnd(len * 91, 1)), 0x1c2c78, 0xdfe6f0];
  const cols = [B, D, B, S, S];
  for (let i = 0; i < rows.length; i++) for (let k = 0; k < 5; k++) {
    const [a, b] = [rows[i], rows[i + 1]];
    const n = (k + 1) % 5;
    if (b) out.push([a[k], a[n], b[k], cols[k]], [a[n], b[n], b[k], cols[k]]);
    else out.push([a[k], a[n], tip, k < 3 ? 0x24388c : 0xb8c8e4]);
  }
}

export function pacificaomino() {
  const out = [];
  const [U, FOOT, RIM, PALE, SILVER] = [0x7098e0, 0x1a2c80, 0x0c1238, 0xbccdf0, 0xe4eaf2];
  // 体：上（腹）は平たく、中央に足の帯。下（背）は丸い
  const st = [[0.455, 0.044], [0.42, 0.068], [0.36, 0.084], [0.28, 0.093], [0.2, 0.094], [0.11, 0.086], [0.02, 0.073], [-0.07, 0.06], [-0.16, 0.047], [-0.25, 0.034], [-0.34, 0.022], [-0.43, 0.01]];
  const prof = [[0, 0.44], [0.4, 0.44], [0.48, 0.43], [0.56, 0.41], [1, 0], [0.72, -0.62], [0.3, -0.92], [0, -0.96]]; // 腹の中央 → わき → 背の中央（幅・高さの割合）
  const cols = [FOOT, RIM, PALE, U, SILVER, mixHex(SILVER, 0xc4d2e8, 0.4), SILVER];
  for (const s of [-1, 1]) {
    const rings = st.map(([x, w], i) => prof.map(([a, b], k) => V(x, H + w * b * 0.86, s * w * a * (k && k < 4 ? [0.12, 0.3, 0.72, 0.93][i] ?? 1 : 1)))); // 足の前は丸くせばまる
    for (let i = 0; i < rings.length - 1; i++) for (let k = 0; k < 7; k++) {
      const c = i === 0 && k < 4 ? mixHex(U, 0x9c98a8, 0.5) : k === 3 || k > 4 ? mixHex(cols[k], 0xffffff, 0.12 * rnd(i, k)) : cols[k]; // 頭の前は赤みのある灰青
      out.push([rings[i][k], rings[i][k + 1], rings[i + 1][k], c], [rings[i][k + 1], rings[i + 1][k + 1], rings[i + 1][k], c]);
    }
    for (let k = 0; k < 7; k++) out.push([rings[0][k], rings[0][k + 1], V(0.488, H, 0), k < 4 ? 0x8a94b8 : SILVER], [rings[11][k], rings[11][k + 1], V(-0.5, H, 0), k < 4 ? U : SILVER]);
    // 口触手と触角（どちらも短い）
    feeler(out, [V(0.462, H, s * 0.02), V(0.486, H - 0.004, s * 0.044), V(0.5, H - 0.008, s * 0.066)], 0.0125, 0.007, [[0, 0x6c88cc]], { sides: 5, m: 1 });
    feeler(out, [V(0.4, H - 0.03, s * 0.036), V(0.412, H - 0.046, s * 0.052), V(0.42, H - 0.058, s * 0.064)], 0.0115, 0.006, [[0, 0xa8bce4]], { sides: 5, m: 1 });
  }
  // 腕とミノ：[x, 腕の長さ, 太さ, 列ごとの本数, いちばん長いミノ, 前後の開き]。腕の先から扇に開き、列ごとに高さをずらして重ねる
  const ARMS = [
    [0.245, 0.17, 0.036, [8, 6, 4], 0.27, [1.25, -1.35]],
    [0.03, 0.075, 0.028, [4, 3], 0.2, [0.75, -1.3]],
    [-0.13, 0.03, 0.02, [4], 0.15, [0.35, -1.3]],
    [-0.26, 0.014, 0.014, [3], 0.105, [0.0, -1.3]],
  ];
  ARMS.forEach(([x, reach, r, rows, len, [f0, f1]], g) => {
    for (const s of [-1, 1]) {
      const root = V(x, H - 0.004, s * 0.03);
      const hub = V(x + (g ? -0.012 : 0.02), H - 0.004, s * (0.05 + reach));
      const mid = root.clone().lerp(hub, 0.55);
      const list = [root, mid, hub, hub.clone().add(V(0, 0, s * r * 0.5))];
      feeler(out, list, r * 1.25, r * 0.8, [[0, mixHex(U, 0xffffff, 0.1)], [0.4, U]], { sides: 6, m: 1 });
      rows.forEach((n, j) => {
        for (let i = 0; i < n; i++) {
          const v = n > 1 ? (i + (j % 2) * 0.35) / (n - 1 + (j % 2) * 0.5) : 0.5;
          const a = f0 + (f1 - f0) * v; // 前向き → 後ろ向き
          const k = (0.62 + 0.38 * Math.sin(Math.PI * (0.14 + 0.72 * v))) * [1, 0.76, 0.54][j] * (0.92 + 0.16 * rnd(i, j + g * 3 + s));
          const up = [0.02, 0.24, -0.26][j] + 0.1 * (rnd(i, j + 7) - 0.5);
          const along = root.clone().lerp(hub, g ? 0.75 + 0.25 * Math.sin(v * 3) : 0.7 + 0.3 * Math.sin(Math.PI * v)).add(V(Math.sin(a) * r * 0.55, [0, 0.012, -0.012][j], 0));
          finger(out, along, V(Math.sin(a), up, s * Math.cos(a)), len * k, r * (g ? 0.62 : 0.5) * (0.75 + 0.25 * k), V(-0.16, 0, 0), g < 2 && j < 1);
        }
      });
    }
  });
  const low = out.reduce((m, f) => Math.min(m, f[0].y, f[1].y, f[2].y), 1);
  const seen = new Set();
  out.forEach((f) => { for (let i = 0; i < 3; i++) if (!seen.has(f[i])) { seen.add(f[i]); f[i].y -= low; } }); // いちばん低い所を y=0 に
  return finish(out);
}
