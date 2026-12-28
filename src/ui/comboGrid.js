import { DRAW_GRID } from '../tanks/customTanks.js';
import { ringOf } from '../tanks/shapeRegions.js';
import { paintBuildGrid } from './buildGrid.js';

/** 水槽建造の「図形を重ねる」の格子（上から見た形）。領域を塗り、図形の輪郭を描いて、指の操作を受ける */
const CM = DRAW_GRID.w * DRAW_GRID.unit; // 格子の幅（cm）
export const GRID_SNAP = 50; // 指では細かく合わせにくいので、描くときは 50cm ごと。細かい大きさはスライダーで決める
const TAP = 6; // これより動いたらドラッグ（画面の px）

export function paintCombo(c, combo) {
  paintBuildGrid(c, []);
  const g = c.getContext('2d');
  const k = c.width / CM;
  const trace = (ring) => {
    ring.forEach(([x, z], i) => (i ? g.lineTo(x * k, z * k) : g.moveTo(x * k, z * k)));
    g.closePath();
  };
  for (const r of combo.regions) {
    if (!r.on && !r.ids.length) continue;
    g.beginPath();
    trace(r.outer);
    r.holes.forEach(trace);
    g.fillStyle = r.on ? 'rgba(63, 155, 214, .5)' : 'rgba(120, 140, 155, .14)';
    g.fill('evenodd');
  }
  for (const s of combo.shapes) {
    if (!s.w || !s.d) continue;
    const on = s === combo.active;
    g.beginPath();
    trace(ringOf(s));
    g.strokeStyle = on ? '#f08a24' : '#1f7fb8';
    g.lineWidth = on ? 4 : 2.5;
    g.stroke();
  }
  const s = combo.drawing;
  if (!s?.w) return;
  g.fillStyle = '#c0620c';
  g.font = `bold ${Math.round(c.width * 0.03)}px system-ui, sans-serif`;
  g.fillText(s.kind === 'circle' ? `Φ${s.w}cm` : `${s.w}×${s.d}cm`, Math.min(s.x * k, c.width * 0.75), Math.max(24, (s.z - s.d / 2) * k - 10));
}

export function bindComboGrid(c, gesture, { onChange, onFull }) {
  let start = null;
  const at = (e) => {
    const r = c.getBoundingClientRect();
    return [((e.clientX - r.left) / r.width) * CM, ((e.clientY - r.top) / r.height) * CM].map((v) => Math.min(CM, Math.max(0, v)));
  };
  const far = (e) => Math.hypot(e.clientX - start.x, e.clientY - start.y) >= TAP;
  c.addEventListener('pointerdown', (e) => {
    if (!e.isPrimary) return;
    start = { x: e.clientX, y: e.clientY };
    c.setPointerCapture(e.pointerId);
    gesture.down(at(e));
  });
  c.addEventListener('pointermove', (e) => {
    if (!start || !e.isPrimary) return;
    const r = gesture.move(at(e), far(e));
    if (r === 'full') onFull();
    else if (r) paintCombo(c, gesture.combo);
  });
  const end = (e) => {
    if (!start || !e.isPrimary) return;
    const tap = !far(e);
    start = null;
    if (gesture.up(at(e), !tap)) onChange();
  };
  c.addEventListener('pointerup', end);
  c.addEventListener('pointercancel', end);
  paintCombo(c, gesture.combo);
}
