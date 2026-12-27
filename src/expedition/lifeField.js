import { waterNeed } from './waterNeed.js';

/**
 * 保護区のフィールド（陸と水がある区画）での、半陸生・陸の生き物の暮らし方。
 * 水槽では陸が無いことが多いので泳ぐ・底を歩く動きにしてある種を、フィールドでは本来の暮らしに合う動きへ替える。水槽の動きは変えない。
 *   アシカの仲間   沖を回り続ける動き → アザラシと同じ動き（泳ぎ、息をつぎ、岸に上がって寝そべる）
 *   ヤシガニ・オカヤドカリ・待ち伏せるカエル   水の底を歩く動き → 陸を歩き、物かげで休む
 *   シオマネキ     水の底を横歩き → 岸の上を横歩きし、止まって泥をすくう（海の底まで深いので、水には入れない）
 */
const act = (st, need, w, t, o = {}) => ({ st, need, w, t, ...o });

/** アシカの仲間：アザラシより泳ぐ時間が長く、陸へ上がるのも好む。立ち泳ぎで眠ることは少ない（値は【未】見た目で決めた） */
const SEALION = { swim: [22, 50], breathe: [3, 7], bottle: [10, 20], sleep: [12, 25], belly: 0.25, haul: 1.25, climb: 0.4, scoot: 0.6 };

/** 陸のカニ・ヤドカリ：物かげで休み、ゆっくり歩いて落ちた実などを食べる。登れる段は体長ほど */
const LAND_CRAB = {
  home: 'land',
  step: 0.08, turn: 0.9, wave: 0, swim: 0, climb: 0.8,
  acts: [
    act('forage', 'hungry', 1.2, [18, 40], { roam: true, pause: [2, 7], leg: [1, 4] }),
    act('hide', 'shy', 1.1, [25, 60], { place: 'cover' }),
    act('lie', 'tired', 0.8, [12, 30]),
  ],
  need: { hungry: { forage: -30, else: 55 }, shy: { hide: -40, else: 80 }, tired: { lie: -25, hide: -30, else: 70 } },
};

/** シオマネキ：干上がった岸を横歩きして泥をすくう。side は、体の横（+Z）を進む向きへ向ける */
const FIDDLER = {
  home: 'land',
  step: 0.1, turn: 3, wave: 0, swim: 0, climb: 0.8, side: true,
  acts: [
    act('forage', 'hungry', 1.3, [14, 30], { roam: true, pause: [2, 6], leg: [1.5, 5] }),
    act('lie', 'tired', 0.9, [8, 20]),
  ],
  need: { hungry: { forage: -25, else: 40 }, tired: { lie: -20, else: 60 } },
};

const LIFE = {
  ashika: { mode: 'seal', seal: SEALION },
  minamiottosei: { mode: 'seal', seal: SEALION },
  otaria: { mode: 'seal', seal: { ...SEALION, slow: 0.9 } },
  todo: { mode: 'seal', seal: { ...SEALION, slow: 0.8, climb: 0.3, scoot: 0.4 } },
  yashigani: { mode: 'herp', herp: LAND_CRAB },
  okayadokari: { mode: 'herp', herp: LAND_CRAB },
  shiomaneki: { mode: 'herp', herp: FIDDLER },
  konohagaeru: { mode: 'herp', herp: 'cranwelltsuno' },
  afurikaushi: { mode: 'herp', herp: 'cranwelltsuno' },
};

/** フィールドで暮らす形：動き方を替える種は、種のデータに重ねて返す（管理者の上書きがあれば、そちらを優先する）。ほかはそのまま */
export function fieldForm(c, hasLand) {
  const f = hasLand && waterNeed(c.id) !== 'water' && !c.beh?.mode ? LIFE[c.id] : null;
  return f ? { ...c, ...f, beh: { ...c.beh, mode: f.mode }, ownLife: true } : c;
}
