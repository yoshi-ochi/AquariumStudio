// App Store Connect API の「売上とトレンド」（SALES・SUMMARY・DAILY）を1日ぶん取り、アクスタの課金の行だけにする。
// 列の定義：https://developer.apple.com/help/app-store-connect/reference/reporting/summary-sales-report

const API = 'https://api.appstoreconnect.apple.com/v1/salesReports';
const PARENT_SKU = 'akusuta'; // アクスタのアプリの SKU。レポートには同じ開発者のほかのアプリも入る
const RESTORED = 'IA3'; // 購入の復元（売上ではない）

export type Keys = { keyId: string; issuerId: string; privateKey: string; vendor: string };
export type Sale = { sku: string; country: string; units: number; price: number; price_currency: string; proceeds: number; proceeds_currency: string };

const b64url = (b: Uint8Array | string) =>
  btoa(typeof b === 'string' ? b : String.fromCharCode(...b)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

/** API の鍵（.p8 の中身）から、10分だけ使えるトークンを作る */
export async function makeToken(k: Keys, now = Date.now()) {
  // Secrets に貼ると改行が消えたり \n の文字になったりするので、中身だけを取り出す
  const body = k.privateKey.replace(/\\n/g, '').replace(/-----[^-]+-----/g, '').replace(/\s+/g, '');
  let key: CryptoKey;
  try {
    const der = Uint8Array.from(atob(body), (c) => c.charCodeAt(0));
    key = await crypto.subtle.importKey('pkcs8', der, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']);
  } catch {
    throw new Error('ASC_PRIVATE_KEY を読めません（.p8 ファイルの中身を全部貼ってください）');
  }
  const iat = Math.floor(now / 1000);
  const head = b64url(JSON.stringify({ alg: 'ES256', kid: k.keyId, typ: 'JWT' }));
  const claim = b64url(JSON.stringify({ iss: k.issuerId, iat, exp: iat + 600, aud: 'appstoreconnect-v1' }));
  const sig = await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, key, new TextEncoder().encode(`${head}.${claim}`));
  return `${head}.${claim}.${b64url(new Uint8Array(sig))}`;
}

/** タブ区切りのレポート → アクスタの課金の行。返金は Units と Customer Price が両方マイナスなので、価格は正にそろえる */
export function parseReport(tsv: string): Sale[] {
  const [head, ...lines] = tsv.split(/\r?\n/).filter((l) => l.trim());
  const cols = (head ?? '').split('\t').map((c) => c.trim());
  const at = (name: string) => {
    const i = cols.indexOf(name);
    if (i < 0) throw new Error(`レポートに「${name}」の列がありません（Apple が形式を変えた可能性）`);
    return i;
  };
  const c = {
    sku: at('SKU'), type: at('Product Type Identifier'), units: at('Units'), proceeds: at('Developer Proceeds'), price: at('Customer Price'),
    priceCur: at('Customer Currency'), country: at('Country Code'), procCur: at('Currency of Proceeds'), parent: at('Parent Identifier'),
  };
  return lines.map((l) => l.split('\t').map((v) => v.trim()))
    .filter((v) => v[c.parent] === PARENT_SKU && v[c.type] !== RESTORED)
    .map((v) => ({
      sku: v[c.sku], country: v[c.country], units: Math.round(Number(v[c.units])),
      price: Math.abs(Number(v[c.price])), price_currency: v[c.priceCur], proceeds: Math.abs(Number(v[c.proceeds])), proceeds_currency: v[c.procCur],
    }));
}

/** 1日ぶんを取る。レポートが無い日（売上なし・まだ出ていない）は null */
export async function fetchDay(token: string, vendor: string, day: string): Promise<Sale[] | null> {
  const q = new URLSearchParams({
    'filter[frequency]': 'DAILY', 'filter[reportType]': 'SALES', 'filter[reportSubType]': 'SUMMARY',
    'filter[vendorNumber]': vendor, 'filter[reportDate]': day, 'filter[version]': '1_0',
  });
  const res = await fetch(`${API}?${q}`, { headers: { Authorization: `Bearer ${token}`, Accept: 'application/a-gzip, application/json' } });
  if (res.status === 404) {
    await res.body?.cancel();
    return null;
  }
  if (!res.ok) {
    const e = (await res.json().catch(() => null))?.errors?.[0];
    const hint = res.status === 401 ? '鍵の ID・Issuer ID・中身の組み合わせを確認' : res.status === 403 ? '鍵のロールを Sales and Reports にする' : '';
    throw new Error(`Apple ${res.status}：${e?.detail ?? e?.title ?? '理由なし'}${hint ? `（${hint}）` : ''}`);
  }
  const raw = new Uint8Array(await res.arrayBuffer());
  const gz = raw[0] === 0x1f && raw[1] === 0x8b; // 途中の通信で展開済みのこともある
  return parseReport(gz ? await new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream('gzip'))).text() : new TextDecoder().decode(raw));
}

/** 為替：{ 通貨: 1単位が何円か }。取れなければ {}（円の行だけ換算され、残りは次の回に換算する） */
export async function fetchRates(): Promise<Record<string, number>> {
  try {
    const res = await fetch('https://open.er-api.com/v6/latest/JPY');
    const { rates } = await res.json();
    return Object.fromEntries(Object.entries(rates as Record<string, number>).filter(([, v]) => v > 0).map(([k, v]) => [k, 1 / v]));
  } catch {
    return {};
  }
}
