/**
 * ウミウシの確認用の画像（開発用）：1種を1行に、斜め前・上・横・正面・後ろから並べる。host: true で、着底生物と組にした姿も足す。
 * モデル確認ビューアー（model-viewer）のコンソールから：
 *   const { views } = await import('/@fs/<リポジトリ>/tools/slug-host/views.js');
 *   document.body.replaceChildren(views(['shirayuki', 'merenge'], { host: true }));
 */
import * as THREE from 'three';
import { pair } from './sheet.js';
import { SLUG_HOST_PENDING } from '../../src/expedition/slugHostData.js';

const DIRS = { quarter: [0.85, 0.75, 0.95], top: [0, 1, 0.001], side: [0, 0.06, 1], front: [1, 0.22, 0], back: [-0.8, 0.55, -0.6] };
const LABEL = { quarter: '斜め前', top: '上', side: '横', front: '正面', back: '後ろ', host: '着底生物と' };

export function views(ids, { size = 360, cols = 1, angles = ['quarter', 'top', 'side', 'front'], host = false, zoom = 1 } = {}) {
  const r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
  r.setPixelRatio(1);
  r.setSize(size, size, false);
  const list = host ? [...angles, 'host'] : angles;
  const out = document.createElement('canvas');
  out.width = cols * list.length * size;
  out.height = Math.ceil(ids.length / cols) * size;
  out.style.cssText = 'display:block;width:100%';
  const x = out.getContext('2d');
  const cam = new THREE.PerspectiveCamera(20, 1, 0.01, 60);
  const target = new THREE.Vector3();
  ids.forEach((id, i) => list.forEach((view, j) => {
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0f3d55);
    scene.add(new THREE.HemisphereLight(0xdff2ff, 0x3a4a50, 1.7));
    const sun = new THREE.DirectionalLight(0xffffff, 2.2);
    sun.position.set(0.8, 2.2, 1.2);
    scene.add(sun);
    const { group, slug, def, spec } = pair(id, { host: view === 'host' });
    if (view === 'host' && !spec) group.clear();
    scene.add(group);
    if (view === 'host') {
      target.set(0, 0.06, 0);
      cam.position.set(0.55, 0.62, 1).normalize().multiplyScalar(6.1);
    } else {
      group.updateMatrixWorld(true);
      const box = new THREE.Box3().setFromObject(slug);
      box.getCenter(target);
      const radius = box.getSize(new THREE.Vector3()).length() / 2;
      cam.position.set(...DIRS[view]).normalize().multiplyScalar((radius / Math.sin((10 * Math.PI) / 180)) * 0.93 / zoom).add(target);
    }
    cam.lookAt(target);
    r.render(scene, cam);
    const [X, Y] = [((i % cols) * list.length + j) * size, Math.floor(i / cols) * size];
    x.drawImage(r.domElement, X, Y);
    x.fillStyle = '#fff';
    x.font = `700 ${size * 0.05}px "Yu Gothic",sans-serif`;
    if (!j) {
      let n = 0;
      slug.traverse((m) => m.isMesh && m.visible && (n += (m.geometry.index?.count ?? m.geometry.attributes.position.count) / 3));
      const near = slug.userData.lod?.levels[0].object;
      if (near) { n = 0; near.traverse((m) => m.isMesh && (n += (m.geometry.index?.count ?? m.geometry.attributes.position.count) / 3)); }
      x.fillText(`${def.name}  ${Math.round(n)}枚  ${(def.len * 1000).toFixed(0)}mm`, X + 10, Y + size * 0.075);
    } else x.fillText(view === 'host' ? (spec?.host ?? (/着底する相手なし/.test(SLUG_HOST_PENDING[id]) ? '着底する相手なし' : '餌調査待ち')) : LABEL[view], X + 10, Y + size * 0.075);
  }));
  r.dispose();
  return out;
}
