/**
 * 構造色（見る角度で変わる輝き）のシェーダー。floraMaterial.js の揺れる材質に重ねる。
 * 頂点の aIri = (強さ 0〜1, 正面から見たときの反射の波長 nm, 粒の度合い 0〜1)。floraKit.js の Unit.sheen が付ける。
 *   ・斜めから見るほど反射の波長が短くなる（多層膜・オパールの干渉。λ = λ0・√(1 − sin²θ/n²)）。青は紫を経て消える
 *   ・上からの光を照り返す向きの面ほど強い。揺れに合わせて面の傾きをわずかに動かし、きらめかせる
 *   ・粒：細胞の中の虹色体のように、点々と光る（0 は膜のように一様）
 * 光の計算は地の色（diffuseColor）に混ぜて済ませるので、暗い水槽では光らず、三角形も増えない。
 */
const VERT_DECL = '#include <common>\nattribute vec3 aIri;\nvarying vec3 vIri;\nvarying vec3 vIriTilt;';
const VERT_BODY = `#include <begin_vertex>
vIri = aIri;
vIriTilt = 0.13 * vec3(sin(uSwayT * 1.6 - position.y * 14.0 + position.x * 30.0), 0.0, cos(uSwayT * 1.3 + position.z * 30.0));`;

const FRAG_DECL = `#include <common>
varying vec3 vIri;
varying vec3 vIriTilt;
// 波長（nm）→ 色。可視域の外は黒
vec3 iriColor(float nm) {
  vec3 d = (vec3(nm) - vec3(612.0, 535.0, 458.0)) / vec3(42.0, 38.0, 34.0);
  vec3 c = exp(-0.5 * d * d);
  float v = (nm - 418.0) / 20.0;
  c.r += 0.28 * exp(-0.5 * v * v);
  return c;
}`;
const FRAG_BODY = `#include <emissivemap_fragment>
if (vIri.x > 0.001) {
  vec3 iv = isOrthographic ? vec3(0.0, 0.0, 1.0) : normalize(vViewPosition);
  vec3 nn = normalize(normal + (viewMatrix * vec4(vIriTilt, 0.0)).xyz);
  float ct = dot(nn, iv);
  // 膜は角度で大きく、粒（オパール状）は小さく波長がずれる
  float film = grainNoise(vGrainP * 60.0) - 0.5; // 膜の厚みのむら
  vec3 c = iriColor(vIri.y * sqrt(1.0 - (1.0 - ct * ct) * mix(0.34, 0.16, min(1.0, vIri.z * 2.5))) + film * 30.0);
  vec3 hv = normalize(iv + (viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz);
  float k = vIri.x * (0.52 + 0.48 * pow(abs(dot(nn, hv)), 3.0));
  vec3 sp = vGrainP * 420.0;
  float near = 1.0 - clamp(length(fwidth(sp)) * 0.8, 0.0, 1.0); // 遠くでは粒をならす
  k *= mix(1.0, mix(0.6, 1.6 * smoothstep(0.42, 0.62, grainNoise(sp)), near), vIri.z);
  float m = max(c.r, max(c.g, c.b));
  diffuseColor.rgb = diffuseColor.rgb * (1.0 - 0.92 * min(1.0, k * 1.2) * m) + c * k * 1.15;
}`;

/** 揺れと粒を組み込んだあとのシェーダーに足す */
export function sheenShader(shader) {
  shader.vertexShader = shader.vertexShader.replace('#include <common>', VERT_DECL).replace('#include <begin_vertex>', VERT_BODY);
  shader.fragmentShader = shader.fragmentShader.replace('#include <common>', FRAG_DECL).replace('#include <emissivemap_fragment>', FRAG_BODY);
}
