import { hokkyokukujira, kokukujira, semikujira } from './baleen83.js';
import { akabokujira, komakkou, tsuchikujira } from './beaked83.js';
import { maiiruka, nezumiiruka, okigondou, semiiruka, sujiiruka } from './dolphin83.js';
import { katsuokujira, minkukujira, nagasukujira, shironagasu } from './rorqual83.js';

/** 第83弾（クジラ類）の組み立て（id → (c, helpers) => 部品）。書き方は build.js の先頭と docs/model/batch81-94.md */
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
