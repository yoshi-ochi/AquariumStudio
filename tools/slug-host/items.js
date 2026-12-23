/**
 * 着底生物の置き物（水槽に置く形）と、その上のウミウシを一覧に描く（開発用）。床の面で切って、水槽で見える姿にする。
 * 使い方（npm run dev 中のブラウザのコンソール）:
 *   const { hostSheet } = await import('/tools/slug-host/items.js'); document.body.replaceChildren(await hostSheet(0, 24));
 */
import * as THREE from 'three';
import { HOST_DEFS } from '/src/flora/slugHostItems.js';
import { hostSeat } from '/src/flora/slugHostSpecs.js';
import { buildObject } from '/src/tanks/tankBuilder.js';
import { buildCreature } from '/src/expedition/creatureBuilder.js';
import { getCreature } from '/src/expedition/creatureData.js';

export async function hostSheet(from = 0, to = 24, { cols = 6, w = 250, h = 190, seed = 0 } = {}) {
  const out = document.createElement('canvas');
  const defs = HOST_DEFS.slice(from, to);
  out.width = cols * w;
  out.height = Math.ceil(defs.length / cols) * h;
  const g = out.getContext('2d');
  const R = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
  R.setSize(w * 1.5, h * 1.5, false);
  R.toneMapping = THREE.ACESFilmicToneMapping;
  const cam = new THREE.PerspectiveCamera(30, w / h, 0.001, 50);
  defs.forEach((def, i) => {
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x9fb6c4);
    scene.add(new THREE.HemisphereLight(0xffffff, 0x8899aa, 1.6));
    const key = new THREE.DirectionalLight(0xffffff, 1.4);
    key.position.set(3, 5, 4);
    scene.add(key);
    const item = buildObject(def, { seed });
    scene.add(item);
    item.updateMatrixWorld(true);
    const seat = hostSeat(item, new THREE.Matrix4());
    const u = seat.u;
    const floor = new THREE.Mesh(new THREE.CircleGeometry(u * 3, 40).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ color: 0xd8cfb8 }));
    scene.add(floor);
    const slug = def.slugs[seed % def.slugs.length];
    const fish = buildCreature(getCreature(slug));
    fish.scale.setScalar(u / getCreature(slug).len);
    fish.position.copy(seat.o);
    fish.quaternion.copy(seat.q);
    scene.add(fish);
    // ウミウシの横顔が見える側から
    const side = new THREE.Vector3(0.25, 0, 1).applyQuaternion(seat.q).setY(0).normalize();
    cam.position.copy(side).multiplyScalar(u * 5.6).add(new THREE.Vector3(0, u * 3.4, 0));
    cam.lookAt(0, u * 0.35, 0);
    R.render(scene, cam);
    const [x, y] = [(i % cols) * w, Math.floor(i / cols) * h];
    g.drawImage(R.domElement, x, y, w, h);
    g.font = '12px sans-serif';
    g.fillText(`${def.name} / ${getCreature(slug).name}`, x + 4, y + 13);
  });
  R.dispose();
  R.forceContextLoss();
  return out;
}
