/** 画像の余白を除いた範囲 [x, y, w, h] と、泳ぐ向きを水平に見せる傾き */
const U = -0.24;
export const SPRITES = {
  mendako: { box: [64,65,135,92], tilt: 0 },
  chochin: { box: [71,55,136,100], tilt: 0 },
  hotaruika: { box: [64,72,154,52], tilt: -0.2 },
  sakuraebi: { box: [40,62,182,76], tilt: 0 },
  houraieso: { box: [59,72,157,69], tilt: U },
  atolla: { box: [76,22,107,132], tilt: 0 },
  fukurounagi: { box: [53,58,170,88], tilt: 0 },
  daiougusoku: { box: [51,73,162,80], tilt: 0 },
  shigiunagi: { box: [52,77,173,52], tilt: 0 },
  rabuka: { box: [49,75,174,49], tilt: 0 },
  daiou: { box: [50,81,173,47], tilt: U },
  harisenbon: { box: [65,58,152,82], tilt: U },
};
