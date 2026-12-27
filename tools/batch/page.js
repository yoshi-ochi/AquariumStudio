// sheet.mjs が開くページ：種ごとに「横・上・正面・斜め」を1行に並べ、1枚の画像にして返す（ゲームの描画をそのまま使う）
import * as THREE from 'three';
import { CREATURES } from '/src/expedition/creatureData.js';
import { PLANNED } from '/src/expedition/speciesRoster.js';
import { buildCreature } from '/src/expedition/creatureBuilder.js';
import { flyForm } from '/src/expedition/creatureBirdFly.js';

const q = new URLSearchParams(location.search);
const ids = q.get('ids').split(',');
const [W, H] = [Number(q.get('w')), Math.round(Number(q.get('w')) * 0.7)];
const VIEWS = [['横', [0, 0, 1]], ['上', [0, 1, 0.0001]], ['正面', [1, 0.06, 0.0001]], ['斜め', [0.75, 0.45, 0.8]]];
const HEAD = 26;

function run() {
  const R = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
  R.setPixelRatio(1);
  R.setSize(W, H, false);
  const out = Object.assign(document.createElement('canvas'), { width: W * VIEWS.length, height: (H + HEAD) * ids.length });
  const g = out.getContext('2d');
  g.fillStyle = '#08202e';
  g.fillRect(0, 0, out.width, out.height);
  ids.forEach((id, row) => {
    const c = CREATURES.find((x) => x.id === id) ?? PLANNED.find((x) => x.id === id);
    const top = row * (H + HEAD);
    g.fillStyle = '#fff';
    g.font = '16px "Yu Gothic UI", Meiryo, sans-serif';
    if (!c) return g.fillText(`${id}：種のデータに無い`, 8, top + 18);
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(q.get('bg'));
    const fly = q.get('fly');
    const obj = buildCreature(fly ? flyForm(c) : c);
    if (fly) obj.userData.uni.uPose.value.set(...fly.split(',').map(Number), 0);
    obj.userData.uni.uTime.value = Number(q.get('t'));
    scene.add(obj);
    obj.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(obj);
    const mid = box.getCenter(new THREE.Vector3());
    const pts = [0, 1, 2, 3, 4, 5, 6, 7].map((i) => new THREE.Vector3(i & 1 ? box.max.x : box.min.x, i & 2 ? box.max.y : box.min.y, i & 4 ? box.max.z : box.min.z).sub(mid));
    let tris = 0;
    obj.traverse((m) => m.geometry && (tris += (m.geometry.index ? m.geometry.index.count : m.geometry.attributes.position.count) / 3));
    VIEWS.forEach(([name, d], col) => {
      const cam = new THREE.PerspectiveCamera(20, W / H, 0.001, 1000);
      if (name === '上') cam.up.set(0, 0, -1);
      cam.position.set(...d).normalize();
      cam.lookAt(0, 0, 0);
      cam.updateMatrixWorld();
      // 外接箱の8つの角が収まる距離
      const inv = cam.quaternion.clone().invert();
      const k = Math.tan(THREE.MathUtils.degToRad(10)) * 0.93;
      const dist = Math.max(...pts.map((p) => { const v = p.clone().applyQuaternion(inv); return v.z + Math.max(Math.abs(v.y) / k, Math.abs(v.x) / (k * (W / H))); }));
      cam.position.multiplyScalar(dist).add(mid);
      cam.near = dist / 100;
      cam.far = dist * 10;
      cam.updateProjectionMatrix();
      R.render(scene, cam);
      g.drawImage(R.domElement, col * W, top + HEAD);
      g.fillText(name, col * W + 8, top + HEAD + 20);
    });
    const s = box.getSize(new THREE.Vector3()).divideScalar(c.len);
    g.fillText(`${c.name}（${id}） 体長 ${c.len}m　三角形 ${tris}　長さ×高さ×幅 ${[s.x, s.y, s.z].map((v) => v.toFixed(2)).join('×')}`, 8, top + 18);
    R.renderLists.dispose();
  });
  return out.toDataURL('image/jpeg', 0.92).split(',')[1];
}

const post = (path, body) => fetch(path, { method: 'POST', body });
try {
  await post('/__sheet/save', run());
} catch (e) {
  await post('/__sheet/error', String(e.stack ?? e));
}
