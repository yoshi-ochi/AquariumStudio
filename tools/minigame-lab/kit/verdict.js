import { store } from './env.js';
/** 採用・要改良・不採用の判定（この端末に残す） */
export const VERDICTS = [{ key: 'ok', label: '採用' }, { key: 'fix', label: '要改良' }, { key: 'no', label: '不採用' }];
let all = store.get('verdict', {});
const subs = new Set();
export const getVerdict = (id) => all[id] ?? { v: '', memo: '' };
export function setVerdict(id, patch) { all = { ...all, [id]: { ...getVerdict(id), ...patch } }; store.set('verdict', all); for (const f of subs) f(id); }
export const onVerdict = (f) => subs.add(f);
