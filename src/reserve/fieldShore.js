import * as THREE from 'three';

/**
 * 岸の砕け波のための下ごしらえ（保護区のフィールドを開くとき1回）。
 * 底と陸の高さから水深を小さな画像（R 1 色、1 画素 ≒ 0.8m）に焼き、水面のシェーダーが「ここは浅いか」を読む。
 * 波は、水深が波の高さの約 1.28 倍（H ≥ 0.78·d、McCowan の砕波の目安）より浅くなると崩れて白く泡立つ。
 * 波が崩れるのは沖から来た波が初めて浅瀬に当たる所だけ：崩れたあとの浅い平ら（サンゴ礁の礁原）は波が弱まって静か。
 * そこで画像の2つ目の色に「まわり 6m のいちばん深い水深」を入れ、近くに深い所がある浅瀬（＝沖に面した縁）だけ泡立てる。
 * 崖のそば（水深が浅く、すぐ横が水面から 1.5m 以上高い所）は、波が当たってしぶきが上がる所として座標を集める（spray）
 */
export const SHORE_R = 100; // 焼く範囲（中心からの半幅 m）
const N = 256;
const MAXD = 4; // 画像に入れる水深の上限（m）。これより深い所は同じ

export function bakeShore(f, heightAt) {
  const dep = new Uint8Array(N * N);
  const spray = [];
  const step = (2 * SHORE_R) / N;
  const top = f.depth;
  let any = false;
  for (let j = 0; j < N; j++) {
    for (let i = 0; i < N; i++) {
      const x = -SHORE_R + (i + 0.5) * step;
      const z = -SHORE_R + (j + 0.5) * step;
      const d = top - heightAt(x, z);
      dep[j * N + i] = d <= 0 ? 0 : Math.max(1, Math.round(Math.min(1, d / MAXD) * 255));
      if (d > 0 && d < 1.2) {
        any = true;
        // 崖：2m 先のどこかが水面より 1.5m 以上高い
        if ((i + j) % 3 === 0 && [[2, 0], [-2, 0], [0, 2], [0, -2]].some(([a, b]) => heightAt(x + a, z + b) > top + 1.5)) spray.push([x, z]);
      }
    }
  }
  // まわりのいちばん深い水深（縦と横に分けて最大を取る）
  const K = Math.round(6 / step);
  const tmp = new Uint8Array(N * N);
  const deep = new Uint8Array(N * N);
  for (let j = 0; j < N; j++)
    for (let i = 0; i < N; i++) {
      let m = 0;
      for (let a = Math.max(0, i - K); a <= Math.min(N - 1, i + K); a++) m = Math.max(m, dep[j * N + a]);
      tmp[j * N + i] = m;
    }
  for (let j = 0; j < N; j++)
    for (let i = 0; i < N; i++) {
      let m = 0;
      for (let b = Math.max(0, j - K); b <= Math.min(N - 1, j + K); b++) m = Math.max(m, tmp[b * N + i]);
      deep[j * N + i] = m;
    }
  const data = new Uint8Array(N * N * 2);
  for (let k = 0; k < N * N; k++) [data[k * 2], data[k * 2 + 1]] = [dep[k], deep[k]];
  const tex = new THREE.DataTexture(data, N, N, THREE.RGFormat, THREE.UnsignedByteType);
  tex.magFilter = tex.minFilter = THREE.LinearFilter;
  tex.needsUpdate = true;
  return { tex, spray, any };
}

/** 水面のシェーダーに足す：岸の泡（shoreFoam）。uDepth・uShoreR・uSurf（その区画の岸へ寄せる波の高さ m × 風） */
export const SHORE_GLSL = `
uniform sampler2D uDepth; uniform float uShoreR; uniform float uSurf;
float shoreFoam(vec2 p, float t, float grain) {
  vec2 uv = p / (2.0 * uShoreR) + 0.5;
  if (uSurf <= 0.0 || uv.x < 0.0 || uv.y < 0.0 || uv.x > 1.0 || uv.y > 1.0) return 0.0;
  vec2 dd = texture2D(uDepth, uv).rg * ${MAXD.toFixed(1)};
  float d = dd.x;
  if (d <= 0.002) return 0.0;
  float br = uSurf / 0.78; // これより浅いと崩れる
  // 崩れた波の泡の帯：同じ深さの線（岸と平行）を、時間とともに浅い方（岸）へ進める
  // 沖に面した縁だけ（まわりに崩れる深さの 1.5 倍より深い所がある）
  float exposed = smoothstep(br * 1.1, br * 1.8, dd.y);
  float zone = smoothstep(br * 1.7, br * 0.85, d) * smoothstep(br * 0.1, br * 0.4, d) * exposed;
  float lines = 0.5 + 0.5 * sin(d / max(br, 0.05) * 7.0 + t * 1.7);
  // 縁ではいつも白く砕け、波の山が来るたびに強まる
  float band = zone * smoothstep(0.3, 0.8, (0.45 + 0.55 * lines) * (0.6 + 0.6 * grain));
  // 波打ち際（打ち上げた波の泡）
  float swash = smoothstep(0.25, 0.0, d) * (0.45 + 0.55 * grain) * (0.25 + 0.75 * exposed);
  return clamp(band + swash, 0.0, 1.0);
}
`;
