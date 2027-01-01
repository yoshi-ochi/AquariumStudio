// 環境保護区の淡水の区画（清流・河川）と深海に入る種の見分け。図鑑の分類（speciesGroups.js）と採取地（catchTable.js）から決め、足りない種だけ一覧で補う
import { subOf } from '../expedition/speciesGroups.js';
import { CATCH } from '../expedition/catchTable.js';

/** 採取地の種の一覧（モデル待ちの種も席があるので、公開されたら自動で入る） */
const caughtAt = (areas) => new Set(areas.flatMap((a) => Object.values(CATCH[a] ?? {}).flatMap((s) => s.split(' '))));
const ids = (s) => new Set(s.split(' '));

const RIVERS = caughtAt(['amazon', 'shimanto', 'biwa', 'kushiro', 'mekong', 'mississippi', 'mexcave', 'africa']);
/** 淡水で暮らす哺乳類・川にも来る水鳥・そのほか */
const FRESH = ids('amazondolphin amazonmanatee africanmanatee manatee baikalazarashi polkadot umiu pelican yurikamome');
/** 分類や採取地では淡水に見えても、海・汽水で暮らす種 */
const SALT = ids('limulus tarpon akaumigame aoumigame osagame taimai himeumigame seguroumihebi seakrait erabuumihebi marineiguana');
/** 海岸・極地の水辺で暮らす種（淡水の区画には入れない） */
const COAST = ids('rakko hokkyokuguma shiomaneki mutsugorou tobihaze yashigani okayadokari');
const COAST_GROUPS = new Set(['mammal.seal', 'bird.penguin', 'bird.sea']);

/** 淡水の区画で暮らせるか（陸の種・鳥は水で選ばない） */
export function isFresh(c, need) {
  if (FRESH.has(c.id)) return true;
  if (SALT.has(c.id) || COAST.has(c.id)) return false;
  const sub = subOf(c);
  if (need !== 'water') return !COAST_GROUPS.has(sub);
  return /^(river|herp)\./.test(sub) || RIVERS.has(c.id);
}

/** 南極の氷原で暮らせるか：海の生き物と、ペンギン・海獣・海鳥（淡水の魚・陸の動物・陸の鳥・爬虫類・ホッキョクグマ・暖かい海岸の種は入れない） */
export function isPolar(c) {
  const sub = subOf(c);
  if (COAST.has(c.id) || /^(river|herp)\.|^mammal\.(land|water|sirenia)$/.test(sub) || RIVERS.has(c.id) || FRESH.has(c.id)) return false;
  return !sub.startsWith('bird.') || ['bird.penguin', 'bird.sea'].includes(sub);
}

const ABYSS = caughtAt(['deep']);
/** 駿河湾の深海のほかで捕れる（調査・交換などで手に入る）深海の種 */
const DEEP = ids('ogusoku daiougusoku daiou hotaruika ooguchiboya satsumahaorimushi shiroebi zuwai benizuwai vampire mizuhikiika daioukurage yumenamako humboldtsquid glassoctopus tezurumozuru ankou madara');

/** 海底洞窟で暮らせるか：水から出ずに、息つぎにも上がらない種 */
export const isSunken = (c, need) => need === 'water' && !/^(mammal|bird|herp)\./.test(subOf(c));

/** 深海の区画で暮らせるか。息つぎに上がる種（クジラなど）は、水面が無いので入れない */
export const isDeep = (c, need) => isSunken(c, need) && (['sea.deep', 'shark.deep'].includes(subOf(c)) || ABYSS.has(c.id) || DEEP.has(c.id));
