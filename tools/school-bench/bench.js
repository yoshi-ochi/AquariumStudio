// 群れのインスタンス描画の測定（開発サーバーのプレビューで実行）。使い方は docs/areas/dev.md の「群れのインスタンス描画」
//   await import('/tools/school-bench/bench.js'); await schoolBench(3000)  … URL は ?school=inst など。今までの描き方は ?lifeMax=10000
// 画面が裏で rAF が来なくても測れるように、__app.frame() を手で回して描き終わるまでの時間を測る。
// gl.finish() はこの環境（Windows の Chrome・ANGLE）では GPU を待たずに戻るので、1ピクセル読み出して（readPixels）待つ
window.schoolBench = async function schoolBench(N, frames = 40) {
  while (!window.__app?.manager) await new Promise((r) => setTimeout(r, 200));
  const a = window.__app;
  const { registerCustom } = await import('/src/tanks/customTanks.js');
  const def = registerCustom({ shape: 'box', w: 800, h: 300, d: 500 });
  const tb = performance.now();
  const t = a.manager.add(def.id, { x: 0, z: 8, creatures: { maiwashi: N } });
  const buildMs = performance.now() - tb;
  a.openTank(t);
  const r = a.sceneMgr.renderer;
  const gl = r.getContext();
  const px = new Uint8Array(4);
  a.setManual(true);
  const pause = () => new Promise((res) => { const ch = new MessageChannel(); ch.port1.onmessage = () => res(); ch.port2.postMessage(0); });
  const wait = async (ms) => { const end = performance.now() + ms; while (performance.now() < end) await pause(); };
  let T = 100;
  for (let i = 0; i < 60; i++) { a.frame(1 / 60, (T += 1 / 60)); await pause(); }
  await wait(300);
  r.info.autoReset = false;
  const ms = [];
  const cpu = [];
  let calls = 0, tris = 0;
  for (let i = 0; i < frames; i++) {
    r.info.reset();
    const t0 = performance.now();
    a.frame(1 / 60, (T += 1 / 60));
    const t1 = performance.now();
    gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
    ms.push(performance.now() - t0);
    cpu.push(t1 - t0);
    calls = r.info.render.calls;
    tris = r.info.render.triangles;
    await wait(16);
  }
  r.info.autoReset = true;
  a.setManual(false);
  const med = (x) => +x.sort((p, q) => p - q)[x.length >> 1].toFixed(1);
  const p90 = (x) => +x.sort((p, q) => p - q)[Math.floor(x.length * 0.9)].toFixed(1);
  const life = t.children.find((c) => c.name === 'life');
  const meshes = life?.children.length ?? 0;
  const school = window.__school?.stats();
  // 測り終えたら水槽を片付ける（続けて別の数を測れる）
  window.__school?.drop(t);
  a.manager.remove(t);
  a.goHome?.();
  return { N, mode: new URLSearchParams(location.search).get('school') ?? 'off', view: `${innerWidth}x${innerHeight}@${a.QUALITY.pixelRatio}`, buildMs: +buildMs.toFixed(0), median: med(ms), p90: p90(ms), cpuMedian: med(cpu), calls, tris, meshes, school };
};
