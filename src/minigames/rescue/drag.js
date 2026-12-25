const KEYS = { KeyA: 'l', ArrowLeft: 'l', KeyD: 'r', ArrowRight: 'r' };

/** 操作：画面のどこでも、なぞった幅だけ船が左右に動く。キーボードは ← → か A D */
export function createDrag(zone, unitsPerPx) {
  const held = {};
  let id = null;
  let last = 0;
  let sum = 0;
  zone.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    if (id !== null) return;
    id = e.pointerId;
    last = e.clientX;
    try { zone.setPointerCapture(id); } catch { /* 非アクティブなポインタ */ }
  });
  zone.addEventListener('pointermove', (e) => {
    if (e.pointerId !== id) return;
    sum += (e.clientX - last) * unitsPerPx();
    last = e.clientX;
  });
  for (const ev of ['pointerup', 'pointercancel']) zone.addEventListener(ev, (e) => { if (e.pointerId === id) id = null; });
  window.addEventListener('keydown', (e) => { if (KEYS[e.code]) { held[KEYS[e.code]] = 1; e.preventDefault(); } });
  window.addEventListener('keyup', (e) => { if (KEYS[e.code]) held[KEYS[e.code]] = 0; });
  return {
    read() { const dx = sum; sum = 0; return { dx, key: (held.r ?? 0) - (held.l ?? 0) }; },
    reset() { id = null; sum = 0; for (const k in held) held[k] = 0; },
  };
}
