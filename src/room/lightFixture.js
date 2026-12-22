import * as THREE from 'three';
import { tubeParts } from './tubeLight.js';

/**
 * 天井照明の器具：天井の受け皿・吊り棒（長さは scale.y）・下向きの笠・光る面。原点が笠の高さ（ライトの高さ）。
 * 材質 mat は受け皿・棒・笠に使う。部屋（room.js）と、デザインの見本（decor/skinSample.js）で共用
 */
export function buildFixture(type, mat) {
  const g = new THREE.Group();
  const rose = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.03, 16), mat);
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 1, 6).translate(0, 0.5, 0), mat);
  let shade;
  let glow;
  // 内装ガチャのデザイン：球形ペンダント・提灯は笠の代わりに光る球、ダウンライトは常に天井に埋め込む
  if (type === 'globe') {
    shade = new THREE.Mesh(new THREE.SphereGeometry(0.13, 20, 14).translate(0, -0.1, 0), new THREE.MeshBasicMaterial({ color: 0xfff6e8 }));
    glow = new THREE.Mesh(new THREE.CircleGeometry(0.01, 6), new THREE.MeshBasicMaterial());
  } else if (type === 'chochin') {
    shade = new THREE.Group();
    shade.add(new THREE.Mesh(new THREE.SphereGeometry(0.15, 16, 12).scale(1, 1.35, 1).translate(0, -0.2, 0), new THREE.MeshBasicMaterial({ color: 0xf6dca0 })));
    for (const y of [-0.01, -0.39]) shade.add(new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.03, 12).translate(0, y, 0), mat));
    glow = new THREE.Mesh(new THREE.CircleGeometry(0.01, 6), new THREE.MeshBasicMaterial());
  } else if (type === 'tube') {
    ({ shade, glow } = tubeParts());
  } else {
    shade = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.17, 0.16, 20, 1, true).translate(0, 0.02, 0), mat);
    glow = new THREE.Mesh(new THREE.CircleGeometry(0.15, 20).rotateX(Math.PI / 2).translate(0, -0.05, 0), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }));
  }
  g.add(rose, stem, shade, glow);
  g.userData = { rose, stem, glow, shade, type };
  g.traverse((o) => (o.raycast = () => {}));
  return g;
}
