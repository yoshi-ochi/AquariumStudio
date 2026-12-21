import './gachaMotion.css';
import { blockHtml, detailHtml, nameOf } from './rewardBlocks.js';
import { fly } from './rewardReveal.js';
import { sceneHtml, sceneOf, eggHtml, baseHtml } from './gachaScenes.js';
import { t } from '../i18n/i18n.js';

/**
 * ガチャの演出と結果。画面いっぱいに出して、閉じたら resolve する。
 *   playGacha({ cat, entries, previews })   entries は rewardBlocks.js の書き方（引いた順）。cat は景色（gachaScenes.js。区分か 'decor'）
 * 流れ：卵が景色の中に出てくる（空・土・茂み・水面。gachaScenes.js の from）→ 横4列に並ぶ
 *       → 順に揺れて割れ、光って生き物のブロックになる（レア度の色。★4 は長く揺れて光の筋が回る）。
 * 途中のタップで結果まで飛ばし、結果が出たあとはどこをタップしても閉じる（ブロックのタップは詳細）。
 */
const GLOW = { 1: '#7cdc7f', 2: '#5fa8f0', 3: '#b07cf0', 4: '#ffcc3a' };
const BITS = 8;
const GUARD_MS = 350; // 結果が出た直後のタップでは閉じない（押し間違い防止）

/** 景色の中で卵が出る所（画面の幅・地面の高さに対する割合）。奥の列は小さく */
const SPOTS = {
  1: [[0.5, 0.42, 1.25]],
  10: [[0.14, 0.2, 0.74], [0.68, 0.24, 0.74], [0.4, 0.17, 0.74], [0.88, 0.2, 0.74], [0.27, 0.48, 0.86], [0.56, 0.46, 0.86], [0.82, 0.52, 0.86], [0.12, 0.6, 0.94], [0.42, 0.78, 0.94], [0.7, 0.82, 0.94]],
};
const GROUND = 0.4; // 地面の高さ（画面に対して。gacha.css の .gs-ground）

const slotHtml = (e, i, cat, previews) => `<div class="gm-slot r${e.rarity}" style="--glow:${GLOW[e.rarity] ?? GLOW[1]}">
    <div class="gm-pop"><div class="gm-clip"><div class="gm-rise"><div class="gm-egg">${eggHtml(cat)}</div></div></div>${baseHtml(cat)}<div class="gm-bits">${Array.from({ length: BITS }, (_, k) => `<i style="--x:${Math.round((k - (BITS - 1) / 2) * 13)}px;--y:${-34 - ((k * 29) % 44)}px"></i>`).join('')}</div></div>
    <div class="gm-flash"></div>
    <div class="gm-prize">${blockHtml(e, i, previews)}<small>${nameOf(e)}</small></div>
  </div>`;

export function playGacha({ cat, entries, previews }) {
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  return new Promise((resolve) => {
    const scene = sceneOf(cat);
    const el = document.createElement('div');
    el.id = 'gacha-motion';
    el.className = `gm-from-${scene.from} ${entries.length > 1 ? 'gm-many' : 'gm-one'}`;
    el.tabIndex = -1;
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-label', t('ガチャの結果'));
    el.style.setProperty('--bit', scene.bits);
    el.innerHTML = `${sceneHtml(cat)}<div class="gm-dim"></div><div class="gm-rays"></div>
      <div class="gm-box"><div class="gm-grid">${entries.map((e, i) => slotHtml(e, i, cat, previews)).join('')}</div><div class="rw-detail" hidden></div></div>
      <small class="gm-hint">${t('タップでスキップ')}</small>`;
    document.body.append(el);
    const slots = [...el.querySelectorAll('.gm-slot')];
    const rays = el.querySelector('.gm-rays');
    const detail = el.querySelector('.rw-detail');
    let doneAt = 0;
    let picked = -1;
    let wake = null;
    let timer = 0;
    const wait = (ms) => new Promise((r) => {
      wake = r;
      timer = setTimeout(r, ms);
    });

    /** 結果が全部出た（飛ばしたときも） */
    const finish = () => {
      if (doneAt) return;
      doneAt = performance.now();
      clearTimeout(timer);
      wake?.();
      el.classList.add('gm-done', 'gm-gather');
      slots.forEach((s) => s.classList.add('out', 'open'));
      el.querySelector('.gm-hint').textContent = t('タップで閉じる');
      el.focus({ preventScroll: true });
    };
    const close = () => {
      fly([...el.querySelectorAll('.rw-block')], entries);
      el.classList.add('gm-out');
      setTimeout(() => el.remove(), 180);
      resolve();
    };
    const pick = (i) => {
      picked = i;
      detail.hidden = i < 0;
      if (i >= 0) detail.innerHTML = detailHtml(entries[i]);
      el.querySelectorAll('.rw-block').forEach((b) => b.classList.toggle('on', +b.dataset.i === i));
    };
    el.addEventListener('click', (e) => {
      if (el.classList.contains('gm-out')) return;
      if (!doneAt) {
        el.classList.add('gm-now');
        return finish();
      }
      const b = e.target.closest('.rw-block');
      if (b) return pick(picked === +b.dataset.i ? -1 : +b.dataset.i);
      if (performance.now() - doneAt > GUARD_MS) close();
    });
    el.addEventListener('keydown', (e) => e.key === 'Escape' && (doneAt ? close() : finish()));

    if (still) {
      el.classList.add('gm-now');
      return finish();
    }
    // 並ぶ所から、景色の中の出る所へずらしておく
    const spots = SPOTS[entries.length] ?? SPOTS[10];
    slots.forEach((s, i) => {
      const r = s.getBoundingClientRect();
      const [x, y, k] = spots[i % spots.length];
      s.style.transform = `translate(${x * innerWidth - (r.left + r.width / 2)}px, ${innerHeight * (1 - GROUND + GROUND * y) - r.bottom}px) scale(${k})`;
      s.style.zIndex = Math.round(y * 100);
    });

    (async () => {
      const many = slots.length > 1;
      await wait(350);
      for (const s of slots) {
        if (doneAt) return;
        s.classList.add('out');
        await wait(many ? 150 : 0);
      }
      await wait(1250);
      if (doneAt) return;
      // 並ぶ
      el.classList.add('gm-gather');
      slots.forEach((s, i) => {
        s.style.transitionDelay = `${i * 35}ms`;
        s.style.transform = '';
      });
      await wait(many ? 1200 : 750); // 並び終わる（最後の1個は 0.87 秒後に着く）まで待つ
      // 順に割れる。★4 は長くためる（全部が ★4 の10連では、ためずに続ける）
      const lead = !many || entries.some((e) => e.rarity < 4);
      for (const [i, s] of slots.entries()) {
        if (doneAt) return;
        const { rarity } = entries[i];
        const shake = many ? (rarity >= 4 && lead ? 900 : 260) : 500 + rarity * 170;
        s.style.setProperty('--shake', `${shake}ms`);
        s.classList.add('shake');
        await wait(shake);
        if (doneAt) return;
        s.classList.add('open');
        if (rarity >= 4) {
          const r = s.getBoundingClientRect();
          Object.assign(rays.style, { left: `${r.left + r.width / 2}px`, top: `${r.top + r.height / 2}px` });
          rays.classList.remove('on');
          void rays.offsetWidth;
          rays.classList.add('on');
        }
        await wait(many ? (rarity >= 4 && lead ? 700 : 170) : 650);
      }
      if (!doneAt) await wait(200);
      finish();
    })();
  });
}
