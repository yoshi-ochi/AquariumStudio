import { hokkyokukujira, kokukujira, semikujira } from './baleen103.js';
import { akabokujira, komakkou, tsuchikujira } from './beaked103.js';
import { maiiruka, nezumiiruka, okigondou, semiiruka, sujiiruka } from './dolphin103.js';
import { katsuokujira, minkukujira, nagasukujira, shironagasu } from './rorqual103.js';

/** 第103弾（クジラ類）の組み立て（id → (c, helpers) => 部品）。書き方は build.js の先頭と docs/model/batch87-106.md */
export default {
  shironagasu,
  nagasukujira,
  minkukujira,
  katsuokujira,
  kokukujira,
  semikujira,
  hokkyokukujira,
  tsuchikujira,
  akabokujira,
  komakkou,
  okigondou,
  semiiruka,
  maiiruka,
  sujiiruka,
  nezumiiruka,
};
