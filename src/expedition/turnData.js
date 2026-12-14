/**
 * 魚の旋回の数値（lifeTurn.js が使う）。
 * もとにした知見（書誌は DOI で確かめた。数値そのものは見た目で合わせている）：
 *   ・向きを変えるときは頭から先に向き、体が C 字に曲がってから伸びる。角速度は立ち上がって収まる（一定ではない）
 *     Wu ほか 2007「Routine turning maneuvers of koi carp」J. Exp. Biol. 210:4379（doi:10.1242/jeb.009787）
 *     Domenici・Blake 1997「The kinematics and performance of fish fast-start swimming」J. Exp. Biol. 200:1165（doi:10.1242/jeb.200.8.1165）
 *   ・硬骨魚は水平に曲がるとき体をほとんど傾けない（傾きは付けない）
 *     Webb 2002「Control of posture, depth, and swimming trajectories of fishes」Integr. Comp. Biol. 42:94（doi:10.1093/icb/42.1.94）
 *   ・群れの折り返しは、速さが落ちてから前の個体から順に伝わる（曲がり角の手前で減速する）
 *     Lecheval ほか 2018「Social conformity and propagation of information in collective U-turns of fish schools」Proc. R. Soc. B 285:20180251（doi:10.1098/rspb.2018.0251）
 */
export const TURN = {
  rate: 4, // 角速度の上限 ＝ 個体の舵の速さ（lifeMotion.js の m.turn。体長20cmで1.2）× これ（ラジアン/秒）
  rateMin: 2,
  rateMax: 9,
  pull: 4.5, // 目標の向きとのずれを詰める強さ（1/秒）
  lag: 0.07, // 角速度の立ち上がりの時定数（秒）
  bend: 0.5, // 体の曲がり ÷（道の曲率 × 体長）。0.5 で体が道の円弧にちょうど沿う
  bendMax: 0.4, // 曲がりの上限（尾の先が体長の約0.2倍ずれる）
  bendRate: 7, // 曲がりが追いつく速さ（1/秒）
  slow: 0.4, // 曲がりの計算に使う速さの下限（巡航の速さに対する割合。止まっていても曲がりすぎない）
  path: 0.7, // 周回の曲がり角で使う角速度の上限（rate に対する割合）
  pathMin: 0.6, // 曲がり角でも、これより遅くはしない（もとの速さに対する割合）
  lead: 0.35, // 曲がり角のどれだけ手前から減速するか（道の角度）
  brake: 5, // 減速する速さ（1/秒）
  accel: 1.8, // 抜けてから加速する速さ（1/秒）
  archRate: 9, // 上下の弓なり（跳躍のあいだの体の反り。lifeLeap.js）が追いつく速さ（1/秒）
  kickRate: 14, // 尾の振り幅の倍率が追いつく速さ（1/秒）
};
