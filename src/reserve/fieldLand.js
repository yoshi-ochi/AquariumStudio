import * as THREE from 'three';
import { FIELD } from './fieldData.js';
import { terrainHeight } from './fieldTerrain.js';
import { ICE_GLSL, iceLines, nestsOf } from './fieldIce.js';
import { bankAt, coastHeight, coastLines } from './fieldCoast.js';

/**
 * 保護区のフィールドの陸（泳げる範囲の外。水の上から見える）。底の高さ（heightAt）を陸の形まで延ばし、1つの面で海底から陸までつなぐ。
 *   cove  … 入り江：北と東西を浜と丘が囲み、南（+z）だけ外海へ開く
 *   cay   … サンゴ礁：北西に小さな砂の島（白い浜と低い茂み）
 *   rocky … 海藻の森：西に岩の海岸と崖
 * 高さは水面（f.depth）を基準にした m。泳げる範囲の中は今までどおりの底（bottom）
 */
const smooth = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
/** なめらかなでこぼこ（-1〜1 くらい） */
const bumps = (x, z) => 0.5 * Math.sin(x * 0.11 + Math.sin(z * 0.07) * 2) + 0.35 * Math.sin(z * 0.13 + x * 0.05) + 0.15 * Math.sin((x + z) * 0.31);

/** 陸の形の高さ（無ければ -Infinity）。底の高さと大きいほうを使う */
export function shoreHeight(f) {
  const top = f.depth;
  const kind = f.shore?.kind;
  if (kind === 'cove') {
    return (x, z) => {
      const d = Math.hypot(x, z);
      // 南（+z）へ向くほど開く（外海への口）
      const open = smooth(0.25, 0.75, z / Math.max(d, 1));
      const rise = top * 1.12 * smooth(30, 46, d) + 7 * smooth(46, 110, d) + bumps(x * 0.6, z * 0.6) * 1.6 * smooth(46, 70, d);
      return rise * (1 - open) - 2;
    };
  }
  if (kind === 'cay') {
    // 礁原（半径 1.8R）が泳げる範囲の角（中心から 35m）に掛からない所に置く
    const [cx, cz, R] = [-44, -50, 16];
    return (x, z) => {
      const r = Math.hypot(x - cx, z - cz) / R;
      // 島：浜（水面の少し上）→ 中ほどがわずかに高い。まわりはサンゴ礁の浅瀬（礁原）。外の縁で急に深くなり、そこで波が砕ける
      const isle = top + 2.4 * (1 - r * r) + bumps(x, z) * 0.3;
      const flat = top - 1.2 + (1 - r / 1.8) * 0.8;
      return r < 1 ? isle : r < 1.8 ? Math.min(top - 0.2, flat + (1 - smooth(1, 1.8, r)) * 1.4) : -Infinity;
    };
  }
  if (kind === 'rocky') {
    return (x, z) => {
      // 西（-x）の海岸線は少し出入りする。岩の斜面 → 崖 → 丘
      const coast = -40 + Math.sin(z * 0.05) * 4 + Math.sin(z * 0.17) * 1.5;
      const w = coast - x; // 海岸線から陸へ何 m
      if (w < -14) return -Infinity;
      const slope = top * smooth(-14, 0, w);
      const cliff = smooth(0, 1.6, w) * (6 + bumps(x * 1.7, z * 1.7) * 3);
      return slope + cliff + 6 * smooth(3, 60, w) + bumps(x * 2.3, z * 2.3) * 0.8 * smooth(-10, 0, w);
    };
  }
  return null;
}

/**
 * 海底から陸までの面。格子は中ほどが細かく外ほど粗い（u の 1.6 乗で広げる）。
 * 色：水の中は砂（2色）と水紋、水の上は 濡れた砂 → 乾いた砂 → 草地 → 岩（高さと、でこぼこで混ぜる）
 */
export function buildGround(f, uni, heightAt, { size = 340, seg = 150 } = {}) {
  const half = size / 2;
  const warp = (u) => Math.sign(u) * Math.abs(u) ** 1.6 * half;
  const lines = Array.from({ length: seg + 1 }, (_, i) => warp((i / seg) * 2 - 1));
  if (f.coast) lines.push(...coastLines(f)), lines.sort((a, b) => a - b);
  const ice = f.polar && !!f.land; // 氷の陸（fieldIce.js）
  const more = ice ? iceLines(f) : { x: [], z: [] };
  const [xs, zs] = [more.x, more.z].map((a) => (a.length ? [...lines, ...a].sort((p, q) => p - q) : lines));
  const N = xs.length;
  const geo = new THREE.PlaneGeometry(2, 2, N - 1, zs.length - 1).rotateX(-Math.PI / 2);
  const p = geo.attributes.position;
  const bank = f.coast ? new Float32Array(p.count) : null;
  for (let i = 0; i < p.count; i++) {
    const x = xs[i % N];
    const z = zs[Math.floor(i / N)];
    p.setXYZ(i, x, heightAt(x, z), z);
    if (bank) bank[i] = bankAt(f, x, z);
  }
  if (bank) geo.setAttribute('aBank', new THREE.BufferAttribute(bank, 1));
  if (ice) geo.computeVertexNormals();
  geo.computeBoundingSphere();
  const land = f.shore ?? { sand: f.sand[0], grass: f.sand[1], rock: f.sand[1] };
  const mat = new THREE.ShaderMaterial({
    uniforms: {
      ...uni,
      uA: { value: new THREE.Color(f.sand[0]) }, uB: { value: new THREE.Color(f.sand[1]) }, uLight: { value: f.light },
      uDry: { value: new THREE.Color(land.sand) }, uGrass: { value: new THREE.Color(land.grass) }, uRock: { value: new THREE.Color(land.rock) },
      uPatch: { value: f.patch ?? 0 }, uMud: { value: f.land?.flat ? 1 : 0 }, uCrisp: { value: f.room ? 1 : 0 }, ...(ice && { uSun: { value: new THREE.Vector3(...f.air.sun).normalize() }, uNest: { value: nestsOf(f) } }), uAbyss: { value: new THREE.Color(f.abyss ?? 0) }, uDeepen: { value: f.abyss === undefined ? 0 : 1 },
    },
    defines: { ...(f.coast && { BANK: 1 }), ...(ice && { ICE: 1 }) },
    vertexShader: `varying vec3 vW;
      #ifdef BANK
      attribute float aBank; varying float vBank;
      #endif
      #ifdef ICE
      varying vec3 vN;
      #endif
      void main() {
      #ifdef BANK
      vBank = aBank;
      #endif
      #ifdef ICE
      vN = normal;
      #endif
      vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `uniform vec3 uFog; uniform float uNear; uniform float uFar; varying vec3 vW;
      uniform vec3 uA; uniform vec3 uB; uniform vec3 uDry; uniform vec3 uGrass; uniform vec3 uRock; uniform float uTime; uniform float uLight; uniform float uTop; uniform float uAbove; uniform float uPatch; uniform float uMud; uniform float uCrisp; uniform vec3 uAbyss; uniform float uDeepen; uniform vec4 uLamp;
      #ifdef BANK
      varying float vBank;
      #endif
      ${ice ? `varying vec3 vN; ${ICE_GLSL}` : ''}
      ${CAUSTIC_GLSL}
      void main() {
        vec2 p = vW.xz;
        float n = 0.5 + 0.25 * sin(p.x * 0.31 + sin(p.y * 0.23) * 2.0) + 0.25 * sin(p.y * 0.37 + sin(p.x * 0.19) * 2.0);
        float ripple = 0.5 + 0.5 * sin(p.x * 5.0 + sin(p.y * 0.8) * 2.5 + sin(p.x * 0.4) * 3.0);
        float h = vW.y - uTop; // 水面からの高さ
        vec3 col;
        if (h < 0.0) {
          col = mix(uB, uA, clamp(n, 0.0, 1.0)) * (0.8 + 0.1 * ripple) * (0.5 + 0.2 * uLight);
          col += vec3(0.9, 1.0, 0.95) * caustic(p, uTime) * 0.1 * uLight * smoothstep(-uTop - 4.0, -0.5, h);
          #ifdef BANK
          // 岸の斜面は岩肌
          col = mix(col, uRock * (0.42 + 0.1 * sin(vW.y * 2.1 + n * 4.0) + 0.14 * n), vBank * 0.85);
          #endif
          #ifdef ICE
          // 氷の縁：水面の近くは光の通る青い氷、深い所は岩
          float edge = 1.0 - smoothstep(0.35, 0.75, normalize(vN).y);
          float rib = inoise(vec2(p.y * 1.7, vW.y * 0.3)).x;
          col = mix(col, mix(vec3(0.16, 0.27, 0.33) * (0.7 + 0.5 * rib), mix(vec3(0.20, 0.56, 0.72), vec3(0.62, 0.88, 0.95), rib) * (0.65 + 0.35 * smoothstep(-4.0, 0.0, h)), smoothstep(-7.5, -3.0, h + rib * 2.0)), edge);
          #endif
          if (uDeepen > 0.0) {
            // 崖の面は岩肌（横じまの地層）、深いほど暗がりに溶ける
            float wall = smoothstep(0.2, 0.55, 1.0 - abs(normalize(cross(dFdx(vW), dFdy(vW))).y));
            col = mix(col, uRock * (0.3 + 0.12 * sin(vW.y * 1.7 + n * 4.0) + 0.1 * n + uCrisp * (0.09 * sin(vW.y * 5.3 + n * 9.0) + 0.06 * sin((p.x + p.y) * 2.7 + sin(vW.y * 1.9) * 1.6))), wall);
            col = mix(col, uAbyss, smoothstep(-1.0, -26.0, vW.y));
          }
        } else {
          float g = 0.5 + 0.3 * sin(p.x * 0.05 + sin(p.y * 0.04) * 2.0) + 0.2 * sin(p.y * 0.09 + p.x * 0.03);
          vec3 dry = mix(uDry * 0.78, uDry, smoothstep(0.0, 0.6, h)); // 波打ち際は濡れて暗い
          // 急な斜面（崖）は岩。傾きは画面上の隣の点との差から求める
          float steep = 1.0 - normalize(cross(dFdx(vW), dFdy(vW))).y;
          vec3 hill = mix(uGrass * (0.9 + 0.2 * n), uRock * (0.85 + 0.3 * n), clamp(smoothstep(0.62, 0.95, g + h * 0.03) + smoothstep(0.18, 0.4, steep), 0.0, 1.0));
          col = mix(dry, hill, smoothstep(1.0, 2.2, h + g * 0.8));
          // 崖の岩肌：横じまの地層と縦の割れ目
          float face = smoothstep(0.18, 0.45, steep);
          col *= mix(1.0, 0.86 + 0.14 * sin(h * 2.3 + n * 5.0) + 0.1 * sin(p.x * 1.7 + p.y * 1.3 + sin(h * 0.9) * 2.0), face * (1.0 - uCrisp));
          // 平らな陸の草のまだら（陸域の区画）
          float tuft = 0.5 + 0.3 * sin(p.x * 0.9 + sin(p.y * 0.7) * 2.0) + 0.2 * sin(p.y * 1.3 - p.x * 0.4) + 0.12 * sin(p.x * 4.1) * sin(p.y * 3.7);
          if (uPatch > 0.0) col = mix(col, uGrass * (0.75 + 0.35 * n), smoothstep(1.0 - uPatch * 0.75, 1.12 - uPatch * 0.75, tuft) * smoothstep(0.02, 0.15, h) * (1.0 - smoothstep(0.05, 0.2, steep)));
          if (uMud > 0.0) {
            // 干潟：潮の引いた泥の砂紋と、空を映す浅い水たまり
            float flat_ = 1.0 - smoothstep(0.1, 0.5, h);
            float pool = 0.5 + 0.28 * sin(p.x * 0.55 + sin(p.y * 0.42) * 2.3) + 0.22 * sin(p.y * 0.8 - p.x * 0.27 + sin(p.x * 0.9) * 1.1);
            float rib = sin(p.x * 9.0 + sin(p.y * 1.3) * 1.6 + sin(p.x * 0.7 + p.y * 0.4) * 2.0);
            col *= 1.0 + flat_ * (0.09 * rib * (1.0 - smoothstep(6.0, 26.0, distance(vW, cameraPosition))) - 0.12 * n);
            col = mix(col, uFog * 0.5, flat_ * smoothstep(0.8, 0.88, pool + 0.02 * rib) * 0.6);
          }
          col *= 0.75 + 0.25 * uLight;
          #ifdef ICE
          col = iceLand(vW, normalize(vN), h, distance(vW, cameraPosition));
          #endif
        }
        // 深海：泳ぐ人のライト（向き uLamp.xyz）の当たる所だけ明るい。明るさは距離で落ちる（fieldScenery.js の lamp とそろえる）
        if (uLamp.w > 0.0) {
          vec3 L = vW - cameraPosition;
          float ld = length(L);
          col *= 0.16 + uLamp.w * smoothstep(0.7, 0.95, dot(L / ld, uLamp.xyz)) / (1.0 + ld * 0.22);
        }
        // 水の中の物は水の中のかすみ、水の上の物は空気のかすみ（見ている側と違う側の物は水面に隠れるので、見ている側に合わせる）
        col = mix(col, uFog, smoothstep(uNear, uFar, distance(vW, cameraPosition)));
        gl_FragColor = vec4(col, 1.0);
        #include <colorspace_fragment>
      }`,
  });
  mat.uniforms.uTop = { value: f.depth };
  return new THREE.Mesh(geo, mat);
}

/** 水紋（ゆらぐ網目）。p は m、t は秒 */
export const CAUSTIC_GLSL = `float caustic(vec2 p, float t) {
  vec2 q = p * 0.9;
  float c = 0.0;
  for (int i = 0; i < 3; i++) {
    float fi = float(i);
    q += vec2(sin(q.y * 1.7 + t * 0.7 + fi * 1.9), cos(q.x * 1.5 - t * 0.6 + fi * 2.7)) * 0.55;
    c += abs(sin(q.x + fi) * cos(q.y - fi * 0.7));
  }
  return pow(1.0 - c / 3.0, 5.0) * 3.0;
}`;

/** 泳げる範囲の中の底（今までの式）と陸の形を合わせた高さ */
export function groundHeight(f) {
  const own = terrainHeight(f);
  if (own) return own;
  const shore = shoreHeight(f);
  const coast = f.coast ? coastHeight(f) : null;
  return (x, z) => {
    if (!f.bed) return -1000;
    const d = Math.max(0, Math.hypot(x, z) - FIELD.half);
    // 泳げる範囲の外は遠くへ向けて少し盛り上がる（陸の無い向きは水面の下で止める。陸は shore だけが作る）
    const bottom = f.hill * (Math.sin(x * 0.21 + 1) * Math.cos(z * 0.17) + 0.5 * Math.sin(x * 0.53 + z * 0.41)) + Math.min(d * d * 0.004, f.depth * 0.55);
    return Math.max(bottom, shore ? shore(x, z) : -Infinity, coast ? coast(x, z) : -Infinity);
  };
}
