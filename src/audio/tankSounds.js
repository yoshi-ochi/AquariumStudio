import { VOICES } from './audioData.js';
import { VOICE_FNS } from './voices.js';
import { hiss, filter, osc, env } from './synthKit.js';
import { getCreature } from '../expedition/creatureData.js';

/**
 * 水槽を見ている間の音（#353）。見ている水槽だけ鳴らす。
 *   ・流れ（look.flow がオン）：せせらぎの水音と小さな泡の音。強さ（strength）で大きさと明るさが変わる
 *   ・鳴く生き物（audioData.js の VOICES）：声の種類ごとに、gap の間のランダムな間隔で鳴く。同じ声の種が多いほど詰まる
 * 鳴らす音が何もない水槽では active が false。
 */
const RECHECK = 0.5; // 水槽の中身を数え直す間隔（秒）
const FLOW_FADE = 1.2;

export class TankSounds {
  constructor(core, dest) {
    Object.assign(this, { core, dest });
    this.tank = null;
    this.voices = []; // { kind, p, gap, n, next }
    this.flow = 0; // 流れの強さ（0 = なし）
    this.flowNodes = null;
    this._check = 0;
    this.r = Math.random;
  }

  /** 鳴らす音があるか（BGM を下げるのに使う） */
  get active() {
    return !!this.tank && (this.flow > 0 || this.voices.length > 0);
  }

  /** 見ている水槽（見ていなければ null） */
  setTank(tank) {
    if (tank === this.tank) return;
    this.tank = tank;
    this._check = 0;
    this.voices = [];
  }

  _scan(now) {
    const tank = this.tank;
    const flow = tank?.userData.flow;
    this.flow = flow ? flow.strength : 0;
    const counts = new Map();
    for (const [id, n] of Object.entries(tank?.userData.creatures ?? {})) {
      const v = n > 0 && getCreature(id) && VOICES[id];
      if (!v) continue;
      const key = `${v.kind}:${v.p}`;
      const c = counts.get(key) ?? { ...v, n: 0 };
      c.n += n;
      counts.set(key, c);
    }
    const old = new Map(this.voices.map((v) => [`${v.kind}:${v.p}`, v]));
    this.voices = [...counts.entries()].map(([key, v]) => ({ ...v, next: old.get(key)?.next ?? now + this._gap(v) * 0.4 }));
  }

  /** 次に鳴くまで：gap の間でランダム。数が多いほど √ で詰める（2.5 秒より短くしない） */
  _gap(v) {
    const [a, b] = v.gap;
    return Math.max(2.5, (a + (b - a) * this.r()) / Math.sqrt(Math.max(1, v.n)));
  }

  /** 毎コマ */
  tick(dt) {
    const ctx = this.core.ctx;
    if (!ctx || !this.core.running) return;
    const now = ctx.currentTime;
    if ((this._check -= dt) <= 0) {
      this._check = RECHECK;
      if (this.tank) this._scan(now);
      else {
        this.flow = 0;
        this.voices = [];
      }
    }
    this._flowTick(ctx, now);
    for (const v of this.voices) {
      if (now < v.next) continue;
      const end = VOICE_FNS[v.kind]?.(ctx, this.dest, now + 0.05, v.p * (0.94 + this.r() * 0.12), this.r) ?? now;
      v.next = Math.max(now + this._gap(v), end + 0.5); // 長い声は、鳴き終わってから次
    }
  }

  // ---- 流れの音 ----------------------------------------------------------------
  _flowBuild(ctx) {
    const out = ctx.createGain();
    out.gain.value = 0;
    out.connect(this.dest);
    const bp = filter(ctx, out, 'bandpass', 1100, 0.8);
    const lp = filter(ctx, out, 'lowpass', 320, 0.7);
    const lpGain = ctx.createGain();
    lpGain.gain.value = 0.9;
    lp.disconnect();
    lp.connect(lpGain);
    lpGain.connect(out);
    const src = hiss(ctx, bp, ctx.currentTime, ctx.currentTime + 1e6);
    src.connect(lp);
    this.flowNodes = { out, bp, src, stopAt: 0 };
  }

  _flowTick(ctx, now) {
    const s = this.tank ? this.flow : 0;
    if (s > 0 && !this.flowNodes) this._flowBuild(ctx);
    const f = this.flowNodes;
    if (!f) return;
    const level = s > 0 ? 0.06 + 0.16 * s : 0;
    f.out.gain.setTargetAtTime(level, now, FLOW_FADE / 3);
    if (s <= 0) {
      // 消えきったら止めて捨てる（音のない間に計算しない）
      f.stopAt ||= now + FLOW_FADE * 2;
      if (now > f.stopAt) {
        f.src.stop();
        f.out.disconnect();
        this.flowNodes = null;
      }
      return;
    }
    f.stopAt = 0;
    // せせらぎ：水音の明るさをゆっくり揺らす
    if (this.r() < 0.12) f.bp.frequency.setTargetAtTime(700 + (500 + 600 * s) * this.r(), now, 0.25);
    // 泡の「ポコッ」：強いほど多い
    if (this.r() < (0.03 + 0.1 * s) * 0.5) {
      const t = now + 0.02;
      const fr = 260 + 380 * this.r();
      osc(ctx, env(ctx, f.out, t, 0.004, 0.03, 0.04, 0.5 + this.r() * 0.4), t, t + 0.1, 'sine', [[0, fr], [0.05, fr * 2.2]]);
    }
  }
}
