import * as THREE from 'three';
import * as D from './data.js';
import { solid, flat, treeGeo, tentGeo, stoveGeo, shopGeo, ico, box, cyl } from './models.js';

const VERT = 'varying vec3 vP; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }';
/** 地面：外は雪、ストーブのまわりは溶けて土と草になる。溶けた広さは uR */
const FRAG = `
varying vec3 vP; uniform float uR; uniform float uT; uniform float uGlow;
float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
void main(){
  vec2 p = vP.xz; vec2 c = p - vec2(${D.STOVE.x.toFixed(1)}, ${D.STOVE.z.toFixed(1)});
  float rough = (n(p * 1.1) - 0.5) * 1.3 + (n(p * 3.0) - 0.5) * 0.45;
  vec2 q = abs(p - vec2(0.0, 6.0)) - vec2(8.2, 5.0);
  float yard = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - 1.3;
  float edge = min(length(c) - uR, yard) + rough;
  vec3 snow = mix(vec3(0.80, 0.90, 0.98), vec3(0.95, 0.985, 1.0), n(p * 0.45) * 0.7 + n(p * 2.2) * 0.3);
  vec3 soil = mix(vec3(0.72, 0.56, 0.38), vec3(0.80, 0.66, 0.46), n(p * 1.6));
  vec3 grass = mix(vec3(0.50, 0.74, 0.36), vec3(0.60, 0.82, 0.42), n(p * 2.6));
  vec3 warm = mix(soil, grass, smoothstep(0.42, 0.62, n(p * 0.5 + 7.0)));
  warm += vec3(0.35, 0.16, 0.02) * exp(-length(c) * 0.32) * (0.85 + 0.15 * sin(uT * 7.0));
  vec3 col = mix(warm, snow, smoothstep(-0.12, 0.12, edge));
  col = mix(col, vec3(0.62, 0.78, 0.92), smoothstep(0.75, 0.12, abs(edge - 0.32)) * 0.4);
  col += vec3(1.0, 0.62, 0.2) * uGlow * smoothstep(1.4, 0.0, abs(edge));
  gl_FragColor = vec4(pow(col, vec3(2.2)), 1.0);
  #include <colorspace_fragment>
}`;

/** 雪原とキャンプの建物 */
export function createWorld(scene) {
  scene.background = new THREE.Color('#cfe6f5');
  scene.fog = new THREE.Fog('#cfe6f5', 34, 62);
  scene.add(new THREE.HemisphereLight('#ffffff', '#9fc4e4', 2.3));
  const sun = new THREE.DirectionalLight('#fff0d4', 1.9);
  sun.position.set(-7, 14, 9);
  scene.add(sun);

  const uni = { uR: { value: D.WARM[0] }, uT: { value: 0 }, uGlow: { value: 0 } };
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(90, 90), new THREE.ShaderMaterial({ uniforms: uni, vertexShader: VERT, fragmentShader: FRAG }));
  floor.rotation.x = -Math.PI / 2;
  floor.position.z = -12;
  scene.add(floor);

  let seed = 11;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const trees = [];
  for (let i = 0; i < 70; i++) {
    const back = i < 26;
    const x = back ? (rnd() - 0.5) * 46 : (rnd() < 0.5 ? -1 : 1) * (D.HALF_W + 1.8 + rnd() * 9);
    trees.push([x, back ? D.Z0 - 2.5 - rnd() * 9 : D.Z0 + rnd() * 42, 0.8 + rnd() * 0.8]);
  }
  const wood = new THREE.InstancedMesh(treeGeo(), flat, trees.length);
  const m4 = new THREE.Matrix4();
  trees.forEach(([x, z, s], i) => wood.setMatrixAt(i, m4.makeScale(s, s, s).setPosition(x, 0, z)));
  wood.frustumCulled = false;
  scene.add(wood);
  const rocks = [];
  for (let i = 0; i < 26; i++) rocks.push([ico(0.4 + rnd() * 0.8), i % 3 ? '#bcdcf2' : '#8fc3ea', (rnd() < 0.5 ? -1 : 1) * (D.HALF_W + 0.4 + rnd() * 3), 0.2, D.Z0 + rnd() * 40, rnd() * 3, rnd() * 3]);
  scene.add(new THREE.Mesh(solid(rocks), flat));

  // ストーブと炎
  const stove = new THREE.Mesh(stoveGeo(0), flat);
  stove.position.set(D.STOVE.x, 0, D.STOVE.z);
  const fireMat = new THREE.MeshBasicMaterial({ color: '#ff8a1f', transparent: true, opacity: 0.95, depthWrite: false });
  const fire = new THREE.Mesh(cyl(0, 0.36, 1.1, 6), fireMat);
  const core = new THREE.Mesh(cyl(0, 0.2, 0.7, 6), new THREE.MeshBasicMaterial({ color: '#fff0a0' }));
  scene.add(stove, fire, core);
  const shop = new THREE.Mesh(shopGeo(0), flat);
  shop.position.set(D.SHOP.x, 0, D.SHOP.z);
  scene.add(shop);

  // テント：ストーブの Lv が上がるたびに1つ増え、村らしくなる
  const tents = [[-7.6, 6.8, '#ff9a4d'], [8.2, 7.4, '#5cb8ff'], [-7.4, 10.6, '#ffd24d'], [8, 11, '#ff7f9a'], [-8.6, -1.6, '#8fd45c'], [8.8, -1.4, '#b08cff'], [7, -4.6, '#ff9a4d']].map(([x, z, hex]) => {
    const m = new THREE.Mesh(tentGeo(hex), flat);
    m.position.set(x, 0, z);
    m.scale.setScalar(0.001);
    scene.add(m);
    return m;
  });
  const fence = [];
  for (let z = 1.6; z < 11.6; z += 1.7) for (const x of [-10.4, 10.4]) fence.push([cyl(0.1, 0.12, 0.9, 5), '#a86f3f', x, 0.45, z], [box(0.1, 0.12, 1.7), '#c08a52', x, 0.6, z + 0.85]);
  scene.add(new THREE.Mesh(solid(fence), flat));

  let lv = 0;
  let shopLv = 0;
  let jump = 0;
  return {
    reset() { uni.uR.value = D.WARM[0]; for (const m of tents) m.scale.setScalar(0.001); },
    flash() { uni.uGlow.value = 1; jump = 1; },
    tick(sim, dt, T) {
      uni.uT.value = T;
      uni.uR.value += (sim.warm - uni.uR.value) * Math.min(1, dt * 2.6);
      uni.uGlow.value = Math.max(0, uni.uGlow.value - dt * 0.8);
      jump = Math.max(0, jump - dt * 2.2);
      if (lv !== sim.lv.stove) { lv = sim.lv.stove; stove.geometry.dispose(); stove.geometry = stoveGeo(lv); }
      if (shopLv !== sim.lv.stove) { shopLv = sim.lv.stove; shop.geometry.dispose(); shop.geometry = shopGeo(shopLv); }
      const s = 1 + Math.sin(jump * Math.PI * 3) * 0.2 * jump;
      stove.scale.set(2 - s, s, 2 - s);
      const k = 1 + lv * 0.07;
      const f = 1 + lv * 0.16 + Math.sin(T * 17) * 0.13 + Math.sin(T * 29) * 0.07;
      fire.position.set(D.STOVE.x, (1.25 + 2.4 * k) * s + 0.4 * f, D.STOVE.z);
      fire.scale.set(1 + lv * 0.12, f, 1 + lv * 0.12);
      core.position.copy(fire.position).y -= 0.12;
      core.scale.copy(fire.scale);
      shop.scale.y = 1 + (sim.stock > 0 ? Math.sin(T * 24) * 0.02 : 0);
      tents.forEach((m, i) => { const want = i < lv + 1 ? 1 : 0.001; m.scale.setScalar(m.scale.x + (want - m.scale.x) * Math.min(1, dt * 7)); });
    },
  };
}
