// 改良メダカのうろこと条を、できた形（三角形）から数え直し、spec.js の数と比べる：node tools/batch/medaka-count.mjs
import { createServer } from 'vite';

const s = await createServer({ server: { middlewareMode: true, hmr: false, ws: false }, appType: 'custom', logLevel: 'error', optimizeDeps: { noDiscovery: true, include: [] } });
let bad = 0;
try {
  const { LOOKS } = await s.ssrLoadModule('/src/expedition/medaka/looks.js');
  const { medakaModel } = await s.ssrLoadModule('/src/expedition/medaka/model.js');
  const { makeBody } = await s.ssrLoadModule('/src/expedition/medaka/body.js');
  const { FINS, WIDE } = await s.ssrLoadModule('/src/expedition/medaka/spec.js');
  const { MEDAKA } = await s.ssrLoadModule('/src/expedition/medakaBreeds.js');
  for (const [id, L] of Object.entries(LOOKS)) {
    const type = FINS[L.fin ?? 'std'];
    const body = makeBody(L.shape ?? 'normal', type);
    const g = medakaModel(id).parts[0];
    const [pos, fin, len] = ['position', 'aFin', 'aFinT'].map((k) => g.attributes[k].array);
    // つながった三角形ごとにまとめる。うろこは1枚ずつ離れた 21 頂点の面
    const up = Array.from({ length: fin.length }, (_, i) => i);
    const root = (i) => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; };
    const ix = g.index.array;
    for (let i = 0; i < ix.length; i += 3) for (const j of [1, 2]) up[root(ix[i])] = root(ix[i + j]);
    const part = new Map();
    for (let i = 0; i < fin.length; i++) { const r = root(i); if (!part.has(r)) part.set(r, []); part.get(r).push(i); }
    const scales = [...part.values()].filter((v) => v.length === 21 && fin[v[0]] === 0).map((v) => {
      const m = v[10]; // 列の中央・見えている部分のまん中
      return { t: (0.5 - pos[m * 3]) / body.SL, y: pos[m * 3 + 1], z: pos[m * 3 + 2] };
    });
    // 縦列：体側の中央（弧の長さ 0）の線にいちばん近い列。横列：体高が最も高い所で、となり合う2列分に入る列の数
    const rowOf = (q) => { let best = 99, at = 0; for (let r = -body.S.count.up; r <= body.S.count.low; r++) { const p = body.at(q.t, body.row(q.t, r), 1).p; const d = Math.hypot(p[1] - q.y, p[2] - Math.abs(q.z)); if (d < best) [best, at] = [d, r]; } return at; };
    const near = scales.filter((q) => q.z >= -1e-6).map((q) => ({ ...q, r: rowOf(q) }));
    const lateral = near.filter((q) => q.r === 0 && q.t < 1).length;
    const ds = (1 - body.HL) / body.S.count.lateral;
    const col = near.filter((q) => Math.abs(q.t - 0.47) < ds);
    const rows = [...new Set(col.map((q) => q.r))].reduce((n, r) => n + (r === -body.S.count.up || r === body.S.count.low ? 0.5 : 1), 0);
    // 条：付け根（aFinT = 0）の頂点。1本は表裏2枚の帯なので4頂点
    const rays = (k) => { let n = 0; for (let i = 0; i < fin.length; i++) if (fin[i] === k && len[i] === 0) n++; return n / 4; };
    const got = { 縦列: lateral, 横列: rows, 背: rays(1), 尻: rays(2), 尾: rays(3), 胸: rays(4) / 2, 腹: rays(5) / 2 };
    const c = body.S.count;
    const want = { 縦列: c.lateral, 横列: c.up + c.low - 0, 背: L.nodorsal ? 0 : type.wide ? WIDE.D : c.D, 尻: type.wide ? WIDE.A : c.A, 尾: c.C[0] + c.C[1], 胸: c.P, 腹: c.V };
    const ng = Object.keys(want).filter((k) => got[k] !== want[k]);
    if (ng.length) bad++;
    console.log(`${ng.length ? '✗' : '○'} ${MEDAKA.find((m) => m.id === id)?.name ?? id}：${Object.entries(got).map(([k, v]) => `${k}${v}${ng.includes(k) ? `（予定 ${want[k]}）` : ''}`).join(' ')} うろこ全部${scales.length}`);
  }
} finally {
  await s.close();
}
console.log(bad ? `${bad} 品種で数が合わない` : '全部の品種で数が合う');
process.exit(bad ? 1 : 0);
