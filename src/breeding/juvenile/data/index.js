import { SOFT } from './soft.js';
import { BENTHOS } from './benthos.js';
import { CRUSTS } from './crusts.js';
import { REPTILES } from './reptiles.js';
import { MAMMALS } from './mammals.js';
import { PERCH } from './perch.js';
import { REEF } from './reef.js';
import { ANGEL } from './angel.js';
import { PELAGIC } from './pelagic.js';
import { SHARK } from './shark.js';
import { BOTTOM } from './bottom.js';
import { LARVAE } from './larvae.js';
import { POSTLARVAE } from './postlarvae.js';
import { BIRDS } from './birds.js';
import { PENGUINS } from './penguins.js';

/** 幼体の値（種の id → 値）。種の分け方はファイルごとの1行目のとおり */
export const JUVENILE = { ...SOFT, ...BENTHOS, ...PERCH, ...REEF, ...ANGEL, ...PELAGIC, ...SHARK, ...BOTTOM, ...LARVAE, ...POSTLARVAE, ...CRUSTS, ...REPTILES, ...MAMMALS, ...BIRDS, ...PENGUINS };
