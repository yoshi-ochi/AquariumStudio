import { fishParts } from './fish.js';
import { jelly, ceph, nautilus, dumbo } from './soft.js';
import { star, urchin, cucumber, snail, tubeworm, sponge } from './benthos.js';
import { shrimp, crab, isopod, horseshoe } from './crust.js';
import { tadpole, newt, froglet } from './reptile.js';
import { larva } from './larva.js';
import { spine, puffstar } from './spine.js';
import { chick } from './chick.js';
import { derive } from './derive.js';

/** 体のつくり（data の plan）ごとの組み立て。(種のデータ, 幼体の値, 成魚の輪郭) → { parts, mode, opacity } */
export const PLANS = {
  fish: (c, S, anatomy) => fishParts(c, anatomy, S),
  jelly, ceph, nautilus, dumbo, star, urchin, cucumber, snail, tubeworm, sponge, shrimp, crab, isopod, horseshoe,
  tadpole, newt, froglet, chick, spine, puffstar, larva, derive,
};
