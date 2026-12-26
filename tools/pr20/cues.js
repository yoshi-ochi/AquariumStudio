/** 撮影中に、音の要る出来事（着水・貝を石に打つ）の時刻を書き留める（開発用）。音は sound.mjs が合成する */
import * as THREE from 'three';

const _p = new THREE.Vector3();
const _q = new THREE.Vector3();

/** sets の生き物を見張る。tick(舞台, カメラ, 動画の秒) を1コマごとに呼び、list に { t, type, g: 大きさ, pan } をためる */
export function watchCues(sets) {
  const list = [];
  let now = null; // いま映しているコマ（用意の間の出来事は数えない）
  const push = (type, p, size) => {
    if (!now) return;
    const d = _p.copy(p).distanceTo(now.cam.position);
    const x = _q.copy(p).project(now.cam).x;
    list.push({ t: +now.t.toFixed(3), type, g: +Math.min(1, size / Math.max(1, d)).toFixed(3), pan: +Math.max(-0.7, Math.min(0.7, x * 0.6)).toFixed(2) });
  };
  for (const s of Object.values(sets)) {
    if (!s.tank) continue;
    const was = s.tank.userData.onSplash;
    s.tank.userData.onSplash = (x, z, L) => {
      was?.(x, z, L);
      push('splash', new THREE.Vector3(x, s.tank.userData.interior.waterTop ?? 0, z), L * 2);
    };
  }
  const paw = new WeakMap();
  return {
    list,
    tick(s, cam, t) {
      now = { cam, t };
      for (const f of s.tank?.children.find((c) => c.name === 'life')?.children ?? []) {
        const m = f.userData.motion;
        if (!m?.snack) continue;
        const b = m.pose.b;
        const up = paw.get(f) ?? 0;
        if (b < 0.1 && up > 0.4) push('tap', f.getWorldPosition(new THREE.Vector3()), 1.6);
        paw.set(f, b < 0.1 ? 0 : Math.max(up, b));
      }
    },
    pause: () => (now = null),
  };
}
