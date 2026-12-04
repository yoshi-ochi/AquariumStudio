import { Capacitor } from '@capacitor/core';
import { getCreature } from '../expedition/creatureData.js';
import { loadMany, saveMany } from '../water/waveCache.js';
import { addSpecies, finishSpecies, forgetSpecies } from './remoteSpecies.js';

/**
 * 配信コンテンツ：アプリの審査なしで、新しく作った生き物（写真をトレースした体）を届ける。
 * GitHub Pages の content/index.json を見て、このアプリに入っていない種だけ species/<id>.json を取り寄せ、端末（IndexedDB）に残す。
 * 通信できないときは前回の一覧と端末に残した分で動く。作り方は tools/content/contentPack.mjs。
 * Web版の本番は、ビルドと配信の中身が同じなので読まない。
 */
export const CONTENT_LEVEL = 1; // 新しい体形・部品のコードを足したら上げる（予定種の need と比べる）
const FORMAT = 1;
const PAGES = 'https://yoshi-ochi.github.io/AquariumStudio/content/';
const INDEX_CACHE = 'aq-content-index';

const isApp = () => Capacitor.isNativePlatform() || import.meta.env.MODE === 'app';
const baseUrl = () => import.meta.env.VITE_CONTENT_URL || (isApp() ? PAGES : `${import.meta.env.BASE_URL}content/`);

async function getJson(url, signal) {
  const res = await fetch(url, { cache: 'no-cache', signal });
  if (!res.ok) throw new Error(`${res.status} ${url}`);
  return res.text();
}

function cachedIndex(text) {
  try {
    if (text) localStorage.setItem(INDEX_CACHE, text);
    return JSON.parse(text ?? localStorage.getItem(INDEX_CACHE) ?? 'null');
  } catch {
    return null;
  }
}

/** 起動時に1回。戻り値は加えた種の id */
export async function loadRemoteContent({ timeout = 6000 } = {}) {
  // 開発用：localStorage['aq-content-test'] = 'id,id' で、その種が入っていない古いアプリを再現する
  const test = import.meta.env.DEV ? localStorage.getItem('aq-content-test') : null;
  if (!isApp() && !test) return [];
  if (test) forgetSpecies(test.split(','));
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), timeout);
  try {
    const base = baseUrl();
    const index = cachedIndex(await getJson(`${base}index.json`, ctl.signal).catch(() => null));
    if (index?.v !== FORMAT || !index.species) return [];
    const want = Object.entries(index.species).filter(([id, e]) => !getCreature(id) && (e.need ?? 1) <= CONTENT_LEVEL);
    if (!want.length) return [];
    const key = ([id, e]) => `content:${id}:${e.h}`;
    const kept = await loadMany(want.map(key));
    const fresh = [];
    await Promise.all(
      want.filter((w) => !kept.has(key(w))).map(async (w) => {
        try {
          const text = await getJson(`${base}species/${w[0]}.json?v=${w[1].h}`, ctl.signal);
          JSON.parse(text);
          kept.set(key(w), text);
          fresh.push([key(w), text]);
        } catch {
          /* 届かなかった種は次の起動で */
        }
      }),
    );
    await saveMany(fresh);
    const places = new Map((index.places ?? []).map((d) => [d.id, d]));
    const added = [];
    for (const w of want) {
      if (!kept.has(key(w))) continue;
      try {
        if (addSpecies(JSON.parse(kept.get(key(w))), places)) added.push(w[0]);
      } catch (err) {
        console.warn('配信の生き物を加えられませんでした', w[0], err);
      }
    }
    if (added.length) finishSpecies();
    return added;
  } catch (err) {
    console.warn('配信コンテンツを読めませんでした', err);
    return [];
  } finally {
    clearTimeout(timer);
  }
}
