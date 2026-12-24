import * as THREE from 'three';
import * as D from './data.js';
import { solid, flat, box, cyl, ico } from './models.js';

/** 甲板を 0 としたときの、海の物の高さ */
export const SEA_Y = -0.6;
const LOOP = 60; // 飾りが一巡する長さ

const VERT = 'varying vec3 vP; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }';
/** 海：海域の色、ゆれる水紋、船のまわりの白波。uS（進んだ長さ）で手前へ流れる */
const FRAG = `
varying vec3 vP; uniform float uT; uniform float uS; uniform float uFast; uniform vec3 uA; uniform vec3 uB;
float web(vec2 uv){
  vec2 p = mod(uv, 6.2832) - 250.0; vec2 q = p; float c = 1.0;
  for (int n = 0; n < 3; n++) {
    float t = uT * 0.55 * (1.0 - 3.5 / float(n + 1));
    q = p + vec2(cos(t - q.x) + sin(t + q.y), sin(t - q.y) + cos(t + q.x));
    c += 1.0 / length(vec2(p.x / (sin(q.x + t) * 200.0), p.y / (cos(q.y + t) * 200.0)));
  }
  return clamp(pow(abs(1.17 - pow(c / 3.0, 1.4)), 8.0), 0.0, 1.0);
}
void main(){
  vec2 q = vec2(vP.x, vP.z - uS);
  float d = clamp(-vP.z / 26.0, 0.0, 1.0);
  vec3 col = mix(uA, uB, d);
  col *= 1.0 + sin(q.x * 1.7 + sin(q.y * 1.3)) * sin(q.y * 1.9 + sin(q.x * 0.9)) * 0.04;
  col += web(q * vec2(0.8, 0.8 - uFast * 0.45)) * vec3(0.26, 0.33, 0.30);
  float hull = -2.2 + 3.2 * min(1.0, pow(abs(vP.x) / 8.8, 2.0));
  float edge = abs(vP.x) < 9.0 ? hull - vP.z : abs(vP.x) - 9.0 - step(vP.z, 1.0) * 9.0;
  float wave = 0.55 + uFast * 1.3 + sin(vP.x * 2.0 + uT * 3.0) * 0.16 + sin(vP.z * 3.0 - uT * 9.0 * (0.3 + uFast)) * 0.14;
  col = mix(col, vec3(1.0), smoothstep(wave, wave - 0.35, edge) * step(-0.2, edge) * 0.85);
  float side = smoothstep(11.0, 14.5, abs(vP.x));
  col = mix(col, uB * 0.55, side * 0.6);
  gl_FragColor = vec4(pow(col, vec3(2.2)), 1.0);
  #include <colorspace_fragment>
}`;
const srgb = (hex) => new THREE.Color().setStyle(hex, THREE.LinearSRGBColorSpace); // 色はシェーダーの中で直す

/** 海と船と飾り。tick に進んだ長さを渡すと、海が流れる */
export function createWorld(scene) {
  scene.background = new THREE.Color('#123f66');
  scene.add(new THREE.HemisphereLight('#ffffff', '#7fb6c8', 2.1));
  const sun = new THREE.DirectionalLight('#fff2d8', 2.0);
  sun.position.set(-6, 14, 8);
  scene.add(sun);

  const [a0, b0] = D.areaOf(0).sea;
  const uni = { uT: { value: 0 }, uS: { value: 0 }, uFast: { value: 0 }, uA: { value: srgb(a0) }, uB: { value: srgb(b0) } };
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(70, 90), new THREE.ShaderMaterial({ uniforms: uni, vertexShader: VERT, fragmentShader: FRAG }));
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(0, SEA_Y - 0.1, -12);
  scene.add(floor);

  // 飾り：岩・サンゴ・海藻を両わきに。同じものを2つ並べて、流しながら繰り返す
  let seed = 7;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const parts = [];
  for (let i = 0; i < 64; i++) {
    const x = (rnd() < 0.5 ? -1 : 1) * (D.HALF_W + 1 + rnd() * 4);
    const z = -rnd() * LOOP;
    const kind = rnd();
    if (kind < 0.42) parts.push([ico(0.5 + rnd() * 0.9), i % 2 ? '#5f8a94' : '#4c7486', x, 0.25, z, rnd(), rnd() * 6]);
    else if (kind < 0.75) for (let k = 0; k < 4; k++) parts.push([cyl(0.07, 0.15, 0.8 + rnd() * 0.8, 5), ['#ff7f8f', '#ffb14d', '#ff6fb1', '#b06bd6'][i % 4], x + (rnd() - 0.5) * 0.7, 0.5, z + (rnd() - 0.5) * 0.7, (rnd() - 0.5) * 0.7, 0, (rnd() - 0.5) * 0.7]);
    else for (let k = 0; k < 3; k++) parts.push([box(0.16, 1.3 + rnd() * 0.9, 0.06), '#39b36b', x + (rnd() - 0.5) * 0.8, 0.75, z + (rnd() - 0.5) * 0.8, 0, rnd() * 3, (rnd() - 0.5) * 0.35]);
  }
  const geo = solid(parts);
  const decor = [0, 1].map(() => {
    const m = new THREE.Mesh(geo, flat);
    m.position.y = SEA_Y;
    scene.add(m);
    return m;
  });
  scene.add(ship());

  const to = { a: srgb(a0), b: srgb(b0) };
  return {
    setArea(a) { const [x, y] = D.areaOf(a).sea; to.a.copy(srgb(x)); to.b.copy(srgb(y)); },
    tick(dt, travel, fast) {
      uni.uT.value += dt;
      uni.uS.value = travel;
      uni.uFast.value += (fast - uni.uFast.value) * Math.min(1, dt * 6);
      uni.uA.value.lerp(to.a, Math.min(1, dt * 2.5));
      uni.uB.value.lerp(to.b, Math.min(1, dt * 2.5));
      decor.forEach((m, i) => { m.position.z = 20 + (travel % LOOP) - i * LOOP; });
    },
  };
}

/** レスキュー号：先のとがった甲板、手すり、船橋 */
function ship() {
  const outline = (grow) => {
    const s = new THREE.Shape();
    s.moveTo(-8.8 - grow, -15.6);
    s.lineTo(8.8 + grow, -15.6);
    for (let i = 16; i >= -16; i--) { const x = (i / 16) * 8.8; s.lineTo(x * (1 + grow / 8.8), -D.deckZ(x) + grow); }
    return s;
  };
  const slab = (grow, depth) => new THREE.ExtrudeGeometry(outline(grow), { depth, bevelEnabled: false, curveSegments: 4 });
  const parts = [
    [slab(0.32, 0.55), '#e8483b', 0, -0.72, 0, -Math.PI / 2],
    [slab(0.2, 0.14), '#ffffff', 0, -0.16, 0, -Math.PI / 2],
    [slab(-0.12, 0.05), '#efca92', 0, -0.03, 0, -Math.PI / 2],
  ];
  for (let i = 0; i < 9; i++) parts.push([box(0.05, 0.02, 13.6), '#d9ae72', -7.6 + i * 1.9, 0.02, 8.3]);
  for (let z = 2; z <= 15; z += 2.15) for (const x of [-8.7, 8.7]) parts.push([cyl(0.07, 0.07, 0.8, 5), '#ffffff', x, 0.4, z]);
  for (const x of [-8.7, 8.7]) parts.push([box(0.1, 0.1, 13.4), '#ffffff', x, 0.8, 8.6]);
  parts.push([box(8, 1.5, 1.4), '#ffffff', 0, 0.7, 15.9], [box(8.3, 0.2, 1.7), '#ff7a2f', 0, 1.5, 15.9], [cyl(0.5, 0.6, 1.6), '#e8483b', 2.4, 2.2, 15.9], [cyl(0.52, 0.52, 0.3), '#ffffff', 2.4, 2.7, 15.9]);
  return new THREE.Mesh(solid(parts), flat);
}
