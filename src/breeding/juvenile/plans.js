import { fishParts } from './fish.js';
import { jelly, ceph, nautilus, dumbo } from './soft.js';
import { star, urchin, cucumber, snail, tubeworm, sponge } from './benthos.js';
import { shrimp, crab, isopod, horseshoe } from './crust.js';
import { tadpole, newt, froglet, lizard, snake, turtle } from './reptile.js';
import { beast, marine } from './beast.js';
import { spine, disc, puffstar } from './spine.js';
import { chick } from './chick.js';

/** 体のつくり（data の plan）ごとの組み立て。(種のデータ, 幼体の値, 成魚の輪郭) → { parts, mode, opacity } */
export const PLANS = {
  fish: (c, S, anatomy) => fishParts(c, anatomy, S),
  jelly, ceph, nautilus, dumbo, star, urchin, cucumber, snail, tubeworm, sponge, shrimp, crab, isopod, horseshoe,
  tadpole, newt, froglet, lizard, snake, turtle, beast, marine, chick, spine, disc, puffstar,
};
