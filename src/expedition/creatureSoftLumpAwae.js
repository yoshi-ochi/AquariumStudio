import { hash3 } from './creatureHerpKit.js';
import { Faces, V } from './creatureZone.js';
import { partsOf } from './creatureEdited.js';
import { EDITED } from './edited/index.js';
import { restPose } from './creatureSoftLumpRest.js';

/**
 * ダンゴウオ（Eumicrotremus awae。太平洋側の種）。形・ひれ・地の色は、採用済みのサクラダンゴウオ（edited/sakuradangouo.json）のまま使い、
 * 原記載で違う所だけを変える（2026-12-27、ユーザーの指示。体の変形や背びれの作り直しはしない）。
 * サクラダンゴウオの json を直すと、こちらにも効く。
 *
 * | 項目 | ダンゴウオの記載 | モデル |
 * |---|---|---|
 * | 下あごの管 | 4つの孔のうち後ろの3つに管。先端の孔には無い | 片側4本から、先端の1本を外して3本 |
 * | 目のまわりの白い筋 | 記載なし（放射状の短い白い筋はサクラダンゴウオの記載） | 外す |
 * | 模様 | 暗褐色の点。頭などに不規則な白い斑 | 白い粒を外し、暗い点にする。白い斑は付けない（2026-12-27、ユーザーの指示） |
 * 出典：Lee, Kim, Kai, Ikeguchi & Nakabo 2017, Zootaxa 4282(2): 339–344（https://doi.org/10.5281/zenodo.6007201・6007209）
 * 推定：点の数・大きさ・並び。
 */
const BROWN = 0x6b3a34;
const DROP = /^(dot|streak|whisker36)/;

export function awaeLump() {
  const parts = partsOf(EDITED.sakuradangouo).filter((g) => !DROP.test(g.userData.meta.g));
  const { position: P } = parts.find((g) => g.userData.meta.role === 'body').attributes;
  const dots = { 1: new Faces(), '-1': new Faces() };
  for (let i = 0; i < P.count; i += 3) {
    const [a, b, d] = [0, 1, 2].map((k) => V(0, 0, 0).fromBufferAttribute(P, i + k));
    const m = a.clone().add(b).add(d).divideScalar(3);
    // 暗い点：面の重心に小さな五角形を貼る。腹と顔の前には置かない
    const n = b.clone().sub(a).cross(d.sub(a));
    if (Math.abs(m.z) < 0.02 || m.y < -0.15 || m.x > 0.4 || m.x < -0.24 || n.length() < 2.4e-4 || hash3(m.x * 3, m.y * 5, m.z) > 0.2) continue;
    n.normalize();
    const e = b.sub(a).normalize();
    const h = n.clone().cross(e);
    const r = 0.0036 + 0.0034 * hash3(m.y, m.x, 0.3);
    const at = (k) => m.clone().addScaledVector(n, 0.0016).addScaledVector(e, Math.cos((k * Math.PI) / 2.5) * r).addScaledVector(h, Math.sin((k * Math.PI) / 2.5) * r);
    for (let k = 0; k < 5; k++) dots[Math.sign(m.z)].tri(m.clone().addScaledVector(n, 0.0018), at(k), at(k + 1), BROWN, n);
  }
  const spots = [1, -1].map((s) => {
    const g = dots[s].build(true);
    Object.assign(g.userData, { photo: true, meta: { g: `dot${s}`, role: 'skin' } });
    return g;
  });
  restPose(spots);
  return { parts: [...parts, ...spots], mode: 0, rest: 1 };
}
