// 仮想の時計：1コマずつ描くので、実時間で動く補間・小分けの処理も動画の時刻で進める。乱数も毎回同じにする
const real = performance.now.bind(performance);
window.realNow = real;
window.vt = null;
performance.now = () => window.vt ?? real();
let s = 20261225;
window.reseed = (n) => (s = n >>> 0);
Math.random = () => {
  s = (s + 0x6d2b79f5) >>> 0;
  let t = Math.imul(s ^ (s >>> 15), 1 | s);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
