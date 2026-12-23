import { dorid } from './kit85.js';
import { CHROMO85 } from './chromo85.js';
import { HYPSELO85 } from './hypselo85.js';
import { DORID85 } from './dorid85.js';
import { kinuhadamodoki } from './kinuhada85.js';

/** 第85弾（ウミウシA（ドーリス類））の組み立て（id → (c, helpers) => 部品）。書き方は build.js の先頭と docs/model/batch81-94.md */
const SPEC = { ...CHROMO85, ...HYPSELO85, ...DORID85 };

export default {
  ...Object.fromEntries(Object.entries(SPEC).map(([id, S]) => [id, () => dorid(S)])),
  kinuhadamodoki: () => kinuhadamodoki(),
};
