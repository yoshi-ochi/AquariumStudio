/**
 * 簡易世界地図の陸地の輪郭を書き出す（flagMap.py が読む）。ゲームの地図と同じ world-atlas の、いちばん粗い 110m を使う。
 * 使い方: node tools/reel/flagMapLand.mjs <出力.json>
 */
import { writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { feature } from 'topojson-client';

const topo = createRequire(import.meta.url)('world-atlas/land-110m.json');
const land = feature(topo, topo.objects.land);
const geoms = land.features ? land.features.map((f) => f.geometry) : [land.geometry];
const rings = [];
for (const g of geoms) for (const poly of g.type === 'Polygon' ? [g.coordinates] : g.coordinates) rings.push(poly[0].map(([lon, lat]) => [+lon.toFixed(2), +lat.toFixed(2)])); // 外側の輪だけ（湖は抜かない）
writeFileSync(process.argv[2], JSON.stringify(rings));
console.log(`${process.argv[2]}: ${rings.length} rings`);
