/** 移動の操作：画面のどこでも、触れた所を中心にしたスティック。キーボードは WASD と矢印 */
const R = 54;
const KEYS = { KeyW: 'u', ArrowUp: 'u', KeyS: 'd', ArrowDown: 'd', KeyA: 'l', ArrowLeft: 'l', KeyD: 'r', ArrowRight: 'r' };

export function createStick(zone, base) {
  const knob = base.firstElementChild;
  const held = {};
  let id = null;
  let cx = 0;
  let cy = 0;
  let sx = 0;
  let sy = 0;
  const move = (e) => {
    let dx = e.clientX - cx;
    let dy = e.clientY - cy;
    const d = Math.hypot(dx, dy);
    if (d > R) {
      // 指が離れたら、中心がついていく（大きくなぞっても、折り返しがすぐ効く）
      cx += dx * (1 - R / d);
      cy += dy * (1 - R / d);
      dx *= R / d;
      dy *= R / d;
      base.style.left = `${cx}px`;
      base.style.top = `${cy}px`;
    }
    knob.style.transform = `translate(${dx}px, ${dy}px)`;
    const m = Math.hypot(dx, dy) / R;
    const k = m < 0.14 ? 0 : Math.min(1, m * 1.25) / (m || 1);
    sx = (dx / R) * k;
    sy = (dy / R) * k;
  };
  const release = () => {
    id = null;
    sx = sy = 0;
    base.classList.remove('on');
  };
  zone.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    if (id !== null) return;
    id = e.pointerId;
    try { zone.setPointerCapture(id); } catch { /* 非アクティブなポインタ */ }
    cx = e.clientX;
    cy = e.clientY;
    base.style.left = `${cx}px`;
    base.style.top = `${cy}px`;
    base.classList.add('on');
    move(e);
  });
  zone.addEventListener('pointermove', (e) => { if (e.pointerId === id) move(e); });
  for (const ev of ['pointerup', 'pointercancel']) zone.addEventListener(ev, (e) => { if (e.pointerId === id) release(); });
  window.addEventListener('keydown', (e) => { if (KEYS[e.code]) { held[KEYS[e.code]] = 1; e.preventDefault(); } });
  window.addEventListener('keyup', (e) => { if (KEYS[e.code]) held[KEYS[e.code]] = 0; });
  return {
    read: () => ({ x: Math.max(-1, Math.min(1, sx + (held.r ?? 0) - (held.l ?? 0))), z: Math.max(-1, Math.min(1, sy + (held.d ?? 0) - (held.u ?? 0))) }),
    reset() { release(); for (const k in held) held[k] = 0; },
  };
}
