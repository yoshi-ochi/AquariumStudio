/**
 * ウミウシと、乗る相手（src/flora/slugHosts.js）を組にして並べた確認用の画像を作る（開発用）。
 * モデル確認ビューアー（model-viewer）のコンソールから：
 *   const { sheet } = await import('/@fs/<リポジトリ>/tools/slug-host/sheet.js');
 *   document.body.replaceChildren(sheet({ cols: 4 }));       // host: false で、ウミウシだけ
 */
import * as THREE from 'three';
import { CREATURES } from '../../src/expedition/creatureData.js';
import { PLANNED } from '../../src/expedition/speciesRoster.js';
import { buildCreature } from '../../src/expedition/creatureBuilder.js';
import { SLUG_HOSTS } from '../../src/expedition/slugHostData.js';
import { buildHostUnit } from '../../src/flora/slugHosts.js';
import { floraMaterial } from '../../src/flora/floraMaterial.js';

/** 体長1にそろえた組。戻り値 { group, tris }（tris は相手だけの三角形の数） */
export function pair(id, { host = true } = {}) {
  const def = CREATURES.find((c) => c.id === id) ?? PLANNED.find((c) => c.id === id);
  const spec = SLUG_HOSTS[id];
  const group = new THREE.Group();
  const slug = buildCreature(def);
  slug.scale.setScalar(1 / def.len);
  const box = new THREE.Box3().setFromObject(slug);
  slug.position.y = -box.min.y;
  group.add(slug);
  let tris = 0;
  if (host && spec) {
    const { unit, seat } = buildHostUnit(spec);
    const geo = unit.build();
    tris = geo.index.count / 3;
    group.add(new THREE.Mesh(geo, floraMaterial({ sway: geo.userData.sway, flat: !['sponge', 'web', 'hydroid', 'stalk'].includes(spec.kind) })));
    slug.position.y += seat.y;
    if (seat.tilt) group.rotation.z = seat.tilt;
  }
  return { group, slug, tris, def, spec };
}

export function sheet({ ids = Object.keys(SLUG_HOSTS), cols = 4, size = 420, host = true, dir = [0.55, 0.62, 1], fit = 1 } = {}) {
  const r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
  r.setSize(size, size, false);
  const out = document.createElement('canvas');
  out.width = cols * size;
  out.height = Math.ceil(ids.length / cols) * size;
  out.style.cssText = 'display:block;width:100%';
  const x = out.getContext('2d');
  const cam = new THREE.PerspectiveCamera(22, 1, 0.01, 60);
  ids.forEach((id, i) => {
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0f3d55);
    scene.add(new THREE.HemisphereLight(0xdff2ff, 0x3a4a50, 1.7));
    const sun = new THREE.DirectionalLight(0xffffff, 2.2);
    sun.position.set(0.8, 2.2, 1.2);
    scene.add(sun);
    const { group, tris, def, spec } = pair(id, { host });
    scene.add(group);
    cam.position.set(...dir).normalize().multiplyScalar(5.6 * fit);
    cam.lookAt(0, 0.06, 0);
    r.render(scene, cam);
    const [X, Y] = [(i % cols) * size, Math.floor(i / cols) * size];
    x.drawImage(r.domElement, X, Y);
    x.fillStyle = '#fff';
    x.font = `700 ${size * 0.045}px "Yu Gothic",sans-serif`;
    x.fillText(def.name, X + 12, Y + size * 0.065);
    x.font = `${size * 0.032}px "Yu Gothic",sans-serif`;
    x.fillText(`${spec?.host ?? ''}`, X + 12, Y + size * 0.115);
    x.fillText(`相手 ${tris} 枚`, X + 12, Y + size - 12);
  });
  r.dispose();
  return out;
}
