// App Store の課金の売上を取り込む（supabase/apple_sales.sql）。1日2回の定期実行と、管理者ツールの「売上」タブの「今すぐ取り込む」が呼ぶ。
// 公開：npx supabase functions deploy apple-sales --no-verify-jwt（手順は docs/admin-sales.md）。
// 秘密の値（Edge Functions → Secrets）：ASC_KEY_ID・ASC_ISSUER_ID・ASC_PRIVATE_KEY・ASC_VENDOR_NUMBER。SNS_CRON_SECRET は予約投稿と共用。
import { createClient, type SupabaseClient } from 'npm:@supabase/supabase-js@2';
import { syncSales, type Db } from './sync.ts';

const CORS = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type' };
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...CORS, 'Content-Type': 'application/json' } });
const env = (k: string) => Deno.env.get(k)?.trim() ?? '';

/** 定期実行（合言葉）か、ログインした管理者だけ（sns-publish と同じ確かめ方） */
async function allowed(sb: SupabaseClient, req: Request) {
  const secret = Deno.env.get('SNS_CRON_SECRET');
  if (secret && req.headers.get('x-sns-secret') === secret) return true;
  const jwt = req.headers.get('Authorization')?.replace(/^Bearer\s+/i, '');
  if (!jwt) return false;
  const { data } = await sb.auth.getUser(jwt);
  if (!data.user) return false;
  const asUser = createClient(env('SUPABASE_URL'), env('SUPABASE_ANON_KEY'), {
    auth: { persistSession: false },
    global: { headers: { Authorization: `Bearer ${jwt}` } },
  });
  const { data: admin } = await asUser.rpc('is_admin');
  return admin === true;
}

const check = ({ error }: { error: { message: string } | null }) => {
  if (error) throw new Error(`データベース：${error.message}`);
};

const dbOf = (sb: SupabaseClient): Db => ({
  async doneDays() {
    const res = await sb.from('apple_sales_days').select('day').order('day', { ascending: false }).limit(400);
    check(res);
    return new Set((res.data ?? []).map((r) => r.day as string));
  },
  store: async (day, rows) => check(await sb.rpc('apple_sales_store', { p_day: day, p_rows: rows })),
  finish: async (rates, ok, message) => check(await sb.rpc('apple_sales_finish', { p_rates: rates, p_ok: ok, p_message: message })),
});

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  const sb = createClient(env('SUPABASE_URL'), env('SUPABASE_SERVICE_ROLE_KEY'), { auth: { persistSession: false } });
  if (!(await allowed(sb, req))) return json({ error: 'unauthorized' }, 401);
  try {
    return json(await syncSales(dbOf(sb), {
      keyId: env('ASC_KEY_ID'), issuerId: env('ASC_ISSUER_ID'), privateKey: env('ASC_PRIVATE_KEY'), vendor: env('ASC_VENDOR_NUMBER'),
    }));
  } catch (e) {
    return json({ ok: false, message: e instanceof Error ? e.message : String(e) });
  }
});
