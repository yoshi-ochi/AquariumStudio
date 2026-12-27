/**
 * 飛ぶ鳥が下回らない高さの地図（lifeFly.js）。地形を、鳥が無理なく上がれる坂（SLOPE）になるまで裾を広げた形。
 * 崖の手前から上がり始めるので、崖にぶつからない。区画ごとに1度だけ作る。
 */
const SLOPE = 0.55;
const CELL = 2;
const HALF = 56; // 中心からこの距離まで（m）
const N = (2 * HALF) / CELL + 1;

export function flyFloor(heightAt, surf) {
  const g = new Float32Array(N * N);
  const at = (i, j) => g[j * N + i];
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const [x, z] = [i * CELL - HALF, j * CELL - HALF];
    let h = surf;
    for (const dx of [-1, 0, 1]) for (const dz of [-1, 0, 1]) h = Math.max(h, heightAt(x + dx * CELL * 0.5, z + dz * CELL * 0.5));
    g[j * N + i] = h;
  }
  // 高い所から、坂の分ずつ下げながら広げる（行きと帰りの2回）
  const [a, b] = [SLOPE * CELL, SLOPE * CELL * Math.SQRT2];
  const pass = (from, to, d) => {
    for (let j = from; j !== to; j += d) for (let i = from; i !== to; i += d) {
      let h = at(i, j);
      for (const [di, dj, c] of [[-d, 0, a], [0, -d, a], [-d, -d, b], [d, -d, b]]) {
        const [p, q] = [i + di, j + dj];
        if (p >= 0 && q >= 0 && p < N && q < N) h = Math.max(h, at(p, q) - c);
      }
      g[j * N + i] = h;
    }
  };
  pass(0, N, 1);
  pass(N - 1, -1, -1);
  return (x, z) => {
    const u = Math.min(N - 1.001, Math.max(0, (x + HALF) / CELL));
    const v = Math.min(N - 1.001, Math.max(0, (z + HALF) / CELL));
    const [i, j] = [Math.floor(u), Math.floor(v)];
    const [s, t] = [u - i, v - j];
    return (at(i, j) * (1 - s) + at(i + 1, j) * s) * (1 - t) + (at(i, j + 1) * (1 - s) + at(i + 1, j + 1) * s) * t;
  };
}
