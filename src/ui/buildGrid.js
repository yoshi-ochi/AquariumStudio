import { DRAW_GRID } from '../tanks/customTanks.js';
import { t } from '../i18n/i18n.js';

/**
 * 水槽建造の「自由に描く」の格子（上から見た形）。1マス10cm、50cmごとに太い目盛りと 1m ごとの数字。
 * - 何もない所を押すと角を置き、そのままドラッグで動かせる。角を押してドラッグすると、その角を動かす。
 * - 動かしている角は 50cm の交点に吸い寄せる。同じ所で 1.2 秒押したままにすると吸着が外れ、10cm ごとに自由に動く。
 *   bindBuildGrid(canvas, { pts, valid, onChange })   pts は [[x, z], …]（10cm 単位）。離したときに onChange()
 */
const SNAP = 5; // 50cm = 5マス
const HOLD_MS = 1200; // 同じ所でこれだけ押すと吸着を外す
const PICK = 1.6; // 角をつかめる距離（マス）
const MOVE = 0.35; // これより動いたら「止まっている」時間を数え直す（マス）
const MAX_PTS = 40;

export function paintBuildGrid(c, pts, { valid = true, active = -1, free = false } = {}) {
  const g = c.getContext('2d');
  const k = c.width / DRAW_GRID.w;
  g.fillStyle = '#f4f8fb';
  g.fillRect(0, 0, c.width, c.height);
  const line = (i, major, vertical) => {
    g.strokeStyle = major ? '#9db8ca' : '#dde7ee';
    g.lineWidth = major ? 1.5 : 1;
    g.beginPath();
    if (vertical) {
      g.moveTo(i * k + 0.5, 0);
      g.lineTo(i * k + 0.5, c.height);
    } else {
      g.moveTo(0, i * k + 0.5);
      g.lineTo(c.width, i * k + 0.5);
    }
    g.stroke();
  };
  for (let i = 0; i <= DRAW_GRID.w; i++) line(i, i % SNAP === 0, true);
  for (let j = 0; j <= DRAW_GRID.d; j++) line(j, j % SNAP === 0, false);
  // 1m ごとの目盛りの数字（上と左）
  g.fillStyle = '#5d7381';
  g.font = `${Math.round(k * 1.6)}px system-ui, sans-serif`;
  for (let i = 10; i < DRAW_GRID.w; i += 10) g.fillText(`${i / 10}m`, i * k + 3, k * 1.8);
  for (let j = 10; j < DRAW_GRID.d; j += 10) g.fillText(`${j / 10}m`, 3, j * k - 3);
  if (!pts.length) return;
  g.beginPath();
  pts.forEach(([x, z], i) => (i ? g.lineTo(x * k, z * k) : g.moveTo(x * k, z * k)));
  if (pts.length >= 3) {
    g.closePath();
    g.fillStyle = valid ? 'rgba(63, 155, 214, .3)' : 'rgba(226, 84, 84, .25)';
    g.fill();
  }
  g.strokeStyle = '#1f7fb8';
  g.lineWidth = 3;
  g.stroke();
  pts.forEach(([x, z], i) => {
    const on = i === active;
    g.fillStyle = on ? (free ? '#f08a24' : '#0f5f94') : '#1f7fb8';
    g.beginPath();
    g.arc(x * k, z * k, on ? 9 : 6, 0, Math.PI * 2);
    g.fill();
    if (on) {
      // 吸着中は交点の印、フリーはオレンジの輪
      g.strokeStyle = free ? '#f08a24' : '#0f5f94';
      g.lineWidth = 2;
      g.beginPath();
      g.arc(x * k, z * k, 15, 0, Math.PI * 2);
      g.stroke();
      g.fillStyle = free ? '#c0620c' : '#0f5f94';
      g.font = `bold ${Math.round(k * 1.7)}px system-ui, sans-serif`;
      g.fillText(free ? t('フリー') : `${x * 10}, ${z * 10}cm`, x * k + 14, z * k - 14);
    }
  });
}

export function bindBuildGrid(c, { pts, isValid, onChange }) {
  let drag = null; // { i, free, timer, still: { x, z } }
  const at = (e) => {
    const r = c.getBoundingClientRect();
    return { x: ((e.clientX - r.left) / r.width) * DRAW_GRID.w, z: ((e.clientY - r.top) / r.height) * DRAW_GRID.d };
  };
  const clampPt = (v, max) => Math.max(0, Math.min(max, v));
  const place = (p, free) => {
    const q = (v) => (free ? Math.round(v) : Math.round(v / SNAP) * SNAP);
    return [clampPt(q(p.x), DRAW_GRID.w), clampPt(q(p.z), DRAW_GRID.d)];
  };
  const paint = () => paintBuildGrid(c, pts, { valid: isValid(), active: drag?.i ?? -1, free: drag?.free });
  const hold = () => {
    clearTimeout(drag.timer);
    drag.timer = setTimeout(() => {
      if (!drag) return;
      drag.free = true; // 押したまま止めていたので吸着を外す
      paint();
    }, HOLD_MS);
  };
  c.addEventListener('pointerdown', (e) => {
    const p = at(e);
    let i = pts.findIndex(([x, z]) => Math.hypot(x - p.x, z - p.z) < PICK);
    if (i < 0) {
      if (pts.length >= MAX_PTS) return;
      pts.push(place(p, false));
      i = pts.length - 1;
    }
    drag = { i, free: false, timer: 0, still: p };
    c.setPointerCapture(e.pointerId);
    hold();
    paint();
  });
  c.addEventListener('pointermove', (e) => {
    if (!drag) return;
    const p = at(e);
    if (Math.hypot(p.x - drag.still.x, p.z - drag.still.z) > MOVE) {
      drag.still = p;
      if (!drag.free) hold(); // 動いている間は数え直す
    }
    pts[drag.i] = place(p, drag.free);
    paint();
  });
  const end = () => {
    if (!drag) return;
    clearTimeout(drag.timer);
    // 前の角と同じ所に重ねたら消す
    const [x, z] = pts[drag.i];
    const prev = pts[(drag.i - 1 + pts.length) % pts.length];
    if (pts.length > 1 && prev && prev[0] === x && prev[1] === z) pts.splice(drag.i, 1);
    drag = null;
    onChange();
  };
  c.addEventListener('pointerup', end);
  c.addEventListener('pointercancel', end);
  paint();
}
