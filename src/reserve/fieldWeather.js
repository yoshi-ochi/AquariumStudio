/**
 * 保護区のフィールドの風（天気）。区画ごとの風速の幅（fieldData.js の air.wind [弱, 強] m/s）の中を、数分かけてゆっくり強まったり弱まったりする。
 * 風につれて変わる物：
 *   風の波の高さ（windAmp）：その区画のふだんの風（幅のまん中）で 1。発達した風浪の波高は風速の2乗に比例するが、50m のフィールドでは
 *     吹き続ける距離が短く育ち切らないので、1.5 乗にして 0.5〜1.35 倍に収める
 *   白波（foam 0〜1）：ビューフォート風力階級の目安どおり、風力3（3.4m/s〜）で頂がところどころ白く砕け始め、風力5（8〜10.7m/s）で白波が一面に出る
 *   雲（cloud 0〜1）：風が強いほど多い（見た目のため）
 */
const smooth = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

export class Weather {
  constructor(f, seed = 1) {
    const [lo, hi] = f.air.wind ?? [2, 6];
    Object.assign(this, { lo, hi, mid: (lo + hi) / 2, ph: (seed % 997) * 0.37, fixed: null });
  }

  /** time（秒）の風。fixed を入れるとその風速のまま（開発用 __field.setWind） */
  at(time) {
    // 周期の違う3つの波を重ねて、同じ並びが繰り返さないようにする（およそ 3〜9 分で強弱が入れ替わる）
    const t = time + this.ph * 100;
    const n = 0.5 + 0.28 * Math.sin(t * 0.011 + this.ph) + 0.15 * Math.sin(t * 0.027 + 1.3) + 0.07 * Math.sin(t * 0.071 + 2.1);
    const u = this.fixed ?? this.lo + (this.hi - this.lo) * Math.min(1, Math.max(0, n));
    return {
      u,
      amp: Math.min(1.35, Math.max(0.5, (u / this.mid) ** 1.5)),
      foam: smooth(3.4, 10.7, u),
      cloud: 0.25 + 0.75 * smooth(this.lo, this.hi + 2, u),
    };
  }
}
