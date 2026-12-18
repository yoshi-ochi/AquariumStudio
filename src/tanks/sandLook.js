import * as THREE from 'three';
import { applyWater } from './waterLevel.js';
import { withCaustics } from './caustics.js';
import { t as tr } from '../i18n/i18n.js';

/**
 * 水槽の底：底砂（種類・厚さ／砂なし）と、底面の色（バックスクリーンと同じ色＋不透明度）、水面のゆらぎが底に映す光の模様（コースティクス）。
 * 同じ高さに重なる面（ガラス・水・砂・底面）は polygonOffset で前後を決め、視点を動かしてもちらつかないようにする。
 * 水槽の形を作る関数が、砂のメッシュに name='sand' と userData.sandBase = { y0, h, centered }、
 * 底の形を body.userData.bottom = { kind: 'box'|'circle'|'shape', w, d, r, shape, y0 } として残しておく。
 */
export const SAND_TYPES = [
  { id: 'fine', label: tr('細かい砂'), color: '#e6d6b0' },
  { id: 'coral', label: tr('サンゴ砂'), color: '#f1ebdc' },
  { id: 'gravel', label: tr('砂利'), color: '#a8a29a' },
  { id: 'black', label: tr('黒い砂'), color: '#3d3d40' },
  { id: 'soil', label: tr('ソイル'), color: '#4f3b2b' },
];

const texCache = new Map();
/** 種類ごとの粒の模様（128px の繰り返しテクスチャ） */
function sandTexture(id) {
  if (texCache.has(id)) return texCache.get(id);
  const type = SAND_TYPES.find((t) => t.id === id) ?? SAND_TYPES[0];
  const N = 128;
  const cv = document.createElement('canvas');
  cv.width = cv.height = N;
  const c = cv.getContext('2d');
  c.fillStyle = type.color;
  c.fillRect(0, 0, N, N);
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const base = new THREE.Color(type.color);
  const shade = (k) => `#${base.clone().multiplyScalar(k).getHexString()}`;
  // 粒：大きさと数を種類で変える。端をまたぐ粒は反対側にも描いて継ぎ目をなくす
  const dot = (x, y, r, color) => {
    c.fillStyle = color;
    for (const dx of [-N, 0, N]) for (const dy of [-N, 0, N]) {
      c.beginPath();
      c.arc(x + dx, y + dy, r, 0, Math.PI * 2);
      c.fill();
    }
  };
  const spec = { fine: [2200, 0.6, 1.1], coral: [1400, 0.8, 1.6], gravel: [260, 2.5, 5.5], black: [2200, 0.6, 1.1], soil: [520, 1.6, 2.6] }[type.id];
  for (let i = 0; i < spec[0]; i++) {
    const r = spec[1] + rnd() * (spec[2] - spec[1]);
    const k = 0.6 + rnd() * 0.75;
    const [x, y] = [rnd() * N, rnd() * N];
    dot(x, y, r, shade(k));
    // 砂利とソイルは粒の左上を明るく、立体的に
    if (type.id === 'gravel' || type.id === 'soil') dot(x - r * 0.3, y - r * 0.3, r * 0.45, shade(k * 1.3));
  }
  if (type.id === 'gravel') for (let i = 0; i < 260; i++) dot(rnd() * N, rnd() * N, 1 + rnd() * 1.5, 'rgba(255,255,255,0.18)');
  if (type.id === 'coral') for (let i = 0; i < 90; i++) dot(rnd() * N, rnd() * N, 1 + rnd() * 2, '#ffffff');
  if (type.id === 'black') for (let i = 0; i < 160; i++) dot(rnd() * N, rnd() * N, 0.5, 'rgba(255,255,255,0.55)');
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  texCache.set(id, tex);
  return tex;
}

// 水紋（コースティクス）は全水槽で共有の1枚を GPU で描き、底・水槽内の物・生き物の材質に掛け合わせる（caustics.js）
export { updateCaustics } from './caustics.js';

/** 底の形の平面（XZ）。UV はメートル単位（模様の大きさを水槽によらずそろえる） */
function bottomGeometry(b, tile = 0.25) {
  let geo;
  if (b.kind === 'circle') geo = new THREE.CircleGeometry(b.r, 48);
  else if (b.kind === 'shape') geo = new THREE.ShapeGeometry(b.shape);
  else geo = new THREE.PlaneGeometry(b.w, b.d);
  geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position;
  const uv = new Float32Array(pos.count * 2);
  for (let i = 0; i < pos.count; i++) {
    uv[i * 2] = pos.getX(i) / tile;
    uv[i * 2 + 1] = pos.getZ(i) / tile;
  }
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  return geo;
}

/**
 * 底砂・底面・コースティクスを水槽に反映する。look は normalizeLook 済みのもの。
 * 砂の厚さが変わったら水槽内の物を同じだけ上下させ、水槽内の床の高さ（interior.floorY）も直す
 */
export function applySand(tank, look) {
  const body = tank.getObjectByName('body');
  const b = body?.userData.bottom;
  const sand = body?.getObjectByName('sand');
  if (!b || !sand) return;
  const base = sand.userData.sandBase;
  const s = look.sand;
  const depth = s.on ? Math.max(0.005, s.depth ?? base.h) : 0;
  // 砂：水槽ごとの材質（種類の模様。メートル単位で繰り返す）
  sand.visible = s.on;
  if (s.on) {
    if (!tank.userData.sandMat) {
      tank.userData.sandMat = withCaustics(new THREE.MeshStandardMaterial({ roughness: 0.95 }), tank.userData.clip);
      sand.material = tank.userData.sandMat;
    }
    const m = tank.userData.sandMat;
    if (m.userData.type !== s.type) {
      m.map?.dispose();
      m.map = sandTexture(s.type).clone();
      m.map.needsUpdate = true;
      m.userData.type = s.type;
      m.needsUpdate = true;
    }
    const size = Math.max(b.w ?? 0, b.d ?? 0, (b.r ?? 0) * 2, 0.2);
    m.map.repeat.set(size / 0.25, size / 0.25);
    sand.scale.set(0.996, depth / base.h, 0.996);
    sand.position.y = base.centered ? base.y0 + depth / 2 : base.y0;
  }
  // 底面：内側の底に貼る色の板（砂の有無によらない。砂を敷くと砂の下になる）
  let plate = body.getObjectByName('bottom-plate');
  const bottom = look.bottom;
  if (bottom.alpha > 0.001) {
    if (!plate) {
      plate = new THREE.Mesh(bottomGeometry(b), withCaustics(new THREE.MeshStandardMaterial({ roughness: 0.6, transparent: true, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 }), tank.userData.clip));
      plate.name = 'bottom-plate';
      plate.position.y = base.y0 + 0.002;
      plate.renderOrder = 0.8;
      plate.receiveShadow = true;
      body.add(plate);
    }
    plate.material.color.set(bottom.color);
    plate.material.opacity = bottom.alpha;
    plate.material.depthWrite = bottom.alpha > 0.99;
  } else if (plate) {
    body.remove(plate);
    plate.geometry.dispose();
    plate.material.dispose();
  }
  // 水紋：底・水槽内の物・生き物の材質が、この水槽の uCauOn を見て水紋を映す
  const floorY = base.y0 + (s.on ? depth : 0.002);
  // 水紋は水槽ライトを付けているときだけ（ライトの光が水面で揺らいで底に映る）
  if (tank.userData.clip) {
    tank.userData.clip.uCauOn.value = look.caustics && look.light.on ? 1 : 0;
    tank.userData.clip.uClipFloor.value = floorY - 0.001; // 底面へ埋め込んだ物は、床（砂の上面）より下を描かない（砂と壁のすき間から見えないように）
  }
  const old = body.getObjectByName('caustics'); // 以前の版の、底に重ねた水紋の板
  if (old) {
    body.remove(old);
    old.children[0]?.geometry.dispose();
  }
  // 水槽内の床の高さと、置いてある物の高さ
  const I = tank.userData.interior;
  if (I && Math.abs(I.floorY - floorY) > 1e-6) {
    const dy = floorY - I.floorY;
    I.floorY = floorY;
    for (const item of tank.getObjectByName('contents')?.children ?? []) item.position.y += dy;
  }
  applyWater(tank); // 水位は床（砂の上面）からの割合なので、床が変わったら合わせる
}
