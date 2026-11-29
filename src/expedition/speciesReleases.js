/** 最初から居る魚種（新種としては案内しない） */
export const INITIAL = [
  'mejina', 'kasago', 'hakofugu', 'ishidai', 'kakure', 'nanyouhagi', 'tsunodashi', 'maaji', 'mizukurage', 'shiira', 'manta', 'kinmedai',
  'mizuuo', 'mendako', 'ryugu', 'ainame', 'madara', 'sanma', 'mola', 'hokke', 'fuusen', 'clione', 'ookamiuo', 'tsubame', 'hagi2', 'tsumaguro',
  'napoleon', 'gingame', 'kingangel', 'galashark', 'hammer', 'seela', 'demenigisu', 'daiou', 'greenland', 'madai', 'hirame', 'madako',
  'iseebi', 'utsubo', 'tatsu', 'nekozame', 'akaei', 'maiwashi', 'katsuo', 'zuwai', 'surume', 'ankou', 'mizudako', 'chinanago', 'deba', 'hanamino',
  'otohime', 'budai', 'taraba', 'kegani', 'sake', 'nishin', 'kuromaguro', 'buri', 'jinbei', 'tamakai', 'hanahige', 'takaashi', 'ogusoku', 'sakuraebi',
  'tachiuo', 'madaraotobi', 'harisenbon', 'bashou', 'suzuki', 'nokogiri', 'chochin',
];

/**
 * 魚種の公開日（id → 'YYYY-MM-DD'）。ログイン時の「新しく追加された魚種」の並び順と表示に使う。
 * モデルを作って追加したら `npm run species:release` で今日の日付が書き足される（tools/species-release.mjs）。
 * ここに無い種も、前回ログイン時に無かったものは新種として案内される（日付は表示しない）。
 */
export const RELEASES = {
  // 2026-11-19 第1弾
  kurodai: '2026-11-19', akahata: '2026-11-19', kawahagi: '2026-11-19', umazura: '2026-11-19', torafugu: '2026-11-19',
  hatatate: '2026-11-19', misuji: '2026-11-19', nizadai: '2026-11-19', kiirohagi: '2026-11-19', kagokaki: '2026-11-19', nenbutsu: '2026-11-19',
  houbou: '2026-11-19', gonzui: '2026-11-19', oniokoze: '2026-11-19', nishikianago: '2026-11-19',
  // 2026-11-20 第2弾
  rurisuzume: '2026-11-20', kingyohana: '2026-11-20', gomamongara: '2026-11-20', murasame: '2026-11-20', mongara: '2026-11-20', yashahaze: '2026-11-20',
  akebono: '2026-11-20', shimayakko: '2026-11-20', adeyakko: '2026-11-20', tobiuo: '2026-11-20', akamanbou: '2026-11-20', shirowani: '2026-11-20',
  itachizame: '2026-11-20', rabuka: '2026-11-20', kouika: '2026-11-20', akakurage: '2026-11-20', takokurage: '2026-11-20', seanettle: '2026-11-20',
  bluejelly: '2026-11-20', kabutogani: '2026-11-20', kijihata: '2026-11-20', takanoha: '2026-11-20', akaumigame: '2026-11-20', aoumigame: '2026-11-20',
  bandou: '2026-11-20', shiroiruka: '2026-11-20', togecho: '2026-11-20', fuuraicho: '2026-11-20',
  // 2026-11-26
  shiroebi: '2026-11-26',
  hatahata: '2026-11-26',
  nodoguro: '2026-11-26',
  rouninaji: '2026-11-26',
  fueyakko: '2026-11-26',
  // 2026-11-26
  arapaima: '2026-11-26',
  // 2026-11-26
  hotaruika: '2026-11-26',
  benizuwai: '2026-11-26',
  norogenge: '2026-11-26',
  kobudai: '2026-11-26',
  kyusen: '2026-11-26',
  kurosoi: '2026-11-26',
  nemuribuka: '2026-11-26',
  kumanomi: '2026-11-26',
  hirenagahagi: '2026-11-26',
  hashinagairuka: '2026-11-26',
  queenangel: '2026-11-26',
  piranha: '2026-11-26',
  redtail: '2026-11-26',
  // 2026-11-28
  polkadot: '2026-11-28',
  denkiunagi: '2026-11-28',
  makogarei: '2026-11-28',
  magarei: '2026-11-28',
  ishigakidai: '2026-11-28',
  masaba: '2026-11-28',
  sayori: '2026-11-28',
  oyabiccha: '2026-11-28',
  soushihagi: '2026-11-28',
  echizenkurage: '2026-11-28',
  amakusakurage: '2026-11-28',
  hanagasakurage: '2026-11-28',
  mitsukurizame: '2026-11-28',
  midorifusaankou: '2026-11-28',
  matsukasauo: '2026-11-28',
  akazaebi: '2026-11-28',
  benizake: '2026-11-28',
  sunameri: '2026-11-28',
  ayu: '2026-11-28',
  amago: '2026-11-28',
  yamame: '2026-11-28',
  iwana: '2026-11-28',
  biwakoonamazu: '2026-11-28',
  oikawa: '2026-11-28',
  akame: '2026-11-28',
  // 2026-11-28
  hohobenimo: '2026-11-28',
  // 2026-11-29
  mukademino: '2026-11-29',
  sarasaumiushi: '2026-11-29',
  emuramino: '2026-11-29',
  murasakiumikocho: '2026-11-29',
  udefuritsunozaya: '2026-11-29',
  // 2026-11-29
  shirohokuyo: '2026-11-29',
  benishibori: '2026-11-29',
  tosakaryugu: '2026-11-29',
  mizoreumiushi: '2026-11-29',
  annaumiushi: '2026-11-29',
  tengumo: '2026-11-29',
  pandatsuno: '2026-11-29',
  konshibori: '2026-11-29',
  aomino: '2026-11-29',
  // 2026-11-29
  bobusan: '2026-11-29',
  kyarameru: '2026-11-29',
  ichigomiruku: '2026-11-29',
  senhime: '2026-11-29',
  // 2026-11-29
  hanabimo: '2026-11-29',
  minamiaomo: '2026-11-29',
  // 2026-11-29
  enbinoaruda: '2026-11-29',
  // 2026-11-29
  kanokouroko: '2026-11-29',
  // 2026-11-29
  nishikiumiushi: '2026-11-29',
  // 2026-11-30
  aoumiushi: '2026-11-30',
  shiroumiushi: '2026-11-30',
  cinderella: '2026-11-30',
  zougeiro: '2026-11-30',
  hoshizora: '2026-11-30',
  madarairo: '2026-11-30',
  senten: '2026-11-30',
  serisuiro: '2026-11-30',
  ryumoniro: '2026-11-30',
  bennetti: '2026-11-30',
  miamira: '2026-11-30',
  accordion: '2026-11-30',
  futaironishiki: '2026-11-30',
  kiiroumiushi: '2026-11-30',
  colemani: '2026-11-30',
  kongasuri: '2026-11-30',
  shiraito: '2026-11-30',
  elisabeth: '2026-11-30',
  quadricolor: '2026-11-30',
  fujinami: '2026-11-30',
  kikamoyo: '2026-11-30',
  chirimen: '2026-11-30',
  otohimeumiushi: '2026-11-30',
  kurosujiuroko: '2026-11-30',
};
