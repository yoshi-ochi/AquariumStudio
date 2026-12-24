import * as THREE from 'three';
import * as D from './data.js';
import { solid, flat, box, cyl, ico } from './models.js';

const FLOOR_VERT = 'varying vec3 vP; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }';
/** 海底：岸から沖へ深くなる色と、ゆれる水紋。沖は開くまで暗い */
const FLOOR_FRAG = `
varying vec3 vP; uniform float uT; uniform float uOpen;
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
  float d = -vP.z;
  vec3 col = mix(vec3(0.98,0.86,0.60), vec3(0.30,0.82,0.80), smoothstep(-0.6, 2.2, d));
  col = mix(col, vec3(0.12,0.66,0.74), smoothstep(4.0, 17.0, d));
  col = mix(col, vec3(0.06,0.38,0.62), smoothstep(18.0, 24.0, d));
  col = mix(col, vec3(0.05,0.24,0.48), smoothstep(28.0, 42.0, d));
  float n = sin(vP.x * 1.7 + sin(vP.z * 1.3)) * sin(vP.z * 1.9 + sin(vP.x * 0.9));
  col *= 1.0 + n * 0.035;
  col += web(vP.xz * 0.8) * vec3(0.25,0.35,0.32) * smoothstep(0.5, 3.0, d) * (1.0 - smoothstep(20.0, 46.0, d) * 0.5);
  float foam = smoothstep(0.32, 0.0, abs(d - 0.5 - sin(vP.x * 0.9 + uT) * 0.18 - sin(uT * 0.8) * 0.2));
  col = mix(col, vec3(1.0), foam * 0.75);
  float lock = smoothstep(19.6, 21.4, d + sin(vP.x * 0.8 + uT * 0.5) * 0.5) * (1.0 - uOpen);
  col = mix(col, vec3(0.03,0.10,0.20), lock * 0.9);
  float side = smoothstep(11.6, 14.5, abs(vP.x)) * smoothstep(-1.0, 1.0, d);
  col = mix(col, vec3(0.04,0.22,0.38), side * 0.75);
  gl_FragColor = vec4(pow(col, vec3(2.2)), 1.0);
  #include <colorspace_fragment>
}`;

/** 動かない背景（海底・砂浜の基地・飾り）。戻り値の tick で水紋と、沖が開く明るさを進める */
export function createWorld(scene) {
  scene.background = new THREE.Color('#0b3a5e');
  scene.add(new THREE.HemisphereLight('#ffffff', '#7fb6c8', 2.1));
  const sun = new THREE.DirectionalLight('#fff2d8', 2.0);
  sun.position.set(-6, 14, 8);
  scene.add(sun);

  const uni = { uT: { value: 0 }, uOpen: { value: 0 } };
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(60, 90), new THREE.ShaderMaterial({ uniforms: uni, vertexShader: FLOOR_VERT, fragmentShader: FLOOR_FRAG }));
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(0, 0, -15);
  scene.add(floor);

  // 飾り：岩・サンゴ・海藻（端に寄せて、遊ぶ場所を空ける）
  let seed = 7;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const parts = [];
  for (let i = 0; i < 46; i++) {
    const side = rnd() < 0.5 ? -1 : 1;
    const x = side * (D.HALF_W + 0.6 + rnd() * 3.2);
    const z = -2 - rnd() * 42;
    const deep = z < -21;
    const kind = rnd();
    if (kind < 0.42) parts.push([ico(0.5 + rnd() * 0.8), deep ? '#2c4a6b' : '#5f8a94', x, 0.25, z, rnd(), rnd() * 6]);
    else if (kind < 0.75) for (let k = 0; k < 4; k++) parts.push([cyl(0.06, 0.13, 0.7 + rnd() * 0.7, 5), deep ? '#b06bd6' : ['#ff7f8f', '#ffb14d', '#ff6fb1'][i % 3], x + (rnd() - 0.5) * 0.6, 0.45, z + (rnd() - 0.5) * 0.6, (rnd() - 0.5) * 0.7, 0, (rnd() - 0.5) * 0.7]);
    else for (let k = 0; k < 3; k++) parts.push([box(0.14, 1.2 + rnd() * 0.8, 0.05), deep ? '#1f7f74' : '#39b36b', x + (rnd() - 0.5) * 0.7, 0.7, z + (rnd() - 0.5) * 0.7, 0, rnd() * 3, (rnd() - 0.5) * 0.35]);
  }
  // 基地：桟橋のような床板、小屋、ヤシの木、浮き輪
  for (let i = 0; i < 9; i++) parts.push([box(18.6, 0.05, 0.92), i % 2 ? '#e9c48b' : '#deb678', 0, 0.02, 10.6 + i * 0.98]);
  parts.push([box(3.6, 1.7, 1.6), '#ffffff', 11.6, 0.85, 6.6], [box(4, 0.22, 2.1), '#ff7a2f', 11.6, 1.8, 6.6], [box(0.8, 1.1, 0.1), '#2f8fbf', 11.0, 0.55, 7.45]);
  for (const [x, z] of [[-10.6, 4], [10.4, 2.2], [10.8, 11], [-10.8, 13]]) {
    parts.push([cyl(0.16, 0.26, 3, 6), '#a9774a', x, 1.5, z, 0, 0, x > 0 ? 0.12 : -0.12]);
    for (let k = 0; k < 6; k++) { const a = k * 1.047; parts.push([box(1.7, 0.07, 0.42), k % 2 ? '#3fae58' : '#57c76d', x + Math.cos(a) * 0.8, 2.95, z - Math.sin(a) * 0.8, 0, a, 0]); }
  }
  // 海域の境のブイ
  for (let i = 0; i < 9; i++) parts.push([ico(0.3, 1), i % 2 ? '#ffffff' : '#ff5a3c', -11 + i * 2.75, 0.4, -20.2]);
  parts.push([box(22, 0.05, 0.05), '#fff3d6', 0, 0.42, -20.2]);
  scene.add(new THREE.Mesh(solid(parts), flat));

  return {
    tick(dt, open) {
      uni.uT.value += dt;
      uni.uOpen.value += ((open ? 1 : 0) - uni.uOpen.value) * Math.min(1, dt * 2.2);
    },
    reset() { uni.uOpen.value = 0; },
  };
}
