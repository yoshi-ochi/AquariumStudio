/** ペンギンすべりの規則と、最短手の探索（面づくり・ヒント・検査で共通に使う）
 * # 岩 / . 氷 / o 魚 / G 巣 / s 雪（止まる） / x ひび（通ると割れて穴になる） / P ペンギン */
export const DIR = [[0, -1], [1, 0], [0, 1], [-1, 0]];
export function parse(rows) { const W = rows[0].length, H = rows.length, L = { W, H, cell: [], fish: [], crack: [] }; rows.forEach((r, y) => [...r].forEach((ch, x) => { const i = y * W + x; if (ch === 'P') L.start = i; if (ch === 'o') L.fish.push(i); if (ch === 'x') L.crack.push(i); L.cell.push(ch === 'P' || ch === 'o' ? '.' : ch); })); return L; }
/** 1回すべる。state = { p, f（とった魚のビット）, b（割れたひびのビット）} → { state, path, win, fall } / 動けなければ null */
export function slide(L, s, d) {
  const [dx, dy] = DIR[d], path = []; let x = s.p % L.W, y = Math.floor(s.p / L.W), { f, b } = s; const all = (1 << L.fish.length) - 1;
  for (;;) {
    const nx = x + dx, ny = y + dy; if (nx < 0 || ny < 0 || nx >= L.W || ny >= L.H || L.cell[ny * L.W + nx] === '#') break;
    const c = L.crack.indexOf(y * L.W + x); if (c >= 0) b |= 1 << c; x = nx; y = ny; const i = y * L.W + x; path.push(i);
    const k = L.crack.indexOf(i); if (k >= 0 && b & (1 << k)) return { path, fall: true }; const n = L.fish.indexOf(i); if (n >= 0) f |= 1 << n; if (L.cell[i] === 'G' && f === all) return { state: { p: i, f, b }, path, win: true }; if (L.cell[i] === 's') break;
  }
  return path.length ? { state: { p: y * L.W + x, f, b }, path } : null;
}
export function solve(L, from = { p: L.start, f: 0, b: 0 }, cap = 60000) {
  const key = (s) => `${s.p},${s.f},${s.b}`, seen = new Map([[key(from), null]]), q = [from];
  for (let i = 0; i < q.length && q.length < cap; i++) for (let d = 0; d < 4; d++) { const r = slide(L, q[i], d); if (!r || r.fall) continue; const k = key(r.state); if (r.win) { const out = [d]; let c = seen.get(key(q[i])); while (c) { out.push(c.d); c = seen.get(c.k); } return out.reverse(); } if (!seen.has(k)) { seen.set(k, { k: key(q[i]), d }); q.push(r.state); } }
  return null;
}
