import * as THREE from 'three';
import { V, mix, tris, band, tube, club } from './creatureSlug.js';

/**
 * ドーリス類（外套が体をおおい、背中に触角2本と花形のえらがある種）。全長1に正規化、+X が頭、y=0 が底。
 * 横から見た形は型の既定（ドーム形。イロウミウシ類は背が高めで、高さ／幅 ≒ 0.45〜0.5）。
 *
 * 種ごとの形（同じ関数を値で作り分ける）
 *   hw：外套の半幅 ／ H：背の高さ ／ ks：外套を輪切りにする位置（ふち 1 → 中心 0）
 *   bands：ふちから内へ向かう帯の色（c.colors と c.mark の名前）。残りの帯は背の地模様（まだら）で塗る
 *   dots：ふちの内側に点を並べる ／ median：背の中央に縦の線を入れる
 *   N：輪の点の数（既定 18）／ wave：ふちの波 [波の数, 横の振れ, 上下の振れ] ／ wedges：ふちに放射状のくさび形の線
 *   spots：背に丸い斑 ／ specks：小さな点 ／ strip：背の中央の帯 [前の x, 後ろの x, 半幅] ／ gills：えらの枚数 ／ hornLen：触角の長さ
 */
const SPEC = {
  // サラサウミウシ：白地に赤い網目、ふちは黄色で内側に赤紫の点
  sarasaumiushi: { hw: 0.21, H: 0.192, ks: [1, 0.965, 0.8, 0.63, 0.45, 0.25], bands: ['fin', 'belly'], dots: true },
  // ミゾレウミウシ：細長い青白い体。白いふち、背を囲む黒い線と中央の黒い線
  mizoreumiushi: { hw: 0.165, H: 0.17, ks: [1, 0.84, 0.66, 0.58, 0.38, 0.2], bands: ['belly', 'body', 'fin'], median: true },
  // アンナウミウシ：青い背を、内から黒・白・黄色の帯がふち取る
  annaumiushi: { hw: 0.185, H: 0.18, ks: [1, 0.93, 0.85, 0.72, 0.5, 0.27], bands: ['fin', 'belly', 'mark'] },
  // ボブサンウミウシ：黄色い背に水色の丸い斑。ふちは水色で、濃い紫のくさび形の線が放射状に並ぶ
  bobusan: { hw: 0.2, H: 0.23, ks: [1, 0.8, 0.55, 0.28], bands: ['fin'], wedges: true, spots: true, gills: 6, hornLen: 0.19 },
  // キャラメルウミウシ：ふちが大きく波打つ。ふちに赤茶色の細い線、その内側に白い帯、背は茶色のまだら
  kyarameru: { N: 42, hw: 0.19, H: 0.165, ks: [1, 0.97, 0.72, 0.4], bands: ['fin', 'belly'], wave: [7, 0.16, 0.035], gills: 8 },
  // イチゴミルクウミウシ：細長い桃色の体。背に白い帯が3本（両わきの帯は前後でつながる）、ふちと帯のあいだに紫の点
  ichigomiruku: { hw: 0.15, H: 0.14, ks: [1, 0.84, 0.62, 0.42, 0.2], bands: ['rim', 'body', 'belly'], strip: [0.225, -0.15, 0.013], specks: true },
};

const rnd = (i, row) => (((Math.sin(i * 12.9898 + row * 78.233) * 43758.5453) % 1) + 1) % 1;

/** 体の面（四角 A0-A1-B1-B0）の上の点を返す関数。u は A0→A1、t は A→B。面からわずかに浮かせる */
function face([A0, A1, B0, B1]) {
  const n = new THREE.Vector3().crossVectors(A1.clone().sub(A0), B0.clone().sub(A0)).normalize();
  if (n.y < 0) n.negate(); // 体の外向き
  return (u, t) => A0.clone().lerp(A1, u).lerp(B0.clone().lerp(B1, u), t).addScaledVector(n, 0.003);
}

/** 体の面に貼る丸い斑（半径 r。面からはみ出すぶんは縮める）。sides = 6 で六角（三角形4枚）、4 でひし形（2枚） */
function dab(out, q, u, t, r, hex, sides = 6) {
  const at = face(q);
  const du = Math.min(r / at(0, t).distanceTo(at(1, t)), u, 1 - u);
  const dt = Math.min(r / at(u, 0).distanceTo(at(u, 1)), t, 1 - t);
  const ring = Array.from({ length: sides }, (_, k) => at(u + Math.cos((k / sides) * Math.PI * 2) * du, t + Math.sin((k / sides) * Math.PI * 2) * dt));
  for (let k = 1; k < sides - 1; k++) out.push([ring[0], ring[k], ring[k + 1], hex]);
}

/** c.colors：body = 背の色（サラサは網目の赤）、belly = 白、fin = ふちや線の色。c.mark = 触角・点・帯の色 */
export function doris(c) {
  const id = c.id in SPEC ? c.id : 'sarasaumiushi';
  const S = SPEC[id];
  const col = { ...c.colors, mark: c.mark ?? 0xa02a4c };
  const { body, belly: white, fin, mark } = col;
  col.rim = mix(body, fin, 0.2);
  const grey = mix(0x8c9cc0, white, 0.3);
  // 背の地模様の色、触角（柄・こん棒）、えら（2色と先）、足の先
  const look = {
    sarasaumiushi: { net: [body, body, mix(body, white, 0.3), body, mix(body, white, 0.62), mix(white, body, 0.1), mix(body, white, 0.3), mix(white, body, 0.1)], horn: [white, col.mark], gill: [mix(white, body, 0.18), mix(white, body, 0.32), mix(body, white, 0.25)], tail: white },
    mizoreumiushi: { net: [body, body, mix(body, white, 0.5)], horn: [body, grey], gill: [grey, mix(grey, white, 0.4), 0xffffff], tail: mix(body, white, 0.3) },
    annaumiushi: { net: [body, body, mix(body, white, 0.16), mix(body, 0x000000, 0.22)], horn: [mix(fin, white, 0.35), fin], gill: [fin, mix(fin, white, 0.25), mix(fin, 0xe06010, 0.45)], tail: body },
    bobusan: { net: [body, body, mix(body, 0xf09a14, 0.25)], horn: [white, mix(white, mark, 0.5), mix(white, mark, 0.8), mark], gill: [mix(white, mark, 0.2), mix(white, mark, 0.45), mark], tail: fin },
    kyarameru: { net: [body, body, mix(body, mark, 0.1), mix(body, mark, 0.2)], horn: [mix(body, white, 0.55), mix(body, white, 0.25)], gill: [mix(body, white, 0.5), mix(body, white, 0.7), white], tail: white },
    ichigomiruku: { net: [body], horn: [mix(body, 0xffffff, 0.3), mark, 0xffffff, mark], gill: [0xffffff, mix(0xffffff, mark, 0.35), mark], tail: col.rim },
  }[id];
  const out = [];
  const N = S.N ?? 18;
  const CX = 0.04; // 外套の中心（後ろに足の先が出るぶん前へ寄せる）
  const yAt = (k) => 0.035 + (S.H - 0.035) * Math.pow(1 - Math.pow(k, 2.2), 0.75);
  // 外套を上から見た輪郭：前がやや広い小判形。k は中心からの割合
  // ふちの波：外へ張り出した所は下がり、内へ寄った所は持ち上がる。内側の輪ほど弱くなる
  const [wn, wr, wy] = S.wave ?? [0, 0, 0];
  const ring = (k) => Array.from({ length: N }, (_, i) => {
    const a = (i / N) * Math.PI * 2;
    const g = wn ? Math.pow(Math.max(0, (k - 0.6) / 0.4), 1.5) : 0;
    const s = Math.sin(a * wn) * g;
    const lift = wn ? wy * (0.6 * g - s) : k === 1 ? 0.005 * Math.sin(a * 5) : 0;
    return V(CX + 0.46 * Math.cos(a) * k * (1 + 0.35 * wr * s), yAt(k) + lift, S.hw * Math.sin(a) * (1 + 0.1 * Math.cos(a)) * k * (1 + wr * s));
  });
  const levels = S.ks.map(ring);
  const quad = (row, i) => [levels[row][i], levels[row][(i + 1) % N], levels[row + 1][i], levels[row + 1][(i + 1) % N]];
  const net = (i, row) => look.net[Math.floor(rnd(i, row) * look.net.length)];
  for (let row = 0; row < levels.length - 1; row++) {
    const [A, B] = [levels[row], levels[row + 1]];
    if (S.bands[row]) band(out, A, B, col[S.bands[row]]);
    else for (let i = 0; i < N; i++) out.push([A[i], A[(i + 1) % N], B[i], net(i * 2, row)], [A[(i + 1) % N], B[(i + 1) % N], B[i], net(i * 2 + 1, row)]);
  }
  const last = levels[levels.length - 1];
  for (let i = 0; i < N; i++) out.push([last[i], last[(i + 1) % N], V(CX, S.H, 0), net(i, 9)]);
  // 外套の裏から足へ（横から見たときに中が見えないようにふさぐ）
  band(out, levels[0], levels[0].map((p) => V(p.x * 0.6 + CX * 0.4, 0, p.z * 0.6)), mix(white, 0xb8c4d0, 0.25));
  // ふちの内側に並ぶ点（帯の面に貼る）
  if (S.dots) {
    for (let i = 0; i < N; i += 2) {
      const [a, b] = [levels[1][i].clone().lerp(levels[1][i + 1], 0.5), levels[2][i].clone().lerp(levels[2][i + 1], 0.5)];
      const w = levels[1][i + 1].clone().sub(levels[1][i]).multiplyScalar(0.14);
      const [p, q] = [a.clone().lerp(b, 0.2), a.clone().lerp(b, 0.55)];
      p.y += 0.002;
      q.y += 0.002;
      out.push([p, q.clone().add(w), q.clone().sub(w), col.mark]);
    }
  }
  // ふちの放射状の線：ふちで太く、内へ向かって細くなる（面からわずかに浮かせる）
  if (S.wedges) {
    for (let i = 0; i < N; i++) {
      const at = face(quad(0, i));
      for (const u of [0.25, 0.75]) out.push([at(u - 0.13, 0), at(u + 0.13, 0), at(u, 0.85), mark]);
    }
  }
  // 背の丸い斑：列ごとに互い違い。内の列ほど大きい。てっぺんに1つ
  if (S.spots) {
    const pale = mix(white, fin, 0.3);
    for (let row = 1; row < levels.length - 1; row++) {
      for (let i = 0; i < N; i++) {
        dab(out, quad(row, i), 0.35 + 0.3 * rnd(i, row), (i + row) % 2 ? 0.3 : 0.69, (row > 1 ? 0.029 : 0.022) * (0.8 + 0.4 * rnd(i + 5, row)), pale);
      }
    }
    const top = Array.from({ length: 6 }, (_, k) => V(CX + 0.036 * Math.cos(k * 1.0472), S.H + 0.002, 0.026 * Math.sin(k * 1.0472)));
    for (let k = 1; k < 5; k++) out.push([top[0], top[k], top[k + 1], pale]);
  }
  // 小さな点：ふちは紫と白が交互、帯のあいだに紫
  if (S.specks) {
    for (let i = 0; i < N; i++) {
      dab(out, quad(0, i), 0.5, 0.45, i % 2 ? 0.011 : 0.007, i % 2 ? fin : 0xffffff, 4);
      if (i % 3 === 0) dab(out, quad(1, i), 0.3 + 0.4 * rnd(i, 1), 0.5, 0.01, fin, 4);
      if (i % 3 === 1) dab(out, quad(3, i), 0.5, 0.5, 0.007, fin, 4);
    }
  }
  // 背の中央の帯（面からわずかに浮かせる）
  if (S.strip) {
    const [x0, x1, w] = S.strip;
    const at = (t, z) => V(x0 + (x1 - x0) * t, yAt(Math.abs(x0 + (x1 - x0) * t - CX) / 0.46) + 0.003, z);
    for (let k = 0; k < 6; k++) out.push([at(k / 6, w), at((k + 1) / 6, w), at(k / 6, -w), white], [at((k + 1) / 6, w), at((k + 1) / 6, -w), at(k / 6, -w), white]);
  }
  // 背の中央の線（とぎれた線。面からわずかに浮かせる）
  if (S.median) {
    const at = (x, z) => V(x, yAt(Math.abs(x - CX) / 0.46) + 0.003, z);
    for (const [x0, x1] of [[0.25, 0.1], [0.06, -0.06], [-0.1, -0.2]]) out.push([at(x0, 0), at((x0 + x1) / 2, 0.012), at(x1, 0), fin], [at(x0, 0), at(x1, 0), at((x0 + x1) / 2, -0.012), fin]);
  }
  // 足の先
  tube(out, [[V(-0.36, 0.03, 0), 0.03, look.tail], [V(-0.5, 0.01, 0), 0, look.tail]], 4);

  // 触角：柄の先がこん棒形にふくらむ
  for (const s of [-1, 1]) {
    const base = V(0.31, yAt(0.59) - 0.006, s * S.hw * 0.31);
    const at = (t) => base.clone().add(V(0.035 * t, (S.hornLen ?? 0.15) * t, s * 0.03 * t));
    const h = look.horn; // 色が4つあれば、こん棒を3段に塗り分ける
    if (h.length > 2) tube(out, [[at(0), 0.011, h[0]], [at(0.3), 0.012, h[0]], [at(0.55), 0.024, h[1]], [at(0.78), 0.019, h[2]], [at(1), 0, h[3]]]);
    else tube(out, [[at(0), 0.011, h[0]], [at(0.3), 0.012, h[0]], [at(0.62), 0.024, h[1]], [at(1), 0, h[1]]]);
  }
  // えら：7枚（種によって 6〜8枚）が後ろへ傾いて輪に並ぶ
  const G = S.gills ?? 7;
  for (let i = 0; i < G; i++) {
    const a = ((i * 2) / (G - 1) - 1) * 2.2; // 前の中央を空けた輪
    const r = V(-Math.cos(a), 0, Math.sin(a));
    const base = V(-0.25, yAt(0.63) - 0.01, 0).addScaledVector(r, 0.03);
    const dir = r.clone().multiplyScalar(0.5).add(V(-0.45, 1, 0));
    club(out, base, dir, 0.115, 0.015, look.gill[i % 2], look.gill[2], 0.55);
  }
  return [tris(out)];
}
