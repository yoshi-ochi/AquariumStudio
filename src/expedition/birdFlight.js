/**
 * 飛ぶ鳥の値（保護区のフィールド。形は creatureBirdWing.js、動きは lifeFly.js）。
 * 1行：id: '翼開長cm 飛び方 翼の形 [印…]'
 *   飛び方 flap 羽ばたき続ける・glide 羽ばたきと滑空をくり返す・soar 輪を描いて帆翔する・skim 波の上を低く滑空する・bound 羽ばたいては翼を閉じる（波形）・
 *          hover ときどき空中で止まる・burst めったに飛ばず、低く短く飛ぶ
 *   翼の形 WINGS の表　印 s 首をS字に縮めて飛ぶ・v 列を組む・g 群れで飛ぶ・low 飛ぶ時間が短い・dive 水へ飛び込む
 * 翼開長と飛び方は Gemini の調べ（図鑑・Wikipedia の値）。オニオオハシ・アフリカオオコノハズク・モモイロインコ・ツクシガモの翼開長は直した。【未】飛ぶ割合・翼の縦横比
 */
export const WINGS = {
  // ar 縦横比（翼開長÷平均の幅）・arm 腕の長さの割合・hand 手の骨の割合・tip いちばん外の羽の向き（度。0 後ろ → 90 真横）・fwd 手首が前へ出る量・slot 先が指のように分かれる枚数・round 先の丸み
  gull: { ar: 9, arm: 0.44, hand: 0.13, tip: 74, fwd: 0.16, slot: 0, round: 0 },
  long: { ar: 12.5, arm: 0.54, hand: 0.12, tip: 76, fwd: 0.13, slot: 0, round: 0 },
  tern: { ar: 9.5, arm: 0.38, hand: 0.13, tip: 70, fwd: 0.2, slot: 0, round: 0 },
  broad: { ar: 6.6, arm: 0.5, hand: 0.14, tip: 86, fwd: 0.1, slot: 6, round: 0.1 },
  reach: { ar: 8.2, arm: 0.54, hand: 0.12, tip: 84, fwd: 0.12, slot: 5, round: 0.08 },
  arch: { ar: 6.8, arm: 0.5, hand: 0.14, tip: 78, fwd: 0.16, slot: 2, round: 0.22 },
  fast: { ar: 8, arm: 0.36, hand: 0.14, tip: 70, fwd: 0.16, slot: 0, round: 0.02 },
  round: { ar: 5.2, arm: 0.42, hand: 0.15, tip: 80, fwd: 0.1, slot: 3, round: 0.26 },
  song: { ar: 5.4, arm: 0.36, hand: 0.14, tip: 72, fwd: 0.14, slot: 0, round: 0.12 },
  swallow: { ar: 7.6, arm: 0.26, hand: 0.14, tip: 60, fwd: 0.24, slot: 0, round: 0 },
};

const LIST = {
  umiu: '143 flap gull v', umineko: '124 glide gull g', puffin: '57 flap fast g', pelican: '293 soar reach s v', albatross: '300 skim long', aoashi: '150 skim gull g dive', etopirika: '69 flap fast g',
  gunkandori: '218 soar long', nettaicho: '115 glide tern', ajisashi: '75 hover tern g dive', yurikamome: '102 glide gull g', umigarasu: '67 flap fast g', keimafuri: '69 flap fast g', inkaajisashi: '78 glide tern g',
  kasshokupelican: '214 glide reach s v dive', shirokatsuodori: '173 glide long g dive', nishitsunomedori: '55 flap fast g',
  oohakucho: '240 flap reach v', kokucho: '180 flap reach v', magamo: '90 flap fast g', oshidori: '70 flap fast g', tomoegamo: '70 flap fast g', magan: '148 flap gull v', karugamo: '90 flap fast g', americaoshi: '70 flap fast g',
  tsukushigamo: '120 flap fast g', shinorigamo: '63 flap fast g', kanmurikaitsuburi: '66 flap fast low', kaitsuburi: '43 flap round low', ban: '53 flap round low',
  tancho: '235 glide broad v', kounotori: '208 soar broad', kanmurizuru: '190 glide broad v', anehazuru: '168 soar broad v', toki: '135 glide arch g', shojotoki: '95 glide arch v', herasagi: '110 glide arch v', beniherasagi: '127 glide arch v',
  daisagi: '151 flap arch s', aosagi: '175 flap arch s', kosagi: '97 flap arch s', goisagi: '112 flap arch s', shumokudori: '92 glide round', flamingo: '153 flap gull v', koflamingo: '98 flap gull v', shoebill: '245 soar broad s low',
  seitakashigi: '75 flap tern g', daishakushigi: '98 flap gull g', kyojoshigi: '54 flap fast g', herashigi: '35 flap fast g', tageri: '85 flap round g', miyakodori: '83 flap fast g', sorihashi: '74 flap gull g',
  kawasemi: '25 hover song dive', yamasemi: '67 hover round dive', akashoubin: '40 flap song', waraikawasemi: '63 flap round',
  barnswallow: '33 glide swallow g', jobitaki: '22 bound song', kibitaki: '22 bound song', ooruri: '27 bound song', mejiro: '18 bound song g', suzume: '21 bound song g', kirenjaku: '34 bound song g', sankocho: '28 bound song',
  shimaenaga: '16 bound song g', kokinchou: '19 bound song g', shiromuku: '35 flap song g', bunchou: '22 bound song g', yatsugashira: '46 bound round',
  raicho: '57 burst round low', kujaku: '145 burst round low', ougibato: '105 burst round low',
  oowashi: '223 soar broad', hakutouwashi: '204 soar broad', misago: '165 soar reach dive', hayabusa: '97 glide fast', hebikuiwashi: '203 soar broad low',
  shirofukurou: '138 glide round', menfukurou: '88 glide round', washimimizuku: '174 glide round', okonohazuku: '60 glide round', anahorifukurou: '56 glide round low',
  rurikongou: '108 flap swallow g', okameinko: '46 flap fast g', sekiseiinko: '30 flap fast g', koganemekishiko: '42 flap fast g', kibatan: '103 glide round g', momoiroinko: '75 flap round g',
  onioohashi: '120 glide round', oosaichou: '165 glide broad',
};

export const FLIGHT = Object.fromEntries(Object.entries(LIST).map(([id, row]) => {
  const [cm, style, wing, ...tags] = row.split(' ');
  return [id, { span: cm / 100, style, wing: WINGS[wing], tags: new Set(tags) }];
}));
