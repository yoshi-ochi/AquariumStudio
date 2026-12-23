/** 第93弾（話題の生き物A）の行動と、形ができた種の一覧。書き方は life.js の先頭。import は書かない */
export default {
  ready: ['sacabambaspis', 'blobfish', 'minamizouazarashi', 'bumpysnailfish', 'lungfish', 'ashika', 'kaluga', 'vaquita', 'redhandfish', 'finifenmaa'],
  style: { ashika: 'lion', kaluga: 'shark', sacabambaspis: 'shark', finifenmaa: 'lab' },
  beh: {
    sacabambaspis: ['wander', 0.4, { pause: 0.5, layer: [0.02, 0.3] }],
    blobfish: ['rest', 0.1, { rest: [60, 180] }],
    minamizouazarashi: ['seal', 0.45, { burst: 1.8, every: 60, kick: 0.4, layer: [0.02, 0.9] }],
    bumpysnailfish: ['wander', 0.2, { pause: 0.6, layer: [0.02, 0.3] }],
    lungfish: ['wander', 0.2, { pause: 0.6, layer: [0.02, 0.4], events: ['breathe'] }],
    ashika: ['cruise', 1.5, { burst: 3, every: 20, layer: [0.2, 0.95], events: ['breathe', 'leap'], leapH: 0.4, hunt: 45 }],
    kaluga: ['cruise', 0.3, { layer: [0.03, 0.4], hunt: 90 }],
    vaquita: ['cruise', 1.0, { burst: 2.5, every: 40, layer: [0.2, 0.9], events: ['breathe'] }],
    redhandfish: ['rest', 0.08, { rest: [30, 90] }],
    finifenmaa: ['wander', 0.8, { kick: 0.5, burst: 2.5, every: 40, layer: [0.1, 0.6] }],
  },
  seal: { minamizouazarashi: { like: 'gomafuazarashi', slow: 0.75, scoot: 0.3 } },
};
