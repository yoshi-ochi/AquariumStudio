# Google・Apple でのログイン（Web・iPhone アプリ）

ボタンは Supabase で有効になっている外部ログインだけ出る（`/auth/v1/settings` を読む）。並びは Apple → Google。

## 流れ
| | Web | iPhone アプリ |
|---|---|---|
| Apple | Supabase の画面遷移（Services ID）→ 今のページへ戻る | 標準のシート（Face ID）→ `signInWithIdToken`（バンドル ID） |
| Google | Supabase の画面遷移 → 今のページへ戻る | アプリ内 Safari → `com.aquariumstudio.akusuta://login` で戻る（PKCE） |

- コード：`src/online/socialAuth.js`（流れ）、`src/ui/loginGate.js`（ログイン画面）、`src/ui/accountView.js`（連携）、`src/ui/socialButtons.js`（ボタン）。
- アプリの Google は、外部ログインの間だけ PKCE の別クライアントを使う。本体のクライアントは今の方式のまま（登録確認・再設定のメールは公開版で開くため）。
- Google を出すアプリは Apple も出す（審査ガイドライン 4.8）。

## 既存アカウントとのつなぎ方
- 確認済みのメールアドレスが同じなら、Supabase が同じアカウントに自動でつなぐ（メールで登録した人が同じ Gmail の Google でログイン → 今のセーブが続く）。
- Apple で「メールを非公開」を選ぶと別のアドレスになり、新しいプレイヤーになる。先に アカウント設定 → ログイン方法 で連携してもらう（`linkIdentity`）。
- Google・Apple だけで作ったアカウントは、アカウント設定でパスワードを設定するとメールでもログインできる。

## アカウント削除と Apple の連携の取り消し（審査ガイドライン 5.1.1(v)）
- Apple でログイン・連携したとき、Apple の更新トークンを Edge Function `apple-auth` が `apple_tokens` に預ける（アプリは認可コードを換える。Web は戻ってきたセッションの `provider_refresh_token`）。
- 削除の前に `apple-auth` の `revoke` で全部取り消してから `delete_my_account` を呼ぶ。取り消しに失敗したら削除しない。
- アプリで預けたトークンが無いとき（この機能より前に連携した人など）は、Apple のシートをもう一度出して取り直す。Web で無いときは取り消さずに削除する。

## 設定（ユーザーの作業）
値（鍵・ID）はチャットに書かない。

### Apple Developer
1. Identifiers → App ID `com.aquariumstudio.akusuta` → Sign In with Apple を ON。
2. Identifiers → Services IDs を新しく作る（例 `com.aquariumstudio.akusuta.web`）→ Sign In with Apple を ON → Configure：Primary App ID はアプリの ID、Domains に `<プロジェクト>.supabase.co`、Return URLs に `https://<プロジェクト>.supabase.co/auth/v1/callback`。
3. Keys → 新しい鍵で Sign in with Apple を ON（Primary App ID はアプリの ID）→ `.p8` をダウンロード（1回しか落とせない）。Key ID とチーム ID を控える。
4. App ID の機能を変えたので、配布用のプロファイル `akusuta_appstore` を作り直す。Profiles → `akusuta_appstore` → Edit → Save（Enabled Capabilities に Sign In with Apple が出る）→ Download。Codemagic の Team settings → Code signing identities → iOS provisioning profiles で古いものを消し、新しいものを Upload（または Fetch profiles）。Codemagic は保存してあるプロファイルを使うので、Apple 側で作り直しただけでは変わらない（古いままだと「doesn't include the Sign In with Apple capability」で ipa を作る段が止まる）。

### Supabase
1. SQL Editor で `supabase/apple_tokens.sql` を Run。
2. Edge Functions → 新しい関数 `apple-auth` に `supabase/functions/apple-auth/index.ts` を貼って Deploy（Verify JWT はオン）。Secrets に `APPLE_TEAM_ID`・`APPLE_KEY_ID`・`APPLE_PRIVATE_KEY`（`.p8` の中身）・`APPLE_SERVICES_ID` を入れる。
3. Authentication → Sign In / Providers → Apple を有効に：Client IDs に `<Services ID>,com.aquariumstudio.akusuta`、Secret Key（OAuth 用）は `.p8` から作る JWT。`npm run apple:secret -- --p8 <.p8 のパス> --team <チームID> --key <Key ID>` で作る（`tools/apple-secret.mjs`。.p8 は手元から出ない）。**約6か月で切れる**（実行時に期限を出す）ので、切れる前に作り直して貼り直す（切れると Web の Apple ログインだけ失敗する。アプリは影響なし）。
4. Authentication → URL Configuration → Redirect URLs に足す：`https://yoshi-ochi.github.io/AquariumStudio/**`、`http://localhost:5173/**`、`com.aquariumstudio.akusuta://login`。
5. Authentication → Sign In / Providers の「Allow manual linking」を ON（連携ボタンに要る）。

### Google Cloud（Google は有効化済み。確かめるだけ）
1. OAuth 同意画面の公開ステータスが「本番環境」か（「テスト」だと登録したテストユーザーしか入れない）。
2. ウェブクライアントの「承認済みのリダイレクト URI」に `https://<プロジェクト>.supabase.co/auth/v1/callback` がある。アプリも同じクライアントを使うので、iOS 用のクライアントは要らない。

## 確かめ方
- Web：`dev` でボタンを押し、各社の画面からゲームに戻ること。Apple は Services ID の Return URL が本番の Supabase なので、localhost でも試せる。
- アプリ：TestFlight で、Apple のシート・Google の Safari から戻ること・連携・削除（削除は使い捨てのアカウントで）。
- 取り消しの記録：Edge Functions → `apple-auth` → Logs。
