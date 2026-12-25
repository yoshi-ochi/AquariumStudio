/** 第93弾（話題の生き物A）の行動と、形ができた種の一覧。書き方は life.js の先頭。import は書かない */
export default {
  ready: ['blobfish', 'ashika', 'kaluga', 'finifenmaa'],
  style: { ashika: 'lion', kaluga: 'shark', finifenmaa: 'lab' },
  beh: {
    blobfish: ['rest', 0.1, { rest: [60, 180] }],
    ashika: ['cruise', 1.5, { burst: 3, every: 20, layer: [0.2, 0.95], events: ['breathe', 'leap'], leapH: 0.4, hunt: 45 }],
    kaluga: ['cruise', 0.3, { layer: [0.03, 0.4], hunt: 90 }],
    finifenmaa: ['wander', 0.8, { kick: 0.5, burst: 2.5, every: 40, layer: [0.1, 0.6] }],
  },
};
