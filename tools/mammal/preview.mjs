/** 四足の哺乳類を作る道具 4：形の確認用の絵（PNG）。ブラウザを開かずに、面ごとの明るさだけで描く */
import zlib from 'node:zlib';
import fs from 'node:fs';
const crcT = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
const crc = (b) => { let c = 0xffffffff; for (const v of b) c = crcT[(c ^ v) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
const chunk = (t, d) => { const b = Buffer.concat([Buffer.from(t), d]); const o = Buffer.alloc(8 + d.length + 4); o.writeUInt32BE(d.length, 0); b.copy(o, 4); o.writeUInt32BE(crc(b), 8 + d.length); return o; };
export function png(file, w, h, rgb) {
  const raw = Buffer.alloc((w * 3 + 1) * h);
  for (let y = 0; y < h; y++) Buffer.from(rgb.buffer, y * w * 3, w * 3).copy(raw, y * (w * 3 + 1) + 1);
  const head = Buffer.alloc(13); head.writeUInt32BE(w, 0); head.writeUInt32BE(h, 4); head[8] = 8; head[9] = 2;
  fs.writeFileSync(file, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), chunk('IDAT', zlib.deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]));
}
/** faces：[[p, p, p, [r,g,b]], …]。views：[{ dir 見る側の向き, at 中心, span 絵の幅 }]。wire で辺も描く */
export function sheet(file, faces, views, { cols = 3, W = 620, H = 460, wire = false } = {}) {
  const rows = Math.ceil(views.length / cols); const [tw, th] = [W * cols, H * rows];
  const img = new Uint8Array(tw * th * 3).fill(58);
  const unit = (v) => { const l = Math.hypot(...v) || 1; return v.map((c) => c / l); };
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  views.forEach((v, vi) => {
    const [ox, oy] = [(vi % cols) * W, Math.floor(vi / cols) * H];
    const f = unit(v.dir); const r = unit(cross(Math.abs(f[1]) > 0.99 ? [1, 0, 0] : [0, 1, 0], f)); const u = cross(f, r);
    const s = W / v.span; const L = unit([0.35 * r[0] + 0.8 * u[0] + 0.5 * f[0], 0.35 * r[1] + 0.8 * u[1] + 0.5 * f[1], 0.35 * r[2] + 0.8 * u[2] + 0.5 * f[2]]);
    const zb = new Float32Array(W * H).fill(-1e9);
    for (const [a, b, c, col] of faces) {
      const n = unit(cross(b.map((q, i) => q - a[i]), c.map((q, i) => q - a[i]))); const back = dot(n, f) < 0;
      const P = [a, b, c].map((p) => { const d = p.map((q, i) => q - v.at[i]); return [W / 2 + dot(d, r) * s, H / 2 - dot(d, u) * s, dot(d, f)]; });
      const area = (P[1][0] - P[0][0]) * (P[2][1] - P[0][1]) - (P[2][0] - P[0][0]) * (P[1][1] - P[0][1]); if (Math.abs(area) < 1e-6) continue;
      const lit = 0.42 + 0.58 * Math.max(0, dot(n, L)); const px = back ? [200, 40, 160] : col.map((q) => q * lit);
      const [x0, x1] = [Math.max(0, Math.floor(Math.min(...P.map((p) => p[0])))), Math.min(W - 1, Math.ceil(Math.max(...P.map((p) => p[0]))))];
      const [y0, y1] = [Math.max(0, Math.floor(Math.min(...P.map((p) => p[1])))), Math.min(H - 1, Math.ceil(Math.max(...P.map((p) => p[1]))))];
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
        const w0 = ((P[1][0] - x) * (P[2][1] - y) - (P[2][0] - x) * (P[1][1] - y)) / area; const w1 = ((P[2][0] - x) * (P[0][1] - y) - (P[0][0] - x) * (P[2][1] - y)) / area; const w2 = 1 - w0 - w1;
        if (w0 < 0 || w1 < 0 || w2 < 0) continue;
        const z = w0 * P[0][2] + w1 * P[1][2] + w2 * P[2][2]; if (z <= zb[y * W + x]) continue; zb[y * W + x] = z;
        const e = wire && Math.min(w0, w1, w2) < 0.04 ? 0.72 : 1; const o = ((oy + y) * tw + ox + x) * 3; for (let k = 0; k < 3; k++) img[o + k] = px[k] * e;
      }
    }
  });
  png(file, tw, th, img);
}
