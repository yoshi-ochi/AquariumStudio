import * as THREE from 'three';

/**
 * クジラの回廊のオキアミ：ゆっくり形を変えて漂う、赤みのある粒の群れ（描画命令1回）。
 * swarms：群れの数、n：1つの群れの粒の数
 */
export function buildKrill(f, { swarms, n }, rand, uni) {
  const pos = new Float32Array(swarms * n * 3);
  const center = new Float32Array(swarms * n * 3);
  // 中ほどに寄った散らばり（3つの乱数の平均）
  const spread = () => (rand() + rand() + rand()) / 1.5 - 1;
  for (let s = 0; s < swarms; s++) {
    const a = (s / swarms) * Math.PI * 2 + rand();
    const d = 6 + rand() * 16;
    const c = [Math.cos(a) * d, f.depth - 3 - rand() * 13, Math.sin(a) * d];
    const size = 2.5 + rand() * 3.5;
    for (let i = 0; i < n; i++) {
      const k = (s * n + i) * 3;
      center.set(c, k);
      pos.set([spread() * size, spread() * size * 0.45, spread() * size], k);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('aCenter', new THREE.BufferAttribute(center, 3));
  const mat = new THREE.ShaderMaterial({
    uniforms: { ...uni, uPx: { value: 1 } },
    vertexShader: `attribute vec3 aCenter; uniform float uTime; uniform float uPx; varying float vD;
      void main() {
        float t = uTime * 0.25;
        vec3 p = position;
        // 群れ全体がねじれながら伸び縮みする
        float a = t * 0.3 + p.y * 0.5 + aCenter.x;
        p.xz = mat2(cos(a), -sin(a), sin(a), cos(a)) * p.xz * (1.0 + 0.18 * sin(t + p.y * 2.0));
        p += 0.25 * sin(position.zxy * 4.0 + uTime * 1.7);
        vec4 mv = viewMatrix * vec4(aCenter + p + vec3(sin(t * 0.4 + aCenter.z), 0.0, cos(t * 0.3 + aCenter.x)) * 1.5, 1.0);
        vD = -mv.z;
        gl_PointSize = clamp(uPx * 90.0 / max(vD, 0.5), 1.5, 12.0);
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: `uniform vec3 uFog; uniform float uNear; uniform float uFar; varying float vD;
      void main() {
        vec2 q = gl_PointCoord - 0.5;
        float a = smoothstep(0.5, 0.2, length(q * vec2(1.0, 2.2)));
        vec3 c = mix(vec3(0.93, 0.55, 0.46), uFog, smoothstep(uNear, uFar * 0.8, vD));
        gl_FragColor = vec4(c, a * 0.9);
        #include <colorspace_fragment>
      }`,
    transparent: true,
    depthWrite: false,
  });
  const pts = new THREE.Points(geo, mat);
  pts.frustumCulled = false;
  pts.renderOrder = 6;
  pts.userData.setPixel = (px) => (mat.uniforms.uPx.value = px);
  return {
    objects: [pts],
    dispose: () => {
      geo.dispose();
      mat.dispose();
    },
  };
}
