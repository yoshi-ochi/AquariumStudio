/**
 * 自動プレイで進めた場面を撮る：node dev/shot.mjs <出力先> <秒[:腕[:主人公[:種]]]> …   例 45:0.7:chochin
 * 最後に、敵 300 匹のときの1コマの時間も測る（このパソコンでの目安）
 */
import path from 'node:path';
import { serve } from './server.mjs';
import { launch, sleep } from './cdp.mjs';
const [out, ...jobs] = process.argv.slice(2);
const srv = await serve(0, '127.0.0.1'), b = await launch();
try {
  const p = await b.page({ width: 390, height: 844, scale: 2 });
  await p.goto(`http://127.0.0.1:${srv.address().port}/`); await p.until(`globalThis.__ds?.mode==='home'`);
  for (const j of jobs) {
    const [sec, skill = '0.7', hero = 'mendako', seed = '7'] = j.split(':');
    await p.evaluate(`__ds.store.d.own.${hero}=1;__ds.store.d.hero='${hero}';__ds.dive()`);
    const r = await p.evaluate(`__ds.auto(${sec},${skill},${seed})`); await sleep(160);
    await p.shot(path.join(out, `${hero}-${sec}.png`)); console.log(j, JSON.stringify(r));
  }
  await p.evaluate(`__ds.dive();__ds.auto(100,1)`);
  console.log(await p.evaluate(`(()=>{const w=__ds.world,v=__ds.view;while(w.foes.length<300)w.foes.push({...w.foes[w.foes.length%5],n:w.nid++,boss:undefined,x:w.x+(Math.random()-.5)*380,y:w.y+(Math.random()-.5)*800,hp:1e6,max:1e6,dmg:0});let a=performance.now();for(let i=0;i<120;i++){w.offers=null;w.step(1/60,null)}const s=(performance.now()-a)/120;a=performance.now();for(let i=0;i<120;i++)v.draw(w,1/60);v.c.getImageData(0,0,1,1);return '敵'+w.foes.length+'匹：処理 '+s.toFixed(2)+'ms、描画 '+((performance.now()-a)/120).toFixed(2)+'ms'})()`));
  if (p.errors.length) console.log(p.errors.join('\n'));
} finally { await b.close(); srv.close(); }
process.exit();
