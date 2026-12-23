/** 第84弾（鳥）の行動と、形ができた種の一覧。書き方は life.js の先頭。import は書かない */
export default {
  ready: [],
  beh: {
    karugamo: ['wade', 0.24, { ground: 0 }],
    ban: ['wade', 0.26, { ground: 0 }],
    kaitsuburi: ['wade', 0.2, { ground: 0 }],
    kosagi: ['wade', 0.2, { ground: 0 }],
    goisagi: ['wade', 0.1, { ground: 0 }],
    yamasemi: ['wade', 0.18, { ground: 0 }],
    americaoshi: ['wade', 0.24, { ground: 0 }],
    beniherasagi: ['wade', 0.2, { ground: 0 }],
    koflamingo: ['wade', 0.3, { ground: 0 }],
    hakutouwashi: ['wade', 0.12, { ground: 0 }],
    shirokatsuodori: ['wade', 0.13, { ground: 0 }],
    nishitsunomedori: ['wade', 0.2, { ground: 0 }],
    higepenguin: ['diver', 2.7, { ground: 0, burst: 1.6, every: 18 }],
    gentoopenguin: ['diver', 3.0, { ground: 0, burst: 1.7, every: 16 }],
    macaronipenguin: ['diver', 2.8, { ground: 0, burst: 1.6, every: 16 }],
  },
  wade: { karugamo: 'magamo', ban: 'magamo', kaitsuburi: 'kanmurikaitsuburi', kosagi: 'daisagi', goisagi: 'aosagi', yamasemi: 'kawasemi', americaoshi: 'oshidori', beniherasagi: 'herasagi', koflamingo: 'flamingo', hakutouwashi: 'oowashi', shirokatsuodori: 'aoashi', nishitsunomedori: 'puffin' }, // sink（足の裏から水面まで）は、形の脚の長さに合わせて { like: 'magamo', sink: 0.12 } のように直す
  diver: { higepenguin: 'adelie', gentoopenguin: 'humboldt', macaronipenguin: 'rockhopper' },
};
