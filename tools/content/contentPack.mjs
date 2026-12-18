/**
 * 配信コンテンツ（アプリの審査なしで届ける生き物のデータ）を組み立てる。
 * vite.config.js のプラグインが、Web版のビルドで dist/content/ に書き出す（GitHub Pages に載る）。開発サーバーでは /content/ で返す。
 *
 * content/index.json          … { v, places: [新しい採取地], species: { id: { h: 中身のハッシュ, need: 必要なアプリの段階 } } }
 * content/species/<id>.json   … { def: 生き物の定義, anatomy, lite, methods, note, beh, at: [捕れる採取地] }
 *
 * 載せるのは、写真をトレースした体（ANATOMY[id]。データだけで組み立てられる）を持つ種だけ。
 * 組み立てのコードで作る種（model: true のウミウシなど）はアプリの更新で届ける。
 * 新しい体形や部品のコードが要る種は、予定種の項目に need: 2 などを付け、src/content/remoteContent.js の CONTENT_LEVEL を上げたアプリで受け取る。
 */
import crypto from 'node:crypto';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const load = (p) => import(pathToFileURL(path.join(ROOT, p)).href);

export const FORMAT = 1;
const hash = (s) => crypto.createHash('sha1').update(s).digest('base64url').slice(0, 12);

/** 関数や undefined が混じると JSON で失われるので、配信しない */
function jsonSafe(v) {
  if (v === undefined || typeof v === 'function' || typeof v === 'symbol' || typeof v === 'bigint') return false;
  if (typeof v === 'number') return Number.isFinite(v);
  if (v && typeof v === 'object') return Object.values(v).every(jsonSafe);
  return true;
}

export async function buildContentPack() {
  const { CREATURES, DESTINATIONS, HIDDEN_PLACES } = await load('src/expedition/creatureData.js');
  const { ANATOMY } = await load('src/expedition/creatureAnatomy.js');
  const { PLANNED, NEW_PLACES } = await load('src/expedition/speciesRoster.js');
  const { SPECIES_METHODS } = await load('src/expedition/fishingData.js');
  const { NOTES } = await load('src/expedition/creatureNotes.js');
  const { SCI, AKA } = await load('src/expedition/speciesSci.js');
  const { ID_BEH } = await load('src/expedition/behaviorData.js');

  const planned = new Map(PLANNED.map((p) => [p.id, p]));
  const places = [...DESTINATIONS, ...HIDDEN_PLACES];
  const files = new Map();
  const species = {};
  const skipped = [];
  for (const c of CREATURES) {
    const anatomy = ANATOMY[c.id];
    if (!anatomy) continue;
    const def = structuredClone(c);
    def.sci ??= SCI[c.id];
    if (AKA[c.id]) def.aka ??= AKA[c.id];
    const entry = {
      def,
      anatomy,
      lite: ANATOMY[`${c.id}__lite`],
      methods: SPECIES_METHODS[c.id],
      note: NOTES[c.id],
      beh: ID_BEH[c.id],
      at: places.filter((d) => d.pool.includes(c.id)).map((d) => d.id),
    };
    if (!jsonSafe(JSON.parse(JSON.stringify(entry))) || !jsonSafe(anatomy)) {
      skipped.push(c.id);
      continue;
    }
    const body = JSON.stringify(entry);
    species[c.id] = { h: hash(body), need: planned.get(c.id)?.need ?? 1 };
    files.set(`content/species/${c.id}.json`, body);
  }
  // 新しい採取地の定義（捕れる種は各種の at で加わる）
  const newPlaces = NEW_PLACES.map(({ pool, ...d }) => d);
  files.set('content/index.json', JSON.stringify({ v: FORMAT, places: newPlaces, species }));
  return { files, skipped };
}
