/**
 * 第85弾の哺乳類の書き出し（node だけで使う）：骨格と筋肉の表 <id>.body.mjs → 三角形 → <id>.skin.js。mammal73.mjs の写しを、約 2,000 枚と塗り分けの境に合わせて直したもの。
 *   node src/expedition/batches/mammal85.mjs <id> [三角形の目安=2000] [--png 確認の絵.png] [--dry 書き出さない] [--draft 張り直しを軽くする]
 * 違い：zones（塗り分けの境）に沿って三角形を切りそろえ、皮の役に 30 + id を書く。部品（尾・耳・角・蹄など）は、脚と決めたもの以外は歩いても動かさない。
 */
import fs from 'node:fs';
import { cast, gradient, project } from '../../../tools/mammal/field.mjs';
import { polygonise, remesh } from '../../../tools/mammal/remesh.mjs';
import { sheet } from '../../../tools/mammal/preview.mjs';
import { R, cross, dot, lerp, move, sub, unit } from './quad85.mjs';

const has = (f) => process.argv.includes(f);
const [id, goalArg] = process.argv.slice(2).filter((a, i, l) => !a.startsWith('--') && l[i - 1] !== '--png');
const GOAL = Number(goalArg) || 2000;
const PNG = has('--png') ? process.argv[process.argv.indexOf('--png') + 1] : null;
const A = (await import(`./${id}.body.mjs`)).default;
const F = A.field;
const extra = { V: [], T: [], R: [], L: [] };
const add = (pts, tris, role, leg = false) => { const o = extra.V.length; for (const p of pts) { extra.V.push(p); extra.L.push(leg); } for (const t of tris) { extra.T.push(t.map((i) => i + o)); extra.R.push(role); } };
const { toBody, turn, cm } = A.face;
const wind = (pts, t, want) => (dot(cross(sub(pts[t[1]], pts[t[0]]), sub(pts[t[2]], pts[t[0]])), want) < 0 ? [t[0], t[2], t[1]] : t);
/** 目の球（8面体を1回分けた丸い粒。外から見える側だけ） */
function gem(c, r, role, en, n = 7) {
  const s = unit(cross(en, [0, 1, 0])); const t = cross(s, en);
  const ring = (k, h) => Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2; return move(move(move(c, s, Math.cos(a) * r * k), t, Math.sin(a) * r * k), en, r * h); });
  const P = [...ring(1, 0), ...ring(0.72, 0.68), move(c, en, r)]; const T = [];
  for (let i = 0; i < n; i++) { const j = (i + 1) % n; T.push([i, j, i + n], [j, j + n, i + n], [i + n, j + n, n * 2]); }
  add(P, T.map((q) => wind(P, q, sub(lerp(lerp(P[q[0]], P[q[1]], 0.5), P[q[2]], 1 / 3), move(c, en, -r * 0.2)))), role);
}
const disc = (c, r, role, en, n = 6, k = 1) => { const s = unit(cross(en, [0, 1, 0])); const t = cross(s, en); const P = [...Array.from({ length: n }, (_, i) => { const a = ((i + 0.5) / n) * Math.PI * 2; return move(move(c, s, Math.cos(a) * r * k), t, Math.sin(a) * r); }), move(c, en, r * 0.25)]; add(P, Array.from({ length: n }, (_, i) => wind(P, [i, (i + 1) % n, n], en)), role); };

// ---- 目：ふちの暗い皮膚 → 眼球（iris があれば虹彩の色で、瞳を前に）→ 光
{
  const E = { rim: 1, iris: false, ...A.face.eye }; const r = E.r * cm; const hit = cast(F, toBody(E.from), turn(sub(E.to, E.from))); const en = E.dir ? unit(turn(E.dir)) : gradient(F, hit, 0.004).n;
  const f = unit(sub([1, -0.28, 0], en.map((v) => v * dot([1, -0.28, 0], en)))); const u = cross(en, f); const N = 9;
  const rim = Array.from({ length: N }, (_, i) => { const a = (i / N) * Math.PI * 2; const c = Math.cos(a); return move(project(F, move(move(hit, f, c * r * 1.6 * E.rim), u, Math.sin(a) * r * 1.2 * E.rim * (1 - 0.18 * c)), 3), en, 0.0014); });
  const pts = [move(hit, en, 0.002), ...rim]; add(pts, rim.map((_, i) => wind(pts, [0, i + 1, ((i + 1) % N) + 1], en)), R.RIM);
  const c = move(hit, en, -r * 0.25); gem(c, r, E.iris ? R.IRIS : R.EYE, en); if (E.iris) disc(move(c, en, r * 0.93), r * (E.pupil ?? 0.5), R.EYE, en, 6, E.slit ?? 1);
  const g = unit([en[0] + 0.3, en[1] + 0.6, en[2] + 0.05]); disc(move(c, g, r * 1.06), r * 0.24, R.GLINT, g, 4);
}
// ---- くちびる：面に沿う黒い帯（鼻の下 → 口の角）
if (A.face.lips) {
  const { turn: [cu, around], side, width = 0.0036, role = R.BLACK } = A.face.lips;
  const M = [...around.map(([a, cv]) => { const [c, s] = [Math.cos(a * Math.PI / 180), Math.sin(a * Math.PI / 180)]; return cast(F, toBody([cu + c * 60, cv, s * 60]), turn([-c, 0, -s])); }), ...side.map(([u, v]) => cast(F, toBody([u, v, 60]), [0, 0, -1]))];
  const L = []; M.forEach((p, i) => { const n = gradient(F, p, 0.003).n; const t = unit(sub(M[Math.min(M.length - 1, i + 1)], M[Math.max(0, i - 1)])); const b = unit(cross(t, n)); const w = width * Math.min(1, 0.4 + (M.length - 1 - i) * 0.3); for (const s of [1, -1]) { const q = move(project(F, move(p, b, (s * w) / 2), 3), n, 0.0016); if (i === 0) q[2] = 0; L.push(q); } });
  for (let i = 0; i < M.length - 1; i++) { const n = gradient(F, M[i], 0.003).n; const o = i * 2; for (const t of [[o, o + 1, o + 2], [o + 1, o + 3, o + 2]]) add(t.map((k) => L[k]), [wind(t.map((k) => L[k]), [0, 1, 2], n)], role); }
}
// ---- 鼻：上が広く下がせまい鼻鏡（左半分）。v 中心の高さ、half 半幅、up・low 上下、out 前への出
if (A.face.nose) {
  const { v, half: h, up, low, role = R.BLACK, out = -0.12, back = 0.6, tilt = 0 } = A.face.nose; const tip = cast(F, toBody([90, v, 0]), turn([-1, 0, 0])); const nu = dot(sub(tip, toBody([0, v, 0])), turn([1, 0, 0])) / cm;
  const ring = (u, k) => [[0, up], [h * 0.62, up * 0.94], [h, up * 0.3], [h * 0.8, low * 0.45], [h * 0.35, low * 0.9], [0, low]].map(([w, y]) => toBody([nu + u - tilt * y, v + y * k, w * k]));
  const RR = [ring(-h * back * 2, 1.04), ring(h * out, 1), ring(h * (out + 0.28), 0.62)]; const P = [...RR.flat(), toBody([nu + h * (out + 0.32), v + (up + low) * 0.2, 0])]; const T = [];
  for (let j = 0; j < 2; j++) for (let i = 0; i < 5; i++) T.push([j * 6 + i, j * 6 + i + 1, (j + 1) * 6 + i], [j * 6 + i + 1, (j + 1) * 6 + i + 1, (j + 1) * 6 + i]);
  for (let i = 0; i < 5; i++) T.push([12 + i, 13 + i, 18]);
  const c = toBody([nu - h * back, v + (up + low) * 0.3, 0]); add(P, T.map((t) => wind(P, t, sub(lerp(lerp(P[t[0]], P[t[1]], 0.5), P[t[2]], 1 / 3), c))), role);
}
A.parts({ add });

/** 塗り分けの境 f = 0 に沿って、近い点を境へ寄せ、残りの三角形を切り分ける */
function cut({ V, T }, f) {
  V = V.map((p) => [...p]); let val = V.map((p) => f(...p));
  const isMid = (i) => V[i][2] < 1e-7;
  const cross0 = (a, b) => { let [p, q, fp] = [V[a], V[b], val[a]]; for (let i = 0; i < 18; i++) { const m = lerp(p, q, 0.5); const fm = f(...m); if (fm * fp > 0) { p = m; fp = fm; } else q = m; } return lerp(p, q, 0.5); };
  const VT = V.map(() => []); T.forEach((t, i) => t.forEach((v) => VT[v].push(i)));
  const todo = []; const seen = new Set();
  for (const t of T) for (let k = 0; k < 3; k++) { let [a, b] = [t[k], t[(k + 1) % 3]]; if (a > b) [a, b] = [b, a]; const q = `${a},${b}`; if (seen.has(q)) continue; seen.add(q); if (val[a] * val[b] < 0) { const c = cross0(a, b); const L = Math.hypot(...sub(V[a], V[b])); const da = Math.hypot(...sub(V[a], c)) / L; todo.push(da < 0.5 ? [da, a, c, b] : [1 - da, b, c, a]); } }
  todo.sort((a, b) => a[0] - b[0]);
  for (const [d, a, c, b] of todo) {
    if (d > 0.42) break; if (val[a] === 0 || val[b] === 0) continue; if (isMid(a) && !isMid(b)) continue;
    const p = project(F, c, 2, isMid(a)); if (isMid(a)) p[2] = 0;
    const ok = VT[a].every((i) => { const q = T[i].map((v) => (v === a ? p : V[v])); const n = cross(sub(q[1], q[0]), sub(q[2], q[0])); const l = Math.hypot(...n); return l > 1e-9 && dot(n, gradient(F, [0, 1, 2].map((k) => (q[0][k] + q[1][k] + q[2][k]) / 3)).n) > 0.5 * l; });
    if (ok) { V[a] = p; val[a] = 0; }
  }
  const made = new Map(); const mid = (a, b) => { const q = a < b ? `${a},${b}` : `${b},${a}`; if (!made.has(q)) { const m = isMid(a) && isMid(b); const p = cross0(a, b); if (m) p[2] = 0; made.set(q, V.push(p) - 1); val.push(0); } return made.get(q); };
  const out = [];
  for (const t of T) {
    const k = [0, 1, 2].filter((i) => val[t[i]] * val[t[(i + 1) % 3]] < 0);
    if (!k.length) out.push(t);
    else if (k.length === 1) { const i = k[0]; const [a, b, c] = [t[i], t[(i + 1) % 3], t[(i + 2) % 3]]; const m = mid(a, b); out.push([a, m, c], [m, b, c]); } else { const i = [0, 1, 2].find((j) => !k.includes(j)); const [a, b, c] = [t[i], t[(i + 1) % 3], t[(i + 2) % 3]]; const [m, n] = [mid(b, c), mid(c, a)]; out.push([a, b, m], [a, m, n], [n, m, c]); }
  }
  return { V, T: out };
}

// ---- 皮：粗さの倍率を変えながら、全体の枚数を目安に合わせる
const t0 = Date.now(); let mesh = polygonise(F, A.box[0], A.box[1], A.step);
const want = (GOAL - extra.T.length * 2) / 2; let k = 1; let done = null;
console.log(id, '格子', mesh.T.length, '部品', extra.T.length * 2, '枚');
for (let i = 0; i < (has('--draft') ? 3 : 6); i++) {
  const s = k; mesh = remesh(F, mesh, (p) => A.size(p) * s, i ? 5 : 12, A.remesh);
  done = A.zones.reduce((m, z) => cut(m, z.f), mesh); const r = done.T.length / want; console.log(`倍率 ${k.toFixed(3)} → 全体 ${(done.T.length + extra.T.length) * 2} 枚 ${Date.now() - t0}ms`); if (r > 0.95 && r <= 1.02) break; k *= Math.sqrt(r * 1.01);
}
const onSkin = new Map(); // 斑・帯の点 → 下の皮の三角形と、その中の位置（脚の重みを皮と同じにする）
// ---- 斑と帯：できた皮の網目の上へ下ろして、ごくわずかに浮かせる（立体の面のままだと、網目の弦の下に潜って切れる）
{
  const tri = done.T.map((t) => { const q = t.map((v) => done.V[v]); return { t, q, c: [0, 1, 2].map((i) => (q[0][i] + q[1][i] + q[2][i]) / 3), r: Math.max(...[0, 1, 2].map((i) => Math.hypot(...sub(q[i], q[(i + 1) % 3])))) }; });
  extra.V.forEach((p, i) => {
    if (extra.L[i] !== 'mark') return; extra.L[i] = false;
    const { n } = gradient(F, p, 0.003); if (p[2] < 1e-6) { n[2] = 0; } const o = move(p, n, 0.04); let best = Infinity; let hit = null;
    for (const { t: at, q: [a, b, c], c: g, r } of tri) { if (Math.hypot(...sub(g, p)) > r + 0.05) continue; const e1 = sub(b, a); const e2 = sub(c, a); const h = cross(n.map((v) => -v), e2); const det = dot(e1, h); if (Math.abs(det) < 1e-14) continue; const s = sub(o, a); const u = dot(s, h) / det; if (u < -0.02 || u > 1.02) continue; const w = cross(s, e1); const v = dot(n.map((k) => -k), w) / det; if (v < -0.02 || u + v > 1.02) continue; const t = dot(e2, w) / det; if (t > 0 && t < best) { best = t; hit = [at, [1 - u - v, u, v]]; } }
    if (best < 0.08) onSkin.set(i, hit);
    if (best < 0.08) extra.V[i] = move(o, n, -best + (A.markLift ?? 0.0022));
  });
}
const zoneOf = (p) => A.zones.reduce((s, z) => (z.f(...p) < 0 ? z.id : s), 0);
const skinRole = done.T.map((t) => { const z = zoneOf([0, 1, 2].map((i) => (done.V[t[0]][i] + done.V[t[1]][i] + done.V[t[2]][i]) / 3)); return z ? 30 + z : 0; });

// ---- 左右をつなぎ、脚の印と重みを付ける
const V = []; const role = []; const T = []; const move1 = []; const nSkin = [];
for (const s of [1, -1]) for (const [m, RR, L] of [[done, skinRole, null], [extra, extra.R, extra.L]]) { const o = V.length; m.V.forEach((p, i) => { V.push([p[0], p[1], p[2] * s]); move1.push(L ? (L[i] === true ? 'leg' : L[i]) : true); }); m.T.forEach((t, i) => { T.push((s > 0 ? t : [t[0], t[2], t[1]]).map((v) => v + o)); role.push(RR[i]); nSkin.push(!L); }); }
const sm = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
const limb = V.map(([x, y, z], i) => {
  const d = A.limbs.map((l) => l.d(x, y, Math.abs(z))); const j = d[0] < d[1] ? 0 : 1; const l = A.limbs[j];
  // 脚の部品（すねの管・足・蹄・爪）は、皮の骨より先にあっても脚と一緒に動かす
  const free = sm(0, A.limbFree, A.trunk(x, y, Math.abs(z))) * (move1[i] === true ? 1 - sm(A.limbReach, A.limbReach * 2, d[j]) : 1);
  return { kind: l.front === z > 0 ? 7 : 8, t: move1[i] ? Math.min(1, Math.max(0, (l.top - y) / (l.top - l.low))) * free : 0 };
});
for (const [i, [t, w]] of onSkin) for (const half of [0, done.V.length + extra.V.length]) { // 斑は、貼った皮と一緒に動かす
  const q = t.map((v) => limb[v + half]); const top = q.reduce((a, b) => (b.t > a.t ? b : a));
  limb[done.V.length + half + i] = { kind: top.kind, t: Math.min(1, Math.max(0, q.reduce((a, b, k) => a + b.t * w[k], 0))) };
}
const hollow = T.map((t, i) => {
  if (!nSkin[i]) return 0;
  const m = [0, 1, 2].map((c) => (V[t[0]][c] + V[t[1]][c] + V[t[2]][c]) / 3); const p = project(F, m, 2); const { n } = gradient(F, p, 0.002);
  const H = [0.015, 0.03, 0.055, 0.09]; return H.reduce((s, h) => s + 1 - Math.min(1, Math.max(0, F(...move(p, n, h)) / h)), 0) / H.length;
});
const bad = T.filter((t, i) => { if (!nSkin[i]) return false; const q = t.map((v) => V[v]); return dot(cross(sub(q[1], q[0]), sub(q[2], q[0])), gradient(F, [0, 1, 2].map((c) => (q[0][c] + q[1][c] + q[2][c]) / 3)).n) < 0; });
console.log('裏返った面', bad.length, '点', V.length, '三角形', T.length, '大きさ', [0, 1, 2].map((i) => { const c = V.map((p) => p[i]); return [Math.min(...c), Math.max(...c)].map((v) => v.toFixed(3)).join('〜'); }).join(' / '));
// 足の裏が地面にあるか（脚ごとの最低点）と、足先の動きの重み
console.log('足', [0, 1].map((j) => { const L = V.map((p, i) => [p, limb[i].t]).filter(([p, t]) => p[2] > 0 && t > 0.5 && (A.limbs[j].front === (A.limbs[0].d(...p) < A.limbs[1].d(...p)))); const x = L.filter(([p]) => p[1] < 0.012).map(([p]) => p[0]); return `${j ? '後' : '前'} 底${Math.min(...L.map(([p]) => p[1])).toFixed(3)} x${Math.min(...x).toFixed(3)}〜${Math.max(...x).toFixed(3)} 重み${Math.max(...L.map(([, t]) => t)).toFixed(2)}`; }).join(' ／ '));
if (PNG) {
  const C = A.preview ?? {};
  const base = { 0: [200, 170, 140], 1: [30, 26, 26], 2: [16, 14, 14], 3: [245, 245, 245], 4: [44, 36, 32], 5: [50, 44, 40], 6: [170, 140, 115], 7: [225, 200, 185], 8: [190, 160, 130], 9: [60, 50, 46], 10: [150, 125, 95], 11: [225, 215, 190], 12: [50, 42, 38], 13: [235, 225, 200], 14: [180, 150, 122], 15: [40, 36, 34], 16: [50, 42, 36], 17: [240, 236, 225], 18: [210, 130, 40], 19: [235, 230, 220], 20: [200, 150, 140], 21: [235, 230, 220], 31: [60, 48, 44], 32: [240, 234, 222], 33: [130, 90, 60], 34: [90, 90, 100], 35: [220, 190, 150], 36: [150, 70, 40], ...C };
  const faces = T.map((t, i) => [...t.map((v) => V[v]), base[role[i]] ?? [200, 40, 40]]);
  const c = A.view.at; const h = toBody(A.view.head); const [z, hk] = [A.view.zoom, A.view.headZoom];
  sheet(PNG, faces, [{ dir: [0, 0.03, 1], at: c, span: 1.1 * z }, { dir: [1, 0.35, 1.2], at: c, span: 1.1 * z }, { dir: [1, 0.06, 0.001], at: c, span: 0.9 * z }, { dir: [0.001, 1, 0], at: c, span: 1.2 * z }, { dir: [-1, 0.3, 0.9], at: c, span: 1.1 * z }, { dir: [1, -0.5, 1], at: c, span: 1.1 * z }, { dir: [0, 0.03, 1], at: h, span: 0.38 * hk }, { dir: [1, 0.25, 1.1], at: h, span: 0.36 * hk }, { dir: [1, 0.02, 0.001], at: h, span: 0.36 * hk }], { W: 520, H: 390, wire: has('--wire') });
}
if (V.some((p) => p.some((v) => Math.abs(v) > 1.09))) { console.log('✗ 書き出さない：座標が 1.09 を超えた（skin.js は 16 ビットなので 1.092 までしか書けない）'); process.exit(1); }
if (!has('--dry')) {
  const b64 = (a) => Buffer.from(a.buffer).toString('base64');
  const out = new URL(`./${id}.skin.js`, import.meta.url); const tmp = new URL(`./${id}.skin.js.tmp`, import.meta.url); // 書きかけを他の道具に読ませない
  fs.writeFileSync(tmp, `/** 自動生成：node src/expedition/batches/mammal85.mjs ${id} ${GOAL}（手で直さない。骨格と筋肉は ${id}.body.mjs。読み方は ../creatureMammal.js。role の 30 以上は塗り分けの区分） */\nexport default {\n  head: ${JSON.stringify(A.face.frame)}, // 頭の原点 x・y、うつむき（度）、1 cm の長さ\n  pos: '${b64(Int16Array.from(V.flat(), (v) => Math.round(v * 30000)))}',\n  tri: '${b64(Uint16Array.from(T.flat()))}',\n  role: '${b64(Uint8Array.from(role))}',\n  hollow: '${b64(Uint8Array.from(hollow, (v) => Math.round(v * 255)))}',\n  kind: '${b64(Uint8Array.from(limb, (l) => l.kind))}',\n  sway: '${b64(Uint8Array.from(limb, (l) => Math.round(l.t * 255)))}',\n};\n`);
  for (let i = 0; ; i++) { try { fs.renameSync(tmp, out); break; } catch (e) { if (i > 40) throw e; await new Promise((r) => setTimeout(r, 250)); } } // 他の道具が読んでいる間は待つ
}
