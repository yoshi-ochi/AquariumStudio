import * as THREE from 'three';
import { FloorPlan, CELL } from './floorPlan.js';
import { getTexture } from './textures.js';
import { runTheta } from './embed.js';
import { WallBatch } from './wallBatch.js';
import { ceilingPieces, holeTrim } from './skyTanks.js';
import { buildFixture } from './lightFixture.js';
import { tubeSize, tintTube } from './tubeLight.js';
import { alongCell, wallSpanAt } from './wallLook.js';
import { ATRIUM_VOID, STORY_H, ZONES, getZone, zoneHas, zoneAt } from '../building/blueprint.js';

const DIRT_MARGIN = 1.6;
const RAIL_H = 1.1;
const SHUTTER_H = 2.4;

/** 未解放エリアとの境の工事用パネル */
function stripeTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 64;
  const c = canvas.getContext('2d');
  c.fillStyle = '#f2c230';
  c.fillRect(0, 0, 64, 64);
  c.strokeStyle = '#2c3238';
  c.lineWidth = 14;
  for (let k = -64; k < 128; k += 40) {
    c.beginPath();
    c.moveTo(k, 64);
    c.lineTo(k + 64, 0);
    c.stroke();
  }
  const map = new THREE.CanvasTexture(canvas);
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.colorSpace = THREE.SRGBColorSpace;
  return map;
}

/**
 * 部屋：マス目の床（館内・バックヤード）、外壁・仕切り壁（埋め込み穴あき）、室内ライト、屋外の地面。
 * 天井と照明器具は、カメラが天井より下にあるときだけ表示する（上から見下ろすときは隠す）。
 */
/**
 * 外壁に埋め込んだ水槽の外側の囲い（張り出し）を、並んだ穴どうしで1つにまとめる。
 * 穴ごとに囲いを作ると、囲いの側面が隣の水槽に食い込むため
 */
export function mergeAlcoves(holes, gap = 0.01) {
  const out = [];
  for (const h of [...holes].sort((a, b) => a.along - a.width / 2 - (b.along - b.width / 2))) {
    const g = out.at(-1);
    const a0 = h.along - h.width / 2;
    const a1 = h.along + h.width / 2;
    if (g && a0 <= g.a1 + gap) {
      g.a1 = Math.max(g.a1, a1);
      g.bottom = Math.min(g.bottom, h.bottom);
      g.top = Math.max(g.top, h.top);
      g.depth = Math.max(g.depth, h.depth);
      g.lightTop = Math.max(g.lightTop, h.bottom + h.lightTop - g.bottom);
    } else out.push({ ...h, a0, a1 });
  }
  return out.map((g) => ({ ...g, along: (g.a0 + g.a1) / 2, width: g.a1 - g.a0 }));
}

/** 壁の穴がふさぐ、壁に沿った範囲 [from, to] の一覧（重なる・近いものはまとめる。端に少し余裕を付ける） */
function mergeSpans(holes, pad = 0.03) {
  const out = [];
  for (const [a, b] of holes.map((h) => [h.along - h.width / 2 - pad, h.along + h.width / 2 + pad]).sort((p, q) => p[0] - q[0])) {
    const g = out.at(-1);
    if (g && a <= g[1]) g[1] = Math.max(g[1], b);
    else out.push([a, b]);
  }
  return out;
}

/**
 * 壁の穴（長方形）を、重なる・接するものどうしで1つの輪郭にまとめる。
 * 並べて埋め込んだ水槽の穴が重なると、穴あきの面の三角形分割が壊れて壁が水槽の前に残るため。
 * 輪郭は左右に単調（下の辺を左から右、上の辺を右から左）：x の区間ごとに、かかる穴の一番下と一番上を使う
 */
export function mergeHoles(rects, gap = 0.01) {
  const sorted = [...rects].sort((a, b) => a.x0 - b.x0);
  const groups = [];
  for (const r of sorted) {
    const g = groups.at(-1);
    if (g && r.x0 <= g.x1 + gap) (g.rects.push(r), (g.x1 = Math.max(g.x1, r.x1)));
    else groups.push({ x1: r.x1, rects: [r] });
  }
  return groups.map(({ rects: rs }) => {
    if (rs.length === 1) {
      const { x0, x1, y0, y1 } = rs[0];
      return [[x0, y0], [x0, y1], [x1, y1], [x1, y0]];
    }
    // x の境目ごとの区間で、その区間にかかる穴の下端・上端（すき間 gap 以下は埋めてつなぐ）
    const xs = [...new Set(rs.flatMap((r) => [r.x0, r.x1]))].sort((a, b) => a - b);
    const cells = [];
    for (let i = 0; i < xs.length - 1; i++) {
      const m = (xs[i] + xs[i + 1]) / 2;
      const on = rs.filter((r) => r.x0 - gap <= m && r.x1 + gap >= m);
      if (on.length) cells.push({ a: xs[i], b: xs[i + 1], y0: Math.min(...on.map((r) => r.y0)), y1: Math.max(...on.map((r) => r.y1)) });
    }
    const bottom = cells.flatMap((c) => [[c.a, c.y0], [c.b, c.y0]]);
    const top = cells.flatMap((c) => [[c.a, c.y1], [c.b, c.y1]]).reverse();
    // 同じ点・一直線に並ぶ点を省く
    const pts = [...bottom, ...top].filter((p, i, arr) => i === 0 || p[0] !== arr[i - 1][0] || p[1] !== arr[i - 1][1]);
    return pts.filter((p, i) => {
      const a = pts[(i - 1 + pts.length) % pts.length];
      const b = pts[(i + 1) % pts.length];
      return Math.abs((p[0] - a[0]) * (b[1] - a[1]) - (p[1] - a[1]) * (b[0] - a[0])) > 1e-9;
    });
  });
}

export class Room {
  constructor(scene, sceneMgr) {
    this.scene = scene;
    this.sceneMgr = sceneMgr;
    this.group = new THREE.Group();
    this.group.name = 'room';
    scene.add(this.group);

    this.floorMat = new THREE.MeshStandardMaterial({ roughness: 0.85 });
    this.wallMat = new THREE.MeshStandardMaterial({ roughness: 0.95 });
    // 壁は片面だが、室内ライトの影は両面で落とす（光が壁を突き抜けて外を照らさない）
    this.wallMat.shadowSide = THREE.DoubleSide;
    this.yardFloorMat = new THREE.MeshStandardMaterial({ map: getTexture('concrete'), color: 0xb9bec2, roughness: 0.95 });
    this.yardWallMat = new THREE.MeshStandardMaterial({ map: getTexture('concrete'), color: 0xd5d8da, roughness: 0.95 });
    this.yardWallMat.shadowSide = THREE.DoubleSide;
    this.alcoveMat = new THREE.MeshStandardMaterial({ map: getTexture('concrete'), color: 0xd5d8da, roughness: 0.95, side: THREE.DoubleSide });
    this.dirtMat = new THREE.MeshStandardMaterial({ map: getTexture('dirt'), roughness: 1, side: THREE.DoubleSide, depthWrite: false });

    // 屋外の芝生（固定）
    // 地面は深度を書かない（2階の吹き抜けから、地面より下に置いた1階部分を見下ろすため）
    const grass = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), new THREE.MeshStandardMaterial({ map: getTexture('grass'), roughness: 1, depthWrite: false }));
    grass.renderOrder = -10;
    this.grass = grass;
    grass.geometry.attributes.uv.array.forEach((_, i, a) => (a[i] *= 400)); // UV をメートル単位に
    grass.rotation.x = -Math.PI / 2;
    grass.position.y = -0.03;
    grass.receiveShadow = true;
    scene.add(grass);

    this.built = new THREE.Group();
    this.wallBatch = new WallBatch();
    this.lightGroup = new THREE.Group();
    this.helperGroup = new THREE.Group();
    this.helperGroup.visible = false;
    this.group.add(this.built, this.lightGroup, this.helperGroup);
    this.lights = []; // { spot, bulb, aim, line }
    this.holes = [];
    this.partWalls = []; // 置いた「壁」のメッシュ（partWalls.js。視線をさえぎるときに部屋の壁と同じく低くする）
    this.onRebuilt = null; // 壁を作り直したあと（見た目の設定・穴が変わったとき）
    // 展示室の間の壁は、引いて見るときだけ腰の高さで切って部屋の中を見せる
    this.cutPlane = new THREE.Plane(new THREE.Vector3(0, -1, 0), 3.6);
    sceneMgr.renderer.localClippingEnabled = true;
    this.roomWallMat = new THREE.MeshStandardMaterial({ roughness: 0.95, clippingPlanes: [this.cutPlane] });
    // 未解放の床：閉じていると分かる暗さに留める（真っ黒だと館内の大半が黒く沈む）
    this.lockedFloorMat = new THREE.MeshStandardMaterial({ color: 0x4a5866, roughness: 1 });
    this.outdoorMat = new THREE.MeshStandardMaterial({ color: 0xd3cbb9, roughness: 1 });
    this.shutterMat = new THREE.MeshStandardMaterial({ map: stripeTexture(), color: 0x5a5f64, roughness: 0.8, side: THREE.DoubleSide });
    this.railMat = new THREE.MeshStandardMaterial({ color: 0xbfe3ee, transparent: true, opacity: 0.45, depthWrite: false, side: THREE.DoubleSide });
    // 天井：下向きの面だけ（上からは見えない）。色はエリアごとに頂点色で持つ
    // 下向きの面は半球光の地面色（暗い緑）を受けて暗く濁るので、照明に左右されない色で塗る
    this.ceilingMat = new THREE.MeshBasicMaterial({ vertexColors: true });
    // 床・壁は置いた物（台・水槽・バックスクリーン）と面が重なっても負けるよう、奥へずらして描く
    for (const m of [this.floorMat, this.wallMat, this.yardFloorMat, this.yardWallMat, this.alcoveMat, this.roomWallMat, this.lockedFloorMat, this.outdoorMat]) {
      Object.assign(m, { polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 4 });
    }
    this.fixtureMat = new THREE.MeshStandardMaterial({ color: 0x3a4148, roughness: 0.5, metalness: 0.4, side: THREE.DoubleSide });
    this.ceilingOn = false;
    this.focusZone = null;
  }

  /** 天井の高さ(m) */
  get ceilingHeight() {
    return this.stage?.wallHeight ?? STORY_H;
  }

  /** 毎フレーム：カメラが天井より下なら、天井と照明器具を出す */
  updateCeiling(camY) {
    const on = camY - this.built.position.y < this.ceilingHeight - 0.05;
    if (on === this.ceilingOn) return;
    this.ceilingOn = on;
    if (this.ceiling) this.ceiling.visible = on;
    for (const e of this.lights) e.fixture.visible = on;
  }

  // ---- 設定 -----------------------------------------------------------------

  /** 表示するフロアと解放済みエリアを設定する */
  setStage(stage, floor, unlocked) {
    this.stage = stage;
    this.plan = new FloorPlan(floor, unlocked);
  }

  /** zoneLook: 部屋ごとの色と種類 { id: { floor, floorType, wall, wallType, ceiling } }（無い項目は全体の設定。roomData.js）。wallLook: 壁1枚ごとの見た目（wallLook.js） */
  applyLook({ floor, wall, ceiling, zoneLook, wallLook }) {
    // 塗りつぶし：模様なしのマット調。床の色は頂点色で持つ（エリアごとに変えられる）
    this.floorMat.map = floor.type === 'solid' ? null : getTexture(floor.type);
    this.floorMat.roughness = floor.type === 'solid' ? 1 : 0.85;
    this.floorMat.color.set(0xffffff);
    this.floorMat.vertexColors = true;
    this.floorMat.needsUpdate = true;
    this.look = { floor: floor.color, floorType: floor.type, wall: wall.color, wallType: wall.type, ceiling: ceiling?.color ?? '#f2f1ec', zones: zoneLook ?? {}, walls: wallLook ?? [] };
    for (const m of this.zoneWallMats?.values() ?? []) m.dispose();
    this.zoneWallMats = new Map();
    this.wallMat.map = getTexture(wall.type);
    this.wallMat.color.set(wall.color);
    this.wallMat.needsUpdate = true;
    this.roomWallMat.map = this.wallMat.map;
    this.roomWallMat.color.copy(this.wallMat.color);
    this.roomWallMat.needsUpdate = true;
    if (this.plan && this.built.children.length) this.rebuild();
  }

  /** そのマスの床（kind = 'ceiling' なら天井）の色 */
  _floorColor(i, j, floor, kind = 'floor') {
    const zone = ZONES.find((z) => z.floor === floor && zoneHas(z, i, j));
    return this._c.set((zone && this.look.zones[zone.id]?.[kind]) || this.look[kind]);
  }

  /** そのマスの床の材質（床材の種類ごと。色は頂点色） */
  _floorMatFor(i, j, floor) {
    const zone = ZONES.find((z) => z.floor === floor && zoneHas(z, i, j));
    const type = (zone && this.look.zones[zone.id]?.floorType) || this.look.floorType;
    if (type === this.look.floorType) return this.floorMat;
    this.zoneFloorMats ??= new Map();
    let m = this.zoneFloorMats.get(type);
    if (!m) {
      m = this.floorMat.clone();
      m.map = type === 'solid' ? null : getTexture(type);
      m.roughness = type === 'solid' ? 1 : 0.85;
      this.zoneFloorMats.set(type, m);
    }
    return m;
  }

  /**
   * 壁の1面を、見た目の変わる所（折れ目・部屋の境）で分ける：[{ run, material }]。同じ見た目が続く所は分けない。
   * 埋め込んだ水槽の穴の途中では分けず、穴の端へずらす
   */
  _wallFaces(run, holes, base, flip) {
    const c = this.plan.cell;
    const faces = [];
    for (let a = run.from; a < run.to - 1e-6; a += c) {
      const material = this._wallMatFor(run, base, flip, a + c / 2);
      const last = faces.at(-1);
      if (last?.material === material) continue;
      let from = a;
      if (last) for (const h of mergeSpans(holes)) if (from > h[0] && from < h[1]) from = h[1];
      if (from >= run.to - 0.05) break;
      if (last && from <= last.from + 0.05) {
        last.material = material; // 穴の端へずらした先が、もう次の部屋だった
        continue;
      }
      if (last) last.to = from;
      faces.push({ material, from, to: run.to });
    }
    return faces.map(({ material, from, to }) => ({ material, run: { ...run, from, to, whole: [run.from, run.to] } }));
  }

  /** 壁の見た目の材質（面が向いている側の、ラン方向 along の位置）。その壁だけの指定 → 部屋の指定 → 全館の設定 の順 */
  _wallMatFor(run, base, flip, along) {
    const { zones, walls } = this.look ?? {};
    if (!zones || (!Object.keys(zones).length && !walls.length)) return base;
    const n = (flip ? -1 : 1) * (run.normal[0] + run.normal[1]);
    const s = n * 0.45;
    const [x, z] = run.axis === 'x' ? [along, run.line + s] : [run.line + s, along];
    const look = zones[zoneAt(this.plan.floor, x, z)?.id];
    const own = walls.length && wallSpanAt(walls, this.plan.floor, { axis: run.axis, line: +run.key.split(':')[1], n }, alongCell(this.plan, run.axis, along));
    const color = own?.color ?? look?.wall ?? this.look.wall;
    const type = own?.type ?? look?.wallType ?? this.look.wallType;
    if (color === this.look.wall && type === this.look.wallType) return base;
    const key = `${base.uuid}:${color}:${type}`;
    let m = this.zoneWallMats.get(key);
    if (!m) {
      m = base.clone();
      m.color.set(color);
      m.map = getTexture(type);
      m.clippingPlanes = base.clippingPlanes;
      this.zoneWallMats.set(key, m);
    }
    return m;
  }

  /**
   * 照明を作り直す（数・部屋が変わるとき）。all は全部の照明（各照明は zone に置いた部屋の id を持つ）。
   * 今の階の照明だけ、スポットライト（壁で光を止めるため影を落とす）と天井の器具、編集用のハンドルを作る。
   * ハンドルは編集中の部屋（focusZone）の照明だけ出す。entry.index は all での番号
   */
  setLights(all) {
    this.allLights = all;
    for (const o of [...this.lightGroup.children, ...this.helperGroup.children]) {
      o.parent.remove(o);
      o.traverse((c) => {
        if (!c.userData.keepGeometry) c.geometry?.dispose();
        if (c.material && c.material !== this.fixtureMat) c.material.dispose();
      });
    }
    const floor = this.plan?.floor;
    this.lightsFloor = floor;
    this.lights = [];
    all.forEach((l, i) => {
      if (getZone(l.zone)?.floor !== floor) return;
      const spot = new THREE.SpotLight(0xffffff, 1, 0, 1, 0.6, 0);
      // 壁で光を止めるため影を落とす（スマホ向けに影の解像度は控えめ）。
      // 光る円筒はいくつも並べる器具なので、影の計算をせず、光の届く距離を短くして隣の部屋へ漏れにくくする
      spot.castShadow = l.fixture !== 'tube';
      spot.shadow.mapSize.set(512, 512);
      spot.shadow.bias = -0.0008;
      spot.shadow.normalBias = 0.03;
      spot.shadow.camera.near = 0.1;
      spot.shadow.camera.far = 30;
      this.lightGroup.add(spot, spot.target);
      // 編集時だけ見えるハンドル：電球と、その真下の床のリング（どちらも移動）、照らす場所の ●（向き）
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.16, 16, 12), new THREE.MeshBasicMaterial());
      bulb.userData = { lightIndex: i, handle: 'bulb' };
      const flat = (geo, opacity, order) => {
        const m = new THREE.Mesh(geo.rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, transparent: true, opacity, depthTest: false, depthWrite: false }));
        m.renderOrder = order;
        return m;
      };
      const ring = flat(new THREE.RingGeometry(0.34, 0.62, 32), 0.55, 6);
      ring.userData = { lightIndex: i, handle: 'move' };
      // 中央まで塗った円（リングだと中心をタップしても掴めない）。白地に色の縁
      const aim = flat(new THREE.CircleGeometry(0.26, 24), 0.95, 8);
      aim.material.color.set(0xffffff);
      const aimEdge = flat(new THREE.RingGeometry(0.26, 0.32, 24), 0.95, 8);
      aimEdge.raycast = () => {};
      aim.add(aimEdge);
      aim.userData = { lightIndex: i, handle: 'aim' };
      const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]), new THREE.LineDashedMaterial({ dashSize: 0.1, gapSize: 0.06 }));
      const drop = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]), new THREE.LineBasicMaterial({ transparent: true, opacity: 0.5 }));
      drop.raycast = line.raycast = () => {};
      const handle = new THREE.Group();
      handle.add(bulb, ring, aim, line, drop);
      this.helperGroup.add(handle);
      const fixture = buildFixture(l.fixture, this.fixtureMat);
      fixture.visible = this.ceilingOn;
      this.lightGroup.add(fixture);
      const entry = { index: i, zone: l.zone, spot, handle, bulb, ring, aim, aimEdge, line, drop, fixture };
      this._applyLight(entry, l);
      this.lights.push(entry);
    });
    this.setFocusZone(this.focusZone);
    this.setSelectedLight(this.selectedLight ?? -1);
  }

  /** 照明を編集する部屋（null で全体表示：ハンドルを出さない） */
  setFocusZone(zone) {
    this.focusZone = zone ?? null;
    for (const e of this.lights) e.handle.visible = e.zone === this.focusZone;
  }

  /** ライト1灯の値だけ更新（ドラッグ中など）。i は全照明での番号 */
  updateLight(i, l) {
    const e = this.lights.find((x) => x.index === i);
    if (e) this._applyLight(e, l);
  }

  /** 選んだ照明のハンドルを濃く、ほかは薄く（i は全照明での番号） */
  setSelectedLight(i) {
    this.selectedLight = i;
    for (const e of this.lights) {
      const on = e.index === i;
      // 明るい床でも見えるよう、選んだ照明はオレンジ（選択枠と同じ色）、ほかは灰色
      e.ring.material.color.set(on ? 0xffb300 : 0x9aa4ad);
      e.ring.material.opacity = on ? 0.85 : 0.45;
      e.aimEdge.material.color.set(on ? 0x0f3550 : 0x5f6f7c);
      e.aim.material.opacity = e.aimEdge.material.opacity = on ? 0.95 : 0.5;
      e.bulb.scale.setScalar(on ? 1.15 : 0.85);
    }
  }

  _applyLight({ spot, bulb, ring, aim, line, drop, fixture }, l) {
    spot.color.set(l.color);
    spot.intensity = l.intensity * 3;
    spot.angle = THREE.MathUtils.degToRad(l.angle / 2);
    spot.position.set(l.x, l.height, l.z);
    spot.target.position.set(l.tx, 0, l.tz);
    bulb.position.copy(spot.position);
    bulb.material.color.set(l.color);
    ring.position.set(l.x, 0.03, l.z);
    aim.position.set(l.tx, 0.04, l.tz);
    drop.geometry.setFromPoints([bulb.position, ring.position]);
    drop.material.color.set(l.color);
    line.geometry.setFromPoints([bulb.position, aim.position]);
    line.computeLineDistances();
    line.material.color.set(l.color);
    // 照明器具：天井近くなら天井に埋め込んだダウンライト（枠と光る面だけ）、低ければ吊り棒と笠のペンダント
    const H = this.ceilingHeight;
    const { rose, stem, glow, shade, type } = fixture.userData;
    if (type === 'tube') return this._applyTube(spot, fixture, l);
    const hanging = type === 'globe' || type === 'chochin'; // 吊るす器具は天井近くでも少し下げて見せる
    const recessed = type === 'downlight' || (!hanging && l.height >= H - 0.15);
    fixture.position.set(l.x, recessed ? H - 0.012 : Math.min(l.height, H - (hanging ? 0.5 : 0.1)), l.z);
    stem.visible = shade.visible = !recessed;
    stem.position.y = 0.1;
    stem.scale.y = Math.max(0.01, H - fixture.position.y - 0.1);
    rose.position.y = H - fixture.position.y - 0.015;
    rose.scale.set(recessed ? 1.9 : 1, 1, recessed ? 1.9 : 1);
    // 埋め込みのときは、枠（受け皿を広げたもの）の下面のすぐ下に、枠より少し小さい光る面
    glow.position.y = recessed ? 0.018 : 0;
    glow.scale.setScalar(recessed ? 0.75 : 1);
    glow.material.color.set(l.color);
  }

  /** 光る円筒：筒の底が照明の高さ（天井に収まらなければ上げる）。筒の上から天井まで吊り棒 */
  _applyTube(spot, fixture, l) {
    const H = this.ceilingHeight;
    const { rose, stem, glow, shade } = fixture.userData;
    const { d, h } = tubeSize(l);
    const y = Math.max(0.3, Math.min(l.height, H - h - 0.12));
    fixture.position.set(l.x, y, l.z);
    shade.visible = stem.visible = true;
    shade.scale.set(d, Math.min(h, H - 0.3 - 0.05), d);
    glow.position.y = 0.01;
    glow.scale.setScalar(d * 0.98);
    stem.position.y = shade.scale.y;
    stem.scale.y = Math.max(0.01, H - y - shade.scale.y);
    rose.position.y = H - y - 0.015;
    rose.scale.set(1, 1, 1);
    tintTube(shade, glow, l.color);
    spot.distance = l.height + 3;
  }

  /** ドラッグ可能なハンドル（レイキャスト対象）：編集中の部屋の照明だけ */
  get handles() {
    return this.lights.filter((e) => e.handle.visible).flatMap((e) => [e.bulb, e.ring, e.aim]);
  }

  setEditVisible(visible) {
    this.helperGroup.visible = visible;
  }

  // ---- 形状 -----------------------------------------------------------------

  /** 地下を表示している間は地上の景色を隠す */
  setUnderground(on) {
    this.grass.visible = !on;
    this.sceneMgr.scene.background.set(on ? 0x141a20 : 0xbfe6ff);
  }

  /** 壁の編集中：壁を低くして交点の目印を表示する */
  setWallEditing(on) {
    this.editingWalls = on;
    if (this.gridLines) {
      this.gridLines.geometry.dispose();
      this.group.remove(this.gridLines);
      this.gridLines = null;
    }
    if (!on) return;
    const pts = [];
    const plan = this.plan;
    for (let j = 0; j < plan.GZ; j++) for (let i = 0; i < plan.GX; i++) {
      if (plan.at(i, j) !== CELL.FLOOR && plan.at(i, j) !== CELL.OUT) continue;
      const [x, z] = plan.cellMin(i, j);
      pts.push(x, 0.04, z, x + plan.cell, 0.04, z, x, 0.04, z, x, 0.04, z + plan.cell);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
    this.gridLines = new THREE.LineSegments(geo, new THREE.LineBasicMaterial({ color: 0x2b8fd6, transparent: true, opacity: 0.55 }));
    this.gridLines.raycast = () => {};
    this.group.add(this.gridLines);
  }

  /** カメラの距離に応じて展示室の壁の高さを変える */
  updateCut(distance, dt) {
    // 天井の下から見ているときは、壁を天井まで出す
    const target = this.editingWalls ? 0.5 : this.ceilingOn || distance <= 11 ? 3.7 : 1.25;
    this.cutPlane.constant += (target - this.cutPlane.constant) * Math.min(1, dt * 6);
  }

  /** 床・壁・土を作り直す。holes: [{ key, along, width, bottom, top }] */
  rebuild(holes = this.holes) {
    this.holes = holes;
    for (const o of [...this.built.children]) {
      this.built.remove(o);
      o.geometry.dispose();
    }
    const plan = this.plan;
    this._addFloor(plan, CELL.FLOOR, 0, plan.floor);
    this.built.add(this._floorMesh(plan, CELL.YARD, this.yardFloorMat));
    this.built.add(this._floorMesh(plan, CELL.LOCKED, this.lockedFloorMat));
    this.built.add(this._floorMesh(plan, CELL.LOCKED_OUT, this.lockedFloorMat));
    this.built.add(this._floorMesh(plan, CELL.OUT, this.outdoorMat));
    // 吹き抜けから見下ろす1階の床
    this._addFloor(plan, CELL.VOID, -STORY_H, 0);
    const addWall = (run, hs, base, flip) => {
      for (const f of this._wallFaces(run, hs, base, flip)) this.built.add(this._wallMesh(f.run, hs, f.material, flip));
    };
    for (const run of plan.runs()) {
      if (run.kind === 'shutter' || run.kind === 'rail') {
        this.built.add(this._wallMesh(run, [], run.kind === 'rail' ? this.railMat : this.shutterMat, false, run.kind === 'rail' ? RAIL_H : SHUTTER_H));
        continue;
      }
      const hs = holes.filter((h) => h.key === run.key && h.along >= run.from && h.along <= run.to);
      if (run.kind === 'room') {
        addWall(run, hs, this.roomWallMat, false);
        addWall(run, hs, this.roomWallMat, true);
      } else if (run.kind === 'partition') {
        // 仕切り壁は両面：館内側は選んだ壁材、バックヤード側はコンクリート
        addWall(run, hs, this.wallMat, false);
        this.built.add(this._wallMesh(run, hs, this.yardWallMat, true));
      } else {
        if (run.side === CELL.YARD) this.built.add(this._wallMesh(run, hs, this.yardWallMat, false));
        else addWall(run, hs, this.wallMat, false);
        // 外壁に埋め込んだ水槽の外側を囲う張り出し
        for (const h of mergeAlcoves(hs)) this.built.add(this._alcove(run, h));
      }
    }
    this.ceiling = this._ceilingMesh(plan);
    this.ceiling.visible = this.ceilingOn;
    this.built.add(this.ceiling);
    if (this.allLights && this.lightsFloor !== plan.floor) this.setLights(this.allLights); // 階が変わったら、その階の照明に
    this.wallBatch.rebuild(this.built); // 壁を材質ごとにまとめて描く（wallBatch.js）
    const b = plan.bounds();
    this.built.add(this._dirtMesh(b));
    this.sceneMgr.fitShadow(b.cx, b.cz, Math.max(b.w, b.d) / 2 + DIRT_MARGIN);
    this.onRebuilt?.();
  }

  /** 部屋ごとの床材と色で床を張る（床材の種類ごとに1枚）。floor は部屋を調べる階 */
  _addFloor(plan, type, y, floor) {
    const mats = new Map(); // 材質 → そのマス
    for (let j = 0; j < plan.GZ; j++) for (let i = 0; i < plan.GX; i++) {
      if (plan.at(i, j) !== type) continue;
      const m = this._floorMatFor(i, j, floor);
      if (!mats.has(m)) mats.set(m, new Set());
      mats.get(m).add(j * plan.GX + i);
    }
    for (const [m, cells] of mats) this.built.add(this._floorMesh(plan, type, m, y, floor, cells));
  }

  /** colorFloor を渡すと、そのフロアのエリア色を頂点色に入れる。cells を渡すと、そのマス（j × GX + i）だけ */
  _floorMesh(plan, type, material, y = 0, colorFloor = null, cells = null) {
    const pos = [];
    const uv = [];
    const col = [];
    this._c ??= new THREE.Color();
    const c = plan.cell;
    for (let j = 0; j < plan.GZ; j++) for (let i = 0; i < plan.GX; i++) {
      if (plan.at(i, j) !== type || (cells && !cells.has(j * plan.GX + i))) continue;
      const [x, z] = plan.cellMin(i, j);
      const k = colorFloor === null ? null : this._floorColor(i, j, colorFloor);
      for (const [qx, qz] of [[x, z], [x, z + c], [x + c, z], [x + c, z], [x, z + c], [x + c, z + c]]) {
        pos.push(qx, y, qz);
        uv.push(qx, -qz);
        if (k) col.push(k.r, k.g, k.b);
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    if (col.length) geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, material);
    m.receiveShadow = true;
    return m;
  }

  /** 天井：館内とバックヤードのマスの上（1階の吹き抜けの下は2階まで抜けているので張らない） */
  _ceilingMesh(plan) {
    const pos = [];
    const col = [];
    const c = plan.cell;
    const H = this.ceilingHeight;
    const voidRect = plan.floor === 0 && ATRIUM_VOID ? ATRIUM_VOID.rect : null;
    this._c ??= new THREE.Color();
    const holes = this.skyHoles?.(plan) ?? []; // 上の階の見上げ型の水槽の足もと（skyTanks.js）
    for (let j = 0; j < plan.GZ; j++) for (let i = 0; i < plan.GX; i++) {
      const t = plan.at(i, j);
      if (t !== CELL.FLOOR && t !== CELL.YARD) continue;
      if (voidRect && i >= voidRect[0] && i <= voidRect[2] && j >= voidRect[1] && j <= voidRect[3]) continue;
      const [x, z] = plan.cellMin(i, j);
      const k = this._floorColor(i, j, plan.floor, 'ceiling');
      for (const [x0, z0, x1, z1] of ceilingPieces([x, z, x + c, z + c], holes)) {
        // 下向きの面になる頂点の順
        for (const [qx, qz] of [[x0, z0], [x1, z0], [x0, z1], [x1, z0], [x1, z1], [x0, z1]]) {
          pos.push(qx, H, qz);
          col.push(k.r, k.g, k.b);
        }
      }
    }
    for (const h of holes) holeTrim(H, h, (q, color) => {
      const k = this._c.set(color);
      for (const i of [0, 1, 2, 0, 2, 3]) pos.push(...q[i]), col.push(k.r, k.g, k.b);
    });
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, this.ceilingMat);
    m.receiveShadow = true;
    m.raycast = () => {};
    return m;
  }

  /** 壁1面。flip で裏向き（法線を反転）にする */
  _wallMesh(run, holes, material, flip, height = this.stage.wallHeight) {
    const H = height;
    const len = run.to - run.from;
    const mid = (run.from + run.to) / 2;
    const theta = runTheta(run) + (flip ? Math.PI : 0);
    // ラン方向の単位ベクトルと、壁ローカル X 軸との向きの一致（±1）
    const u = run.axis === 'x' ? [1, 0] : [0, 1];
    const sign = Math.sign(u[0] * Math.cos(theta) - u[1] * Math.sin(theta)) || 1;

    const shape = new THREE.Shape();
    shape.moveTo(-len / 2, 0);
    shape.lineTo(len / 2, 0);
    shape.lineTo(len / 2, H);
    shape.lineTo(-len / 2, H);
    shape.closePath();
    const rects = [];
    for (const h of holes) {
      const cx = (h.along - mid) * sign;
      const x0 = Math.max(-len / 2 + 0.01, cx - h.width / 2);
      const x1 = Math.min(len / 2 - 0.01, cx + h.width / 2);
      const y0 = Math.max(0.005, h.bottom);
      const y1 = Math.min(H - 0.01, h.top);
      if (x1 - x0 < 0.02 || y1 - y0 < 0.02) continue;
      rects.push({ x0, x1, y0, y1 });
    }
    for (const outline of mergeHoles(rects)) {
      const p = new THREE.Path();
      p.moveTo(outline[0][0], outline[0][1]);
      for (let i = 1; i < outline.length; i++) p.lineTo(outline[i][0], outline[i][1]);
      p.closePath();
      shape.holes.push(p);
    }
    const mesh = new THREE.Mesh(new THREE.ShapeGeometry(shape), material);
    const [px, pz] = run.axis === 'x' ? [mid, run.line] : [run.line, mid];
    mesh.position.set(px, 0, pz);
    mesh.rotation.y = theta;
    mesh.receiveShadow = true;
    mesh.castShadow = true;
    // カメラと注視点の間に入ったら低くする（updateOcclusion）。部屋の境で分けた壁も、元の1枚の長さで判定してそろえて下げる
    const [from, to] = run.whole ?? [run.from, run.to];
    if (height > 1) mesh.userData.wall = { axis: run.axis, line: run.line, from, to, H, key: run.key, normal: run.normal };
    return mesh;
  }

  /**
   * カメラと注視点（水槽など）の間をさえぎる壁を、床すれすれまで下げる（足元の線だけ残す）。離れたら元に戻す。
   * 上から見下ろして壁の上を越える視線のときは下げない。
   * 壁に埋め込んだ水槽を正面（部屋の側）から見ているときは、その水槽の壁は下げない（水槽の中心は壁の奥にあるため、
   * 近づくと視線が壁を横切る。下げると埋め込んだ姿が見えなくなる）
   */
  updateOcclusion(cam, target, dt) {
    const LOW = 0.06;
    const k = Math.min(1, dt * 8);
    const dx = target.x - cam.x;
    const dz = target.z - cam.z;
    for (const m of [...this.built.children, ...this.partWalls]) {
      const w = m.userData.wall;
      if (!w) continue;
      let block = false;
      // 視線（XZ）が壁の線を横切る位置 t（0=カメラ、1=注視点）
      const t = w.axis === 'x' ? (Math.abs(dz) > 1e-6 ? (w.line - cam.z) / dz : -1) : Math.abs(dx) > 1e-6 ? (w.line - cam.x) / dx : -1;
      if (t > 0 && t < 0.97) {
        const along = w.axis === 'x' ? cam.x + dx * t : cam.z + dz * t;
        const y = cam.y + (target.y - cam.y) * t;
        block = along >= w.from - 0.3 && along <= w.to + 0.3 && y < w.H + 0.2;
        if (block && this._framesTarget(w, cam, target)) block = false;
      }
      const want = block ? Math.min(1, LOW / w.H) : 1;
      const s = m.scale.y + (want - m.scale.y) * k;
      m.scale.y = Math.abs(s - want) < 0.002 ? want : s;
    }
    this.wallBatch.update(); // 低くした壁だけ、まとめから抜いて1枚ずつ描く
  }

  /** 注視点が、この壁に埋め込んだ水槽（壁の穴とその奥）にあり、カメラが水槽の正面の側にいるか */
  _framesTarget(w, cam, target) {
    if (!w.key || !w.normal) return false;
    const n = w.normal[0] + w.normal[1];
    const side = (p, h) => (w.axis === 'x' ? p.z - w.line : p.x - w.line) * n * h.side; // 水槽の正面の側が正
    const at = w.axis === 'x' ? target.x : target.z;
    return this.holes.some((h) => {
      if (h.key !== w.key || Math.abs(at - (h.at ?? h.along)) > h.width / 2 + 0.3 || side(cam, h) <= 0) return false;
      const off = side(target, h);
      return off <= 0.8 && off >= -(h.depth + 0.6);
    });
  }

  /** 外壁の外側に、埋め込み水槽を囲うコンクリートの箱（前面は壁の穴）を作る */
  _alcove(run, h) {
    const m = 0.08;
    const W = h.width + m * 2;
    const D = h.depth + m;
    const H = Math.min(this.stage.wallHeight, Math.max(h.top, h.bottom + h.lightTop) + m);
    const pos = [];
    const quad = (a, b, c, d) => pos.push(...a, ...b, ...c, ...a, ...c, ...d);
    // 壁ローカル：x = 壁沿い, y = 上, z = 内側（法線）。外側は -z
    const x0 = -W / 2, x1 = W / 2, z0 = 0, z1 = -D;
    quad([x0, 0, z1], [x1, 0, z1], [x1, H, z1], [x0, H, z1]); // 奥
    quad([x0, 0, z0], [x0, 0, z1], [x0, H, z1], [x0, H, z0]); // 左
    quad([x1, 0, z1], [x1, 0, z0], [x1, H, z0], [x1, H, z1]); // 右
    quad([x0, H, z1], [x1, H, z1], [x1, H, z0], [x0, H, z0]); // 屋根
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.computeVertexNormals();
    const mesh = new THREE.Mesh(geo, this.alcoveMat);
    const theta = runTheta(run);
    const u = run.axis === 'x' ? [1, 0] : [0, 1];
    const sign = Math.sign(u[0] * Math.cos(theta) - u[1] * Math.sin(theta)) || 1;
    const mid = (run.from + run.to) / 2;
    const [px, pz] = run.axis === 'x' ? [mid, run.line] : [run.line, mid];
    mesh.position.set(px, 0, pz);
    mesh.rotation.y = theta;
    mesh.position.x += Math.cos(theta) * (h.along - mid) * sign;
    mesh.position.z += -Math.sin(theta) * (h.along - mid) * sign;
    mesh.castShadow = mesh.receiveShadow = true;
    return mesh;
  }

  /** 建物の周りの土（角丸の矩形） */
  _dirtMesh(b) {
    const m = DIRT_MARGIN;
    const x0 = b.x0 - m, x1 = b.x1 + m, z0 = b.z0 - m, z1 = b.z1 + m;
    const r = m * 0.9;
    const s = new THREE.Shape();
    s.moveTo(x0 + r, z0);
    s.lineTo(x1 - r, z0);
    s.absarc(x1 - r, z0 + r, r, -Math.PI / 2, 0);
    s.lineTo(x1, z1 - r);
    s.absarc(x1 - r, z1 - r, r, 0, Math.PI / 2);
    s.lineTo(x0 + r, z1);
    s.absarc(x0 + r, z1 - r, r, Math.PI / 2, Math.PI);
    s.lineTo(x0, z0 + r);
    s.absarc(x0 + r, z0 + r, r, Math.PI, Math.PI * 1.5);
    const geo = new THREE.ShapeGeometry(s, 8);
    geo.rotateX(Math.PI / 2); // Shape の XY → XZ
    const mesh = new THREE.Mesh(geo, this.dirtMat);
    mesh.position.y = -0.015;
    mesh.renderOrder = -9;
    mesh.receiveShadow = true;
    return mesh;
  }
}
