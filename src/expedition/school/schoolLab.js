import { SCHOOL } from './schoolOption.js';
import { schoolStats } from './schoolLife.js';

/**
 * 群れのインスタンス描画（試作）を実機（TestFlight・iPhone の Safari）で試すための隠しメニューと、測定の表示。
 * メニュー → 「画質」の文字を3秒以内に5回たたくと、画質の下に試作の行が出る（試作を入にしている間はいつも出る）。
 * 値は端末に保存し、「読み込み直す」で反映する（aq.school・aq.schoolN・aq.schoolHud）
 */
const KEYS = { mode: 'aq.school', n: 'aq.schoolN', hud: 'aq.schoolHud' };
const MODES = [['off', '今まで'], ['inst', 'Worker'], ['main', 'メイン']];
const COUNTS = [['', 'そのまま'], ['1000', '1000'], ['3000', '3000'], ['10000', '1万']];
const HUDS = [['1', '表示'], ['', '隠す']];

const read = (k) => {
  try {
    return localStorage.getItem(k) ?? '';
  } catch {
    return '';
  }
};
const write = (k, v) => {
  try {
    if (v) localStorage.setItem(k, v);
    else localStorage.removeItem(k);
  } catch {
    /* 保存できない環境 */
  }
};

/** 選択肢の行（menu-row・menu-seg の見た目をそのまま使う） */
function row(label, key, options, now) {
  const el = document.createElement('div');
  el.className = 'menu-row';
  const span = document.createElement('span');
  span.textContent = label;
  const seg = document.createElement('div');
  seg.className = 'menu-seg';
  for (const [v, text] of options) {
    const b = document.createElement('button');
    b.textContent = text;
    b.setAttribute('aria-pressed', String(v === now));
    b.addEventListener('click', () => {
      write(key, v);
      for (const o of seg.children) o.setAttribute('aria-pressed', String(o === b));
    });
    seg.append(b);
  }
  el.append(span, seg);
  return el;
}

/** qualityRow：メニューの「画質」の行。renderer：描画命令の数を数える */
export function setupSchoolLab(qualityRow, renderer) {
  if (!qualityRow) return;
  let shown = false;
  const show = () => {
    if (shown) return;
    shown = true;
    const reload = document.createElement('div');
    reload.className = 'menu-row';
    const span = document.createElement('span');
    span.textContent = '群れの試作';
    const btn = document.createElement('button');
    btn.textContent = '読み込み直す';
    btn.addEventListener('click', () => location.reload());
    reload.append(span, btn);
    qualityRow.after(row('群れの描き方', KEYS.mode, MODES, SCHOOL.mode), row('群れの数', KEYS.n, COUNTS, read(KEYS.n)), row('測定', KEYS.hud, HUDS, read(KEYS.hud)), reload);
  };
  if (SCHOOL.mode !== 'off' || read(KEYS.n) || read(KEYS.hud)) show();
  const taps = [];
  qualityRow.firstElementChild?.addEventListener('click', () => {
    const now = performance.now();
    taps.push(now);
    while (taps.length && now - taps[0] > 3000) taps.shift();
    if (taps.length >= 5) show();
  });
  if (SCHOOL.hud) startHud(renderer);
}

/** 画面の左上に、コマ数・1コマの時間・描画命令の数・三角形の数・群れの計算時間を1秒ごとに出す */
function startHud(renderer) {
  const box = document.createElement('div');
  box.style.cssText = 'position:fixed;left:4px;top:40px;z-index:9999;padding:4px 6px;border-radius:6px;background:rgba(0,0,0,.6);color:#fff;font:11px/1.4 monospace;white-space:pre;pointer-events:none';
  document.body.append(box);
  renderer.info.autoReset = false; // 1コマに何回描いても足し上げ、1秒ごとに戻す
  let frames = 0;
  let t0 = performance.now();
  let last = t0;
  let worst = 0;
  const loop = (now) => {
    frames++;
    worst = Math.max(worst, now - last);
    last = now;
    if (now - t0 >= 1000) {
      const { calls, triangles } = renderer.info.render;
      const s = schoolStats();
      box.textContent = `${(frames * 1000) / (now - t0) | 0} fps  ${((now - t0) / frames).toFixed(1)} ms (max ${worst.toFixed(0)})\ndraws ${(calls / frames) | 0}  tris ${((triangles / frames / 1000) | 0)}k\n${s.mode} ${s.fish} fish  sim ${s.simMs} ms`;
      renderer.info.reset();
      frames = 0;
      worst = 0;
      t0 = now;
    }
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
}
