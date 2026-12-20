# App Store の掲載情報（審査に出すときに貼る）

App Store Connect の「iOSアプリ 1.0」と App内課金の欄に、そのまま貼れる文と画像をまとめる。手順は `docs/iphone-release.md` の手順5。

## 画像（`store/appstore/`）
`node tools/appstore/shots.mjs [iphone|ipad|iap|all]` で撮り直せる（英語は `--en` を付けて `store/appstore/en/` に出す）（先に `dev-offline` を起動する。見本の水族館を組み立てて、ヘッドレスの Chrome で撮る）。

| フォルダ | 寸法 | 使う場所 |
|---|---|---|
| `iphone/01〜04` | 1206×2622 | 「Dynamic Island 搭載 iPhone（中型ディスプレイ）」（必須の枠。1179×2556 か 1206×2622 だけ受け付ける）。01 から順に並べる |
| `ipad/01〜04` | 2064×2752 | 「iPad」の 13インチ。アプリが iPad にも対応しているので要る |
| `iap/01_items.jpg` | 1206×2622 | 館長パス・調査隊（1隊目・2隊目）・大型流木・ウミウシ館の審査用 |
| `iap/02_diamonds.jpg` | 1206×2622 | ダイヤ7種の審査用 |

- 見出し：01「大水槽もイルカのスタジアムも 自分だけの水族館をつくろう」／02「水槽ごとに生き物を選んで エサやり・掃除で育てよう」／03「250種以上の生き物を集める 生き物図鑑」／04「日本と世界の海へ 調査隊を送り出そう」
- 水族館スタンプの画面は、実在の水族館の名前が並ぶのでストアの画像には使わない。
- 課金の画像は開発ビルドで撮り、「（テスト）」の表示だけ消した。値段は App Store Connect の値段と同じ。

## iOSアプリ 1.0 の欄
**プロモーション用テキスト**（170文字まで。審査なしでいつでも変えられる）
```
ジンベエザメもイルカも、あなたの水族館に。水槽を並べ、世界の海から生き物を集めて、来館者でにぎわう水族館をつくろう。
```

**概要**（説明。4000文字まで）
```
アクスタは、3Dで自分だけの水族館をつくって育てる、水族館の建設・経営シミュレーションです。

■ 水族館をつくる
小さな水槽から始めて、巨大な吹き抜け大水槽、イルカのスタジアム、別館まで、館を広げていきます。水槽の中の岩や流木、サンゴも自由にレイアウトできます。

■ 生き物を集める
日本の海や川、世界の海へ調査隊を送り出し、魚・クラゲ・エビやカニ・ウミウシなど、250種以上の生き物を集めます。集めた生き物は図鑑に記録されます。

■ 育てる・にぎわわせる
水槽ごとに水温を合わせ、エサやりと掃除で生き物の幸福度を上げましょう。展示が充実すると来館者が増え、館の収入とレベルが上がります。

■ 仲間と遊ぶ
フレンドの水族館を訪問したり、同盟で合同調査に出かけたりできます。お気に入りの水槽は URL で共有できます。

■ 水族館スタンプ
日本の水族館に実際に行くと、スタンプを押してその館の代表の生き物がもらえます（位置情報はスタンプを押すときだけ使います）。

※ セーブデータはアカウントに保存されるため、遊ぶにはアカウント（メールアドレス、Apple、Google）が必要です。
※ アプリ内課金があります。
```

**キーワード**（100文字まで。カンマ区切り、空白なし）
```
水族館,魚,アクアリウム,水槽,育成,経営,シミュレーション,図鑑,海の生き物,クラゲ,ジンベエザメ,イルカ,ウミウシ,放置,3D
```

**サポートURL**：`https://github.com/yoshi-ochi/AquariumStudio/issues`（プライバシーポリシーの「お問い合わせ」と同じ）
**マーケティングURL**（任意）：`https://yoshi-ochi.github.io/AquariumStudio/?utm_source=appstore`（管理者ツールの「アクセス」で App Store から来た数が分かる）
**著作権**：`2026 ＜ご自身の名前または屋号＞`（年と権利者。© は付けない）

## アプリ情報（一般）
- **サブタイトル**（30文字まで）：`3Dでつくる水族館経営シミュレーション`
- **カテゴリ**：ゲーム／サブカテゴリ：シミュレーション（2つ目は任意：カジュアル）
- **年齢制限**：質問票で「ガチャ（有料のランダムなアイテム）」にあたる項目を「はい」にする。ほかは実際の内容どおり。

## App内課金（商品ごとに入れる）
各商品のページで「App Reviewに関する情報」に審査用のスクリーンショット（上の表）を入れ、「ローカリゼーション（日本語）」の表示名と説明を入れると、状態が「提出準備完了」になる。

| 商品ID | 表示名（30文字まで） | 説明（45文字まで） | 審査用画像 |
|---|---|---|---|
| aquastu.dia300 | 300ダイヤ | ゲーム内で使えるダイヤ300個 | iap/02 |
| aquastu.dia900 | 900ダイヤ | ゲーム内で使えるダイヤ900個 | iap/02 |
| aquastu.dia1900 | 1,900ダイヤ | ゲーム内で使えるダイヤ1,900個 | iap/02 |
| aquastu.dia3200 | 3,200ダイヤ | ゲーム内で使えるダイヤ3,200個 | iap/02 |
| aquastu.dia6200 | 6,200ダイヤ | ゲーム内で使えるダイヤ6,200個 | iap/02 |
| aquastu.dia10500 | 10,500ダイヤ | ゲーム内で使えるダイヤ10,500個 | iap/02 |
| aquastu.dia22000 | 22,000ダイヤ | ゲーム内で使えるダイヤ22,000個 | iap/02 |
| aquastu.pass.30days（非更新サブスクリプション） | 館長パス（30日） | 30日間、放置収入の上限24時間・調査隊+1など | iap/01 |
| aquastu.unlock.team1 | 調査隊の永久解放（1隊目） | 同時に出せる調査隊が1隊増えます | iap/01 |
| aquastu.unlock.team2 | 調査隊の永久解放（2隊目） | 同時に出せる調査隊がさらに1隊増えます | iap/01 |
| aquastu.unlock.bigwood | 大型流木セット | 大型流木10形をまとめて解放します | iap/01 |
| aquastu.unlock.slugstage | ウミウシ館 | ウミウシ専用の棟と調査隊のウミウシモードを解放 | iap/01 |

商品ごとの「審査メモ」（英語・任意）：
```
Open the shop from the diamond counter at the top of the screen. Diamond packs are in the "ダイヤ" tab, other items in the "アイテム" tab. Items are granted by our server a few seconds after purchase.
```

- 使わない商品（消耗型で作ってしまった `aquastu.pass30`・`aquastu.team1`・`aquastu.team2`・`aquastu.bigwood`）は版に追加しない。
- 初めての商品は、版の「App内課金またはサブスクリプション」で選んで、版と一緒に審査に出す。

## 英語（English (U.S.)。#335）
App Store Connect の「App情報」でローカリゼーションに「English (U.S.)」を足し、版のページと App内課金の各商品に下の文を入れる。版のページとアプリ名は 1.2.1 で入れた（2026-12-19）。App内課金の英語は各商品の版2に入れ、2026-12-19 に審査へ提出した（承認済みの商品は `asc iap versions create` で新しい版を作り、`asc iap versions localizations create` で足して、審査に出す）。海外の地域への配信（「価格および配信状況」）はまだ。

- **画像**：`store/appstore/en/{iphone,ipad,iap}/`（英語の画面と英語の見出し。`node tools/appstore/shots.mjs all --en` で撮り直せる）。見出し：01「Build your own aquarium, dolphin stadium and all」／02「Stock every tank and keep creatures happy」／03「Collect 250+ species in your Field Guide」／04「Send expedition teams to seas around the world」。English (U.S.) の版のページに入れる。

- **アプリ名**（30文字まで）：`Aquarium Studio - Akusuta`（`Aquarium Studio` だけはほかの開発者が使用中で登録できない）
- **サブタイトル**（30文字まで）：`Build & run your 3D aquarium`
- **プロモーション用テキスト**：
```
Whale sharks, dolphins and sea slugs — all in your own aquarium. Line up tanks, collect creatures from seas around the world, and fill your halls with visitors.
```
- **概要**：
```
Aquarium Studio is a 3D simulation game where you build and run your very own aquarium.

■ Build your aquarium
Start with a few small tanks and grow into a giant atrium tank, a dolphin stadium and an annex. Arrange rocks, driftwood and corals inside each tank however you like.

■ Collect creatures
Send expedition teams to the seas and rivers of Japan and oceans around the world to collect over 250 species — fish, jellyfish, shrimp and crabs, sea slugs and more. Everything you find is recorded in your Field Guide.

■ Care and grow
Match each tank's water temperature, and keep your creatures happy with feeding and cleaning. Better exhibits bring more visitors, raising your income and aquarium level.

■ Play with others
Visit friends' aquariums and join an Alliance for joint expeditions. Share your favorite tank with a URL.

■ Aquarium stamps
Visit real aquariums in Japan to collect a stamp and receive each aquarium's signature creature (your location is used only when you collect a stamp).

* Your save data is stored in your account. You can start without signing in and add an email address, Apple or Google later.
* Contains in-app purchases.
```
- **キーワード**（100文字まで）：`aquarium,fish,ocean,sea,tank,tycoon,simulation,idle,collect,jellyfish,shark,dolphin,nudibranch,3d`
- **マーケティングURL**：`https://yoshi-ochi.github.io/AquariumStudio/?lang=en&utm_source=appstore`

| 商品ID | 表示名 | 説明 |
|---|---|---|
| aquastu.dia300〜dia22000 | `300 Diamonds`（数は商品ごと） | `300 Diamonds to use in the game`（数は商品ごと） |
| aquastu.pass.30days | `Director's Pass (30 days)` | `30 days: 24h idle income cap, +1 team & more` |
| aquastu.unlock.team1 | `Extra Expedition Team (1st)` | `Send one more expedition team at a time` |
| aquastu.unlock.team2 | `Extra Expedition Team (2nd)` | `Send yet another expedition team at a time` |
| aquastu.unlock.bigwood | `Large Driftwood Set` | `Unlocks all 10 large driftwood shapes` |
| aquastu.unlock.slugstage | `Sea Slug Hall` | `Unlocks the Sea Slug Hall and sea slug mode` |
