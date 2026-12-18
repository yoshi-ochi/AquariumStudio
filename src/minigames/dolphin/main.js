import * as MG from '../bridge.js';
import {
  THREE, $, rand, clamp, ease, damp, renderer, scene, camera, camLook, view,
  crowd, updateCrowd, waterMat, makeRing, makeDolphin, orient,
  splash, updateFx, audioInit, getAC, tone, noise, whistle,
} from './world.js';
import { t as tr } from '../../i18n/i18n.js';

/* ---------- constants ---------- */
const BPM = 100, BEAT = 60 / BPM;
const APPROACH = 3 * BEAT;        // リングが出てから合図の拍まで
const START_BEAT = 4, END_BEAT = 44, EARLY = 0.4;   // 本編は約30秒
const GRAV = 20, LAUNCH_X = 3.5, JUMP_VX = 4.7;
const LANES = [-2.6, 0, 2.6];     // 3頭それぞれの奥行き
const TRICKS = ['jump', 'spin', 'flip'];
// リングの色 = 押すボタンの色
const COLOR = { jump: 0xffcc33, spin: 0x4fd1c5, flip: 0xff7aa2 };
// 調整：左・真ん中・右の順にジャンプを2周（2拍おき×6回）。ほぼ真上に跳ぶので、着水が次のリングと重ならない
const CAL_SPOTS = [{ x: -6, dir: -1 }, { x: 0, dir: 1 }, { x: 6, dir: 1 }];
const CAL_FIRST = 4, CAL_ROUNDS = 2, CAL_VX = 1.6, CAL_WIN = 0.35;
const CAL_COUNT = CAL_SPOTS.length * CAL_ROUNDS;

const G = {
  phase: 'title', assist: true, music: true, fever: false,
  excitement: 0, score: 0, combo: 0, maxCombo: 0, trust: 50,
  cnt: { perfect: 0, good: 0, miss: 0 }, endT: 0, endBeat: 0, outT: 0,
  offset: 0,   // 入力の遅れ（秒）。正なら拍より遅れて押す人
  calibrating: false,
};
const OFFSET_KEY = 'dolphinShow.inputOffset';
try { G.offset = clamp(Number(localStorage.getItem(OFFSET_KEY)) || 0, -0.25, 0.25); } catch { /* 保存できない環境 */ }
function saveOffset() { try { localStorage.setItem(OFFSET_KEY, String(G.offset)); } catch { /* noop */ } }
const winScale = () => 0.85 + G.trust / 250;
const perfWin = () => 0.075 * winScale();
const goodWin = () => 0.17 * winScale();   // 早押し側の GOOD
const lateWin = () => 0.28 * winScale();   // 遅れ側の GOOD。人は遅れがちなので早押し側より広くとる
const LATE_MIN = 0.2;                       // 補正値が負でも、拍からこの秒数までは「合図なし」にしない
const vib = (ms) => { if (navigator.vibrate && navigator.userActivation?.hasBeenActive) navigator.vibrate(ms); };

/* ---------- dolphins ---------- */
const dolphins = LANES.map((z, i) => {
  const d = makeDolphin([0x58798f, 0x6f8a96, 0x4a6a8a][i]);
  Object.assign(d, {
    i, z, home: new THREE.Vector3((i - 1) * 2.4, -0.55, 2.2), state: 'idle', side: -1,
    queue: [], qi: 0, note: null, judged: null, k: 1, curve: null, len: 1,
    end: new THREE.Vector3(), coastVel: new THREE.Vector3(),
    air: { t0: 0, x0: 0, y0: 0, vx: 0, vy: 0, a0: 0, T: 1, q: 'miss', type: 'jump', big: false, wetIn: false },
    marker: makeRing(false), ring: makeRing(true),
  });
  d.pos.copy(d.home);
  orient(d, 0, 1.05, 0, 1000, 1);
  return d;
});
const tan = new THREE.Vector3(), tmp = new THREE.Vector3();

/* ---------- song clock（判定は曲の時計で行う） ---------- */
let useAudio = false, songT0 = 0, perfT0 = 0, latency = 0, hiddenAt = 0;
const perfNow = () => performance.now() / 1000;
// 音が実際に聞こえる時刻に合わせるため、出力の遅れを引く
const songNow = () => (useAudio ? getAC().currentTime - songT0 - latency : perfNow() - perfT0);
const inputNow = () => songNow() - G.offset;   // 入力の判定は、補正ぶんずらした時刻で行う
document.addEventListener('visibilitychange', () => {
  const ac = getAC();
  if (document.hidden) { hiddenAt = perfNow(); if (ac && G.phase === 'play') ac.suspend(); }
  else { perfT0 += perfNow() - hiddenAt; if (ac) ac.resume(); }
});

/* ---------- BGM（8分刻みで先読みして鳴らす） ---------- */
const PROG = [[130.81, 164.81, 196.0], [196.0, 246.94, 293.66], [220.0, 261.63, 329.63], [174.61, 220.0, 261.63]];
let musicStep = 0;
function scheduleMusic() {
  if (!useAudio) return;
  const ac = getAC(), ahead = ac.currentTime + 0.25, half = BEAT / 2;
  while (songT0 + musicStep * half < ahead) {
    const st = musicStep++, dl = songT0 + st * half - ac.currentTime, beat = st >> 1;
    if (dl < 0 || beat >= G.endBeat || !G.music) continue;
    const ch = PROG[(beat >> 2) % 4];
    if (st & 1) noise(7000, 0.8, 0.05, 0.06, dl, 'highpass', 0.003);                   // ハイハット
    else {
      tone(130, 45, 0.16, 0.42, 'sine', dl);                                          // キック
      tone(ch[0] / 2, ch[0] / 2, 0.26, 0.2, 'triangle', dl);                          // ベース
      if (beat & 1) noise(1900, 0.7, 0.13, 0.15, dl, 'bandpass', 0.005);              // スネア
    }
    tone(ch[st % 3] * 2, ch[st % 3] * 2, 0.14, 0.045, 'triangle', dl);                // アルペジオ
  }
}

/* ---------- HUD ---------- */
const el = {
  left: $('left'), ex: $('exBar'), exLabel: $('exLabel'), score: $('score'), combo: $('combo'),
  trust: $('trustBar'), judge: $('judge'), hint: $('hint'), prog: $('progBar'),
  overlay: $('overlay'), ovBody: $('ovBody'), start: $('start'), assist: $('assist'), music: $('music'),
  calib: $('calib'),
};
const buttons = [...document.querySelectorAll('#cues button')];
let exShown = -1, wantType = null, hintUntil = 0, time = 0;
function popJudge(text, cls, sub = '') {   // text / sub はコード内の固定文字列と数値だけ
  el.judge.className = '';
  void el.judge.offsetWidth;
  el.judge.innerHTML = sub ? `${text}<small>${sub}</small>` : text;
  el.judge.className = `show ${cls}`;
}
function setHint(text, ttl = 0) {
  el.hint.textContent = text;
  el.hint.classList.toggle('on', !!text);
  hintUntil = ttl ? time + ttl : 0;
}
function markWant(type) {
  if (type === wantType) return;
  wantType = type;
  buttons.forEach((b) => b.classList.toggle('want', G.assist && b.dataset.cue === type));
}
function hudStats() {
  el.score.textContent = G.score.toLocaleString();
  el.combo.textContent = G.combo > 1 ? `${G.combo} COMBO` : '';
  el.trust.style.transform = `scaleX(${G.trust / 100})`;
}
function hudGauge() {
  const v = Math.round(G.excitement);
  if (v === exShown) return;
  exShown = v;
  el.ex.style.transform = `scaleX(${v / 100})`;
  el.exLabel.textContent = G.fever ? 'MAX! ×2' : '';
  el.left.classList.toggle('fever', G.fever);
}
function addExcite(v) {
  G.excitement = clamp(G.excitement + v, 0, 100);
  if (G.excitement >= 100 && !G.fever) { G.fever = true; exShown = -1; noise(1500, 0.5, 1.6, 0.25); }
  if (G.fever && G.excitement < 70) { G.fever = false; exShown = -1; }
}

/* ---------- chart（譜面） ---------- */
// 拍ごとに、手の空いたイルカへ技を割り当てる。後半ほど裏拍・シンクロが増える
function makeChart() {
  const notes = [], free = [0, 0, 0], dirs = [1, -1, 1];
  let last = null, b = START_BEAT;
  const put = (beat, type, i) => {
    notes.push({ beat, t: beat * BEAT, type, di: i, dir: dirs[i] });
    dirs[i] = -dirs[i];
    free[i] = beat + 3;
  };
  const pick = () => {
    let t;
    do { t = TRICKS[(Math.random() * 3) | 0]; } while (t === last && Math.random() < 0.7);
    return (last = t);
  };
  while (b < END_BEAT) {
    const sec = b < 14 ? 0 : b < 28 ? 1 : 2, even = b % 2 === 0;
    const avail = [0, 1, 2].filter((i) => free[i] + 3 <= b);
    if (!avail.length || !(even || Math.random() < [0, 0.3, 0.5][sec])) { b++; continue; }
    if (even && sec > 0 && avail.length >= 2 && Math.random() < 0.22) {     // シンクロ：同じ合図で同時に跳ぶ
      const t = pick();
      avail.forEach((i) => put(b, t, i));
    } else put(b, pick(), avail[(Math.random() * avail.length) | 0]);
    b++;
  }
  const fin = Math.max(END_BEAT, ...free.map((f) => f + 3));               // フィナーレは3頭そろって
  [0, 1, 2].forEach((i) => put(fin, 'jump', i));
  return notes;
}
function makeCalibChart() {
  // 左のリングは奥のイルカ、真ん中は中央、右は手前のイルカが担当。リングはすべて同じ奥行きに並べる
  const notes = [];
  for (let k = 0; k < CAL_COUNT; k++) {
    const s = CAL_SPOTS[k % 3], beat = CAL_FIRST + k * 2;
    notes.push({ beat, t: beat * BEAT, type: 'jump', di: k % 3, dir: s.dir, x: s.x, z: 0, vx: CAL_VX });
  }
  return notes;
}

/* ---------- judge ---------- */
function applyJudge(q, reason) {
  G.cnt[q]++;
  if (q === 'miss') {
    G.combo = 0;
    G.trust = clamp(G.trust - 2, 0, 100);
    addExcite(-8);
    tone(200, 120, 0.2, 0.18, 'triangle');
    vib(50);
  } else {
    G.combo++;
    G.maxCombo = Math.max(G.maxCombo, G.combo);
    G.trust = clamp(G.trust + (q === 'perfect' ? 1 : 0.5), 0, 100);
    G.score += Math.round((q === 'perfect' ? 300 : 150) * (1 + G.excitement / 100) * (G.fever ? 2 : 1));
    vib(q === 'perfect' ? 20 : 10);
  }
  popJudge(q.toUpperCase(), q, reason);
  hudStats();
}
function reward(q) {
  addExcite(q === 'perfect' ? 5 + Math.min(G.combo, 10) * 0.3 : 2.5);
  crowd.cheer = Math.max(crowd.cheer, q === 'perfect' ? 0.8 : 0.4);
  noise(1300, 0.6, 0.5, q === 'perfect' ? 0.12 : 0.06, 0.1);
}
const awaiting = (d) => (d.state === 'approach' || d.state === 'coast') && !d.judged;
const inWindow = (dt) => dt >= -goodWin() && dt <= lateWin();
function resolve(d, t) {
  const n = d.note, dt = t - n.t, a = Math.abs(dt);
  if (!inWindow(dt)) {
    applyJudge('miss', dt < 0 ? 'EARLY' : 'LATE');
    d.judged = 'miss';
    if (d.state === 'coast') launch(d, 'miss', songNow());
    return;
  }
  const q = a <= perfWin() ? 'perfect' : 'good';
  applyJudge(q, q === 'good' ? (dt < 0 ? 'EARLY' : 'LATE') : '');
  d.judged = q;
  if (d.state === 'coast') launch(d, q, songNow());   // 動きは今の時刻から始める
}
function cue(type) {
  if (G.phase !== 'play') return;
  if (G.calibrating) { calCue(); return; }
  const t = inputNow();
  let best = null, bestA = 1e9, other = null, otherA = 1e9;
  for (const d of dolphins) {
    if (!awaiting(d)) continue;
    const a = Math.abs(t - d.note.t);
    if (d.note.type === type) { if (a < bestA) { best = d; bestA = a; } }
    else if (a < otherA) { other = d; otherA = a; }
  }
  // 受付：拍の EARLY 秒前から lateWin 秒後まで（その中で判定する）
  if (best && t - best.note.t >= -EARLY && t - best.note.t <= lateWin()) {
    whistle();
    const nt = best.note.t;
    const group = dolphins.filter((d) => awaiting(d) && d.note.type === type && d.note.t === nt);
    group.forEach((d) => resolve(d, t));       // シンクロは1回の合図でまとめて判定
    if (group.length > 1 && best.judged !== 'miss') setHint('SYNC!', 0.8);
  } else if (other && inWindow(t - other.note.t)) {
    whistle();
    applyJudge('miss', 'WRONG');
    other.judged = 'miss';
    if (other.state === 'coast') launch(other, 'miss', songNow());
  }
}

/* ---------- dolphin actions ---------- */
function hideGuides(d) { d.marker.visible = d.ring.visible = false; }
function startApproach(d, n) {
  // 潜って折り返し、リングの真下から浮上する。n.x / n.z があればその位置、なければ左右の定位置
  const e = -n.dir, V = THREE.Vector3, z = n.z ?? d.z, x = n.x ?? e * LAUNCH_X;
  d.note = n; d.qi++; d.judged = null; d.state = 'approach';
  d.k = Math.exp(rand(-0.2, 0.2));
  const pts = [new V(x + e * 3.9, -2.9, z + 0.9), new V(x + e * 2.1, -2.5, z + 0.3), new V(x, -0.5, z)];
  d.end.copy(pts[2]);
  d.curve = new THREE.CatmullRomCurve3([d.pos.clone(), ...pts], false, 'centripetal');
  d.len = d.curve.getLength();
  d.marker.material.color.setHex(COLOR[n.type]);
  d.ring.material.color.setHex(COLOR[n.type]);
  d.marker.position.set(x + n.dir * 0.6, 0.08, z);     // 鼻先が水面を抜ける位置
  d.ring.position.set(d.marker.position.x, 0.1, z);
  d.ring.scale.set(3.2, 3.2, 1);
  d.marker.visible = true;
  d.ring.visible = G.assist;
}
function finish(d) {
  d.side = d.note.dir;
  d.note = null;
  d.state = 'loiter';
  hideGuides(d);
}
// 空中の軌道は開始時刻から解析的に求める
function launch(d, q, t0) {
  const n = d.note, hit = q !== 'miss', a = d.air;
  d.state = 'air';
  a.q = q; a.type = n.type;
  a.big = hit && G.fever;        // 盛り上がりMAX中は大技
  const H = !hit ? 0.4 : (q === 'perfect' ? 4.2 : 3.0) + (a.big ? 0.8 : 0);
  a.t0 = t0; a.x0 = d.pos.x; a.y0 = d.pos.y;
  a.vy = Math.sqrt(2 * GRAV * Math.max(0, H - a.y0)); // 跳ぶ位置が目標の高さより上でも NaN にしない（コマ落ちでショーが終わらなくなる）
  a.vx = n.dir * (!hit ? 2.4 : n.vx ?? JUMP_VX);
  a.a0 = Math.atan2(a.vy, Math.abs(a.vx));
  a.T = (a.vy + Math.sqrt(a.vy * a.vy + 2 * GRAV * Math.max(0, a.y0 + 0.7))) / GRAV;
  a.wetIn = false;
  hideGuides(d);
  splash(d.pos.x + (hit ? n.dir * 0.5 : 0), d.pos.z, !hit ? 0.3 : q === 'perfect' ? 1 : 0.7);
  if (hit) reward(q);
  if (a.big) setHint('BIG TRICK!', 0.8);
}

function updateDolphin(d, now, dt) {
  const n = d.note;
  let flap = 5;
  if (d.state === 'loiter') {
    const nx = d.queue[d.qi];
    if (nx && now >= nx.t - APPROACH) { startApproach(d, nx); return updateDolphin(d, now, dt); }
    // 出番まで、次に出る側の水中で待つ
    tmp.set(d.side * 6.2, -2.0 + Math.sin(time * 1.3 + d.i) * 0.2, d.z).sub(d.pos);
    const dist = tmp.length();
    if (dist > 0.15) {
      tmp.multiplyScalar(1 / dist);
      d.pos.addScaledVector(tmp, Math.min(dist, 2.6 * dt));
      orient(d, Math.atan2(tmp.x, tmp.z), Math.asin(clamp(tmp.y, -1, 1)), 0, 4, dt);
      flap = 8;
    } else orient(d, d.side > 0 ? -Math.PI / 2 : Math.PI / 2, 0, 0, 3, dt);
  } else if (d.state === 'approach') {
    const s = clamp((now - n.t + APPROACH) / APPROACH, 0, 1), sp = Math.pow(s, d.k);
    d.curve.getPointAt(sp, d.pos);
    d.curve.getTangentAt(sp, tan);
    orient(d, Math.atan2(tan.x, tan.z), Math.asin(clamp(tan.y, -1, 1)), 0, 9, dt);
    flap = 12;
    const sc = 1 + 2.2 * (1 - s);      // 一定の速さで縮む＝拍を読める
    d.ring.scale.set(sc, sc, 1);
    if (now >= n.t) {
      if (d.judged === 'miss') launch(d, 'miss', now);
      else if (d.judged) launch(d, d.judged, n.t);
      else { d.state = 'coast'; d.coastVel.copy(tan).multiplyScalar((d.len * d.k / APPROACH) * 0.35); }
    }
  } else if (d.state === 'coast') {
    // 拍を過ぎても、判定幅のぶんだけ合図を待つ
    d.pos.copy(d.end).addScaledVector(d.coastVel, now - n.t);
    if (G.calibrating) {
      if (now - n.t > CAL_WIN) { popJudge('MISS', 'miss'); d.judged = 'miss'; launch(d, 'miss', now); }
    } else if (now - n.t > Math.max(G.offset + lateWin(), LATE_MIN)) { applyJudge('miss', ''); d.judged = 'miss'; launch(d, 'miss', now); }
  } else if (d.state === 'air') {
    const a = d.air, t = now - a.t0, hit = a.q !== 'miss', vy = a.vy - GRAV * t;
    d.pos.x = a.x0 + a.vx * t;
    d.pos.y = a.y0 + a.vy * t - 0.5 * GRAV * t * t;
    const u = clamp(t / a.T, 0, 1), side = n.dir > 0 ? Math.PI / 2 : -Math.PI / 2;
    let pitch = Math.atan2(vy, Math.abs(a.vx)), roll = 0;
    if (hit && a.type === 'spin') roll = ease(u) * Math.PI * 2 * ((a.q === 'perfect' ? 3 : 2) + (a.big ? 2 : 0));
    if (hit && a.type === 'flip') pitch = a.a0 + (Math.PI * 2 * (a.big ? 2 : 1) - 2 * a.a0) * ease(u);
    orient(d, side, pitch, roll, 20, dt);
    flap = 3;
    if (!a.wetIn && vy < 0 && d.pos.y < 0.3) { a.wetIn = true; splash(d.pos.x, d.pos.z, hit ? 0.9 : 0.3); }
    if (t >= a.T) finish(d);
  } else if (d.state === 'outro') {
    const s = ease(Math.min(G.outT / 2.6, 1));
    d.curve.getPointAt(s, d.pos);
    d.curve.getTangentAt(s, tan);
    if (s < 0.9) orient(d, Math.atan2(tan.x, tan.z), Math.asin(clamp(tan.y, -1, 1)), 0, 6, dt);
    else orient(d, 0, 1.05, 0, 5, dt);
  } else {
    // タイトル／結果：トレーナーの前に並んで顔を出す
    d.pos.x += (d.home.x - d.pos.x) * damp(3, dt);
    d.pos.z += (d.home.z - d.pos.z) * damp(3, dt);
    d.pos.y = d.home.y + Math.sin(time * 2 + d.i * 1.3) * 0.06;
    orient(d, Math.sin(time * 0.7 + d.i) * 0.15, 1.05 + Math.sin(time * 2 + d.i) * 0.05, 0, 5, dt);
    flap = 3;
  }
  d.tail.rotation.x = Math.sin(time * flap + d.i) * 0.4;
}

/* ---------- flow ---------- */
async function startClock(lead) {
  audioInit();
  const ac = getAC();
  if (ac && ac.state !== 'running') await Promise.race([ac.resume().catch(() => {}), new Promise((r) => setTimeout(r, 400))]);
  useAudio = !!ac && ac.state === 'running';   // 音が出せない環境では通常の時計で進める
  latency = useAudio ? (ac.outputLatency || ac.baseLatency || 0) : 0;
  songT0 = useAudio ? ac.currentTime + lead : 0;
  perfT0 = perfNow() + lead;
  musicStep = 0;
}
const busy = () => G.phase === 'play' || G.phase === 'starting';
async function startShow(calib = false) {
  if (busy()) return;
  if (!calib && !MG.begin()) return;
  G.phase = 'starting';
  await startClock(0.15);

  G.calibrating = calib;
  const chart = calib ? makeCalibChart() : makeChart();
  G.endBeat = chart[chart.length - 1].beat + (calib ? 1 : 4);
  G.endT = G.endBeat * BEAT;
  Object.assign(G, { excitement: 0, score: 0, combo: 0, maxCombo: 0, trust: 50, fever: false, cnt: { perfect: 0, good: 0, miss: 0 } });
  for (const d of dolphins) {
    d.queue = chart.filter((n) => n.di === d.i);
    d.qi = 0; d.note = null; d.judged = null;
    d.side = d.queue.length ? -d.queue[0].dir : -1;
    d.state = 'loiter';
    hideGuides(d);
  }
  exShown = -1;
  hudStats();
  setHint('');
  if (calib) { cal.offs = []; calHint(); }
  el.overlay.classList.add('hide');
  G.phase = 'play';
}

/* ---------- calibration（本番と同じ見た目で、左・真ん中・右のジャンプを2周） ---------- */
const cal = { offs: [] };
function median(a) { const o = [...a].sort((x, y) => x - y), m = o.length >> 1; return o.length % 2 ? o[m] : (o[m - 1] + o[m]) / 2; }
function calHint() {
  setHint(`CALIBRATION · JUMP ${cal.offs.length} / ${CAL_COUNT}`);
}
function calCue() {
  const t = songNow();               // 補正前の時刻で測る
  let best = null, bestA = 1e9;
  for (const d of dolphins) {
    if (!awaiting(d)) continue;
    const a = Math.abs(t - d.note.t);
    if (a < bestA) { best = d; bestA = a; }
  }
  if (!best || bestA > CAL_WIN) return;   // 早すぎる入力は数えない
  const off = t - best.note.t;
  cal.offs.push(off);
  whistle();
  vib(15);
  popJudge('OK', 'good');
  calHint();
  best.judged = 'perfect';
  if (best.state === 'coast') launch(best, 'perfect', t);
}
function finishCalib() {
  G.calibrating = false;
  setHint('');
  const n = cal.offs.length;
  let body;
  if (n < 4) {
    body = `<h1>${tr('タイミング調整')}</h1><p>${tr('ジャンプが足りませんでした。もう一度試してください。')}</p>`;
  } else {
    const med = median(cal.offs);
    G.offset = clamp(med, -0.25, 0.25);
    saveOffset();
    body = `<h1>${tr('タイミング調整 完了')}</h1><p>${tr('判定をあなたのタイミングに合わせました。')}</p>`;
  }
  el.ovBody.innerHTML = body;
  el.start.textContent = tr('スタート');
  el.overlay.classList.remove('hide');
}

function startOutro() {
  G.phase = 'outro';
  G.outT = 0;
  markWant(null);
  if (G.calibrating) finishCalib();    // 調整は結果をすぐ出し、イルカはその後ろで戻る
  for (const d of dolphins) {
    hideGuides(d);
    d.curve = new THREE.CatmullRomCurve3([
      d.pos.clone(), new THREE.Vector3(d.pos.x * 0.6, -2.2, 1.0), new THREE.Vector3(d.home.x, -1.4, 2.4), d.home.clone(),
    ], false, 'centripetal');
    d.state = 'outro';
  }
}
function showResult() {
  G.phase = 'result';
  dolphins.forEach((d) => { d.state = 'idle'; });
  const { perfect: p, good: g, miss: m } = G.cnt, total = p + g + m || 1;
  const acc = (p * 2 + g) / (total * 2), rank = acc >= 0.9 ? 'S' : acc >= 0.75 ? 'A' : acc >= 0.5 ? 'B' : 'C';
  el.ovBody.innerHTML = `<h1>RESULT</h1><div class="rank">${rank}</div>
    <table><tr><td>SCORE</td><td>${G.score.toLocaleString()}</td></tr>
    <tr><td>PERFECT / GOOD / MISS</td><td>${p} / ${g} / ${m}</td></tr>
    <tr><td>MAX COMBO</td><td>${G.maxCombo}</td></tr></table>`;
  el.start.textContent = tr('もう一度');
  el.overlay.classList.remove('hide');
  if (MG.hosted) el.overlay.querySelector('.ovBtns').hidden = true;
  MG.finish(G.score, { acc });
}

function update(dt) {
  let now = 0;
  if (G.phase === 'play') {
    now = songNow();
    scheduleMusic();
    addExcite(-(G.fever ? 2 : 1) * dt);
    if (G.calibrating) G.excitement = 0;
    el.prog.style.transform = `scaleX(${clamp(now / G.endT, 0, 1)})`;
  } else if (G.phase === 'outro') {
    G.outT += dt;
    if (G.outT >= 3.2) {
      if (el.overlay.classList.contains('hide')) showResult();
      else { G.phase = 'title'; dolphins.forEach((d) => { d.state = 'idle'; }); }   // 調整の後
    }
  }
  let next = null;
  for (const d of dolphins) {
    updateDolphin(d, now, dt);
    if (awaiting(d) && (!next || d.note.t < next.t)) next = d.note;
  }
  if (G.phase === 'play') {
    markWant(next ? next.type : null);       // アシスト：次に押すボタンを白枠で示す
    if (now > G.endT && dolphins.every((d) => d.state === 'loiter')) startOutro();
  }
  if (hintUntil && time > hintUntil) setHint('');

  hudGauge();
  updateCrowd(time, dt, G.excitement, G.fever);
  updateFx(dt);
  waterMat.uniforms.uTime.value = time;

  let mx = 0, top = 0;
  for (const d of dolphins) { mx += d.pos.x / 3; top = Math.max(top, d.pos.y); }
  const k = damp(3, dt);
  camLook.x += (mx * view.follow - camLook.x) * k;
  camLook.y += (1.2 + top * 0.14 - camLook.y) * k;
  camera.lookAt(camLook);
}

const clock = new THREE.Clock();
function frame() {
  const dt = Math.min(clock.getDelta(), 0.1);
  time += dt;
  update(dt);
  renderer.render(scene, camera);
  requestAnimationFrame(frame);
}

/* ---------- input（キーボード／タッチ共通） ---------- */
const KEYS = { j: 'jump', k: 'spin', l: 'flip' };
window.addEventListener('keydown', (e) => {
  if (e.repeat) return;
  const k = e.key.toLowerCase();
  if (KEYS[k]) cue(KEYS[k]);
  else if ((k === ' ' || k === 'enter') && !el.overlay.classList.contains('hide')) { e.preventDefault(); startShow(false); }
});
buttons.forEach((b) => {
  const type = b.dataset.cue;
  b.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    b.classList.add('down');
    vib(8);
    cue(type);
  });
  const up = () => b.classList.remove('down');
  b.addEventListener('pointerup', up);
  b.addEventListener('pointercancel', up);
  b.addEventListener('pointerleave', up);
  b.addEventListener('contextmenu', (e) => e.preventDefault());
});
el.start.addEventListener('click', () => startShow(false));
el.calib.addEventListener('click', () => startShow(true));
el.assist.addEventListener('click', () => {
  G.assist = !G.assist;
  el.assist.textContent = `ASSIST ${G.assist ? 'ON' : 'OFF'}`;
  for (const d of dolphins) d.ring.visible = G.assist && (d.state === 'approach' || d.state === 'coast');
  const w = wantType;
  wantType = undefined;
  markWant(w);
});
el.music.addEventListener('click', () => {
  G.music = !G.music;
  el.music.textContent = `MUSIC ${G.music ? 'ON' : 'OFF'}`;
});
document.addEventListener('gesturestart', (e) => e.preventDefault());   // iOS のピンチ拡大を止める

hudStats();
updateCrowd(0, 0, 0, false);
frame();

// 動作確認用
window.__show = { G, update, render: () => renderer.render(scene, camera), dolphins, cue, songNow, inputNow, cal, CAL_COUNT, goodWin, lateWin, perfWin, awaiting, BEAT };
