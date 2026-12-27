/**
 * 四足の哺乳類を作る道具 3：骨格と筋肉の定義（<id>.mjs）から、三角形を作って src/expedition/mammal/<id>.js に書き出す。
 *   node tools/mammal/build.mjs <id> [三角形の目安=3000] [--png 確認の絵.png] [--dry 書き出さない]
 */
import fs from 'node:fs';
import { cast, gradient, project } from './field.mjs';
import { polygonise, remesh } from './remesh.mjs';
import { sheet } from './preview.mjs';

const [id, goalArg] = process.argv.slice(2).filter((a, i, l) => !a.startsWith('--') && l[i - 1] !== '--png');
const GOAL = Number(goalArg) || 3000;
const pngAt = process.argv.indexOf('--png'); const PNG = pngAt > 0 ? process.argv[pngAt + 1] : null;
const A = (await import(`./${id}.mjs`)).default;
const F = A.field;
/** 面の役：0 毛、1 黒い皮膚（鼻・くちびる・爪）、2 目、3 目の光、4 目のふち、5 以上は種ごと（定義の parts で付ける。色は src/expedition/creatureSoftXxx.js） */
const ROLE = { FUR: 0, BLACK: 1, EYE: 2, GLINT: 3, RIM: 4 };
const extra = { V: [], T: [], R: [] };
const add = (pts, tris, role) => { const o = extra.V.length; extra.V.push(...pts); for (const t of tris) { extra.T.push(t.map((i) => i + o)); extra.R.push(role); } };
const sub = (a, b) => a.map((v, i) => v - b[i]); const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a, b) => a.reduce((s, v, i) => s + v * b[i], 0); const unit = (v) => { const l = Math.hypot(...v) || 1; return v.map((c) => c / l); };
const move = (p, n, k) => p.map((v, i) => v + n[i] * k);
/** 凸な部品の面を外向きにそろえる */
const outward = (pts, tris) => { const c = [0, 1, 2].map((i) => pts.reduce((s, p) => s + p[i], 0) / pts.length); return tris.map((t) => (dot(cross(sub(pts[t[1]], pts[t[0]]), sub(pts[t[2]], pts[t[0]])), sub(pts[t[0]], c)) < 0 ? [t[0], t[2], t[1]] : t)); };
const gem = (c, r, role, ax = null) => { // 正二十面体（目）
  const g = (1 + Math.sqrt(5)) / 2; const B = [[-1, g, 0], [1, g, 0], [-1, -g, 0], [1, -g, 0], [0, -1, g], [0, 1, g], [0, -1, -g], [0, 1, -g], [g, 0, -1], [g, 0, 1], [-g, 0, -1], [-g, 0, 1]].map((p) => unit(p));
  const T = [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]];
  const P = B.map((p) => p.map((v, i) => c[i] + v * (ax ? ax[i] : 1) * r)); add(P, outward(P, T), role);
};

// ---- 目：まぶたのくぼみに埋める。ふちの黒い皮膚 → 眼球 → 光
const { toBody, turn, cm } = A.face; const E = { ...A.face.eye, r: A.face.eye.r * cm }; const hit = cast(F, toBody(E.from), turn(sub(E.to, E.from))); const en = gradient(F, hit, 0.004).n;
{
  const f = unit(sub([1, -0.28, 0], en.map((v) => v * dot([1, -0.28, 0], en)))); const u = cross(en, f); const N = 9; // アーモンド形のふち
  const rim = Array.from({ length: N }, (_, i) => { const a = (i / N) * Math.PI * 2; const c = Math.cos(a); return move(project(F, move(move(hit, f, c * E.r * 1.6), u, Math.sin(a) * E.r * 1.12 * (1 - 0.18 * c)), 3), en, 0.0022); });
  const pts = [move(hit, en, 0.003), ...rim]; const T = rim.map((_, i) => [0, i + 1, ((i + 1) % N) + 1]);
  add(pts, T.map((t) => (dot(cross(sub(pts[t[1]], pts[t[0]]), sub(pts[t[2]], pts[t[0]])), en) < 0 ? [t[0], t[2], t[1]] : t)), ROLE.RIM);
  const c = move(hit, en, -E.r * 0.3); gem(c, E.r, ROLE.EYE); gem(move(c, unit([en[0] + 0.25, en[1] + 0.65, en[2] + 0.1]), E.r * 0.92), E.r * 0.2, ROLE.GLINT);
}
// ---- くちびる：面に沿う黒い帯（鼻の下 → 口の角）
if (A.face.lips) {
  // 鼻先は、中心 turn[0] から見た角度ごとに（0° が真正面）、横は x ごとに、外から当てて面の上の点を拾う
  const { turn: [cu, around], side } = A.face.lips;
  const M = [...around.map(([a, cv]) => { const [c, s] = [Math.cos(a * Math.PI / 180), Math.sin(a * Math.PI / 180)]; return cast(F, toBody([cu + c * 30, cv, s * 30]), turn([-c, 0, -s])); }), ...side.map(([u, v]) => cast(F, toBody([u, v, 40]), [0, 0, -1]))];
  const w = M.map((_, k) => 0.0042 * Math.min(1, 0.4 + (M.length - 1 - k) * 0.3)); const L = [];
  M.forEach((p, i) => { const n = gradient(F, p, 0.003).n; const t = unit(sub(M[Math.min(M.length - 1, i + 1)], M[Math.max(0, i - 1)])); const b = unit(cross(t, n)); for (const s of [1, -1]) { const q = move(project(F, move(p, b, (s * w[i]) / 2), 3), n, 0.0026); if (i === 0) q[2] = 0; L.push(q); } });
  for (let i = 0; i < M.length - 1; i++) { const n = gradient(F, M[i], 0.003).n; const o = i * 2; for (const t of [[o, o + 1, o + 2], [o + 1, o + 3, o + 2]]) add(t.map((k) => L[k]), [dot(cross(sub(L[t[1]], L[t[0]]), sub(L[t[2]], L[t[0]])), n) < 0 ? [0, 2, 1] : [0, 1, 2]], ROLE.BLACK); }
}
// ---- 鼻：上が広く下がせまい、黒い鼻鏡（左半分）。横の輪郭を前へ少し出す
if (A.face.nose) {
  const { v, half: h, up, low } = A.face.nose; const tip = cast(F, toBody([60, v, 0]), turn([-1, 0, 0])); const o = toBody([0, v, 0]); const f = turn([1, 0, 0]); const nu = dot(sub(tip, o), f) / cm;
  const ring = (u, k, slope) => [[0, up], [h * 0.62, up * 0.94], [h, up * 0.3], [h * 0.86, low * 0.4], [h * 0.4, low * 0.88], [0, low]].map(([w, y]) => toBody([nu + u + slope * y, v + y * k, w * k]));
  const R = [ring(-3.6, 1, 0), ring(-0.5, 1.02, -0.12), ring(0.45, 0.8, -0.12)]; const P = [...R.flat(), toBody([nu + 0.7, v, 0])]; const T = [];
  for (let j = 0; j < 2; j++) for (let i = 0; i < 5; i++) T.push([j * 6 + i, j * 6 + i + 1, (j + 1) * 6 + i], [j * 6 + i + 1, (j + 1) * 6 + i + 1, (j + 1) * 6 + i]);
  for (let i = 0; i < 5; i++) T.push([12 + i, 13 + i, 18]);
  const c = toBody([nu - 1.6, v, 0]); add(P, T.map((t) => (dot(cross(sub(P[t[1]], P[t[0]]), sub(P[t[2]], P[t[0]])), sub(P[t[0]].map((v, i) => (v + P[t[1]][i] + P[t[2]][i]) / 3), c)) < 0 ? [t[0], t[2], t[1]] : t)), ROLE.BLACK);
}
// ---- 爪：下へ曲がる3面のとげ
for (const { a, b, r, role: claw = ROLE.BLACK, bow = 0.0045 } of A.claws ?? []) {
  const m = [(a[0] + b[0]) / 2 + 0.002, (a[1] + b[1]) / 2 + bow, (a[2] + b[2]) / 2]; const R = (c, k) => [[c[0], c[1] + k, c[2]], [c[0], c[1] - k * 0.6, c[2] + k * 0.8], [c[0], c[1] - k * 0.6, c[2] - k * 0.8]];
  const P = [...R(a, r), ...R(m, r * 0.72), b]; const T = []; for (let i = 0; i < 3; i++) { const j = (i + 1) % 3; T.push([i, j, i + 3], [j, j + 3, i + 3], [i + 3, j + 3, 6]); }
  // 曲がった管は、全体の重心では内側の面が裏返る。面ごとに、その節の芯から外向きにそろえる
  add(P, T.map((t, k) => { const q = t.map((i) => P[i]); const c = [0, 1, 2].map((n) => (q[0][n] + q[1][n] + q[2][n]) / 3); const [s, e] = k % 3 === 2 ? [m, b] : [a, m]; const d = sub(e, s); const u = Math.min(1, Math.max(0, dot(sub(c, s), d) / dot(d, d))); return dot(cross(sub(q[1], q[0]), sub(q[2], q[0])), sub(c, move(s, d, u))) < 0 ? [t[0], t[2], t[1]] : t; }), claw);
}
// ---- 種ごとの部品（水かき・扁平な尾・くちばし・ひげなど。左半分だけを足し、下で裏返して貼る。真ん中の部品は z≧0 の半分を作る）
A.parts?.({ add, outward, F, hit: (o, d) => cast(F, o, d), normal: (p) => gradient(F, p, 0.003).n, snap: (p, lift = 0) => { const q = project(F, p, 4); return lift ? move(q, gradient(F, q, 0.003).n, lift) : q; } });

// ---- 皮：粗さの倍率を変えながら、全体の枚数を目安に合わせる
let t0 = Date.now(); const start = polygonise(F, A.box[0], A.box[1], A.step ?? 0.0095);
console.log('格子から', start.T.length, '枚', Date.now() - t0, 'ms');
let [k, mesh] = [1, start]; const want = (GOAL - extra.T.length * 2) / 2;
for (let i = 0; i < 5; i++) { const s = k; mesh = remesh(F, mesh, (p) => A.size(p) * s, i ? 5 : 12, A.remesh); const r = mesh.T.length / want; console.log(`倍率 ${k.toFixed(3)} → 全体 ${(mesh.T.length + extra.T.length) * 2} 枚`); if (r > 0.96 && r <= 1.0) break; k *= Math.sqrt(r * 1.02); }

// ---- 左右をつなぎ、脚の印と重みを付ける
const V = []; const role = []; const T = [];
for (const s of [1, -1]) for (const [m, R] of [[mesh, null], [extra, extra.R]]) { const o = V.length; V.push(...m.V.map((p) => [p[0], p[1], p[2] * s])); m.T.forEach((t, i) => { T.push((s > 0 ? t : [t[0], t[2], t[1]]).map((v) => v + o)); role.push(R ? R[i] : ROLE.FUR); }); }
const sm = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
const limb = V.map(([x, y, z]) => {
  const d = A.limbs.map((l) => l.d(x, y, Math.abs(z))); const i = d[0] < d[1] ? 0 : 1; const l = A.limbs[i];
  // 胴の面の上は動かさない。胴から離れるほど脚として動く。limbReach のある種は、脚から離れた部品（尾・くちばし）も動かさない
  const free = sm(0.0, A.limbFree ?? 0.06, A.trunk(x, y, Math.abs(z))) * (A.limbReach ? 1 - sm(A.limbReach, A.limbReach * 2, d[i]) : 1);
  return { kind: l.front === z > 0 ? 7 : 8, t: Math.min(1, Math.max(0, (l.top - y) / (l.top - l.low))) * free };
});
// ---- くぼみの深さ：面から外へ進んだとき、ほかの肉がどれだけ近くにあるか（筋肉の境・脇・内またの陰になる）
const hollow = T.map((t, i) => {
  if (role[i] !== ROLE.FUR) return 0;
  const m = [0, 1, 2].map((k) => (V[t[0]][k] + V[t[1]][k] + V[t[2]][k]) / 3); const p = project(F, m, 2); const { n } = gradient(F, p, 0.002);
  const H = [0.015, 0.03, 0.055, 0.09]; return H.reduce((s, h) => s + 1 - Math.min(1, Math.max(0, F(...move(p, n, h)) / h)), 0) / H.length;
});
const bad = T.filter((t, i) => { if (role[i] !== ROLE.FUR) return false; const q = t.map((v) => V[v]); return dot(cross(sub(q[1], q[0]), sub(q[2], q[0])), gradient(F, [0, 1, 2].map((k) => (q[0][k] + q[1][k] + q[2][k]) / 3)).n) < 0; });
console.log('裏返った面', bad.length, bad.slice(0, 4).map((t) => V[t[0]].map((v) => v.toFixed(3)).join(',')).join(' '));
console.log('点', V.length, '三角形', T.length, '大きさ', [0, 1, 2].map((i) => { const c = V.map((p) => p[i]); return [Math.min(...c), Math.max(...c)].map((v) => v.toFixed(3)).join('〜'); }).join(' / '));
if (PNG) {
  const C = A.preview ?? [[232, 226, 212], [34, 30, 30], [20, 17, 16], [240, 240, 240], [60, 54, 50]]; const faces = T.map((t, i) => [...t.map((v) => V[v]), C[role[i]]]);
  const c = A.view?.at ?? [0, 0.3, 0]; const h = toBody(A.view?.head ?? [22, 3, 0]); const [k, hk] = [A.view?.zoom ?? 1, A.view?.headZoom ?? 1];
  sheet(PNG, faces, [{ dir: [0, 0.03, 1], at: c, span: 1.1 * k }, { dir: [1, 0.35, 1.2], at: c, span: 1.1 * k }, { dir: [1, 0.06, 0.001], at: c, span: 1.0 * k }, { dir: [0.001, 1, 0], at: c, span: 1.45 * k }, { dir: [-1, 0.3, 0.9], at: c, span: 1.1 * k }, { dir: [1, -0.5, 1], at: c, span: 1.1 * k }, { dir: [0, 0.03, 1], at: h, span: 0.38 * hk }, { dir: [1, 0.25, 1.1], at: h, span: 0.36 * hk }, { dir: [1, 0.02, 0.001], at: h, span: 0.36 * hk }], { wire: process.argv.includes('--wire') });
}
if (!process.argv.includes('--dry')) {
  const b64 = (a) => Buffer.from(a.buffer).toString('base64');
  fs.mkdirSync(new URL('../../src/expedition/mammal/', import.meta.url), { recursive: true });
  fs.writeFileSync(new URL(`../../src/expedition/mammal/${id}.js`, import.meta.url), `/** 自動生成：node tools/mammal/build.mjs ${id} ${GOAL}（手で直さない。骨格と筋肉は tools/mammal/${id}.mjs。読み方は ../creatureMammal.js） */\nexport default {\n  head: ${JSON.stringify(A.face.frame)}, // 頭の原点 x・y、うつむき（度）、1 cm の長さ\n  pos: '${b64(Int16Array.from(V.flat(), (v) => Math.round(v * 30000)))}',\n  tri: '${b64(Uint16Array.from(T.flat()))}',\n  role: '${b64(Uint8Array.from(role))}',\n  hollow: '${b64(Uint8Array.from(hollow, (v) => Math.round(v * 255)))}',\n  kind: '${b64(Uint8Array.from(limb, (l) => l.kind))}',\n  sway: '${b64(Uint8Array.from(limb, (l) => Math.round(l.t * 255)))}',\n};\n`);
}
