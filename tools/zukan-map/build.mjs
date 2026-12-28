/**
 * 図鑑の「採取できる場所」の下地（src/ui/zukanMap.svg）を作る：node tools/zukan-map/build.mjs
 * 地形は Natural Earth（world-atlas の land-110m）。範囲と図法は src/ui/zukanMapPlot.js と同じ物を使う。
 */
import fs from 'node:fs';
import { feature } from 'topojson-client';
import { MAP_W, MAP_H, project } from '../../src/ui/zukanMapPlot.js';

const topo = JSON.parse(fs.readFileSync('node_modules/world-atlas/land-110m.json', 'utf8'));
const land = feature(topo, topo.objects.land);
const geoms = (land.features ?? [land]).map((f) => f.geometry);
const polys = geoms.flatMap((g) => (g.type === 'Polygon' ? [g.coordinates] : g.coordinates));
const W = MAP_W * 2; // 0.5 単位の細かさで整数にする
const H = MAP_H * 2;

const out = [];
for (const ring of polys.flat()) {
  // 地図の端をまたぐ輪は連続した位置に直し、左右にも複製する（はみ出しは viewBox で切れる）
  let shift = 0;
  let prev = null;
  const pts = ring.map(([lon, lat]) => {
    const p = project(lat, lon);
    if (prev != null && p.x - prev > MAP_W / 2) shift -= MAP_W;
    else if (prev != null && prev - p.x > MAP_W / 2) shift += MAP_W;
    prev = p.x;
    return [p.x + shift, p.y];
  });
  if (shift) pts.push([pts.at(-1)[0], MAP_H * 2], [pts[0][0], MAP_H * 2]); // 極を囲む輪（南極大陸）は下で閉じる
  for (const dx of [-MAP_W, 0, MAP_W]) {
    const q = pts.map(([x, y]) => [Math.round((x + dx) * 2), Math.round(y * 2)]);
    const xs = q.map((p) => p[0]);
    const ys = q.map((p) => p[1]);
    if (Math.max(...xs) < 0 || Math.min(...xs) > W || Math.max(...ys) < 0 || Math.min(...ys) > H) continue;
    let [x, y] = q[0];
    let d = `M${x} ${y}l`;
    let n = 0;
    for (const [nx, ny] of q.slice(1)) {
      if (nx === x && ny === y) continue;
      d += `${n++ ? ' ' : ''}${nx - x} ${ny - y}`;
      [x, y] = [nx, ny];
    }
    if (n > 1) out.push(`${d}z`.replace(/ -/g, '-'));
  }
}
const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}"><path fill="#d8d6b4" stroke="#7fb9c9" stroke-linejoin="round" d="${out.join('')}"/></svg>\n`;
fs.writeFileSync('src/ui/zukanMap.svg', svg);
console.log(`src/ui/zukanMap.svg ${(svg.length / 1024).toFixed(1)}KB`);
