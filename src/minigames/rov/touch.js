// スマホ用タッチ操作
//   画面左半分: どこでも触れた位置にスティックが出る（上下 = 前後、左右 = 旋回）
//   右下ボタン: 吸引（長押し）/ アーム（長押しで自動キャッチ）/ 上昇 / 下降
export const isTouch = window.matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window;

const STICK_R = 52;
const dz = (v) => (Math.abs(v) < 0.12 ? 0 : (v - Math.sign(v) * 0.12) / 0.88);

export function createTouchControls({ grab, pause, cam }) {
  const t = { f: 0, turn: 0, v: 0, suck: false, arm: false };
  if (!isTouch) return t;
  document.body.classList.add('touch');

  // --- フローティングスティック ---
  const zone = document.getElementById('t-zone');
  const base = document.getElementById('t-stick');
  const knob = base.firstElementChild;
  let sid = null, cx = 0, cy = 0;
  const move = (e) => {
    let dx = e.clientX - cx, dy = e.clientY - cy;
    const d = Math.hypot(dx, dy);
    if (d > STICK_R) { dx *= STICK_R / d; dy *= STICK_R / d; }
    knob.style.transform = `translate(${dx}px, ${dy}px)`;
    t.f = dz(-dy / STICK_R);
    t.turn = -dz(dx / STICK_R) * 0.85;
  };
  const release = (e) => {
    if (e.pointerId !== sid) return;
    sid = null;
    t.f = t.turn = 0;
    knob.style.transform = '';
    base.classList.remove('on');
    base.style.left = base.style.top = '';
  };
  zone.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    if (sid !== null) return;
    sid = e.pointerId;
    try { zone.setPointerCapture(sid); } catch { /* 非アクティブなポインタ */ }
    const r = zone.getBoundingClientRect();
    cx = e.clientX; cy = e.clientY;
    base.style.left = `${cx - r.left}px`;
    base.style.top = `${cy - r.top}px`;
    base.classList.add('on');
    move(e);
  });
  zone.addEventListener('pointermove', (e) => { if (e.pointerId === sid) move(e); });
  zone.addEventListener('pointerup', release);
  zone.addEventListener('pointercancel', release);

  // --- ボタン（押している間だけ有効） ---
  const hold = (id, set) => {
    const el = document.getElementById(id);
    let pid = null;
    const off = (e) => { if (e.pointerId !== pid) return; pid = null; el.classList.remove('on'); set(false); };
    el.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      if (pid !== null) return;
      pid = e.pointerId;
      try { el.setPointerCapture(pid); } catch { /* 非アクティブなポインタ */ }
      el.classList.add('on');
      set(true);
    });
    el.addEventListener('pointerup', off);
    el.addEventListener('pointercancel', off);
  };
  hold('t-suck', (on) => { t.suck = on; });
  hold('t-arm', (on) => { t.arm = on; if (on) grab(); });
  let up = false, down = false;
  const vert = () => { t.v = (up ? 1 : 0) - (down ? 1 : 0); };
  hold('t-up', (on) => { up = on; vert(); });
  hold('t-down', (on) => { down = on; vert(); });

  const tap = (id, fn) => document.getElementById(id).addEventListener('pointerdown', (e) => { e.preventDefault(); fn(); });
  tap('t-pause', pause);
  tap('t-cam', cam);

  // ポーズ等で入力が途切れたとき用
  t.reset = () => {
    t.f = t.turn = t.v = 0; t.suck = t.arm = false; up = down = false; sid = null;
    knob.style.transform = '';
    base.classList.remove('on');
    document.querySelectorAll('#touch .on').forEach((el) => el.classList.remove('on'));
  };
  return t;
}

// タッチ端末で開始時に全画面 + 横向き固定を試みる（非対応端末では何もしない）
export function enterFullscreen() {
  if (!isTouch || document.fullscreenElement) return;
  const el = document.documentElement;
  if (!el.requestFullscreen) return;
  try {
    el.requestFullscreen({ navigationUI: 'hide' })
      .then(() => screen.orientation?.lock?.('landscape'))
      .catch(() => {});
  } catch { /* 埋め込み枠などで全画面不可 */ }
}
