import * as THREE from 'three';

/**
 * 海鳥の仮の模型（種ごとのモデルができるまで）。翼開長 1m の形を、1羽ずつの大きさ（翼開長）で伸ばす。全部の鳥で描画命令1回（InstancedMesh）。
 * 前は +z。翼は胴の横（|x| = 0.04）を軸に、aFlap（rad、上が +）だけ上下する。aFold（0〜1）で翼を後ろへたたむ（突っ込むとき）。
 * 色：aBody（胴）・aWing（翼の先）。白い鳥ほど遠くから見つけやすい（局所強化の合図）
 */
const SHAPE = {
  // 胴（尖った紡錘形）と尾
  body: [
    [0, 0, 0.3], [0.05, 0, 0.02], [0, 0.05, 0.03],
    [0, 0, 0.3], [0, 0.05, 0.03], [-0.05, 0, 0.02],
    [0, 0, 0.3], [0, -0.045, 0.03], [0.05, 0, 0.02],
    [0, 0, 0.3], [-0.05, 0, 0.02], [0, -0.045, 0.03],
    [0.05, 0, 0.02], [0, 0.05, 0.03], [0, 0, -0.2],
    [0, 0.05, 0.03], [-0.05, 0, 0.02], [0, 0, -0.2],
    [0, -0.045, 0.03], [0.05, 0, 0.02], [0, 0, -0.2],
    [-0.05, 0, 0.02], [0, -0.045, 0.03], [0, 0, -0.2],
    [0, 0.005, -0.16], [0.07, 0.005, -0.3], [-0.07, 0.005, -0.3],
  ],
  // 片側の翼（右。左は x を反転）：付け根の前後と、中ほど・先
  wing: [
    [0.04, 0.01, 0.08], [0.04, 0.01, -0.07], [0.26, 0.01, 0.06],
    [0.04, 0.01, -0.07], [0.26, 0.01, -0.06], [0.26, 0.01, 0.06],
    [0.26, 0.01, 0.06], [0.26, 0.01, -0.06], [0.5, 0.01, -0.07],
  ],
};

export function buildBirdMesh(max, uni) {
  const pos = [];
  for (const v of SHAPE.body) pos.push(...v);
  for (const s of [1, -1]) {
    const w = SHAPE.wing.map(([x, y, z]) => [x * s, y, z]);
    if (s < 0) for (let i = 0; i < w.length; i += 3) [w[i + 1], w[i + 2]] = [w[i + 2], w[i + 1]];
    for (const v of w) pos.push(...v);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  // 翼の頂点の印（1：翼、0：胴と尾）
  const nb = SHAPE.body.length;
  geo.setAttribute('aW', new THREE.Float32BufferAttribute(pos.map((_, i) => i).filter((i) => i % 3 === 0).map((i) => (i / 3 >= nb ? 1 : 0)), 1));
  geo.computeVertexNormals();
  const flap = new THREE.InstancedBufferAttribute(new Float32Array(max * 2), 2); // [翼の角度, たたみ]
  const body = new THREE.InstancedBufferAttribute(new Float32Array(max * 3), 3);
  const wingC = new THREE.InstancedBufferAttribute(new Float32Array(max * 3), 3);
  flap.setUsage(THREE.DynamicDrawUsage);
  geo.setAttribute('aFlap', flap);
  geo.setAttribute('aBody', body);
  geo.setAttribute('aWing', wingC);
  const mat = new THREE.ShaderMaterial({
    uniforms: { uFog: uni.uFog, uNear: uni.uNear, uFar: uni.uFar, uSun: { value: new THREE.Vector3(0.3, 0.9, -0.3).normalize() } },
    vertexShader: `attribute float aW; attribute vec2 aFlap; attribute vec3 aBody; attribute vec3 aWing; varying vec3 vC; varying vec3 vN; varying float vD;
      void main() {
        vec3 p = position;
        vec3 n = normal;
        float ax = abs(p.x);
        if (aW > 0.5 && ax > 0.041) {
          float s = sign(p.x);
          // たたむ：翼を胴へ寄せて後ろへ引く
          float r = (ax - 0.04) * mix(1.0, 0.35, aFlap.y);
          p.z -= (ax - 0.04) * 0.7 * aFlap.y;
          // 羽ばたき：付け根を軸に回す（先ほど少し遅れてしなる）
          float a = aFlap.x * (1.0 + 0.35 * (ax - 0.26) / 0.24 * step(0.26, ax));
          p.x = s * (0.04 + r * cos(a));
          p.y += r * sin(a);
          n = vec3(-s * sin(a), cos(a), 0.0) * sign(n.y + 1e-3);
        }
        vC = mix(aBody, aWing, aW * smoothstep(0.2, 0.48, ax));
        vec4 w = modelMatrix * instanceMatrix * vec4(p, 1.0);
        vN = normalize(mat3(modelMatrix * instanceMatrix) * n);
        vec4 mv = viewMatrix * w;
        vD = -mv.z;
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: `uniform vec3 uFog; uniform float uNear; uniform float uFar; uniform vec3 uSun; varying vec3 vC; varying vec3 vN; varying float vD;
      void main() {
        float l = 0.55 + 0.45 * abs(dot(normalize(vN), uSun));
        vec3 c = mix(vC * l, uFog, smoothstep(uNear, uFar, vD));
        gl_FragColor = vec4(c, 1.0);
        #include <colorspace_fragment>
      }`,
    side: THREE.DoubleSide, // 翼は薄い板なので裏からも見せる
  });
  const mesh = new THREE.InstancedMesh(geo, mat, max);
  mesh.count = 0;
  mesh.frustumCulled = false;
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  return { mesh, flap, body, wing: wingC };
}

/** 型ごとの仮の色 [胴, 翼の先]（種のモデルができたら種の色を使う） */
export const BIRD_COLOR = {
  plunge: [0xf4f4ee, 0x2a2a2a],
  tern: [0xf6f7f8, 0x9aa3ab],
  gull: [0xf2f3f4, 0x8f99a3],
  shearwater: [0x8a8178, 0x4b4540],
  cormorant: [0x1f2326, 0x15181a],
  pelican: [0x9c958c, 0x3c3a38],
};
