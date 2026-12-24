/** 第87弾（貝）の行動と、形ができた種の一覧。書き方は life.js の先頭。import は書かない */
export default {
  ready: [
    'kumogai', 'yakougai',
    'pinkugai', 'magakigai', 'hizaragai', 'oojakogai', 'hirejako',
    'hamaguri', 'asari', 'magaki', 'murasakiigai',
  ],
  beh: {
    kumogai: ['walk', 0.006, { sand: true }],
    yakougai: ['walk', 0.006, { sand: true }],
    pinkugai: ['walk', 0.006, { sand: true }],
    magakigai: ['walk', 0.012, { sand: true }],
    hizaragai: ['walk', 0.004, { sand: true }],
    oojakogai: ['burrow', 0, { fixed: true, sand: true }],
    hirejako: ['burrow', 0, { fixed: true, sand: true }],
    hamaguri: ['burrow', 0, { fixed: true, sand: true }],
    asari: ['burrow', 0, { fixed: true, sand: true }],
    magaki: ['burrow', 0, { fixed: true, sand: true }],
    murasakiigai: ['burrow', 0, { fixed: true, sand: true }],
  },
};
