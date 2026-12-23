/** 第72弾（海獣）の行動と、形ができた種の一覧。書き方は life.js の先頭。import は書かない */
export default {
  ready: ['zatoukujira', 'makkoukujira', 'ikkaku', 'tategotoazarashi', 'kurakakeazarashi', 'weddellseal'],
  beh: {
    zatoukujira: ['cruise', 0.25, { burst: 2.5, every: 60, layer: [0.3, 0.9], events: ['breathe', 'leap'], leapH: 0.35 }], // 大きいので体長比ではゆっくり。ときどき跳ぶ（ブリーチング）
    makkoukujira: ['cruise', 0.2, { burst: 2, every: 90, layer: [0.1, 0.9], events: ['breathe'] }], // 深く潜り、めったに跳ねない
    ikkaku: ['cruise', 0.4, { burst: 2, every: 60, layer: [0.2, 0.9], events: ['breathe'] }], // 背びれが無い。跳ねない
    tategotoazarashi: ['seal', 0.7, { burst: 2, every: 45, kick: 0.5, layer: [0.05, 0.9] }], // ゴマフアザラシと同じ
    kurakakeazarashi: ['seal', 0.7, { burst: 2, every: 45, kick: 0.5, layer: [0.05, 0.9] }],
    weddellseal: ['seal', 0.5, { burst: 1.8, every: 60, kick: 0.4, layer: [0.02, 0.9] }], // 大きく、動きはゆっくり
  },
  seal: { tategotoazarashi: 'gomafuazarashi', kurakakeazarashi: 'gomafuazarashi', weddellseal: { like: 'gomafuazarashi', bottle: [25, 60], sleep: [30, 70], slow: 0.8, scoot: 0.35 } },
  will: { zatoukujira: 'shachi', makkoukujira: 'shachi', ikkaku: 'shachi' },
};
