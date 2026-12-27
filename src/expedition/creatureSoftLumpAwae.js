import * as THREE from 'three';
import { mix, smooth } from './creatureKit.js';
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
 * | 模様 | 暗褐色の点。頭から胸びれの付け根までと、第2背びれ・尻びれの付け根の前に、不規則な白い斑 | 白い粒を外し、点と斑にする |
 * 出典：Lee, Kim, Kai, Ikeguchi & Nakabo 2017, Zootaxa 4282(2): 339–344（https://doi.org/10.5281/zenodo.6007201・6007209）
 * 推定：点と斑の数・大きさ・並び。
 */
const WHITE = 0xfbf6f2;
const BROWN = 0x6b3a34;
const DROP = /^(dot|streak|whisker36)/;
const g1 = (v, c, r) => Math.exp(-(((v - c) / r) ** 2));
/** 不規則な斑（-1〜1）。左右で少しずらす */
const cloud = ({ x, y, z }) => Math.sin(x * 31 + 2.4 + Math.sin(y * 25 + 2.4) * 1.3) * Math.cos(y * 28 - 2.4 + Math.abs(z) * 22 + Math.sign(z) * 0.25);
/** 白い斑の濃さ（0〜1） */
const blotch = (p) => {
  const head = smooth(0.1, 0.18, p.x) * smooth(0.47, 0.4, p.x) * smooth(-0.15, -0.07, p.y);
  const finBase = g1(p.x, -0.07, 0.035) * smooth(0.03, 0.08, Math.abs(p.y));
  return Math.max(head, finBase) * smooth(0.15, 0.6, cloud(p));
};

export function awaeLump() {
  const parts = partsOf(EDITED.sakuradangouo).filter((g) => !DROP.test(g.userData.meta.g));
  const { position: P, color: C } = parts.find((g) => g.userData.meta.role === 'body').attributes;
  const dots = { 1: new Faces(), '-1': new Faces() };
  const c = new THREE.Color();
  for (let i = 0; i < P.count; i += 3) {
    const [a, b, d] = [0, 1, 2].map((k) => V(0, 0, 0).fromBufferAttribute(P, i + k));
    const m = a.clone().add(b).add(d).divideScalar(3);
    const w = blotch(m);
    c.set(mix(c.fromBufferAttribute(C, i).getHex(), WHITE, w * 0.7));
    for (let k = 0; k < 3; k++) C.setXYZ(i + k, c.r, c.g, c.b);
    // 暗い点：面の重心に小さな五角形を貼る。腹・顔の前・白い斑の上には置かない
    const n = b.clone().sub(a).cross(d.sub(a));
    if (Math.abs(m.z) < 0.02 || m.y < -0.15 || m.x > 0.4 || m.x < -0.24 || w > 0.5 || n.length() < 2.4e-4 || hash3(m.x * 3, m.y * 5, m.z) > 0.2) continue;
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
