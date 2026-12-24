/**
 * 改良メダカの組み立て。うろこを1枚ずつ、ひれの条を1本ずつ作る（数は spec.js）。
 * 近くで見る形と、離れて見る粗い形（lite）を同じ寸法から作る。色と型の指定は looks.js
 */
import { makeBody } from './body.js';
import { addFins } from './fins.js';
import { addEyes, addMouth, addOpercle, addSkin } from './head.js';
import { LOOKS } from './looks.js';
import { Geo } from './mesh.js';
import { makePaint } from './paint.js';
import { addScales } from './scales.js';
import { FINS, SHAPES, WIDE } from './spec.js';

function assemble(L, lite) {
  const type = FINS[L.fin ?? 'std'];
  const body = makeBody(L.shape ?? 'normal', type);
  const paint = makePaint(L, body);
  const [solid, web] = [new Geo(), new Geo()];
  addSkin(solid, body, L, paint, lite);
  addEyes(solid, body, L, paint, lite);
  const count = {};
  if (!lite) {
    Object.assign(count, addScales(solid, body, L, paint));
    addOpercle(solid, body, L, paint);
    addMouth(solid, body, L, paint);
  }
  Object.assign(count, addFins(solid, web, body, L, type, WIDE, lite));
  const parts = [solid.build(), web.build({ clear: true, opacity: lite ? 0.35 + 0.65 * (L.web ?? 0.5) : L.web ?? 0.5 })]; // 離れて見る形のひれは、条と膜を1枚にまとめた濃さ
  return { parts, mode: 0, count };
}

/** 一覧に出す、うろこと条の数（形から数え直す検査は tools/batch/medaka-count.mjs） */
export function medakaCounts(id) {
  const L = LOOKS[id];
  const c = SHAPES[L.shape ?? 'normal'].count;
  const wide = FINS[L.fin ?? 'std'].wide;
  return `縦列鱗${c.lateral}・横列鱗${c.up + c.low}／条：背${L.nodorsal ? 0 : wide ? WIDE.D : c.D}・尻${wide ? WIDE.A : c.A}・尾${c.C[0]}+${c.C[1]}・胸${c.P}・腹${c.V}`;
}

export const medakaModel = (id) => ({ ...assemble(LOOKS[id], false), lite: () => assemble(LOOKS[id], true) });
/** batches/build.js に渡す形：id → 組み立て */
export const MEDAKA_BUILD = Object.fromEntries(Object.keys(LOOKS).map((id) => [id, () => medakaModel(id)]));
