/**
 * ベストショットの準備中の画面（src/shot/shotWait.js）で泳ぐ生き物を、ゲームのモデルから焼き直す（開発用）。
 * 1種につき、横から見た「泳ぎの1周期」を SWIM.n コマ横に並べた透明の WebP を1枚作り、受け取りサーバーへ送る
 * （node tools/thumbs/receive.mjs → public/thumbs/w_<id>.webp）。
 * 使い方（npm run dev 中のブラウザのコンソール）:
 *   const { bakeSwim } = await import('/tools/thumbs/bakeSwim.js'); await bakeSwim();
 * 流す速さは shotWait.js の SWIMMERS の sec（実際の1周期とそろえなくてよい）。
 */
import * as THREE from 'three';
import { getCreature } from '/src/expedition/creatureData.js';
import { buildCreature } from '/src/expedition/creatureBuilder.js';
import { SWIM, SWIMMERS } from '/src/shot/shotWait.js';

export async function bakeSwim({ ids = SWIMMERS.map((s) => s.id), send = true } = {}) {
  const { w, h, n } = SWIM;
  const canvas = document.createElement('canvas');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true, alpha: true });
  renderer.setPixelRatio(1);
  renderer.setSize(w, h, false);
  renderer.setClearColor(0x000000, 0);
  const camera = new THREE.PerspectiveCamera(20, w / h, 0.01, 100);
  const out = [];
  for (const id of ids) {
    const scene = new THREE.Scene();
    const obj = buildCreature(getCreature(id));
    scene.add(obj);
    const uni = obj.userData.uni;
    const mode = uni.uMode.value;
    const box = new THREE.Box3().setFromObject(obj);
    const c = box.getCenter(new THREE.Vector3());
    const size = box.getSize(new THREE.Vector3());
    // 少し手前・少し上から（右向き。平たいウミガメは、甲羅が見えるようにもっと上から）。動いてもはみ出さないよう、まわりに余白を取る
    const half = Math.max(size.x / 2 / (w / h), size.y / 2, size.z * 0.35) * 1.3;
    const dist = half / Math.tan(THREE.MathUtils.degToRad(10));
    camera.position.copy(c).addScaledVector(new THREE.Vector3(0.35, mode > 3.5 && mode < 4.5 ? 0.75 : 0.28, 1).normalize(), dist);
    camera.near = dist * 0.2;
    camera.far = dist * 3;
    camera.updateProjectionMatrix();
    camera.lookAt(c);
    const draw = (t) => {
      obj.userData.uni.uTime.value = t;
      renderer.render(scene, camera);
    };
    // 1周期：魚は体の1振り（uSwimA.x が1秒の回数）、ほかは頂点シェーダー（creatureBuilder.js）の速さから
    // 胸びれが体の1.5倍で動く種（ハコフグ）は、両方がそろう2振り分
    const period = mode < 0.5 ? (uni.uSwimC.value.z % 1 ? 2 : 1) / uni.uSwimA.value.x : (Math.PI * 2) / (mode < 2.5 ? 5 : mode < 4.5 ? 1.8 : 12);
    const strip = Object.assign(document.createElement('canvas'), { width: w * n, height: h });
    const ctx = strip.getContext('2d');
    for (let i = 0; i < n; i++) {
      draw((period * i) / n);
      ctx.drawImage(canvas, w * i, 0);
    }
    const url = strip.toDataURL('image/webp', 0.8);
    if (send) await fetch(`http://localhost:5199/?name=w_${id}.webp`, { method: 'POST', body: url.split(',')[1] });
    out.push({ id, period: +period.toFixed(2), kb: Math.round((url.length * 0.75) / 1024), ...(!send && { url }) });
  }
  renderer.dispose();
  renderer.forceContextLoss();
  return out;
}
