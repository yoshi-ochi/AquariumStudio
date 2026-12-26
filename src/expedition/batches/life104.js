/** 第104弾（鳥）の行動と、形ができた種の一覧。書き方は life.js の先頭。import は書かない */
export default {
  ready: ['karugamo', 'ban', 'kaitsuburi', 'kosagi', 'americaoshi', 'shirokatsuodori', 'nishitsunomedori'],
  beh: {
    karugamo: ['wade', 0.24, { ground: 0 }],
    ban: ['wade', 0.26, { ground: 0 }],
    kaitsuburi: ['wade', 0.2, { ground: 0 }],
    kosagi: ['wade', 0.2, { ground: 0 }],
    americaoshi: ['wade', 0.24, { ground: 0 }],
    shirokatsuodori: ['wade', 0.13, { ground: 0 }],
    nishitsunomedori: ['wade', 0.2, { ground: 0 }],
  },
  // sink（足の裏から水面まで）は脚の長さに合わせる：水鳥は腹の下から体の高さの3分の1ほど、サギ類はすねの中ほど
  wade: {
    karugamo: { like: 'magamo', sink: 0.13 },
    ban: { like: 'magamo', sink: 0.26 },
    kaitsuburi: { like: 'kanmurikaitsuburi', sink: 0.24 },
    kosagi: { like: 'daisagi', sink: 0.15 },
    americaoshi: { like: 'oshidori', sink: 0.13 },
    shirokatsuodori: { like: 'aoashi', sink: 0.12 },
    nishitsunomedori: { like: 'puffin', sink: 0.17 },
  },
};
