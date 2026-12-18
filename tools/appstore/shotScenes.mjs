/**
 * App Store のスクリーンショットの場面と見出し（tools/appstore/shots.mjs から使う）。
 * setup はページの中で実行する JS（window.__app は開発ビルドだけにある）。
 */
const S = 'const A = window.__app; const sleep = (ms) => new Promise((r) => setTimeout(r, ms));';
const reset = `${S} A.gameSheet.close(); if (A.mapPage.isOpen) A.mapPage.close(); await sleep(600);`;

/** ストアに並べる画像（並び順のまま 01〜）。英語の見出しは1行24文字まで（iPhone の幅で折り返さない） */
export const SHOTS = [
  {
    id: 'aquarium',
    title: '大水槽もイルカのスタジアムも\n自分だけの水族館をつくろう',
    titleEn: 'Build your own aquarium,\ndolphin stadium and all',
    setup: `${reset} A.goHome(); await sleep(1800);
      const c = A.cameraCtl; c.controls.minDistance = 0;
      // iPad は横に広く地面の外（黒）が映るので近づける
      if (innerWidth > 700) c.camera.position.set(-26, 42, 30); else c.camera.position.set(-38, 42, 48);
      c.controls.target.set(-2, 0, -8); c.controls.update(); return 1;`,
    wait: 3500,
  },
  {
    id: 'tank',
    title: '水槽ごとに生き物を選んで\nエサやり・掃除で育てよう',
    titleEn: 'Stock every tank\nand keep creatures happy',
    setup: `${reset} A.goHome(); await sleep(1500);
      const t = [...A.manager.objects.values()].find((o) => o.userData.uid === 1); A.openTank(t); await sleep(1500);
      if (innerWidth > 700) { const c = A.cameraCtl; c.controls.minDistance = 0; c.camera.position.lerp(c.controls.target, 0.25); c.camera.position.y += 10; c.controls.update(); }
      document.querySelectorAll('.gs-alert').forEach((e) => (e.style.display = 'none')); return 1;`,
    wait: 3500,
  },
  {
    id: 'zukan',
    title: '250種以上の生き物を集める\n生き物図鑑',
    titleEn: 'Collect 250+ species\nin your Field Guide',
    setup: `${reset} A.goHome(); await sleep(1200); A.gameSheet.openPanel('zukan'); return 1;`,
  },
  {
    id: 'map',
    title: '日本と世界の海へ\n調査隊を送り出そう',
    titleEn: 'Send expedition teams\nto seas around the world',
    setup: `${reset} A.goHome(); await sleep(1200); A.mapPage.open();
      // 地形は初回に読み込む（数秒かかる）。届くまで待ち、描き直す時間もとる
      for (let i = 0; i < 120 && !A.mapPage.map.land; i++) await sleep(500);
      if (!A.mapPage.map.land) throw new Error('地図の地形が届きません');
      await sleep(3000);
      return 1;`,
    wait: 3500,
  },
];

/** 開発ビルドの「（テスト）」と、開発中の注意書きを消す（審査用の画像に要らない。英語の画面も） */
const tidy = `
  for (const el of document.querySelectorAll('button, small, p, div')) {
    if (el.children.length) continue;
    for (const w of ['（テスト）', ' (test)']) if (el.textContent.includes(w)) el.textContent = el.textContent.replace(w, '');
    if (/^(開発中のテスト購入|This is a development test purchase)/.test(el.textContent)) el.style.display = 'none';
  }`;

/** App内課金の審査用（商品が見える画面。見出しなし） */
export const IAP_SHOTS = [
  { id: 'items', setup: `${reset} A.gameSheet.openStore(0, 'items'); await sleep(1200); ${tidy} return 1;`, wait: 800 },
  { id: 'diamonds', setup: `${reset} A.gameSheet.openStore(0, 'dia'); await sleep(1200); document.getElementById('st-packs')?.scrollIntoView(); await sleep(400); ${tidy} return 1;`, wait: 800 },
];

/** 見出し付きの1枚（紺のグラデーションの上に見出し、下に画面）。影は付けない */
export function frameHtml(scene, rawBase64, dev, en = false) {
  const big = dev.w > 700;
  const [top, font, gap, bottom] = big ? [64, 54, 44, 40] : [44, 30, 30, 26];
  const imgH = dev.h - top - Math.ceil(font * 1.4 * 2) - gap - bottom;
  const imgW = Math.round((imgH * dev.w) / dev.h);
  const title = (en ? scene.titleEn : scene.title).split('\n').map((l) => `<div>${l}</div>`).join('');
  return `<!doctype html><html><head><meta charset="utf-8"><style>
    html,body{margin:0;width:${dev.w}px;height:${dev.h}px;overflow:hidden}
    body{background:radial-gradient(ellipse at 50% 30%,#1a4a7a 0%,#0b2347 50%,#04101f 100%);color:#fff;
      font-family:${en ? '"Segoe UI",system-ui,sans-serif' : '"Yu Gothic UI","Yu Gothic","Meiryo",sans-serif'};display:flex;flex-direction:column;align-items:center}
    h1{white-space:nowrap;margin:${top}px 0 0;font-size:${en && !big ? 28 : font}px;line-height:1.4;font-weight:800;text-align:center;letter-spacing:${en ? '0' : '.04em'}}
    .frame{margin-top:${gap}px;width:${imgW}px;height:${imgH}px;border-radius:${big ? 36 : 30}px;
      overflow:hidden;border:${big ? 6 : 4}px solid rgba(255,255,255,.85)}
    img{display:block;width:100%;height:100%;object-fit:cover}
  </style></head><body><h1>${title}</h1><div class="frame"><img src="data:image/jpeg;base64,${rawBase64}"></div></body></html>`;
}
