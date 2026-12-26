/** PR 動画20本（開発用）。並びは docs/sns/pr20.md の表と同じ */
import { COVER_AT, linesOf } from './captions.js';
import { CHECK } from './check.js';
import { HALL } from './hall.js';
import { SEA } from './sea.js';
import { SMALL } from './small.js';
import { TANKS } from './tanks.js';

export const FILMS = [...SEA, ...TANKS, ...SMALL, ...HALL, ...CHECK].map((f) => ({ ...f, lines: linesOf(f.id), cover: COVER_AT[f.id.slice(0, 2)] })).sort((a, b) => a.id.localeCompare(b.id));
