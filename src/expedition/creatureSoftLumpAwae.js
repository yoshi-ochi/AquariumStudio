import * as THREE from 'three';
import { mix, smooth } from './creatureKit.js';
import { curve, hash3 } from './creatureHerpKit.js';
import { Faces, V } from './creatureZone.js';
import { FIN, tagFin } from './finTag.js';
import { partsOf } from './creatureEdited.js';
import { EDITED } from './edited/index.js';
import { rayFin } from './creatureRayFin.js';
import { restPose } from './creatureSoftLumpRest.js';

/**
 * ダンゴウオ（Eumicrotremus awae。太平洋側の種）。画像登録型（2026-12-27）：採用済みのサクラダンゴウオ（edited/sakuradangouo.json）の
 * 部品を読み、違う所だけを変える。座標は同じ（全長1、+X が頭）。サクラダンゴウオの json を直すと、こちらの体にも効く。
 *
 * | 項目 | ダンゴウオ | サクラダンゴウオとの違い | 出典 |
 * |---|---|---|---|
 * | 体 | 球形、裸でとげも突起も無い。尾柄は側扁 | 同じ | 1 |
 * | 第1背びれ | 成熟したオスでやや高い | 高い三角の帆にした（後ろの縁はぎざぎざ） | 1・写真 main |
 * | 下あごの管 | 4つの孔のうち後ろの3つに管、いちばん後ろが長い。先端の孔には無い | 片側3本（先端の1本を外す） | 1 |
 * | 後ろの鼻の孔 | 短い管 | 同じ | 1 |
 * | 目のまわり | ふちは赤か暗褐色 | 放射状の白い筋は付けない（サクラダンゴウオの記載） | 1 |
 * | 尾びれ | 標準体長の 21.0〜30.5%。ふつう吸盤より短い | 同じ（モデルは 23%） | 1 |
 * | 体色 | 暗褐色・暗赤色・黄色など。暗い点と、頭から胸びれの付け根・第2背びれと尻びれの前に不規則な白い斑 | 点と斑を塗る | 1 |
 * | 大きさ | 標準体長 24.4 mm まで | 全長 3 cm | 1 |
 * 出典 1：Lee, Kim, Kai, Ikeguchi & Nakabo 2017, Zootaxa 4282(2): 339–341（https://doi.org/10.5281/zenodo.6007201）
 * 写真（reference/fish/ダンゴウオ/。git 管理外）から：帆の先は体の下から全長の約 0.6 倍、目と口はやや高い、正面は横に広い。
 * 地の色はメモの「メスピンク」。「オス緑」は変色個体の緑（src/morphs/morphJapan.js）で出す。
 * 推定：帆の前後の位置（写真は尾が曲がって縮んで見えるため）、斑と点の数と並び。
 */
const g1 = (v, c, r) => Math.exp(-(((v - c) / r) ** 2));
/** 背の中央の盛り上がり（帆の付け根へ、とがって続く） */
const RIDGE = curve([[-0.3, 0], [-0.05, 0], [0.02, 0.02], [0.08, 0.034], [0.15, 0.026], [0.24, 0.006], [0.3, 0], [0.6, 0]]);
/** 正面は横に広い */
const wide = (x) => 1 + 0.06 * smooth(-0.08, 0.14, x);
/** 体の形の違い。体と、体の面に付く部品に同じ変形をかける */
function warp(p) {
  const { x, y, z } = p;
  p.y += 0.045 * smooth(0.18, 0.4, x) * g1(y, -0.06, 0.1); // 目と口を少し上へ（あごが厚くなる）
  p.y += RIDGE(x) * g1(z, 0, 0.065) * smooth(0.04, 0.16, y);
  p.z *= wide(x);
  return p;
}

const v3 = new THREE.Vector3();
const c3 = new THREE.Color();
/** 面ごとに色を決め直す。fn(重心, いまの色, 外向きの法線) → 色 */
function paint(g, fn) {
  const [P, C] = [g.attributes.position, g.attributes.color];
  for (let i = 0; i < P.count; i += 3) {
    const m = V(0, 0, 0);
    const q = [0, 1, 2].map((k) => V(0, 0, 0).fromBufferAttribute(P, i + k));
    q.forEach((p) => m.add(p));
    const n = q[1].sub(q[0]).cross(q[2].sub(q[0])).normalize();
    c3.set(fn(m.divideScalar(3), c3.fromBufferAttribute(C, i).getHex(), n));
    for (let k = 0; k < 3; k++) C.setXYZ(i + k, c3.r, c3.g, c3.b);
  }
}
/** まだらの濃淡（-1〜1）。左右で少し違える */
const cloud = (p, k, o) => Math.sin(p.x * k + o + Math.sin(p.y * k * 0.8 + o) * 1.3) * Math.cos(p.y * k * 0.9 - o + Math.abs(p.z) * k * 0.7 + Math.sign(p.z) * 0.25);

export function awaeLump(c) {
  const { body: pink, belly, fin } = c.colors;
  const plum = mix(pink, 0x6e3a58, 0.72);
  const pale = mix(belly, 0xf8f0ee, 0.55);
  const parts = partsOf(EDITED.sakuradangouo).filter(({ userData: { meta } }) => !/^(spine|dot|streak|whisker36)/.test(meta.g));
  const old = parts.find((g) => g.userData.meta.role === 'body');

  // 目・管のような小さい部品は、形を変えずに体の動いた分だけ動かす
  const box = {};
  for (const g of parts) if (/eye|rigid/.test(g.userData.meta.role)) (box[g.userData.meta.g] ??= new THREE.Box3()).union(new THREE.Box3().setFromBufferAttribute(g.attributes.position));
  for (const g of parts) {
    const { meta } = g.userData;
    const P = g.attributes.position;
    if (meta.role === 'fin' || meta.role === 'sucker') { // 胸びれ・腹びれ・吸盤は、体の幅だけ合わせる
      for (let i = 0; i < P.count; i++) P.setZ(i, P.getZ(i) * wide(P.getX(i)));
      meta.base = meta.base?.map(([x, y, z]) => [x, y, z * wide(x)]);
      continue;
    }
    const mid = box[meta.g]?.getCenter(V(0, 0, 0));
    const d = mid && warp(mid.clone()).sub(mid);
    for (let i = 0; i < P.count; i++) {
      v3.fromBufferAttribute(P, i);
      if (d) v3.add(d); else warp(v3);
      P.setXYZ(i, v3.x, v3.y, v3.z);
    }
    if (meta.center && d) meta.center = V(...meta.center).add(d).toArray();
  }

  // 色：桃色の地に、紫がかった暗いまだらと、頭から胸びれの付け根までの不規則な白い斑
  const skin = (p, hex, n) => {
    const under = Math.max(smooth(-0.09, -0.2, p.y), smooth(0.05, 0.75, -n.y), smooth(0.3, 0.9, -n.x) * smooth(0.12, -0.1, p.y) * 0.8); // 下や後ろを向く面は、陰で濃い赤にならないよう淡くする
    const dark = Math.max(0, cloud(p, 21, 0.6) - 0.1) * 1.1 + g1(p.y, -0.035, 0.04) * smooth(0.42, 0.5, p.x) * 0.55; // 目と口のあいだは濃い
    const where = Math.max(smooth(0.12, 0.22, p.x) * smooth(0.46, 0.38, p.x) * smooth(-0.14, -0.05, p.y), g1(p.x, -0.075, 0.035) * smooth(0.02, 0.07, Math.abs(p.y)));
    const white = where * smooth(0.25, 0.85, cloud(p, 31, 2.4));
    const k = mix(mix(pink, plum, Math.min(0.75, dark) * (1 - under * 0.75)), pale, Math.max(under * 0.85, white * 0.5));
    return mix(k, hash3(p.x, p.y, p.z) > 0.5 ? 0xffffff : plum, 0.05);
  };
  for (const g of parts) {
    const { g: id, role } = g.userData.meta;
    if (role === 'body') paint(g, skin);
    else if (id === 'mouth') paint(g, (p, hex) => mix(hex, 0x8e527e, 0.4));
    else if (role === 'rigid') paint(g, (p, hex) => (id.startsWith('whisker') ? mix(hex, 0xfaf2ea, 0.4) : mix(hex, pink, 0.4)));
    else if (role === 'eye' && g.attributes.position.count === 252) paint(g, (p, hex) => mix(hex, 0xc23a4c, 0.45)); // 目のふちの赤い皮膚
    else if (role === 'fin') paint(g, (p, hex) => mix(hex, fin, g.userData.clear ? 0.15 : 0.3));
  }

  // 体の暗い点：体の面の重心に、小さな五角形を貼る
  const B = old.attributes.position;
  for (const s of [1, -1]) {
    const f = new Faces();
    for (let i = 0; i < B.count; i += 3) {
      const [a, b, d] = [0, 1, 2].map((k) => V(0, 0, 0).fromBufferAttribute(B, i + k));
      const m = a.clone().add(b).add(d).divideScalar(3);
      const n = b.clone().sub(a).cross(d.clone().sub(a));
      const area = n.length() / 2;
      if (m.z * s <= 0.02 || m.y < -0.15 || m.x > 0.4 || m.x < -0.2 || area < 1.2e-4 || hash3(m.x * 3, m.y * 5, m.z) > 0.16) continue;
      n.normalize();
      const e = b.sub(a).normalize();
      const h = n.clone().cross(e);
      const r = 0.004 + 0.0032 * hash3(m.y, m.x, 0.3);
      const at = (k) => m.clone().addScaledVector(n, 0.0016).addScaledVector(e, Math.cos(k * 1.2566) * r).addScaledVector(h, Math.sin(k * 1.2566) * r);
      for (let k = 0; k < 5; k++) f.tri(m.clone().addScaledVector(n, 0.0018), at(k), at(k + 1), mix(plum, 0x3c2030, 0.45), n);
    }
    const dots = f.build(true);
    Object.assign(dots.userData, { photo: true, meta: { g: `dot${s}`, role: 'skin' } });
    parts.push(dots);
  }

  // 第1背びれ：高い三角の帆。前の縁は背からなだらかに上がり、後ろの縁は切り立ってぎざぎざ。厚い皮でおおわれて透けない
  const mid = [];
  for (let i = 0; i < B.count; i++) if (Math.abs(B.getZ(i)) < 1e-4 && B.getY(i) > 0.05) mid.push([B.getX(i), B.getY(i)]);
  mid.sort((p, q) => p[0] - q[0]);
  const top = (x) => {
    const i = Math.max(1, mid.findIndex((p) => p[0] >= x));
    const [p, q] = [mid[i - 1], mid[i]];
    return q[0] - p[0] < 1e-6 ? q[1] : p[1] + ((q[1] - p[1]) * (x - p[0])) / (q[0] - p[0]);
  };
  const base = [0.27, 0.225, 0.18, 0.14, 0.1, 0.06, 0.02, -0.02].map((x) => [x, top(x) - 0.014, 0]);
  const tips = [[0.272, top(0.272) - 0.004], [0.225, 0.228], [0.178, 0.256], [0.13, 0.292], [0.085, 0.326], [0.045, 0.35], [0.018, 0.352], [0.004, 0.335], [0.009, 0.318], [-0.004, 0.302], [0.003, 0.284], [-0.01, 0.266], [-0.004, 0.246], [-0.018, 0.224], [-0.016, 0.2], [-0.034, top(-0.034) - 0.002]].map(([x, y]) => [x, y, 0]);
  const edge = mix(pale, 0xe8b070, 0.45);
  const { web } = rayFin(base, tips, 14, { w: 0, rows: 4, thick: 0.03, webHex: (u, t, i) => (t > 0.8 ? mix(pink, edge, 0.5) : mix(mix(pink, plum, 0.14 + 0.3 * t), pale, i % 4 < 2 ? 0.1 : 0)) });
  Object.assign(web.userData, { photo: true, meta: { g: 'spine', role: 'fin', fin: FIN.DORSAL, base } });
  tagFin(web, FIN.DORSAL, base);
  parts.push(web);
  restPose(parts);
  return { parts, mode: 0, rest: 1 };
}
