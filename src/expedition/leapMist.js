import * as THREE from 'three';

/**
 * 大きな生き物（クジラ・シャチ）の着水で立つ、白い水煙。やわらかい点の粒（描画命令1回）。leapFx.js のしぶきと一緒に使う。
 * 粒は広がりながら落ちて薄くなる。大きさは m なので、離れて見れば小さく写る
 */
const MAX = 150;
/** 保護区の海面（fieldSurface.js）は、上から見る間はほかの透ける物のあと（7）に描くので、しぶき・水煙・潮はそのあとに回す。海の中から見る間は元の順 */
export const seaOrder = (obj, surf, base) => (_, __, camera) => (obj.renderOrder = camera.position.y > surf ? 8 : base);

export class LeapMist {
  constructor(surf, max = MAX, field = false) {
    this.surf = surf;
    this.p = [];
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(max * 3), 3));
    geo.setAttribute('aPuff', new THREE.BufferAttribute(new Float32Array(max * 3), 3)); // 半径・濃さ・粒ごとの乱数
    geo.setDrawRange(0, 0);
    const mat = new THREE.ShaderMaterial({
      uniforms: { uH: { value: 800 } },
      vertexShader: `attribute vec3 aPuff; uniform float uH; varying vec2 vP;
        void main() { vP = aPuff.yz; vec4 mv = modelViewMatrix * vec4(position, 1.0);
          gl_PointSize = min(1000.0, aPuff.x * uH * projectionMatrix[1][1] / max(-mv.z, 0.1)); gl_Position = projectionMatrix * mv; }`,
      fragmentShader: `varying vec2 vP;
        float h(vec2 p) { return fract(sin(dot(p, vec2(12.99, 78.23)) + vP.y * 40.0) * 43758.5); }
        float n(vec2 p) { vec2 i = floor(p), f = fract(p); f *= f * (3.0 - 2.0 * f);
          return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + 1.0), f.x), f.y); }
        void main() { vec2 q = gl_PointCoord - 0.5; float r = length(q) * 2.0;
          float a = smoothstep(1.0, 0.1, r + (n(gl_PointCoord * 5.0) * 0.6 + n(gl_PointCoord * 13.0) * 0.4 - 0.5) * 0.9);
          gl_FragColor = vec4(mix(vec3(0.80, 0.88, 0.95), vec3(1.0), 0.55 - q.y), a * vP.x); }`,
      transparent: true,
      depthWrite: false,
    });
    this.points = new THREE.Points(geo, mat);
    this.points.frustumCulled = false;
    this.points.renderOrder = 1.95;
    this.points.raycast = () => {};
    const size = new THREE.Vector2();
    const order = field && seaOrder(this.points, surf, 1.95);
    if (field) this.points.renderOrder = 8;
    this.points.onBeforeRender = (renderer, scene, camera) => {
      mat.uniforms.uH.value = renderer.getDrawingBufferSize(size).y;
      if (order) order(renderer, scene, camera);
    };
  }

  /** 体長 L の体が (x, z) に落ちた。k は量の倍率 */
  burst(x, z, L, k = 1) {
    const n = Math.min(MAX - this.p.length, Math.round(75 * k));
    const g = L * 0.9;
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const out = 0.2 + Math.random() * 0.8;
      const up = Math.sqrt(2 * g * L * (0.05 + 0.3 * Math.random() ** 1.5) * k); // 上がる高さは体長の 5〜35%
      const r = L * (0.1 + Math.random() * 0.14);
      this.p.push({ x: x + Math.cos(a) * r * out * 1.2, y: this.surf, z: z + Math.sin(a) * r * out * 1.2, vx: Math.cos(a) * L * 0.2 * out, vy: up, vz: Math.sin(a) * L * 0.2 * out, g, r: L * (0.05 + Math.random() * 0.07), t: 0, life: 1.1 + Math.random() * 1.1, s: Math.random() });
    }
  }

  update(dt) {
    if (!this.p.length && !this.points.geometry.drawRange.count) return;
    this.p = this.p.filter((p) => (p.t += dt) < p.life && p.y > this.surf - p.r);
    const { position, aPuff } = this.points.geometry.attributes;
    this.p.forEach((p, i) => {
      p.vy -= p.g * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;
      const k = p.t / p.life;
      position.setXYZ(i, p.x, p.y, p.z);
      aPuff.setXYZ(i, p.r * (0.7 + 1.5 * k), 0.85 * Math.min(1, p.t * 12) * (1 - k) ** 1.2, p.s);
    });
    position.needsUpdate = aPuff.needsUpdate = true;
    this.points.geometry.setDrawRange(0, this.p.length);
  }
}
