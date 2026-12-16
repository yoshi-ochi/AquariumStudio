// 群れの計算結果（schoolSim.js）を描画に渡す形に詰める。THREE を使わないので Worker でも動く

/** 詰める範囲：位置は水槽の箱（中心と半幅）、速度は vs（m/秒）を 1 として Int16 にする */
export const packScale = (box, cruise) => ({ center: [box.cx, (box.y0 + box.y1) / 2, 0], half: [box.hx, Math.max(1e-3, (box.y1 - box.y0) / 2), box.hz], vs: cruise * 2.5 });

/** 位置・速度を Int16（x,y,z,vx,vy,vz を並べる）に詰める */
export function packSchool(s, out) {
  const { n, p, v } = s;
  const { center, half, vs } = packScale(s.box, s.cruise);
  const q = (x) => Math.max(-32767, Math.min(32767, Math.round(x * 32767)));
  for (let i = 0; i < n; i++) {
    const i3 = i * 3;
    const o = i * 6;
    out[o] = q((p[i3] - center[0]) / half[0]);
    out[o + 1] = q((p[i3 + 1] - center[1]) / half[1]);
    out[o + 2] = q((p[i3 + 2] - center[2]) / half[2]);
    out[o + 3] = q(v[i3] / vs);
    out[o + 4] = q(v[i3 + 1] / vs);
    out[o + 5] = q(v[i3 + 2] / vs);
  }
  return out;
}
