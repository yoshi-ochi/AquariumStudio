import { V, mix, tris, band, tube, club } from './creatureSlug.js';

/**
 * ドーリス類（外套が体をおおい、背中に触角2本と花形のえらがある種）。全長1に正規化、+X が頭、y=0 が底。
 * 横から見た形は型の既定（ドーム形。イロウミウシ類は背が高めで、高さ／幅 ≒ 0.45〜0.5）。
 *
 * 種ごとの形（同じ関数を値で作り分ける）
 *   hw：外套の半幅 ／ H：背の高さ ／ ks：外套を輪切りにする位置（ふち 1 → 中心 0）
 *   bands：ふちから内へ向かう帯の色（c.colors と c.mark の名前）。残りの帯は背の地模様（まだら）で塗る
 *   dots：ふちの内側に点を並べる ／ median：背の中央に縦の線を入れる
 */
const SPEC = {
  // サラサウミウシ：白地に赤い網目、ふちは黄色で内側に赤紫の点
  sarasaumiushi: { hw: 0.21, H: 0.192, ks: [1, 0.965, 0.8, 0.63, 0.45, 0.25], bands: ['fin', 'belly'], dots: true },
  // ミゾレウミウシ：細長い青白い体。白いふち、背を囲む黒い線と中央の黒い線
  mizoreumiushi: { hw: 0.165, H: 0.17, ks: [1, 0.84, 0.66, 0.58, 0.38, 0.2], bands: ['belly', 'body', 'fin'], median: true },
  // アンナウミウシ：青い背を、内から黒・白・黄色の帯がふち取る
  annaumiushi: { hw: 0.185, H: 0.18, ks: [1, 0.93, 0.85, 0.72, 0.5, 0.27], bands: ['fin', 'belly', 'mark'] },
};

/** c.colors：body = 背の色（サラサは網目の赤）、belly = 白、fin = ふちや線の色。c.mark = 触角・点・帯の色 */
export function doris(c) {
  const id = c.id in SPEC ? c.id : 'sarasaumiushi';
  const S = SPEC[id];
  const col = { ...c.colors, mark: c.mark ?? 0xa02a4c };
  const { body, belly: white, fin } = col;
  const grey = mix(0x8c9cc0, white, 0.3);
  // 背の地模様の色、触角（柄・こん棒）、えら（2色と先）、足の先
  const look = {
    sarasaumiushi: { net: [body, body, mix(body, white, 0.3), body, mix(body, white, 0.62), mix(white, body, 0.1), mix(body, white, 0.3), mix(white, body, 0.1)], horn: [white, col.mark], gill: [mix(white, body, 0.18), mix(white, body, 0.32), mix(body, white, 0.25)], tail: white },
    mizoreumiushi: { net: [body, body, mix(body, white, 0.5)], horn: [body, grey], gill: [grey, mix(grey, white, 0.4), 0xffffff], tail: mix(body, white, 0.3) },
    annaumiushi: { net: [body, body, mix(body, white, 0.16), mix(body, 0x000000, 0.22)], horn: [mix(fin, white, 0.35), fin], gill: [fin, mix(fin, white, 0.25), mix(fin, 0xe06010, 0.45)], tail: body },
  }[id];
  const out = [];
  const N = 18;
  const CX = 0.04; // 外套の中心（後ろに足の先が出るぶん前へ寄せる）
  const yAt = (k) => 0.035 + (S.H - 0.035) * Math.pow(1 - Math.pow(k, 2.2), 0.75);
  // 外套を上から見た輪郭：前がやや広い小判形。k は中心からの割合
  const ring = (k) => Array.from({ length: N }, (_, i) => {
    const a = (i / N) * Math.PI * 2;
    return V(CX + 0.46 * Math.cos(a) * k, yAt(k) + (k === 1 ? 0.005 * Math.sin(a * 5) : 0), S.hw * Math.sin(a) * (1 + 0.1 * Math.cos(a)) * k);
  });
  const levels = S.ks.map(ring);
  const net = (i, row) => look.net[Math.floor((((Math.sin(i * 12.9898 + row * 78.233) * 43758.5453) % 1) + 1) % 1 * look.net.length)];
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
    const at = (t) => base.clone().add(V(0.035 * t, 0.15 * t, s * 0.03 * t));
    tube(out, [[at(0), 0.011, look.horn[0]], [at(0.3), 0.012, look.horn[0]], [at(0.62), 0.024, look.horn[1]], [at(1), 0, look.horn[1]]]);
  }
  // えら：7枚が後ろへ傾いて輪に並ぶ
  for (let i = 0; i < 7; i++) {
    const a = ((i - 3) / 3) * 2.2; // 前の中央を空けた輪
    const r = V(-Math.cos(a), 0, Math.sin(a));
    const base = V(-0.25, yAt(0.63) - 0.01, 0).addScaledVector(r, 0.03);
    const dir = r.clone().multiplyScalar(0.5).add(V(-0.45, 1, 0));
    club(out, base, dir, 0.115, 0.015, look.gill[i % 2], look.gill[2], 0.55);
  }
  return [tris(out)];
}
