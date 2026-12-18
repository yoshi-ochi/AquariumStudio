import { createSchool, stepSchool, setAvoid } from './schoolSim.js';
import { packSchool, summarize, STRIDE } from './schoolPack.js';

/**
 * 群れの計算の Worker（試作）。全部の群れを決まった回数（hz）で進め、位置と速度を Int16 に詰めて送る。
 * 送ったバッファーは表示側が使い終わったら返してくる（recycle）ので、使い回す（毎回の確保をしない）。
 *   受け取る：init { id, o, hz } ・ pause { id, on } ・ drop { id } ・ recycle { id, buf } ・ avoid { id, p }（捕食者の一覧。schoolSim.js の setAvoid）
 *   送る    ：frame { id, t, buf, ms, sum }（ms は計算にかかった時間、sum は群れのまとめ schoolPack.js の summarize。0.25 秒ごと）
 */
const schools = new Map();
let timer = 0;
let hz = 24;

function tick() {
  const dt = 1 / hz;
  for (const [id, e] of schools) {
    if (e.paused) continue;
    stepSchool(e.s, dt);
    const buf = e.pool.pop() ?? new ArrayBuffer(e.s.n * STRIDE * 2);
    packSchool(e.s, new Int16Array(buf));
    const sum = e.s.tick % 6 === 0 ? summarize(e.s) : null;
    self.postMessage({ type: 'frame', id, t: e.s.time, buf, ms: e.s.ms, sum }, [buf]);
  }
}

self.onmessage = ({ data: m }) => {
  if (m.type === 'init') {
    hz = m.hz ?? hz;
    schools.set(m.id, { s: createSchool(m.o), pool: [], paused: false });
    if (!timer) timer = setInterval(tick, 1000 / hz);
  } else if (m.type === 'pause') {
    const e = schools.get(m.id);
    if (e) e.paused = m.on;
  } else if (m.type === 'avoid') {
    const e = schools.get(m.id);
    if (e) setAvoid(e.s, m.p);
  } else if (m.type === 'recycle') {
    const e = schools.get(m.id);
    if (e && e.pool.length < 3) e.pool.push(m.buf);
  } else if (m.type === 'drop') {
    schools.delete(m.id);
    if (!schools.size && timer) {
      clearInterval(timer);
      timer = 0;
    }
  }
};
