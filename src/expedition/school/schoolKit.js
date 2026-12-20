// 群れの計算（schoolSim.js・schoolShoal.js）で共通に使う物。THREE を使わないので Worker でも動く

/** 種つきの乱数（0〜1） */
export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** 次の知らせが届くまで、捕食者をその速さで進めておく（知らせは 10 回/秒。突進は1回ぶんで 0.9m 進む） */
export function runThreats(s, dt) {
  s.avoidAge += dt;
  if (s.avoidAge > 0.25) return;
  for (const a of s.avoid) for (let k = 0; k < 3; k++) a[k] += (a[k + 3] ?? 0) * dt;
}
