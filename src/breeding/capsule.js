import { getCreature } from '../expedition/creatureData.js';
import { expecting } from './breedData.js';
import { juvenileShot } from './juvenileShots.js';
import { motherShot } from './motherScene.js';
import { parentPose } from './nurseryPose.js';

/** 育成カプセルの絵（ガラスの筒の中に、段階に合わせて親・卵・稚魚を描く）。中身は CSS（breed.css）で並べる */
const EGGS = [[34, 70, 7], [50, 75, 8], [65, 69, 7], [42, 58, 6], [57, 57, 7], [50, 44, 5]];
const BUBBLES = [[28, 62, 2.2], [72, 48, 1.8], [36, 36, 1.6], [66, 30, 2]];

const glass = (inner, deep) => `<svg viewBox="0 0 100 112" aria-hidden="true">
  <rect x="18" y="14" width="64" height="78" rx="22" fill="${deep ? '#1b3f63' : '#c9eefa'}"/>
  <path d="M18 34 Q34 29 50 34 T82 34 V70 a22 22 0 0 1 -22 22 H40 a22 22 0 0 1 -22 -22Z" fill="${deep ? '#24598a' : '#8fd8ee'}"/>
  ${BUBBLES.map(([x, y, r]) => `<circle class="cap-bub" cx="${x}" cy="${y}" r="${r}" fill="#fff" opacity=".75"/>`).join('')}${inner}
  <rect x="18" y="14" width="64" height="78" rx="22" fill="none" stroke="${deep ? '#7fb6dd' : '#5aa9c4'}" stroke-width="2.500"/>
  <path d="M27 32v34" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".6"/>
  <rect x="26" y="5" width="48" height="13" rx="5" fill="${deep ? '#6a4fb0' : '#2f7aa3'}"/>
  <rect x="20" y="88" width="60" height="16" rx="5" fill="${deep ? '#4b3787' : '#0f3550'}"/>
  <circle cx="50" cy="96" r="3" fill="#63d7e6"/></svg>`;

const eggs = `<g class="cap-eggs">${EGGS.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#ffc98a" stroke="#e08a3a" stroke-width="1.200"/><circle cx="${x + 1.5}" cy="${y + 1}" r="${r * 0.32}" fill="#5a3a28"/>`).join('')}</g>`;

/** 妊娠・出産の段階：カプセルに入れず、水の中（陸の種は敷材の上）にお腹の大きい親を1頭 */
const scene = (dry, deep) => `<svg viewBox="0 0 100 112" aria-hidden="true">${dry
  ? '<ellipse cx="50" cy="82" rx="42" ry="11" fill="#d9c39a"/>'
  : `<ellipse cx="50" cy="58" rx="46" ry="38" fill="${deep ? '#24598a' : '#a6e0f1'}"/>${BUBBLES.map(([x, y, r]) => `<circle class="cap-bub" cx="${x}" cy="${y}" r="${r}" fill="#fff" opacity=".75"/>`).join('')}`}</svg>`;

/** job が無ければ空のカプセル */
export function capsuleArt(previews, job, deep) {
  if (!job) return `<span class="cap-art">${glass('<path d="M50 48v20M40 58h20" stroke="#fff" stroke-width="5" stroke-linecap="round"/>', deep)}</span>`;
  const src = previews.get(`creature:${job.id}`) ?? '';
  const img = (cls, url = src) => `<img class="${cls}" src="${url}" alt="">`;
  const rare = `r${getCreature(job.id)?.rarity ?? 1}`;
  if (expecting(job)) return `<span class="cap-art ${rare}">${scene(parentPose(job.id) === 'dry', deep)}${img('cap-mom', motherShot(job.id) || src)}</span>`;
  const showEggs = job.stage === 1;
  const fry = job.stage === 2 ? juvenileShot(job.id) || src : ''; // 幼体の画像（撮れるまでと、モデルの無い種は親の画像）
  const fish = job.stage === 2 ? ['f1', 'f2', 'f3'].map((k) => img(`cap-fry ${k}`, fry)).join('') : showEggs ? '' : `${img('cap-pa a')}${img('cap-pa b')}`;
  return `<span class="cap-art ${rare}">${glass(showEggs ? eggs : '', deep)}${fish}</span>`;
}
