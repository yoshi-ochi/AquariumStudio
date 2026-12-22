import { t } from '../i18n/i18n.js';

/**
 * 内装ガチャの台（データのみ）。テーマごとに1台ずつで、どのテーマにも入れない景品は「内装ガチャ」（DECOR）から出る。
 * 景品は必ずどれか1台だけに入る。なるべく1つの台に全部のレア度（1〜4）をそろえる（欠けると、残りのレア度の確率が上がる）。
 * keys は decorData.js の objKey（obj:id）・skinKey（skin:種類:id）
 */
export const DECOR = 'decor';
const obj = (...ids) => ids.map((id) => `obj:${id}`);
export const DECOR_THEMES = [
  { id: 'decor_deep', name: t('深海ガチャ'), text: t('潜水調査船・熱水噴出孔・計器パネルなど、深海の探査ラボの飾りが出ます。'), keys: obj('ironDoor', 'portholeWall', 'pressureCase', 'submersible', 'rov', 'chimney', 'sonarPanel', 'jarRackBig', 'divingSuit') },
  { id: 'decor_tropic', name: t('南国ガチャ'), text: t('ヤシの木・パラソル・トロピカルバーなど、南の島のリゾートの飾りが出ます。'), keys: obj('palmArch', 'clamBench', 'palmPlanter', 'beachRug', 'parasol', 'hammockChair', 'surfRack', 'tropicBar', 'seaglassLamp', 'coralTable') },
  { id: 'decor_wafu', name: t('和風ガチャ'), text: t('提灯・和傘・枯山水などの飾りと、和風の水槽台・説明プレート・天井照明のデザインが出ます。'), keys: [...obj('noren', 'koshido', 'endai', 'tatamiBench', 'wagasa', 'chochinArch', 'andon', 'takeToro', 'shishiodoshi', 'suirenbachi', 'kioke', 'tatami', 'shoji', 'takegaki', 'toro'), 'skin:stand:urushi', 'skin:plate:washi', 'skin:light:chochin'] },
  { id: 'decor_polar', name: t('極地ガチャ'), text: t('氷柱・流氷・観測基地・オーロラなど、寒い海の飾りが出ます。'), keys: obj('iceStool', 'icePillar', 'iceTouch', 'polarBase', 'parkaRack', 'aurora') },
  { id: 'decor_jungle', name: t('熱帯雨林ガチャ'), text: t('苔むした倒木・巨大なシダ・霧の出る岩など、ジャングルの飾りが出ます。'), keys: obj('mossLog', 'logSteps', 'fernPlanter', 'vinePlanter', 'campSet', 'mistRock') },
  { id: 'decor_port', name: t('漁港ガチャ'), text: t('大漁旗・浮き球・トロ箱・舵輪など、日本の漁港の飾りが出ます。'), keys: obj('ukidama', 'torobako', 'tairyobata', 'tetraBench', 'helmWheel', 'anchor') },
  { id: 'decor_museum', name: t('博物・標本ガチャ'), text: t('クジラやイルカの骨格標本・液浸標本・解説パネル・看板など、博物館の展示が出ます。'), keys: obj('whaleBones', 'dolphinBones', 'jarRack', 'shellShelf', 'microscopeDesk', 'glowPanel', 'glowPanelBig', 'keeperBoard', 'noFlash', 'noKnock') },
  { id: 'decor_plant', name: t('観葉植物ガチャ'), text: t('ポトスやサボテンの小さな鉢植えから、ガジュマルやカポックの大木まで、大小15種の植物が出ます。'), keys: obj('monstera', 'kentia', 'umbellata', 'pothos', 'sansevieria', 'cactusMix', 'adiantum', 'bromeliad', 'rubberTree', 'dracaena', 'alocasia', 'strelitzia', 'treeFern', 'gajumaru', 'kapok') },
];
export const DECOR_IDS = [DECOR, ...DECOR_THEMES.map((m) => m.id)];
export const isDecor = (id) => DECOR_IDS.includes(id);
export const themeOf = (id) => DECOR_THEMES.find((m) => m.id === id);
/** その景品が出る台 */
export const machineOfPrize = (key) => DECOR_THEMES.find((m) => m.keys.includes(key))?.id ?? DECOR;
