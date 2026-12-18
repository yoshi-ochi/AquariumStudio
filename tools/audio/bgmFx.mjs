/**
 * 館内 BGM の効果と仕上げ（#353）：ディレイ・リバーブ・ループの折り返し・音量の仕上げ・WAV の書き出し。
 */
import { SR } from './bgmSynth.mjs';

/** 左右を行き来するディレイ。返す音は高い音を丸める。結果は dry に足し、一部をリバーブへ送る */
export function pingPong(bus, time, feedback) {
  const d = Math.round(time * SR);
  const bl = new Float32Array(d);
  const br = new Float32Array(d);
  let lpL = 0;
  let lpR = 0;
  for (let i = 0, k = 0; i < bus.n; i++, k = (k + 1) % d) {
    const ol = bl[k];
    const or = br[k];
    lpL += (or - lpL) * 0.35;
    lpR += (ol - lpR) * 0.35;
    bl[k] = bus.delL[i] + bus.delR[i] * 0.5 + lpL * feedback;
    br[k] = bus.delR[i] * 0.5 + lpR * feedback;
    bus.dryL[i] += ol * 0.6;
    bus.dryR[i] += or * 0.6;
    bus.revL[i] += ol * 0.4;
    bus.revR[i] += or * 0.4;
  }
}

const COMBS = [1116, 1188, 1277, 1356, 1422, 1491, 1557, 1617];
const ALLPASS = [556, 441, 341, 225];
/** リバーブ（Freeverb の形）。1チャンネル分を返す */
function reverbChannel(input, spread, room, damp) {
  const out = new Float32Array(input.length);
  for (const len of COMBS) {
    const buf = new Float32Array(len + spread);
    let k = 0;
    let store = 0;
    for (let i = 0; i < input.length; i++) {
      const y = buf[k];
      store = y * (1 - damp) + store * damp;
      buf[k] = input[i] * 0.015 + store * room;
      out[i] += y;
      if (++k >= buf.length) k = 0;
    }
  }
  for (const len of ALLPASS) {
    const buf = new Float32Array(len + spread);
    let k = 0;
    for (let i = 0; i < out.length; i++) {
      const b = buf[k];
      const x = out[i];
      out[i] = b - x;
      buf[k] = x + b * 0.5;
      if (++k >= buf.length) k = 0;
    }
  }
  return out;
}

const rms = (a) => {
  let s = 0;
  for (let i = 0; i < a.length; i++) s += a[i] * a[i];
  return Math.sqrt(s / a.length);
};

/** リバーブを掛けて dry に混ぜる。wet：そのままの音に対する響きの大きさ（比） */
export function reverb(bus, { room = 0.94, damp = 0.38, wet = 0.5 } = {}) {
  const mono = new Float32Array(bus.n);
  for (let i = 0; i < bus.n; i++) mono[i] = (bus.revL[i] + bus.revR[i]) * 0.5;
  const wl = reverbChannel(mono, 0, room, damp);
  const wr = reverbChannel(mono, 23, room, damp);
  const g = (wet * (rms(bus.dryL) + rms(bus.dryR))) / (rms(wl) + rms(wr) + 1e-12);
  for (let i = 0; i < bus.n; i++) {
    bus.dryL[i] += wl[i] * g;
    bus.dryR[i] += wr[i] * g;
  }
}

/** ループにする：曲の長さより後ろにはみ出た余韻を、頭に足す（最後から最初へ切れ目なくつながる） */
export function foldLoop(bus, loopLen) {
  const fold = (a) => {
    const out = a.slice(0, loopLen);
    for (let i = loopLen; i < a.length; i++) out[(i - loopLen) % loopLen] += a[i];
    return out;
  };
  return [fold(bus.dryL), fold(bus.dryR)];
}

/**
 * 仕上げ：低すぎる音を切り、高い音を丸め、音量をそろえる。フィルターは曲の終わりの1秒で慣らしてから掛ける（ループの頭で音が変わらない）
 * @returns {{ peakDb: number, rmsDb: number, seam: number }}
 */
export function master(ch, { lowpass = 6500, highpass = 28, targetRmsDb = -20, ceilingDb = -1.5 } = {}) {
  const n = ch[0].length;
  const aL = 1 - Math.exp((-2 * Math.PI * lowpass) / SR);
  const aH = 1 - Math.exp((-2 * Math.PI * highpass) / SR);
  for (const a of ch) {
    let l1 = 0;
    let l2 = 0;
    let h = 0;
    const step = (x) => {
      h += (x - h) * aH;
      l1 += (x - h - l1) * aL;
      l2 += (l1 - l2) * aL;
      return l2;
    };
    for (let i = n - SR; i < n; i++) step(a[i]);
    for (let i = 0; i < n; i++) a[i] = step(a[i]);
  }
  const g = 10 ** (targetRmsDb / 20) / ((rms(ch[0]) + rms(ch[1])) / 2);
  const ceil = 10 ** (ceilingDb / 20);
  let peak = 0;
  for (const a of ch) {
    for (let i = 0; i < n; i++) {
      // 天井の手前からなだらかに抑える
      const x = a[i] * g;
      const ax = Math.abs(x);
      const knee = ceil * 0.7;
      const y = ax <= knee ? x : Math.sign(x) * (knee + (ceil - knee) * Math.tanh((ax - knee) / (ceil - knee)));
      a[i] = y;
      if (Math.abs(y) > peak) peak = Math.abs(y);
    }
  }
  // つなぎ目：最後と最初の標本の差が、ふつうの隣どうしの差の何倍か
  let mean = 0;
  for (let i = 1; i < n; i++) mean += Math.abs(ch[0][i] - ch[0][i - 1]);
  mean /= n - 1;
  return { peakDb: 20 * Math.log10(peak), rmsDb: 20 * Math.log10((rms(ch[0]) + rms(ch[1])) / 2), seam: Math.abs(ch[0][0] - ch[0][n - 1]) / mean };
}

/** 16bit・ステレオの WAV にする（丸めの前にごく小さな雑音を足して、消え際のざらつきを防ぐ） */
export function wav(ch, rand) {
  const n = ch[0].length;
  const buf = Buffer.alloc(44 + n * 4);
  buf.write('RIFF', 0);
  buf.writeUInt32LE(36 + n * 4, 4);
  buf.write('WAVEfmt ', 8);
  buf.writeUInt32LE(16, 16);
  buf.writeUInt16LE(1, 20);
  buf.writeUInt16LE(2, 22);
  buf.writeUInt32LE(SR, 24);
  buf.writeUInt32LE(SR * 4, 28);
  buf.writeUInt16LE(4, 32);
  buf.writeUInt16LE(16, 34);
  buf.write('data', 36);
  buf.writeUInt32LE(n * 4, 40);
  for (let i = 0; i < n; i++) {
    for (let c = 0; c < 2; c++) {
      const v = ch[c][i] * 32767 + (rand() - rand()) * 0.5;
      buf.writeInt16LE(Math.max(-32768, Math.min(32767, Math.round(v))), 44 + i * 4 + c * 2);
    }
  }
  return buf;
}
