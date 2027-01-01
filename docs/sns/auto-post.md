# 承認制の予約投稿（Instagram・Threads）

Claude が素材と文面を「下書き」として入れ、ユーザーが管理者ツールで1件ずつ承認したものだけが、予定の時刻に投稿される。

## 流れ
1. Claude：台本と素材を作り、`docs/sns/posts/<名前>.json` に投稿を書く → `npm run sns:add -- docs/sns/posts/<名前>.json`（点検 → 素材を非公開ストレージ `sns-media` に上げる → 下書き）。
2. ユーザー：管理者ツール（本番 `/admin/` か `npm run admin`）の「SNS予約」で、動画・画像・文面・時刻を見て「この内容で承認」。素材はここからダウンロードできる（投稿が済むとサーバーから消える）。
3. 仕組み：毎分の `sns_tick`（pg_cron）が、承認済みで時刻が来た予約があるときだけ Edge Function `sns-publish` を呼ぶ → 投稿 → 素材を削除。結果は同じタブと `npm run sns:add -- --list` で見られる。

## 守り
- 承認できるのは、管理者ツールにログインした管理者本人の操作だけ（`supabase/sns.sql` のトリガー。service_role の鍵や `sns:add` では承認できない）。Claude は承認の画面を操作しない。
- 承認したあとに文面・素材・時刻が変わると、承認は外れる（もう一度承認が要る）。
- Function が投稿するのは `approved` で承認の記録がある行だけ。`approved → processing → posted` の順にしか進まない。公開済みのコンテナは二重に公開しない。
- 24時間の上限は、仕組み側で Instagram 100件（2027-01-01 に Secrets の `SNS_DAILY_CAP_INSTAGRAM` で5件から変更。Meta の上限と同じ）・Threads 10件（`SNS_DAILY_CAP_THREADS` で変えられる）。投稿の前に Meta 側の残りも確かめ、超えていたら1時間後に回す（承認はそのまま。すぐ出すときは、その予約の `next_check_at` を null にすると次の1分で見直す）。

## 複数のアカウント（言語別の Instagram）
- 投稿先は表 `sns_accounts`（ja・en・ko・zh-TW・zh-HK・es・th）。予約の `"account"` で選び、書かなければ日本語。アカウントの作り方と使い始める手順は `docs/sns/overseas.md`。
- 鍵はアカウントごと：日本語は `IG_ACCESS_TOKEN`、ほかは Secrets の `IG_ACCESS_TOKEN_EN`・`IG_ACCESS_TOKEN_ZH_TW` のような名前。言語の鍵が無ければ `IG_ACCESS_TOKEN` を使うが、アプリの画面で作る鍵は1アカウント専用だった（2026-12-27 に確認）。Threads の鍵も1アカウント専用なので日本語だけ。
- 投稿先の守り：ユーザー名が一致するアカウントが鍵に無ければ失敗にする（ほかのアカウントには出さない）。ユーザー名が空のアカウントは承認できない。投稿先を変えると承認は外れる。素材のファイル名の言語と投稿先が違うと `sns:add` の点検で止まる。
- 24時間の上限はアカウントごとに数える。コメントの取り込みは日本語のアカウントだけ。
- 日本語以外は、管理者ツールでアカウントを1つ選ぶと、時刻がこれからの承認待ちをまとめて承認できる（日本語は1件ずつのまま）。

## Meta の上限と仕様（2026-11-29 に公式ページで確認）
- Instagram：API の投稿は24時間で100件（カルーセルは1件。アカウントごと。カルーセルの項だけ50件の記載あり）。画像は JPEG だけ。カルーセルは20枚まで。キャプション2200文字・ハッシュタグ5個まで（2025年12月から。`docs/sns/instagram-en.md`）。
- Threads：24時間で250件（カルーセルは1件）。本文500文字（絵文字は UTF-8 のバイト数で数える）。リンク5つまで。画像は JPEG・PNG で8MB まで。動画は MP4・MOV（moov が先頭：ffmpeg の `-movflags +faststart`）で5分・1GB まで。カルーセルは2〜20枚。
- Instagram は統合ログイン（Unified Login）の API。鍵はビジネスポートフォリオのシステムユーザーの鍵で、期限は設定で決まる（「なし」を選ぶ）。API の送り先は graph.facebook.com、アカウントは `/me/assigned_instagram_accounts` で引く。公式のスタートガイドには「1本で共有した全アカウントに使える」とあるが、アプリの画面の「トークンを生成」は1アカウントずつ。
- Threads の鍵は60日。発行から24時間以降に更新できる。週1回（月曜 12:00 JST）に Function が更新して表 `sns_tokens` に書き戻す。
- 自分のアカウントだけで使うので、Meta の審査（App Review）は要らない。審査が要る機能（ハッシュタグ検索・キーワード検索など）とコメントの返信は入れていない（コメントは読むだけ。下の「コメントの取り込み」）。
- 出典：developers.facebook.com の Instagram Platform「Content Publishing」「Unified Loginを利用したInstagram API」（スタートガイド・認証とアクセストークン）、Threads API「Overview」「Posts」「Long-lived tokens」。

## 最初に1回だけやること（ユーザー）
鍵（トークン・秘密鍵）はチャットにも git にも入れない。Supabase の画面に自分で貼る。

1. **Instagram をプロアカウントにする**：Instagram アプリ → プロフィール → メニュー → 「アカウントの種類とツール」→「プロアカウントに切り替える」（クリエイターかビジネス）。公開アカウントのままにする。
2. **Meta for Developers でアプリを作る（Instagram 用）**：developers.facebook.com → 開発者登録 → 「アプリを作成」→ アプリの詳細 → ユースケースの左のフィルター「コンテンツ管理」→ Instagram の API のユースケース（「Instagramでメッセージとコンテンツを管理」など）にチェック → ビジネスは「今はリンクしない」でよい → 作成。「その他」の「他の」（古い作り方・廃止予定）は使わない。
3. **Instagram をつなぐ（統合ログイン）**：ユースケース「Instagram API」→「カスタマイズ」→「API setup with Unified login」→「Business portfolio」でビジネスポートフォリオを作ってリンク（無料。Instagram アカウントもそのポートフォリオに入れる）→「新しい設定を作成」→ アクセス許可は `instagram_basic`・`instagram_content_publish`・`instagram_manage_comments`（コメントの取り込み用）だけ残し、広告アカウントは外す → 鍵の期限は「なし」→「この設定を使用」（リダイレクト URL は求められたら `https://yoshi-ochi.github.io/AquariumStudio/` でよい。使わない）→「アクセストークンを生成」→「アカウントを追加」で自分の Instagram を招待 → Instagram（Web）の 設定 → ウェブサイトのアクセス許可 → アプリとウェブサイト → テスターの招待 で承認 →「トークンを生成」で出た鍵を控える（一度しか表示されない）。
4. **Threads をつなぐ**：2 のユースケースで「Threads APIにアクセス」も一緒に選べればそれでよい。選べなければ、もう1つアプリを作ってそのユースケースを選ぶ → ユースケースのカスタマイズで `threads_basic`・`threads_content_publish`（返信も出すなら `threads_manage_replies` も）を有効にする →「アプリの役割」→「役割」→「利用者を追加」で自分を Threads テスターに招待 → Threads の「設定」→「アカウント」→「ウェブサイトのアクセス許可」で招待を承認 → トークンを生成する（Graph API エクスプローラーで Threads を選んでもよい）。アプリの設定 →「ベーシック」の Threads app secret も控える（短い鍵を60日の鍵に替えるのに使う）。
5. **Supabase に SQL を入れる**：SQL Editor で `supabase/sns.sql` を Run。続けて、自分のプロジェクトの URL と、自分で決めた長い合言葉を Vault に入れる（合言葉は PowerShell の `-join (1..2 | % { [guid]::NewGuid().ToString('N') })` などで作る）：
   `select vault.create_secret('https://<プロジェクト>.supabase.co', 'sns_project_url');`
   `select vault.create_secret('<合言葉>', 'sns_cron_secret');`
   `select vault.create_secret('<anon の公開キー>', 'sns_anon_key');`（`.env.local` の `VITE_SUPABASE_ANON_KEY`。無いと Supabase の入口で 401 になる）
6. **Edge Function を置く**：`npx supabase login` → `npx supabase functions deploy sns-publish --no-verify-jwt --project-ref <プロジェクト>`（ダッシュボードで作る場合は名前 `sns-publish`、`supabase/functions/sns-publish/` の3つのファイルを貼り、「Verify JWT」をオフ）。
7. **Secrets に鍵を入れる**：Supabase → Edge Functions → Secrets に `IG_ACCESS_TOKEN`（3 の鍵）・`THREADS_ACCESS_TOKEN`（4 の鍵）・`SNS_CRON_SECRET`（5 の合言葉と同じ値）。あれば `THREADS_APP_SECRET` も（Threads の短い鍵を自動で60日の鍵に替える）。投稿先のユーザー名は表 `sns_accounts` にある（`IG_USERNAME`・`IG_ACCOUNT_ID` は使わなくなった）。
8. **確かめる**：管理者ツールの「SNS予約」→「確かめる」で、両方に @アカウント名と期限が出れば完了（投稿はしない）。
9. **テストの投稿**：Claude が下書きを1件入れ、ユーザーが承認して時刻どおりに出るかを見る。開発モードのアプリからの投稿がほかの人にも見えるかも、ここで確かめる。

## コメントの取り込み（依頼の処理状況）
Instagram の投稿に付いたコメントを読み、管理者ツールの「コメントの依頼」に出す。**読むだけ**で、返信・いいね・非表示・削除はしない。
- 流れ：3時間ごと（pg_cron の `sns-comments`）と「今すぐ取り込む」→ Edge Function `sns-publish` の `mode: comments`（`comments.ts`）→ 表 `sns_comments`（`supabase/sns_comments.sql`）。鍵と定期実行の仕組みは予約投稿と同じものを使う。
- 見る範囲：新しい順に 300 投稿の、コメントと返信の全部。コメントの ID が主キーなので二重に入らない。取り込み直しても、種類・状況・メモは変わらない。
- Instagram から消えたコメントは、次の取り込みでこちらも消す（手を付けたものは、投稿者名と本文だけ消して状況とメモを残す）。300 投稿より古いものには反映されない。
- 要る権限：`instagram_basic`・`instagram_manage_comments`（2026-12-19 に公式の「Instagram Media / Comments」「Instagram Comment」で確認）。**最初の手順で作った鍵には `instagram_manage_comments` が無い**ので、下の 1〜2 が要る。
- 一般の人（アプリに役割の無い人）のコメントも、審査なしの今のアプリで投稿者名つきで返る（2026-12-20 に本番で確認）。件数があるのに0件しか返らないときは、取り込みの結果に「読めなかった投稿」と出る（そのときは消さない）。

使い始めるとき（ユーザー。1回だけ）：
1. **権限を足して鍵を作り直す**：developers.facebook.com → アプリ → ユースケース「Instagram API」→「カスタマイズ」→「API setup with Unified login」→ 設定のアクセス許可に `instagram_manage_comments` を足す（`instagram_basic`・`instagram_content_publish` は残す。期限は「なし」）→ 保存 →「アクセストークンを生成」で自分の Instagram を選び直して、新しい鍵を控える。画面の名前は変わることがある。古い鍵がその時点で使えなくなるかは公式に記載が無いので、予約投稿の時刻の直前は避け、続けて 2 まで済ませる。
2. **鍵を入れ替える**：Supabase → Edge Functions → Secrets の `IG_ACCESS_TOKEN` を新しい鍵にする → 管理者ツールの「SNS予約」→「確かめる」で Instagram が接続済みと出るか見る（予約投稿も同じ鍵を使うため）。
3. **SQL を入れる**：SQL Editor で `supabase/sns_comments.sql` を Run。
4. **Function を置き直す**：`npx supabase functions deploy sns-publish --no-verify-jwt --project-ref <プロジェクト>`（ダッシュボードなら `comments.ts` を足し、`index.ts`・`meta.ts` を貼り直す）。
5. **確かめる**：管理者ツールの「コメントの依頼」→「今すぐ取り込む」。投稿とコメントの件数が出れば完了。

## 困ったとき
- 「失敗」：理由は同じタブに出る。文面や時刻を直して保存し、もう一度承認すればやり直す（素材は失敗のときは残る）。
- 鍵が切れた・アカウントを替えた（Instagram はポートフォリオからアプリを外すと鍵が無効になる）：新しい鍵を Secrets に入れ直すと、次の実行で取り込み直す。
- 投稿されない：Vault の2つ・Secrets の `SNS_CRON_SECRET` が同じ値か、Function が置かれているか。`select * from cron.job_run_details order by start_time desc limit 5;` で定期実行の結果が見られる。
