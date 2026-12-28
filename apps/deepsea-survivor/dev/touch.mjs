/**
 * ヘッドレス Chrome に本物の入力を送り、起動 → 潜る → 選ぶ → 中断 → 続きから → 結果 が通るかを見る
 * node dev/touch.mjs [画面を書き出すフォルダ] [--size=390x844]
 */
import path from 'node:path';
import { serve } from './server.mjs';
import { launch, sleep } from './cdp.mjs';

const args = process.argv.slice(2), out = args.find((a) => !a.startsWith('--'));
const [W, H] = (args.find((a) => a.startsWith('--size='))?.slice(7) ?? '390x844').split('x').map(Number);
const srv = await serve(0, '127.0.0.1'), b = await launch();
let bad = 0;
const ok = (name, v, info = '') => { if (!v) bad++; console.log(v ? 'ok ' : 'NG ', name, info); };
try {
  const p = await b.page({ width: W, height: H, scale: 2 });
  await p.goto(`http://127.0.0.1:${srv.address().port}/`);
  await p.until(`globalThis.__ds?.mode==='home'`);
  const shot = async (n) => { if (out) { await sleep(220); await p.shot(path.join(out, `${n}.png`)); } };
  const click = async (sel) => { const r = await p.evaluate(`(()=>{const e=document.querySelector('${sel}');if(!e)return null;e.scrollIntoView({block:'nearest'});const r=e.getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]})()`); if (!r) throw new Error(`無い: ${sel}`); await p.mouse('mousePressed', ...r); await p.mouse('mouseReleased', ...r); };
  const mode = () => p.evaluate('__ds.mode');
  const fits = () => p.evaluate(`(()=>{const s=document.querySelector('.screen');return s?s.scrollHeight-s.clientHeight:0})()`);

  ok('最初の画面が収まる', (await fits()) <= 1, `はみ出し ${await fits()}px`); await shot('1-home');
  await click('[data-act=settings]'); ok('設定', await p.evaluate(`!!document.querySelector('.toggle')`)); await shot('2-settings');
  await click('[data-k=vib]'); ok('設定が残る', await p.evaluate(`JSON.parse(localStorage['deepsea:save']).set.vib===false`));
  await click('[data-act=close]');
  await click('[data-act=dive]'); ok('もぐる', (await mode()) === 'play'); await sleep(300); await shot('3-start');
  const x0 = await p.evaluate('__ds.world.x');
  await p.mouse('mousePressed', 200, 600); for (let i = 1; i <= 8; i++) { await p.mouse('mouseMoved', 200 + i * 8, 600); await sleep(16); } await sleep(400);
  ok('指の方へ泳ぐ', (await p.evaluate('__ds.world.x')) > x0 + 20); await p.mouse('mouseReleased', 264, 600); await sleep(60);
  ok('離すと止まる', await p.evaluate('!__ds.world.moving'));
  await p.evaluate('__ds.world.xp=__ds.world.need'); await p.until(`__ds.mode==='choose'`, 3000); await sleep(350); await shot('4-choose');
  await click('[data-act=take]'); ok('力を選ぶ', (await mode()) === 'play' && (await p.evaluate('Object.values(__ds.world.arms).concat(Object.values(__ds.world.gifts)).reduce((a,b)=>a+b)')) === 2);
  await p.evaluate('__ds.auto(75)');
  await p.until(`(()=>{if(__ds.mode==='choose')document.querySelector('[data-act=take]').click();return __ds.mode==='play'&&!__ds.world.offers})()`, 4000); await sleep(100); await shot('5-play');
  await click('#pause'); ok('中断', (await mode()) === 'pause'); await shot('6-pause');
  const T = await p.evaluate('__ds.world.T'); await sleep(300); ok('中断中は進まない', (await p.evaluate('__ds.world.T')) === T);
  await p.goto(`http://127.0.0.1:${srv.address().port}/?again`); await sleep(300); await p.until(`globalThis.__ds?.mode==='home'`);
  ok('開き直すと続きがある', await p.evaluate(`!!document.querySelector('[data-act=resume]')`)); ok('続きの画面が収まる', (await fits()) <= 1, `はみ出し ${await fits()}px`); await shot('7-resume');
  if (await p.evaluate(`!!document.querySelector('[data-act=resume]')`)) { await click('[data-act=resume]'); ok('同じ所から', Math.abs((await p.evaluate('__ds.world.T')) - T) < 0.6); }
  // やられるまで敵を重ねる（途中でレベルが上がったら選ぶ）
  await p.until(`(()=>{const d=__ds,w=d.world;if(d.mode==='choose')document.querySelector('[data-act=take]').click();if(d.mode==='play'&&!w.ended){w.hp=0.1;w.inv=0;for(const f of w.foes){f.x=w.x;f.y=w.y}}return d.mode==='result'})()`, 12000); ok('結果', true); await shot('8-result');
  ok('コインが増える', (await p.evaluate('__ds.store.d.coin')) > 0 && (await p.evaluate('__ds.store.d.run===null')));
  await click('[data-act=home]'); ok('はじめの画面へ', (await mode()) === 'home');
  const err = p.errors.filter((e) => !/favicon/.test(e)); ok('エラーなし', !err.length, err.join(' | '));
} catch (e) { console.error('NG ', e.message); bad++; } finally { await b.close(); srv.close(); }
process.exit(bad ? 1 : 0);
