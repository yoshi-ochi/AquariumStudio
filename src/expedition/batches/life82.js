/** 第82弾（ヘビ）の行動と、形ができた種の一覧。書き方は life.js の先頭。import は書かない */
// 陸のヘビ：物かげにひそみ、出てくるとゆっくり這う（ファイアサラマンダーの選び方を写し、体の波と曲がり方だけ変える）。泳がない・跳ばない
const SLIM = { like: 'firesalamander', step: 0.08, turn: 1.5, wave: 0.045, climb: 0.5 }; // 細長い種
const SLOW = { like: 'firesalamander', step: 0.07, turn: 1, wave: 0.03, climb: 0.4 }; // 太い種

export default {
  ready: [
    'ballpython', 'ballpython_albino', 'ballpython_piebald', 'ballpython_banana', 'ballpython_bel', 'ballpython_clown',
    'cornsnake', 'cornsnake_amel', 'cornsnake_snow', 'cornsnake_anery',
    'seibushishibana', 'seibushishibana_albino', 'seibushishibana_conda',
    'calking', 'milksnake',
    'greenpython', 'carpetpython',
    'nijiboa', 'boacon',
    'sunbeam',
  ],
  beh: {
    ballpython: ['herp', 0.07, { ground: 0 }],
    ballpython_albino: ['herp', 0.07, { ground: 0 }],
    ballpython_piebald: ['herp', 0.07, { ground: 0 }],
    ballpython_banana: ['herp', 0.07, { ground: 0 }],
    ballpython_bel: ['herp', 0.07, { ground: 0 }],
    ballpython_clown: ['herp', 0.07, { ground: 0 }],
    cornsnake: ['herp', 0.14, { ground: 0 }],
    cornsnake_amel: ['herp', 0.14, { ground: 0 }],
    cornsnake_snow: ['herp', 0.14, { ground: 0 }],
    cornsnake_anery: ['herp', 0.14, { ground: 0 }],
    seibushishibana: ['herp', 0.09, { ground: 0 }],
    seibushishibana_albino: ['herp', 0.09, { ground: 0 }],
    seibushishibana_conda: ['herp', 0.09, { ground: 0 }],
    calking: ['herp', 0.14, { ground: 0 }],
    milksnake: ['herp', 0.14, { ground: 0 }],
    greenpython: ['herp', 0.07, { ground: 0 }],
    carpetpython: ['herp', 0.07, { ground: 0 }],
    nijiboa: ['herp', 0.06, { ground: 0 }],
    boacon: ['herp', 0.06, { ground: 0 }],
    sunbeam: ['herp', 0.1, { ground: 0 }],
  },
  herp: {
    ballpython: SLOW, ballpython_albino: SLOW, ballpython_piebald: SLOW, ballpython_banana: SLOW, ballpython_bel: SLOW, ballpython_clown: SLOW,
    cornsnake: SLIM, cornsnake_amel: SLIM, cornsnake_snow: SLIM, cornsnake_anery: SLIM,
    seibushishibana: SLOW, seibushishibana_albino: SLOW, seibushishibana_conda: SLOW,
    calking: SLIM, milksnake: SLIM,
    greenpython: { ...SLIM, wave: 0.015, turn: 0.9 }, carpetpython: SLIM,
    nijiboa: SLOW, boacon: SLOW,
    sunbeam: SLIM,
  },
};
