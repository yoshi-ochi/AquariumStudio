import * as THREE from 'three';
import { V, mix, tris, band, tube } from './creatureSlug.js';

/**
 * ドーリス類（外套が体をおおい、背中に触角2本と花形のえらがある種）。全長1に正規化、+X が頭、y=0 が底。
 * 腹部（足のある細長い体）と、その上にかぶさる外套を分けて作る。外套のふち（ひだ）は種ごとに、張り出し・高さ・厚み・反り・波を変える。
 * 横から見た形は型の既定（ドーム形。イロウミウシ類は背が高めで、高さ／幅 ≒ 0.45〜0.5）。
 * 面の数は 800〜1300 枚（外套は28角の輪。触角はひだのある5角のこん棒、えらは先が内へ曲がる葉）。
 *
 * 種ごとの形（同じ関数を値で作り分ける）
 *   hw：外套の半幅 ／ H：背の高さ ／ ks：外套を輪切りにする位置（ふち 1 → 中心 0）／ N：輪の点の数（既定 28）
 *   bands：ふちから内へ向かう帯の色（c.colors と c.mark の名前）。残りの帯は背の地模様（まだら）で塗る
 *   dots：ふちの内側に点を並べる ／ net：網目の線を引く帯の番号 ／ median：背の中央のとぎれた線 ／ broken：とぎれさせる帯の番号
 *   wave：ふちの波 [波の数, 横の振れ, 上下の振れ] ／ wedges：ふちに放射状のくさび形の線 ／ spots：背に丸い斑
 *   specks：ふちと帯のあいだの小さな点 ／ pepper：背の細かな点 ／ strip：背の中央の帯 [前の x, 後ろの x, 半幅]
 *   gills：えらの枚数 ／ hornLen：触角の長さ
 *   外套のふち … yE：ふちの高さ ／ th：ふちの厚み ／ curl：ふちの上への反り ／ prof：背からふちへの下がり方 [p, q]（既定 [2.2, 0.75]）
 *   腹部 … bw：半幅 ／ bh：高さ（外套より狭いほど、外套が広く張り出す）
 */
const SPEC = {
  // サラサウミウシ：白地に赤い網目、ふちは黄色で内側に赤紫の点
  // 外套は広く薄く張り出し、ふちはゆるく波打つ。足は外套に隠れ、尾の先だけ出る
  sarasaumiushi: { hw: 0.21, H: 0.192, ks: [1, 0.965, 0.8, 0.63, 0.45, 0.25], bands: ['fin', 'belly'], dots: true, net: [2, 3, 4], gills: 10, prof: [1.7, 1.2], yE: 0.045, th: 0.01, wave: [6, 0.03, 0.01], bw: 0.125, bh: 0.1 },
  // ミゾレウミウシ：細長い青白い体。白いふち、背を囲むとぎれた黒い線と中央の黒い線、触角の前に黒い点
  // 外套の張り出しは狭く、ふちは少し反る。その下に、白くふち取られた青い足が見える
  mizoreumiushi: { hw: 0.165, H: 0.17, ks: [1, 0.84, 0.66, 0.58, 0.38, 0.2], bands: ['belly', 'body', 'fin'], broken: 2, median: true, gills: 9, yE: 0.078, th: 0.013, curl: 0.008, bw: 0.125, bh: 0.105 },
  // アンナウミウシ：青い背を、内から黒・白・黄色の帯がふち取る。青い背に細かな黒い点
  // 外套のふちはやや厚く、ゆるく波打つ。足も黄色くふち取られる
  annaumiushi: { hw: 0.185, H: 0.18, ks: [1, 0.93, 0.85, 0.72, 0.5, 0.27], bands: ['fin', 'belly', 'mark'], pepper: true, gills: 9, yE: 0.066, th: 0.014, wave: [5, 0.05, 0.012], bw: 0.135, bh: 0.1 },
  // ボブサンウミウシ：黄色い背に水色の丸い斑。ふちは水色で、濃い紫のくさび形の線が放射状に並ぶ
  // 外套は薄く、すそが垂れて腹部をすっぽり覆う（足は見えず、尾の先だけ出る）
  bobusan: { hw: 0.2, H: 0.23, ks: [1, 0.8, 0.6, 0.4, 0.2], bands: ['fin'], wedges: true, spots: true, gills: 6, hornLen: 0.19, prof: [3, 0.6], yE: 0.012, th: 0.006, bw: 0.12, bh: 0.11 },
  // キャラメルウミウシ：ふちが大きく波打つ。ふちに赤茶色の細い線、その内側に白い帯、背は茶色に白い細かな点
  // 外套のふちは厚く、上へ反って大きく波打つ。その下に茶色い体と、白くふち取られた足が見える
  kyarameru: { N: 42, hw: 0.19, H: 0.175, ks: [1, 0.97, 0.72, 0.4], bands: ['fin', 'belly'], wave: [7, 0.16, 0.045], pepper: true, gills: 14, yE: 0.07, th: 0.02, curl: 0.03, bw: 0.13, bh: 0.115 },
  // イチゴミルクウミウシ：細長い桃色の体。背に白くふち取られた帯が3本（両わきの帯は前後でつながる）、ふちと帯のあいだに紫の点
  // 外套の張り出しは狭い。足は長く、紫がかった尾が外套の後ろへ伸びる
  ichigomiruku: { hw: 0.15, H: 0.14, ks: [1, 0.84, 0.645, 0.62, 0.42, 0.395, 0.2], bands: ['rim', 'body', 'line', 'belly', 'line'], strip: [0.22, -0.145, 0.013], specks: true, gills: 8, yE: 0.058, th: 0.01, bw: 0.115, bh: 0.085 },
};

const rnd = (i, row) => (((Math.sin(i * 12.9898 + row * 78.233) * 43758.5453) % 1) + 1) % 1;

/** 体の面（四角 A0-A1-B1-B0）の上の点を返す関数。u は A0→A1、t は A→B。面からわずかに浮かせる。.n は面の外向きの向き */
function face([A0, A1, B0, B1]) {
  const n = new THREE.Vector3().crossVectors(A1.clone().sub(A0), B0.clone().sub(A0)).normalize();
  if (n.y < 0) n.negate();
  const at = (u, t) => A0.clone().lerp(A1, u).lerp(B0.clone().lerp(B1, u), t).addScaledVector(n, 0.003);
  at.n = n;
  return at;
}

/** 体の面に貼る丸い斑（半径 r。面からはみ出すぶんは縮める）。sides = 6 で六角（三角形4枚）、4 でひし形（2枚） */
function dab(out, q, u, t, r, hex, sides = 6) {
  const at = face(q);
  const du = Math.min(r / at(0, t).distanceTo(at(1, t)), u, 1 - u);
  const dt = Math.min(r / at(u, 0).distanceTo(at(u, 1)), t, 1 - t);
  const ring = Array.from({ length: sides }, (_, k) => at(u + Math.cos((k / sides) * Math.PI * 2) * du, t + Math.sin((k / sides) * Math.PI * 2) * dt));
  for (let k = 1; k < sides - 1; k++) out.push([ring[0], ring[k], ring[k + 1], hex]);
}

/** 体の面に貼る細い線（面の中の2点を結ぶ。半幅 w） */
function line(out, q, [u0, t0], [u1, t1], w, hex) {
  const at = face(q);
  const [a, b] = [at(u0, t0), at(u1, t1)];
  const s = new THREE.Vector3().crossVectors(at.n, b.clone().sub(a)).normalize().multiplyScalar(w);
  out.push([a.clone().add(s), b.clone().add(s), b.clone().sub(s), hex], [a.clone().add(s), b.clone().sub(s), a.clone().sub(s), hex]);
}

/** c.colors：body = 背の色（サラサは網目の赤）、belly = 白、fin = ふちや線の色。c.mark = 触角・点・帯の色 */
export function doris(c) {
  const id = c.id in SPEC ? c.id : 'sarasaumiushi';
  const S = SPEC[id];
  const col = { ...c.colors, mark: c.mark ?? 0xa02a4c };
  const { body, belly: white, fin, mark } = col;
  col.rim = mix(body, fin, 0.2);
  col.line = 0xffffff;
  const grey = mix(0x8c9cc0, white, 0.3);
  // 背の地模様の色、触角（柄・こん棒。4色ならこん棒を3段に塗る）、えら（2色と先）、尾の先、腹部（わき・足のふち）
  const look = {
    sarasaumiushi: { net: [white, white, mix(white, body, 0.1)], horn: [white, mix(mark, body, 0.3), mark, mix(mark, 0x400020, 0.3)], gill: [mix(white, body, 0.18), mix(white, body, 0.32), mix(body, white, 0.25)], tail: white, foot: [white, white] },
    mizoreumiushi: { net: [body, body, mix(body, white, 0.5)], horn: [body, grey, 0xffffff, grey], gill: [grey, mix(grey, white, 0.4), 0xffffff], tail: mix(body, white, 0.3), foot: [mix(body, 0x6a9cf0, 0.25), white] },
    annaumiushi: { net: [body, body, mix(body, white, 0.16), mix(body, 0x000000, 0.12)], horn: [mix(fin, white, 0.35), fin], gill: [fin, mix(fin, white, 0.25), mix(fin, 0xe06010, 0.45)], tail: body, foot: [body, fin] },
    bobusan: { net: [body, body, mix(body, 0xf09a14, 0.25)], horn: [white, mix(white, mark, 0.5), mix(white, mark, 0.8), mark], gill: [mix(white, mark, 0.2), mix(white, mark, 0.45), mark], tail: mix(fin, mark, 0.25), foot: [mix(body, white, 0.4), fin] },
    kyarameru: { net: [body, body, mix(body, mark, 0.1), mix(body, mark, 0.2)], horn: [mix(body, white, 0.55), mix(body, white, 0.25), mix(body, white, 0.6), mix(body, white, 0.25)], gill: [mix(body, white, 0.5), mix(body, white, 0.7), white], tail: mix(body, white, 0.5), foot: [mix(body, white, 0.25), white] },
    ichigomiruku: { net: [body], horn: [mix(body, 0xffffff, 0.3), mark, 0xffffff, mark], gill: [0xffffff, mix(0xffffff, mark, 0.35), mark], tail: col.rim, foot: [mix(body, 0xffffff, 0.45), 0xffffff] },
  }[id];
  const out = [];
  const N = S.N ?? 28;
  const CX = 0.04; // 外套の中心（後ろに足の先が出るぶん前へ寄せる）
  const [pp, pq] = S.prof ?? [2.2, 0.75];
  const yE = S.yE ?? 0.035;
  // 外套の高さ：背のてっぺんから、ふちへ下がる。curl があると、ふちの手前で下がりきって上へ反る
  const yAt = (k) => yE + (S.H - yE) * Math.pow(1 - Math.pow(k, pp), pq) + (S.curl ?? 0) * Math.pow(Math.max(0, (k - 0.8) / 0.2), 2);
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
  const rows = levels.length - 1;
  const top = V(CX, S.H, 0);
  const quad = (row, i) => [levels[row][i % N], levels[row][(i + 1) % N], ...(row < rows ? [levels[row + 1][i % N], levels[row + 1][(i + 1) % N]] : [top, top])]; // row = rows は、てっぺんの扇
  const net = (i, row) => look.net[Math.floor(rnd(i, row) * look.net.length)];
  for (let row = 0; row < rows; row++) {
    const [A, B] = [levels[row], levels[row + 1]];
    const hex = S.bands[row] && col[S.bands[row]];
    for (let i = 0; i < N; i++) {
      const gap = S.broken === row && (i % 9 === 4 || i % N === 0); // とぎれた線：ところどころ地色を残す
      const [h0, h1] = hex && !gap ? [hex, hex] : hex ? [col[S.bands[row - 1]], col[S.bands[row - 1]]] : [net(i * 2, row), net(i * 2 + 1, row)];
      out.push([A[i], A[(i + 1) % N], B[i], h0], [A[(i + 1) % N], B[(i + 1) % N], B[i], h1]);
    }
  }
  for (let i = 0; i < N; i++) out.push([levels[rows][i], levels[rows][(i + 1) % N], top, net(i, 9)]);
  // 外套のふちの厚みと、裏（ふちから腹部へ入りこむ面）
  const under = levels[0].map((p) => V(p.x * 0.985 + CX * 0.015, p.y - S.th, p.z * 0.985));
  band(out, levels[0], under, col[S.bands[0]]);
  band(out, under, ring(0.5).map((p) => p.setY(S.bh * 0.8)), mix(white, 0xb8c4d0, 0.2));

  // 腹部：外套の下の、足のある細長い体。前は外套に隠れ、後ろは尾になって外套から出る。8角の輪（底・足のふち・わき・背）
  const xF = CX + 0.46 * 0.8;
  const loaf = [[0, 0.5, 0.6], [0.1, 0.86, 0.9], [0.3, 1, 1], [0.55, 1, 1], [0.74, 0.82, 0.85], [0.86, 0.55, 0.6], [0.95, 0.28, 0.32]].map(([t, wf, hf]) => {
    const [x, w, h] = [xF + (-0.5 - xF) * t, S.bw * wf, S.bh * hf];
    return [V(x, 0, -w * 1.1), V(x, 0, w * 1.1), V(x, h * 0.2, w * 1.04), V(x, h * 0.65, w * 0.94), V(x, h, w * 0.5), V(x, h, -w * 0.5), V(x, h * 0.65, -w * 0.94), V(x, h * 0.2, -w * 1.04)];
  });
  const whole = [[V(xF + 0.03, S.bh * 0.3, 0)], ...loaf, [V(-0.5, 0.008, 0)]];
  for (let i = 0; i < whole.length - 1; i++) {
    const [A, B] = [whole[i], whole[i + 1]];
    for (let k = 0; k < 8; k++) {
      const hex = k === 0 ? mix(look.foot[1], 0xb8c4d0, 0.25) : k === 1 || k === 7 ? look.foot[1] : i >= 6 ? look.tail : look.foot[0];
      const [a0, a1, b0, b1] = [A[k % A.length], A[(k + 1) % A.length], B[k % B.length], B[(k + 1) % B.length]];
      if (A.length > 1) out.push([a0, a1, b0, hex]);
      if (B.length > 1) out.push([a1, b1, b0, hex]);
    }
  }

  // ふちの内側に並ぶ点（帯の面に貼る）
  if (S.dots) for (let i = 0; i < N; i += 2) dab(out, quad(1, i), 0.5, 0.42 + 0.2 * rnd(i, 3), 0.011, mark);
  // 網目：輪ごとに、ゆらぐ線が背を一周し、輪と輪のあいだを互い違いの線がつなぐ
  if (S.net) {
    const W = 0.0045;
    const tOf = (row, i) => 0.3 + 0.4 * rnd(i % N, row + 20);
    const uOf = (row, i) => 0.3 + 0.4 * rnd(i, row + 40);
    const mid = (row, i) => tOf(row, i) + (tOf(row, i + 1) - tOf(row, i)) * uOf(row, i); // 線の上の、つなぎ目の位置
    S.net.forEach((row, n) => {
      for (let i = 0; i < N; i++) {
        line(out, quad(row, i), [0, tOf(row, i)], [1, tOf(row, i + 1)], W, body);
        if ((i + n) % 2) continue;
        const u = uOf(row, i);
        line(out, quad(row, i), [u, mid(row, i)], [u, 1], W, body); // 内へ
        if (row < rows - 1) line(out, quad(row + 1, i), [u, 0], [uOf(row + 1, i), mid(row + 1, i)], W, body);
        else if (i % 4 === 0) line(out, quad(rows, i), [u, 0], [0.5, 0.85], W, body); // いちばん内の線から、てっぺんへ
        if (n === 0 && i % 4 === 0) line(out, quad(row, i), [u, mid(row, i)], [u, 0], W, body); // いちばん外の線から、ふちの点へ
      }
    });
  }
  // ふちの放射状の線：ふちで太く、内へ向かって細くなる（面からわずかに浮かせる）
  if (S.wedges) {
    for (let i = 0; i < N; i++) {
      const at = face(quad(0, i));
      out.push([at(0.3, 0), at(0.7, 0), at(0.5, 0.85), mark]);
    }
  }
  // 背の丸い斑：列ごとに互い違い。内の列ほど大きい。てっぺんに1つ
  if (S.spots) {
    const pale = mix(white, fin, 0.3);
    for (let row = 1; row < rows; row++) {
      for (let i = row % 2; i < N; i += 2) dab(out, quad(row, i), 0.35 + 0.3 * rnd(i, row), 0.35 + 0.3 * rnd(i, row + 7), (0.019 + 0.004 * row) * (0.8 + 0.4 * rnd(i + 5, row)), pale);
    }
    const cap = Array.from({ length: 6 }, (_, k) => V(CX + 0.036 * Math.cos(k * 1.0472), S.H + 0.002, 0.026 * Math.sin(k * 1.0472)));
    for (let k = 1; k < 5; k++) out.push([cap[0], cap[k], cap[k + 1], pale]);
  }
  // 小さな点：ふちは紫と白が交互、帯のあいだに紫
  if (S.specks) {
    for (let i = 0; i < N; i++) {
      dab(out, quad(0, i), 0.5, 0.45, i % 2 ? 0.011 : 0.007, i % 2 ? fin : 0xffffff, 4);
      if (i % 3 === 0) dab(out, quad(1, i), 0.3 + 0.4 * rnd(i, 1), 0.5, 0.01, fin, 4);
      if (i % 3 === 1) dab(out, quad(rows - 1, i), 0.5, 0.5, 0.007, fin, 4);
    }
  }
  // 背の細かな点（アンナは黒、キャラメルは白）。地模様の帯にだけ散らす
  if (S.pepper) {
    const hex = id === 'kyarameru' ? mix(mark, 0xffffff, 0.4) : 0x101018;
    for (let row = S.bands.length; row <= rows; row++) {
      for (let i = row % 2; i < N; i += row === rows ? 4 : 2) dab(out, quad(row, i), 0.25 + 0.5 * rnd(i, row + 11), 0.2 + 0.6 * rnd(i, row + 12), 0.0055, hex, 4);
    }
  }
  // 背の中央の帯（白くふち取る。面からわずかに浮かせる）
  const ridge = (x, z) => V(x, yAt(Math.abs(x - CX) / 0.46) + 0.003, z);
  if (S.strip) {
    const [x0, x1, w] = S.strip;
    const at = (t, z) => ridge(x0 + (x1 - x0) * t, z);
    for (const [z0, z1, hex] of [[w, -w, white], [w + 0.004, w, 0xffffff], [-w, -w - 0.004, 0xffffff]]) {
      for (let k = 0; k < 6; k++) out.push([at(k / 6, z0), at((k + 1) / 6, z0), at(k / 6, z1), hex], [at((k + 1) / 6, z0), at((k + 1) / 6, z1), at(k / 6, z1), hex]);
    }
  }
  // 背の中央の線（とぎれた線）と、触角の前の点
  if (S.median) {
    for (const [x0, x1] of [[0.26, 0.12], [0.07, -0.05], [-0.09, -0.2]]) {
      for (let k = 0; k < 3; k++) {
        const [a, b] = [x0 + ((x1 - x0) * k) / 3, x0 + ((x1 - x0) * (k + 1)) / 3];
        out.push([ridge(a, 0.007), ridge(b, 0.007), ridge(a, -0.007), fin], [ridge(b, 0.007), ridge(b, -0.007), ridge(a, -0.007), fin]);
      }
    }
    dab(out, quad(1, 0), 0.5, 0.55, 0.014, fin);
  }

  // 触角：柄の先が、ひだのあるこん棒形にふくらむ（5角。こん棒の中ほどを2か所くびれさせる）
  const h = look.horn.length > 2 ? look.horn : [look.horn[0], look.horn[1], look.horn[1], look.horn[1]];
  for (const s of [-1, 1]) {
    const base = V(0.31, yAt(0.59) - 0.006, s * S.hw * 0.31);
    const at = (t) => base.clone().add(V(0.035 * t, (S.hornLen ?? 0.15) * t, s * 0.03 * t));
    tube(out, [[at(0), 0.011, h[0]], [at(0.3), 0.012, h[0]], [at(0.46), 0.024, h[1]], [at(0.58), 0.019, h[1]], [at(0.68), 0.023, h[2]], [at(0.8), 0.015, h[2]], [at(0.88), 0.017, h[3]], [at(1), 0, h[3]]], 5);
  }
  // えら：後ろへ傾いて輪に並び、先は内へ曲がる
  const G = S.gills ?? 7;
  for (let i = 0; i < G; i++) {
    const a = ((i * 2) / (G - 1) - 1) * 2.2; // 前の中央を空けた輪
    const r = V(-Math.cos(a), 0, Math.sin(a));
    const base = V(-0.25, yAt(0.63) - 0.01, 0).addScaledVector(r, 0.018 + 0.0015 * G); // 枚数の多い種ほど、輪が大きい
    const mid = base.clone().addScaledVector(r, 0.038).add(V(-0.03, 0.07, 0));
    const tip = base.clone().addScaledVector(r, 0.03).add(V(-0.055, 0.125, 0));
    tube(out, [[base, 0.008, look.gill[i % 2]], [mid, 0.016, look.gill[i % 2]], [tip, 0, look.gill[2]]]);
  }
  return [tris(out)];
}
