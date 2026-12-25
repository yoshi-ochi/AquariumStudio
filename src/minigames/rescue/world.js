import * as THREE from 'three';
import * as D from './data.js';
import { solid, flat, box, cyl, ico } from './models.js';

const LOOP = 90; // 飾りが一巡する長さ

const VERT = 'varying vec3 vP; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }';
/** 海：海域の色とゆれる水紋。uS（進んだ長さ）で手前へ流れる。道の外は少し暗い */
const FRAG = `
varying vec3 vP; uniform float uT; uniform float uS; uniform vec3 uA; uniform vec3 uB;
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
  float far = clamp((-vP.z - 8.0) / 80.0, 0.0, 1.0);
  vec3 col = uA * (1.0 + sin(q.x * 1.1 + sin(q.y * 0.6)) * sin(q.y * 0.9 + sin(q.x * 0.7)) * 0.05);
  col += web(q * vec2(0.6, 0.36)) * vec3(0.24, 0.30, 0.28) * (1.0 - far);
  col *= 1.0 - 0.22 * smoothstep(${D.HALF.toFixed(1)}, ${(D.HALF + 0.5).toFixed(1)}, abs(vP.x));
  col = mix(col, uB, far * far * (3.0 - 2.0 * far));
  gl_FragColor = vec4(pow(col, vec3(2.2)), 1.0);
  #include <colorspace_fragment>
}`;
const srgb = (hex) => new THREE.Color().setStyle(hex, THREE.LinearSRGBColorSpace); // 色はシェーダーの中で直す

/** 海と両わきの飾り。tick に進んだ長さを渡すと、海が手前へ流れる */
export function createWorld(scene) {
  scene.background = new THREE.Color();
  scene.fog = new THREE.Fog('#ffffff', 45, 92);
  scene.add(new THREE.HemisphereLight('#ffffff', '#8fc6d6', 2.2));
  const sun = new THREE.DirectionalLight('#fff2d8', 2.0);
  sun.position.set(-6, 14, 8);
  scene.add(sun);

  const [a0, b0] = D.AREAS[0].sea;
  const uni = { uT: { value: 0 }, uS: { value: 0 }, uA: { value: srgb(a0) }, uB: { value: srgb(b0) } };
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(240, 170), new THREE.ShaderMaterial({ uniforms: uni, vertexShader: VERT, fragmentShader: FRAG }));
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(0, 0, -62);
  scene.add(floor);

  let seed = 7;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const parts = [];
  for (let i = 0; i < 70; i++) {
    const x = (rnd() < 0.5 ? -1 : 1) * (D.HALF + 2.2 + rnd() * 11);
    const z = -rnd() * LOOP;
    const kind = rnd();
    if (kind < 0.45) parts.push([ico(0.8 + rnd() * 1.6), i % 2 ? '#6f9aa2' : '#587f90', x, 0.2, z, rnd(), rnd() * 6]);
    else if (kind < 0.8) for (let k = 0; k < 4; k++) parts.push([cyl(0.12, 0.24, 1.2 + rnd() * 1.4, 5), ['#ff7f8f', '#ffb14d', '#ff6fb1', '#b06bd6'][i % 4], x + (rnd() - 0.5), 0.6, z + (rnd() - 0.5), (rnd() - 0.5) * 0.7, 0, (rnd() - 0.5) * 0.7]);
    else for (let k = 0; k < 3; k++) parts.push([box(0.3, 2.2 + rnd() * 1.4, 0.1), '#39b36b', x + (rnd() - 0.5) * 1.4, 1, z + (rnd() - 0.5) * 1.4, 0, rnd() * 3, (rnd() - 0.5) * 0.35]);
  }
  // 道の両端の浮き：速さが目で分かる目印
  for (let z = 0; z < LOOP; z += 4.5) for (const s of [-1, 1]) parts.push([ico(0.3, 1), (z / 4.5) % 2 ? '#ffffff' : '#ff7a2f', s * (D.HALF + 0.25), 0.15, -z]);
  const geo = solid(parts);
  const decor = [0, 1].map(() => {
    const m = new THREE.Mesh(geo, flat);
    scene.add(m);
    return m;
  });

  const to = { a: srgb(a0), b: srgb(b0) };
  return {
    setArea(a) { const [x, y] = D.AREAS[a].sea; to.a.copy(srgb(x)); to.b.copy(srgb(y)); },
    tick(dt, travel) {
      uni.uT.value += dt;
      uni.uS.value = travel;
      uni.uA.value.lerp(to.a, Math.min(1, dt * 2.5));
      uni.uB.value.lerp(to.b, Math.min(1, dt * 2.5));
      scene.background.copy(uni.uB.value).convertSRGBToLinear();
      scene.fog.color.copy(scene.background);
      decor.forEach((m, i) => { m.position.z = 14 + (travel % LOOP) - i * LOOP; });
    },
  };
}
