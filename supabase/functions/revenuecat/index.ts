// RevenueCat の Webhook を受けて、App内課金の付与・返金（supabase/iap.sql の iap_apply）と、復元による別アカウントへの移動（iap_transfer）を反映する。
// 公開：Supabase ダッシュボード → Edge Functions → 「revenuecat」という名前で作り、このファイルを貼り付けて Deploy。
//       「Verify JWT」はオフ（RevenueCat は Supabase のトークンを送らないため。代わりに下の合言葉で確かめる）。
// 秘密の値：Edge Functions → Secrets に REVENUECAT_WEBHOOK_AUTH（RevenueCat の Webhook の Authorization header と同じ文字列）。
// SUPABASE_URL・SUPABASE_SERVICE_ROLE_KEY は Supabase が自動で入れる。

const GRANT = new Set(['INITIAL_PURCHASE', 'NON_RENEWING_PURCHASE', 'RENEWAL']);
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

/** サービスロールで関数を呼ぶ。失敗は 500 にして RevenueCat に再送させる */
async function rpc(name: string, args: Record<string, unknown>) {
  const key = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
  const res = await fetch(`${Deno.env.get('SUPABASE_URL')}/rest/v1/rpc/${name}`, {
    method: 'POST',
    headers: { apikey: key, Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(args),
  });
  if (!res.ok) return json({ error: await res.text() }, 500);
  return json({ ok: true, result: await res.json() });
}

const uuids = (v: unknown) => (Array.isArray(v) ? v : []).map(String).filter((x) => UUID.test(x));

Deno.serve(async (req) => {
  const secret = Deno.env.get('REVENUECAT_WEBHOOK_AUTH');
  if (!secret || req.headers.get('Authorization') !== secret) return json({ error: 'unauthorized' }, 401);

  let event: Record<string, unknown>;
  try {
    ({ event } = await req.json());
  } catch {
    return json({ error: 'bad json' }, 400);
  }
  const type = String(event?.type ?? '');
  // 別のアカウントで「購入を復元」した：TRANSFER には商品 ID も app_user_id も無く、移した元と先の ID だけが届く
  if (type === 'TRANSFER') {
    const [to] = uuids(event.transferred_to);
    const from = uuids(event.transferred_from);
    if (!to || !from.length || !event.id) return json({ ok: true, ignored: 'not a game user' });
    return rpc('iap_transfer', { p_event_id: String(event.id), p_from: from, p_to: to });
  }
  // 返金は CANCELLATION（cancel_reason が CUSTOMER_SUPPORT）として届く
  const kind = GRANT.has(type) ? 'grant' : type === 'CANCELLATION' && event.cancel_reason === 'CUSTOMER_SUPPORT' ? 'revoke' : null;
  if (!kind) return json({ ok: true, ignored: type }); // TEST などは何もしない（200 を返して再送させない）

  const user = String(event.app_user_id ?? '');
  const product = String(event.product_id ?? '');
  const id = String(event.id ?? '');
  if (!UUID.test(user) || !product || !id) return json({ ok: true, ignored: 'not a game user' });

  return rpc('iap_apply', { p_event_id: id, p_user: user, p_product: product, p_kind: kind });
});
