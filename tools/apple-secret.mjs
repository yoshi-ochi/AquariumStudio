// Supabase の Apple プロバイダーに入れる Secret Key（OAuth 用の client_secret）を、.p8 の鍵から作る。
// .p8 は手元から出さない。Apple の上限の約6か月で切れるので、切れる前にもう一度実行して貼り直す。
// 使い方：npm run apple:secret -- --p8 <.p8 のパス> --team <チームID> --key <Key ID> [--client <Services ID>]
import { readFileSync } from 'node:fs';
import { createPrivateKey, sign } from 'node:crypto';

const args = Object.fromEntries(
  process.argv.slice(2).reduce((acc, a, i, all) => (a.startsWith('--') ? [...acc, [a.slice(2), all[i + 1]]] : acc), []),
);
const { p8, team, key } = args;
const client = args.client ?? 'com.aquariumstudio.akusuta.web';
if (!p8 || !team || !key) {
  console.error('使い方：npm run apple:secret -- --p8 <.p8 のパス> --team <チームID> --key <Key ID> [--client <Services ID>]');
  process.exit(1);
}

const b64url = (buf) => Buffer.from(buf).toString('base64url');
const now = Math.floor(Date.now() / 1000);
const exp = now + 180 * 24 * 3600; // Apple の上限（6か月）より少し短く
const head = `${b64url(JSON.stringify({ alg: 'ES256', kid: key }))}.${b64url(JSON.stringify({ iss: team, iat: now, exp, aud: 'https://appleid.apple.com', sub: client }))}`;
const sig = sign('sha256', Buffer.from(head), { key: createPrivateKey(readFileSync(p8, 'utf8')), dsaEncoding: 'ieee-p1363' });

console.log(`${head}.${b64url(sig)}`);
console.error(`\nClient ID：${client}\n期限：${new Date(exp * 1000).toLocaleDateString('ja-JP')}（この日より前に作り直す）`);
