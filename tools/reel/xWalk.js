/**
 * X の「館内を歩く紹介」動画を撮る（4:5・1080×1350・30コマ/秒）。docs/sns/x.md の「撮影用の館」を xHall.js で組んでから使う。
 * ゲームの描画そのもの（歩く視点・目の高さ 1.5m）を開発用の手動送り（__app.setManual / __app.frame）で1コマずつ進め、
 * 字幕を焼き込んで受け取りサーバーへ JPEG で送る。ffmpeg で MP4 にまとめる（動画は git に入れない）。
 * 使い方（dev-reel・表示の大きさを 432×540 にしたページのコンソール）:
 *   const R = await import('/tools/reel/xWalk.js'); R.start(window.__app, 'http://127.0.0.1:5296/'); // 進みは R.progress()
 */
export const W = 1080;
export const H = 1350;
export const FPS = 30;
const FONT = '"Yu Gothic", "YuGothic", "Meiryo", sans-serif';
const P = Math.PI;
const DARK_SKY = '#050b16';
/**
 * 色の仕上げ（動画の編集）。ゲームの描画は館全体の明かりで水槽の中が白っぽく写るので、暗め・濃いめに寄せて水槽の光を引き立てる。
 * そのうえで区間ごとの色（tint）を soft-light で薄く重ね、四隅を少し落とす
 */
const GRADE = 'brightness(0.92) contrast(1.36) saturate(1.8)';
const TINT = { sea: ['#1438ff', 0.16], jungle: ['#ff9a2e', 0.1], stream: ['#35ffb0', 0.07] };

const clamp01 = (x) => Math.min(1, Math.max(0, x));
const ease = (k) => k * k * (3 - 2 * k);
const lerp = (a, b, k) => a + (b - a) * k;

/**
 * 道順：区間ごとに、始めと終わりの立ち位置・向き（yaw 0 = -Z）・見上げ（pitch）。途中の見上げは peak で山にする。
 * 撮影のルール（docs/sns/x.md）：歩く速さは全区間で同じ（SPEED m/秒）にし、緩急をつけない。区間の長さは距離 ÷ SPEED で決まる
 */
const SPEED = 0.8;
const SEGS = [
  { from: [0.3, 31.0, -0.15, 0.14], to: [0.3, 26.2, 0.35, 0.06], cap: 'ゲームで建てた水族館を\n歩いてみる' },
  { from: [21.0, 10.8, -1.02, 0.12], to: [17.4, 9.0, -1.05, 0.1], cap: '幅40mの大水槽' },
  { from: [-12.0, 1.9, 0.62, 0.1], to: [-5.6, 1.9, 0.5, 0.1], cap: '' },
  { from: [-22.4, -12.65, -P / 2, 0.05], to: [-30.4, -12.65, -P / 2, 0.12], peak: 0.5, cap: 'トンネル水槽をくぐる' },
  { from: [-34.4, -15.3, 0.05, -0.04], to: [-28.8, -15.3, -0.05, -0.04], cap: 'アマゾンの大型魚', tint: 'jungle' },
  { from: [-28.8, -7.7, P - 0.1, -0.5], to: [-34.4, -7.7, P + 0.05, -0.5], cap: '流れのある渓流', end: 3.5, tint: 'stream' },
];
export const ROUTE = SEGS.map((r) => ({ ...r, t: +(Math.hypot(r.to[0] - r.from[0], r.to[1] - r.from[1]) / SPEED).toFixed(2) }));
export const DURATION = ROUTE.reduce((s, r) => s + r.t, 0);

/** 時刻 t の区間と区間内の割合 */
function segAt(t) {
  let t0 = 0;
  for (let i = 0; i < ROUTE.length; i++) {
    const r = ROUTE[i];
    if (t < t0 + r.t || i === ROUTE.length - 1) return { i, r, t0, u: clamp01((t - t0) / r.t) };
    t0 += r.t;
  }
}

/** 時刻 t のカメラ（位置・向き・見上げとも一定の速さで動かす。トンネルの見上げだけ山にする） */
export function camAt(t) {
  const { r, u } = segAt(t);
  const [x0, z0, y0, p0] = r.from;
  const [x1, z1, y1, p1] = r.to;
  let pitch = lerp(p0, p1, u);
  if (r.peak != null) pitch += (r.peak - Math.max(p0, p1)) * Math.sin(P * u) ** 2;
  return { x: lerp(x0, x1, u), z: lerp(z0, z1, u), yaw: lerp(y0, y1, u), pitch };
}

function makeOverlay() {
  const out = document.createElement('canvas');
  out.width = W;
  out.height = H;
  const ctx = out.getContext('2d');
  function draw(src, t) {
    ctx.globalAlpha = 1;
    const { i, r, t0 } = segAt(t);
    ctx.filter = GRADE;
    ctx.drawImage(src, 0, 0, W, H);
    ctx.filter = 'none';
    const [tint, ta0] = TINT[r.tint ?? 'sea'];
    ctx.globalCompositeOperation = 'soft-light';
    ctx.globalAlpha = ta0;
    ctx.fillStyle = tint;
    ctx.fillRect(0, 0, W, H);
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1;
    const vg = ctx.createRadialGradient(W / 2, H * 0.55, H * 0.36, W / 2, H * 0.55, H * 0.86);
    vg.addColorStop(0, 'rgba(2,6,20,0)');
    vg.addColorStop(1, 'rgba(2,6,20,0.42)');
    ctx.fillStyle = vg;
    ctx.fillRect(0, 0, W, H);
    const lt = t - t0;
    // 字幕の後ろを少し暗くする
    const band = ctx.createLinearGradient(0, 0, 0, 380);
    band.addColorStop(0, 'rgba(3,12,34,0.75)');
    band.addColorStop(0.6, 'rgba(3,12,34,0.45)');
    band.addColorStop(1, 'rgba(3,12,34,0)');
    ctx.fillStyle = band;
    ctx.fillRect(0, 0, W, 380);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#fff';
    const capEnd = r.end ? r.t - r.end : r.t - 0.35;
    const ca = Math.min(ease(clamp01((lt - 0.25) / 0.3)), 1 - ease(clamp01((lt - capEnd + 0.3) / 0.3)));
    if (ca > 0 && r.cap) {
      ctx.globalAlpha = ca;
      ctx.font = `700 64px ${FONT}`;
      r.cap.split('\n').forEach((line, n, all) => ctx.fillText(line, W / 2, 170 + (n - (all.length - 1) / 2) * 84));
    }
    if (r.end) {
      const ta = ease(clamp01((lt - (r.t - r.end) - 0.1) / 0.4));
      if (ta > 0) {
        ctx.globalAlpha = ta;
        ctx.font = `700 60px ${FONT}`;
        ctx.fillText('水族館をつくるゲーム', W / 2, 130);
        ctx.fillStyle = '#bfe1ff';
        ctx.font = `800 92px ${FONT}`;
        ctx.fillText('アクスタ', W / 2, 235);
      }
    }
    // 区間のつなぎ目は短く暗転する。最初と最後も暗転
    const fade = Math.max(1 - ease(clamp01(lt / 0.3)), i < ROUTE.length - 1 ? ease(clamp01((lt - r.t + 0.3) / 0.3)) : ease(clamp01((t - DURATION + 0.5) / 0.5)));
    if (fade > 0) {
      ctx.globalAlpha = fade;
      ctx.fillStyle = '#020611';
      ctx.fillRect(0, 0, W, H);
    }
    ctx.globalAlpha = 1;
  }
  return { out, draw };
}

let state = { done: 0, total: 0, running: false, error: null };
export const progress = () => ({ ...state });

/** 1コマ分を進めて描く（t は動画の秒） */
function step(app, t) {
  const crowd = app.life?.crowd;
  if (crowd && !crowd.__hidden) {
    crowd.setVisible = () => (crowd.group.visible = false); // 撮影では来館者を出さない
    crowd.__hidden = true;
  }
  // 大水槽ホールは吹き抜けで、歩く視点では上の階を描かないので空が見える。撮影では暗い天井の色にする
  const s = app.sceneMgr.scene;
  s.background?.set?.(DARK_SKY);
  s.fog?.color.set(DARK_SKY);
  const w = app.visitWalk.walk;
  const c = camAt(t);
  w.pos = { x: c.x, z: c.z };
  w.yaw = c.yaw;
  w.pitch = c.pitch;
  app.frame(1 / FPS, 200 + t);
}

/** 静止画を1枚（確認用） */
export async function still(app, recv, t, name) {
  const o = makeOverlay();
  app.setManual(true);
  for (let k = 20; k >= 0; k--) step(app, Math.max(0, t - k / FPS));
  o.draw(app.sceneMgr.renderer.domElement, t);
  return (await fetch(`${recv}?name=${name}`, { method: 'POST', body: o.out.toDataURL('image/jpeg', 0.85) })).text();
}

/** 全コマを送る（バックグラウンドで進む。progress() で確かめる） */
export function start(app, recv, prefix = 'xf', from = 0, to = Math.round(DURATION * FPS)) {
  const o = makeOverlay();
  const r = app.sceneMgr.renderer;
  r.setPixelRatio(W / window.innerWidth);
  app.sceneMgr.resize();
  app.setManual(true);
  state = { done: from, total: to, running: true, error: null };
  (async () => {
    try {
      for (let k = 30; k > 0; k--) step(app, Math.max(0, from / FPS - k / FPS)); // 生き物が動き出すまで
      for (let i = from; i < to; i++) {
        step(app, i / FPS);
        o.draw(r.domElement, i / FPS);
        await fetch(`${recv}?name=${prefix}${String(i).padStart(4, '0')}`, { method: 'POST', body: o.out.toDataURL('image/jpeg', 0.92) });
        state.done = i + 1;
      }
    } catch (e) {
      state.error = String(e);
    }
    state.running = false;
  })();
  return progress();
}
