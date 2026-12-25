import { dorid } from './kit105.js';
import { CHROMO105 } from './chromo105.js';
import { HYPSELO105 } from './hypselo105.js';
import { DORID105 } from './dorid105.js';
import { kinuhadamodoki } from './kinuhada105.js';

/** 第105弾（ウミウシA（ドーリス類））の組み立て（id → (c, helpers) => 部品）。書き方は build.js の先頭と docs/model/batch87-106.md */
const SPEC = { ...CHROMO105, ...HYPSELO105, ...DORID105 };

export default {
  ...Object.fromEntries(Object.entries(SPEC).map(([id, S]) => [id, () => dorid(S)])),
  kinuhadamodoki: () => kinuhadamodoki(),
};
