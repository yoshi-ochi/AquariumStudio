import * as THREE from 'three';

// ROV モデル。前方 = +Z。吸引ノズル(左前)とマニピュレータ(右前)を持つ。
export const ARM_REST = 0.55;
export const AIM_DOWN = 0.3; // 吸引・アームの照準の俯角 (rad)

export function createROV() {
  const group = new THREE.Group();

  const yellow = new THREE.MeshStandardMaterial({ color: 0xf2b705, roughness: 0.55 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x23272d, roughness: 0.7, metalness: 0.4 });
  const steel = new THREE.MeshStandardMaterial({ color: 0x8d949e, roughness: 0.4, metalness: 0.7 });
  const glass = new THREE.MeshStandardMaterial({ color: 0x0a1118, roughness: 0.1, metalness: 0.6 });
  const lampMat = new THREE.MeshBasicMaterial({ color: 0xfff6d8 });

  const add = (geo, mat, x, y, z, parent = group) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    parent.add(m);
    return m;
  };

  // 浮力材・フレーム
  add(new THREE.BoxGeometry(1.5, 0.36, 2.0), yellow, 0, 0.5, 0);
  const post = new THREE.BoxGeometry(0.08, 0.8, 0.08);
  const skid = new THREE.BoxGeometry(0.1, 0.08, 2.0);
  const bar = new THREE.BoxGeometry(1.36, 0.08, 0.08);
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) add(post, dark, sx * 0.68, -0.05, sz * 0.9);
    add(skid, dark, sx * 0.68, -0.45, 0);
  }
  add(bar, dark, 0, -0.45, 0.9);
  add(bar, dark, 0, -0.45, -0.9);

  // 耐圧容器・カメラ・ライト
  add(new THREE.CylinderGeometry(0.26, 0.26, 1.3, 12).rotateX(Math.PI / 2), steel, 0, -0.02, -0.1);
  add(new THREE.SphereGeometry(0.22, 16, 12), glass, 0, 0.02, 0.68);
  const lampGeo = new THREE.CylinderGeometry(0.11, 0.13, 0.12, 12).rotateX(Math.PI / 2);
  add(lampGeo, lampMat, -0.48, 0.2, 0.98);
  add(lampGeo, lampMat, 0.48, 0.2, 0.98);

  // スラスター
  const props = [];
  const ductH = new THREE.CylinderGeometry(0.17, 0.17, 0.4, 12, 1, true).rotateX(Math.PI / 2);
  const ductV = new THREE.CylinderGeometry(0.17, 0.17, 0.22, 12, 1, true);
  const blade = new THREE.BoxGeometry(0.3, 0.04, 0.03);
  const ductMat = dark.clone();
  ductMat.side = THREE.DoubleSide; // 筒の内側も見えるため
  for (const sx of [-1, 1]) {
    const h = add(ductH, ductMat, sx * 0.42, -0.08, -1.0);
    const ph = add(blade, steel, 0, 0, 0, h);
    props.push({ mesh: ph, axis: 'z', kind: 'h', side: sx });
    const v = add(ductV, ductMat, sx * 0.88, 0.1, 0);
    const pv = add(blade, steel, 0, 0, 0, v);
    pv.rotation.x = Math.PI / 2;
    props.push({ mesh: pv, axis: 'y', kind: 'v', side: sx });
  }

  // テザーケーブル（上後方へ伸びて闇に消える）
  const tether = add(new THREE.CylinderGeometry(0.025, 0.025, 70, 5).translate(0, 35, 0),
    new THREE.MeshBasicMaterial({ color: 0xc79a10 }), 0, 0.68, -0.7);
  tether.rotation.x = -0.45;

  // --- 吸引ノズル ---
  add(new THREE.CylinderGeometry(0.2, 0.2, 0.6, 12).rotateX(Math.PI / 2), steel, -0.42, -0.2, 0.15);
  add(new THREE.CylinderGeometry(0.085, 0.085, 1.0, 10).rotateX(Math.PI / 2), dark, -0.42, -0.3, 0.95);
  const funnelMat = steel.clone();
  funnelMat.side = THREE.DoubleSide;
  add(new THREE.CylinderGeometry(0.2, 0.085, 0.26, 14, 1, true).rotateX(Math.PI / 2), funnelMat, -0.42, -0.3, 1.56);
  const nozzle = new THREE.Object3D();
  nozzle.position.set(-0.42, -0.3, 1.7);
  nozzle.rotation.x = AIM_DOWN; // 海底の個体を狙いやすいよう吸引方向を少し下へ
  group.add(nozzle);

  // 吸引エフェクト（加算合成・depthWrite 無効）
  const CONE_LEN = 6.5, CONE_R = 2.4;
  const coneGeo = new THREE.ConeGeometry(CONE_R, CONE_LEN, 20, 1, true).translate(0, -CONE_LEN / 2, 0).rotateX(-Math.PI / 2);
  const cone = new THREE.Mesh(coneGeo, new THREE.MeshBasicMaterial({
    color: 0x66ccff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending,
    depthWrite: false, side: THREE.DoubleSide,
  }));
  cone.visible = false;
  nozzle.add(cone);

  const FX_N = 70;
  const fxSeed = [];
  const fxPos = new Float32Array(FX_N * 3);
  for (let i = 0; i < FX_N; i++) fxSeed.push({ t: Math.random(), a: Math.random() * 6.28, r: Math.sqrt(Math.random()) });
  const fxGeo = new THREE.BufferGeometry();
  fxGeo.setAttribute('position', new THREE.BufferAttribute(fxPos, 3).setUsage(THREE.DynamicDrawUsage));
  const fx = new THREE.Points(fxGeo, new THREE.PointsMaterial({
    color: 0xbfeaff, size: 0.09, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false,
  }));
  fx.frustumCulled = false;
  fx.visible = false;
  nozzle.add(fx);

  // --- マニピュレータ ---
  add(new THREE.BoxGeometry(0.2, 0.2, 0.3), dark, 0.42, -0.3, 0.85);
  const armBase = new THREE.Object3D();
  armBase.position.set(0.42, -0.3, 0.98);
  group.add(armBase);
  const armSeg = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1, 8).rotateX(Math.PI / 2).translate(0, 0, 0.5), steel);
  armBase.add(armSeg);
  const claw = new THREE.Object3D();
  armBase.add(claw);
  add(new THREE.SphereGeometry(0.08, 8, 6), dark, 0, 0, 0, claw);
  const fingerGeo = new THREE.BoxGeometry(0.045, 0.07, 0.3).translate(0, 0, 0.15);
  const fingers = [add(fingerGeo, dark, -0.04, 0, 0, claw), add(fingerGeo, dark, 0.04, 0, 0, claw)];

  // --- ライト ---
  // 前照灯（機体）＋ 上方からの投光（斜入射で遠くの海底が暗くなりすぎるのを補う）
  const spot = new THREE.SpotLight(0xe4f3ff, 6, 60, 0.58, 0.8, 0.6);
  spot.position.set(0, 0.25, 1.0);
  const target = new THREE.Object3D();
  target.position.set(0, -1.8, 12);
  group.add(spot, target);
  spot.target = target;
  const flood = new THREE.SpotLight(0xe2efff, 24, 80, 0.72, 0.9, 0.8);
  flood.position.set(0, 7, -3);
  const floodTarget = new THREE.Object3D();
  floodTarget.position.set(0, -3, 16);
  group.add(flood, floodTarget);
  flood.target = floodTarget;
  const fill = new THREE.PointLight(0x9cc8ff, 14, 8, 2); // 追従カメラ側から機体後面を照らす
  fill.position.set(0, 1.6, -3.4);
  group.add(fill);

  // 光芒
  const beamGeo = new THREE.ConeGeometry(3.4, 15, 18, 1, true).translate(0, -7.5, 0).rotateX(-Math.PI / 2);
  const beamMat = new THREE.MeshBasicMaterial({
    color: 0x9fd0ff, transparent: true, opacity: 0.03, blending: THREE.AdditiveBlending, depthWrite: false,
  });
  for (const sx of [-1, 1]) {
    const b = add(beamGeo, beamMat, sx * 0.48, 0.2, 1.05);
    b.rotation.x = 0.2;
  }

  let fxLevel = 0;
  let spinH = 0, spinV = 0, clawOpen = 1;
  const state = { armLen: ARM_REST, clawClosed: false };

  function setArmLength(len) {
    state.armLen = len;
    armSeg.scale.z = len;
    claw.position.z = len;
  }
  setArmLength(ARM_REST);

  // 機体の半透明化（追従カメラで前方の獲物が機体に隠れるとき用）
  const hullMats = [yellow, dark, steel, glass, ductMat, funnelMat];
  for (const m of hullMats) m.transparent = true;
  let ghost = 1;

  return {
    group, nozzle, armBase, claw, state, setArmLength,
    SUCK_RANGE: CONE_LEN + 0.5,
    setGhost(target, dt) {
      const g = ghost + (target - ghost) * Math.min(1, dt * 8);
      if (Math.abs(g - ghost) < 1e-4) return;
      ghost = g;
      for (const m of hullMats) { m.opacity = g; m.depthWrite = g > 0.98; }
    },
    // ctl: {f, v, turn} = 前後/上下/旋回の入力 (-1..1)
    update(dt, t, ctl, sucking) {
      spinH += (6 + Math.abs(ctl.f) * 40 + Math.abs(ctl.turn) * 20) * dt;
      spinV += (4 + Math.abs(ctl.v) * 40) * dt;
      for (const p of props) p.mesh.rotation[p.axis] = (p.kind === 'h' ? spinH : spinV) * p.side;

      clawOpen += ((state.clawClosed ? 0.08 : 1) - clawOpen) * Math.min(1, dt * 18);
      fingers[0].rotation.y = -0.45 * clawOpen;
      fingers[1].rotation.y = 0.45 * clawOpen;

      fxLevel += ((sucking ? 1 : 0) - fxLevel) * Math.min(1, dt * 10);
      const on = fxLevel > 0.02;
      cone.visible = fx.visible = on;
      if (on) {
        cone.material.opacity = (0.05 + 0.02 * Math.sin(t * 30)) * fxLevel;
        fx.material.opacity = 0.9 * fxLevel;
        for (let i = 0; i < FX_N; i++) {
          const s = fxSeed[i];
          s.t -= dt * (0.7 + (1 - s.t) * 2.6);
          if (s.t <= 0.02) { s.t = 1; s.a = Math.random() * 6.28; s.r = Math.sqrt(Math.random()); }
          const rad = s.t * CONE_R * s.r, a = s.a + (1 - s.t) * 3;
          fxPos[i * 3] = Math.cos(a) * rad;
          fxPos[i * 3 + 1] = Math.sin(a) * rad;
          fxPos[i * 3 + 2] = s.t * CONE_LEN;
        }
        fxGeo.attributes.position.needsUpdate = true;
      }
    },
  };
}
