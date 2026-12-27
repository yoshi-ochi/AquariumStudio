# SNS アカウントの設定（貼り付け用）

画像は `docs/sns/headers/`。アイコンは全SNS共通で `profile_icon_1024.png`（チンアナゴ。アプリのアイコンと同じ絵を、丸く切り抜かれても欠けない配置にしたもの）。
リンクの `utm_source` は、どのSNSから来たかを数えるための印（SNSごとに変えてある）。管理者ツールの「アクセス」タブの「来た元」に、この名前（`instagram`・`threads`）で出る（数えるのは `utm_source` だけ。`utm_medium`・`utm_campaign` は見分け用のメモ）。
ゲームの URL を貼るときは、下のどれかをそのまま使う（`npm run sns:add` の点検は `utm_source` の無いゲームの URL を通さない）。

## コンセプト
- 2つの顔で出す：①ゲーム「アクスタ」の公式（新種・お知らせ・遊び方）②水産系の大学院生が作っている（生き物の形や模様を調べて作る過程、海や生き物の話、開発の裏側）。
- 公式の知らせも「作っている本人の声」で書く。企業の広報のような硬い文にしない。
- 生き物の話は図鑑の解説（`note`）や確かめた資料を元にし、作り話や言い切りすぎをしない。
- 「ひとりで作っている」「個人開発」とは書かない（人数には触れない）。
- 大学名・研究室・研究の中身・本名は、ユーザーが決めるまで出さない。
- 自己紹介（設定はユーザーが行う）：`水産系の大学院生が作っている、水族館づくりゲーム「アクスタ」の公式。Web版・iPhone版はリンクから🐠`

## 共通
- 表示名：`アクスタ｜水族館づくりゲーム`
- 運用中の SNS は Instagram・Threads と X（`@natureadvdev`、手動投稿。運用は `docs/sns/x.md`）。その他の SNS はアカウントがまだない
- ハッシュタグ：`#アクスタ` `#マイ水槽`（投稿の募集用） `#水族館` `#アクアリウム` `#indiegame`

## Instagram
- リンク（プロフィールの「リンクを追加」）：`https://yoshi-ochi.github.io/AquariumStudio/?utm_source=instagram&utm_medium=social&utm_campaign=profile`
- ストーリーズのリンクスタンプ：`https://yoshi-ochi.github.io/AquariumStudio/?utm_source=instagram&utm_medium=social&utm_campaign=story`
- 2つ目のリンク（App Store）：`https://apps.apple.com/jp/app/id6840069551?utm_source=instagram&utm_medium=social&utm_campaign=profile`（表示名「iPhone アプリ」）
- キャプションの URL は押せないので書かない（「プロフィールのリンクから」と書く）。

## Instagram（海外向け。言語ごとに別のアカウント）
- 文面・リンク（`utm_source=instagram_<言語>`）は `docs/sns/overseas.md`。英語のハッシュタグの方針は `docs/sns/instagram-en.md`。

## Threads
- Instagram のアカウントでログインすると、名前・アイコン・ユーザー名がそのまま使われる。
- 自己紹介：Instagram と同じ文。
- リンク（プロフィール）：`https://yoshi-ochi.github.io/AquariumStudio/?utm_source=threads&utm_medium=social&utm_campaign=profile`
- 2つ目のリンク（App Store）：`https://apps.apple.com/jp/app/id6840069551?utm_source=threads&utm_medium=social&utm_campaign=profile`
- 投稿に付けるリンク（本文または `link_attachment`）：`https://yoshi-ochi.github.io/AquariumStudio/?utm_source=threads&utm_medium=social&utm_campaign=post`

## TikTok（アカウントはまだない。作成と設定はユーザー）
- 表示名・アイコン・自己紹介：Instagram と同じ。
- リンク（プロフィール）：`https://yoshi-ochi.github.io/AquariumStudio/?utm_source=tiktok&utm_medium=social&utm_campaign=profile`
- App Store：`https://apps.apple.com/jp/app/id6840069551?utm_source=tiktok&utm_medium=social&utm_campaign=profile`
- 一般アカウントで始める（2026-12-14 ユーザーの決定）。プロフィールのリンクはフォロワー 1,000人から置ける。それまでは自己紹介に「アクスタで検索」など、押せなくても伝わる書き方にする。投稿文の URL は押せないので書かない（`docs/sns/short-video.md`）。

## YouTube（チャンネルはまだない。作成と設定はユーザー）
- チャンネル名・アイコン・説明：Instagram と同じ。
- リンク（チャンネルのプロフィール）：`https://yoshi-ochi.github.io/AquariumStudio/?utm_source=youtube&utm_medium=social&utm_campaign=profile`
- 2つ目のリンク（App Store）：`https://apps.apple.com/jp/app/id6840069551?utm_source=youtube&utm_medium=social&utm_campaign=profile`（表示名「iPhone アプリ」）
- ショートの説明・コメントの URL は押せないので書かない（「チャンネルのリンクから」と書く）。

## X（Twitter）
- アカウント：`@natureadvdev`。表示名・自己紹介の案は Instagram と同じ文（どちらも X の上限内。決めるのはユーザー）。
- ヘッダーは 1500×500（`docs/sns/headers/` に X 用はまだない）。
- Webサイト欄（1つだけ）：`https://yoshi-ochi.github.io/AquariumStudio/?utm_source=x&utm_medium=social&utm_campaign=profile`
- App Store は固定の投稿か返信に貼る：`https://apps.apple.com/jp/app/id6840069551?utm_source=x&utm_medium=social&utm_campaign=post`
- 投稿の返信に貼る URL（本文には入れない）：`https://yoshi-ochi.github.io/AquariumStudio/?utm_source=x&utm_medium=social&utm_campaign=post`

## どのSNSに何を出すか
| SNS | 出すもの | 頻度 |
|---|---|---|
| Instagram | リール（癒しの水槽・新種）、ストーリーズ（アンケート・実況） | リール 毎日1本、ストーリーズ 毎日 |
| Threads | 開発日記・生き物の話（水産系の大学院生の目線）・館長のつぶやき・お知らせ・#マイ水槽 の紹介 | 1日1〜3回 |
| TikTok・YouTube ショート | 生き物の話のリール（Instagram と同じ動画） | 未定（ユーザーが決める） |
| X | X 用に作った動画（リールの流用はしない）。手動で投稿 | 未定 |

## App Store のリンク
- アプリのページ：`https://apps.apple.com/jp/app/id6840069551`。App Store の URL にも `utm_source` を付ける（管理者ツールの集計には出ない。見分け用）。
