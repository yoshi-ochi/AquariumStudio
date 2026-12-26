import * as THREE from 'three';
import { smooth } from './creatureKit.js';
import { turnXY } from './creaturePose.js';

/**
 * カワウソの泳ぐ姿勢：脚を体に沿って後ろへたたみ、足の裏を後ろへ返し、尾をまっすぐ伸ばす。
 * 立った形からのずれを aPoseB に持たせ、シェーダー（creatureBuilder.js の uMode 3）が uPose.y の割合で足す。割合は lifeHerp.js（data の tuck）。
 * hip：[前脚の付け根 x, y, 後ろ脚の付け根 x, y]（全長 1）
 */
const FOLD = { front: -1.25, hind: -1.5, footF: -0.9, footH: -1.2, tail: -0.2 };
const ANKLE = 0.04; // 足首の高さ

export function swimTuck(g, hip) {
  const { position: pos, aFin, aFinT } = g.attributes;
  const out = new Float32Array(pos.count * 3);
  const p = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    p.fromBufferAttribute(pos, i);
    const { x, y } = p;
    const t = aFin.getX(i) > 6.5 ? aFinT.getX(i) : 0;
    const front = x > 0.03;
    const [hx, hy] = front ? hip : hip.slice(2);
    if (t > 0) {
      turnXY(p, hx + (front ? 0.02 : -0.03), ANKLE, (front ? FOLD.footF : FOLD.footH) * smooth(0.75, 0.97, t));
      turnXY(p, hx, hy, (front ? FOLD.front : FOLD.hind) * smooth(0, 0.6, t));
    } else if (x < hip[2] - 0.08) turnXY(p, hip[2] - 0.08, hy, FOLD.tail * smooth(0, 0.12, hip[2] - 0.08 - x));
    out.set([p.x - x, p.y - y, 0], i * 3);
  }
  g.setAttribute('aPoseB', new THREE.Float32BufferAttribute(out, 3));
  return g;
}
