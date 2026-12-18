/**
 * 外洋・沿岸で小魚の群れを追う魚の行動（behaviorData.js の ID_BEH に加える）。[動き方, 巡航（体長/秒）, そのほか]。
 * 書いていない種は体形ごとの標準（狩らない）になるので、小魚を襲う種を足したらここへ書く。値の意味は behaviorData.js の先頭。
 * カジキ類の巡航は遅く、突進だけ速い（バショウカジキと同じ考え方）。マグロ類はクロマグロ、ブリ類はブリにそろえた
 */
export const PELAGIC = {
  // マグロ・カツオの仲間
  kihada: ['cruise', 1.1, { burst: 3.5, every: 25, school: true, layer: [0.35, 0.9], hunt: 45, events: ['leap'], leapH: 0.5 }],
  mebachi: ['cruise', 1.0, { burst: 3.5, every: 30, school: true, layer: [0.2, 0.75], hunt: 55 }],
  binnaga: ['cruise', 1.2, { burst: 3.2, every: 25, school: true, layer: [0.3, 0.8], hunt: 50 }],
  isomaguro: ['cruise', 0.9, { burst: 3.5, every: 35, school: true, layer: [0.3, 0.8], hunt: 50 }],
  suma: ['cruise', 1.6, { burst: 3, every: 20, school: true, layer: [0.5, 0.92], hunt: 40 }],
  hirasouda: ['cruise', 1.9, { burst: 3, every: 20, school: true, layer: [0.5, 0.92], hunt: 45 }],
  sawara: ['cruise', 1.2, { burst: 4, every: 30, school: true, layer: [0.5, 0.92], hunt: 45 }],
  // カジキ
  makajiki: ['cruise', 0.8, { burst: 5.5, every: 30, layer: [0.5, 0.92], hunt: 32, events: ['leap'], leapH: 0.5 }],
  kurokajiki: ['cruise', 0.7, { burst: 4.5, every: 35, layer: [0.45, 0.9], hunt: 38, events: ['leap'], leapH: 0.45 }],
  mekajiki: ['cruise', 0.6, { burst: 5, every: 40, layer: [0.2, 0.75], hunt: 42 }],
  // ブリ・アジの仲間、カマス
  hiramasa: ['cruise', 1.2, { burst: 3.5, every: 30, school: true, hunt: 45 }],
  kanpachi: ['cruise', 1.1, { burst: 3.5, every: 30, school: true, layer: [0.2, 0.7], hunt: 50 }],
  hirenagakanpachi: ['cruise', 1.1, { burst: 3.5, every: 30, school: true, layer: [0.2, 0.7], hunt: 50 }],
  tsumuburi: ['cruise', 1.3, { burst: 3, every: 25, school: true, layer: [0.5, 0.92], hunt: 50 }],
  kasumiaji: ['cruise', 1.1, { burst: 3.5, every: 30, school: true, hunt: 40 }],
  onikamasu: ['cruise', 0.5, { burst: 6, every: 45, layer: [0.5, 0.92], hunt: 45 }], // ゆっくり近づき、一気に突っ込む
  // 速く泳ぐサメ
  aozame: ['cruise', 0.7, { burst: 3, every: 45, layer: [0.3, 0.9], hunt: 60 }],
  nezumizame: ['cruise', 0.7, { burst: 3, every: 45, layer: [0.3, 0.9], hunt: 60 }],
};
