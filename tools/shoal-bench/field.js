// 保護区のフィールドで群れと狩りを見る（開発サーバーのプレビュー。ログインなしの dev-offline でよい。保存データは変えない）
//   await import('/tools/shoal-bench/field.js');
//   await shoalField('offshore', { maiwashi: 2600, katsuo: 5, kuromaguro: 3 });  … 群れを追うカメラで開き、狩りをすぐ始めさせる
//   await shoalSheet(1.5);  … every 秒おきに 25 枚撮って並べ、画面に重ねる（45秒を超えるときは待たずに呼び、あとで見る）
// 画面が裏で rAF が来なくても進むよう、自前のタイマーで回す
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const [W, H, COLS, N] = [400, 300, 5, 25];
const sheet = document.createElement('canvas');
Object.assign(sheet, { width: W * COLS, height: H * (N / COLS) });
const shot = { on: false, k: 0, every: 1.5, t: 0 };
let timer = 0;

window.shoalField = async (id, creatures, { dist = 7, hunt = true } = {}) => {
  while (!window.__field) await wait(300);
  const F = window.__field;
  clearInterval(timer);
  Object.assign(F.reserve, { isOpen: () => true, creaturesOf: () => creatures, count: () => 0 });
  F.open(id);
  F.renderer.setAnimationLoop(null);
  F.renderer.setPixelRatio(1);
  F.renderer.setSize(800, 600, false);
  F.dive.setAspect(4 / 3);
  const ctx = F.tank.getObjectByName('life').userData.ctx;
  const cam = { x: 0, y: F.f.depth / 2, z: 0 };
  F.dive.update = function () {
    const s = ctx.schools()[0];
    if (s) for (const [k, v] of [['x', s.rx], ['y', s.ry], ['z', s.rz]]) cam[k] += (v - cam[k]) * 0.06;
    Object.assign(this.pos, { x: cam.x, y: Math.min(F.f.depth - 1, cam.y + dist * 0.35), z: cam.z + dist });
    Object.assign(this.vel, { x: 0, y: 0, z: 0 });
    F.camera.position.set(this.pos.x, this.pos.y, this.pos.z);
    F.camera.lookAt(cam.x, cam.y, cam.z);
  };
  const nabura = F.nabura.update.bind(F.nabura);
  F.nabura.update = (dt, t, at, h) => nabura(dt, t, null, h); // カメラを捕食者にしない
  timer = setInterval(() => {
    if (!F.isOpen) return clearInterval(timer);
    F._frame();
    const now = performance.now();
    if (!shot.on || shot.k >= N || now - shot.t < shot.every * 1000) return;
    shot.t = now;
    const g = sheet.getContext('2d');
    const [x, y] = [(shot.k % COLS) * W, Math.floor(shot.k / COLS) * H];
    g.drawImage(F.renderer.domElement, x, y, W, H);
    const s = ctx.schools()[0];
    Object.assign(g, { fillStyle: '#fff', font: '22px sans-serif' });
    g.fillText(`${(shot.k * shot.every).toFixed(1)} 秒 群れ${s?.parts?.length || 1} 襲${ctx.agents.filter((a) => a.hunt && a.hunt.ph !== 'home').length}`, x + 6, y + 24);
    shot.k++;
  }, 33);
  await wait(2000);
  if (hunt) for (const a of ctx.agents) if (a.beh.hunt > 0) (a.firstHunt = true), (a.huntT = 1);
  return ctx;
};
window.shoalSheet = async (every = 1.5) => {
  Object.assign(shot, { on: true, k: 0, t: 0, every });
  sheet.remove();
  while (shot.k < N) await wait(200);
  sheet.style.cssText = 'position:fixed;left:0;top:0;z-index:99999;width:100vw;height:auto';
  sheet.onclick = () => sheet.remove();
  document.documentElement.append(sheet);
};
