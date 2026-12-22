/**
 * セーブの行を書く。前回の版（rev）と違えば書かない（別の端末の新しいデータを守る）。
 * ただしスマホは、裏へ回った瞬間の保存がサーバーに届いても返事を受け取れないことがある。
 * 送った時刻（sent）を覚えておき、サーバーの版が自分の送ったものなら版を引き継いで書き直す。
 *   owner : { sb, rev, sent: Set<number> }
 * 返り値は supabase の応答。行が空（または 23505）なら競合
 */
export async function writeRow(owner, row, force = false) {
  const table = () => owner.sb.from('saves');
  const send = () => {
    if (force) return table().upsert(row).select('updated_at');
    if (owner.rev) return table().update(row).eq('user_id', row.user_id).eq('updated_at', owner.rev).select('updated_at');
    return table().insert(row).select('updated_at');
  };
  owner.sent.add(Date.parse(row.updated_at));
  let res = await send();
  if (!force && (res.error?.code === '23505' || (!res.error && !res.data.length))) {
    const now = await table().select('updated_at').eq('user_id', row.user_id).limit(1);
    if (now.error) return now; // 確かめられなければ通信の失敗として扱い、次の周期でやり直す
    const server = now.data[0]?.updated_at;
    if (server && server !== owner.rev && owner.sent.has(Date.parse(server))) {
      owner.rev = server;
      res = await send();
    }
  }
  if (res.data?.length) owner.sent.clear();
  return res;
}
