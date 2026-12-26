import { GROUPS, iconFile } from '/src/expedition/speciesGroups.js';
import { silhouette } from './silhouette.js';

/** 図鑑のジャンルのシルエットを全部撮って並べ、ボタンで public/thumbs/ に保存する（受け取りは tools/thumbs/receive.mjs） */
const RECV = 'http://localhost:5199/';
const msg = document.getElementById('msg');
const shots = [];
for (const g of GROUPS.flatMap((x) => [x, ...x.subs]).filter((x) => x.icon)) {
  const [id, view] = g.icon.split(':');
  const canvas = silhouette(id, view);
  const fig = document.createElement('figure');
  fig.append(canvas, document.createElement('br'), `${g.name}（${g.icon}）`);
  document.querySelector('main').append(fig);
  shots.push([iconFile(g.key), canvas]);
  await new Promise((r) => { const c = new MessageChannel(); c.port1.onmessage = r; c.port2.postMessage(0); });
}
msg.textContent = `${shots.length} 枚`;
document.getElementById('save').addEventListener('click', async () => {
  for (const [name, canvas] of shots) await fetch(`${RECV}?name=${encodeURIComponent(name)}`, { method: 'POST', body: canvas.toDataURL('image/webp', 0.8).split(',')[1] });
  msg.textContent = `${shots.length} 枚を保存しました`;
});
