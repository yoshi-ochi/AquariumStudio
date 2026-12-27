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
日本の海や川、世界の海へ調査隊を送り出し、魚・クラゲ・エビやカニ・ウミウシなど、900種以上の生き物を集めます。集めた生き物は図鑑に記録されます。

■ 育てる・にぎわわせる
水槽ごとに水温を合わせ、エサやりと掃除で生き物の幸福度を上げましょう。展示が充実すると来館者が増え、館の収入とレベルが上がります。

■ 仲間と遊ぶ
フレンドの水族館を訪問したり、同盟で合同調査に出かけたりできます。お気に入りの水槽は URL で共有できます。館内を歩いて撮った5秒の動画を「ベストショット」に投稿して、いいねを集めることもできます。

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
- **年齢制限**：質問票で「ガチャ（有料のランダムなアイテム）」にあたる項目を「はい」にする。ベストショット（1.2.2 から）があるので「ユーザー生成コンテンツ」も「はい」にする。投稿の一覧に「いいね」があり、Apple の定義の「ソーシャルメディア」にも当てはまる（世界共通の区分は13+。いまも競技が「頻繁」で同じ区分）。ほかは実際の内容どおり。

## アプリの名前（言語ごと）
- ストアの名前は国ではなく言語ごと（繁体字は台湾・香港で共通の1つ）。変えられるのは審査に出す前だけなので、1.2.2 の次の版を作ったときに、下の各言語の「アプリ名」を App Store Connect に入れる。ほかの開発者が使用中だと保存できない（空きは未確認。だめなら `Aquarium Studio - ` のあとを替える）。英語は `Aquarium Studio - Akusuta` のまま。
- ホーム画面の名前は `ios/App/App/<言語>.lproj/InfoPlist.strings` の `CFBundleDisplayName`：日本語は「アクスタ」、ほかは「AquaStudio」（「Aquarium Studio」は長く、アイコンの下で途中が切れる見込み）。通知の案内文（`src/i18n/<言語>/notice.js`）の名前もこれにそろえる。

## このバージョンの新機能（1.2.2）
日本語は `release_notes.json` にも同じ文を入れる（Codemagic が使う）。

**日本語**（ja）
```
・「ベストショット」を追加しました。自分の水族館を歩いて5秒の動画を撮り、投稿して「いいね」を集められます
・繁殖や長い工事が終わったことを、iPhoneの通知で受け取れるようになりました（設定でオフにできます）
・繁殖施設を追加しました。赤ちゃんの姿や、色ちがいの子も生まれます
・生き物が900種以上に増えました。奄美大島、台湾の墾丁、ラジャアンパットなど、新しい採取地も加わりました
・自分の水族館の中を、来館者の目線で歩けるようになりました
・韓国語、中国語、スペイン語、タイ語でも遊べます
・そのほか、画面の見やすさの改善と、不具合の修正をしました
```

**英語**（en-US）
```
- Best Shot: walk through your aquarium, record a 5-second video, post it and collect likes
- Get an iPhone notification when breeding or long construction finishes (you can turn it off in Settings)
- New breeding facility, with baby forms and rare color variations
- Now over 900 species, plus new expedition sites including Amami Oshima, Kenting (Taiwan) and Raja Ampat
- Walk through your own aquarium from a visitor's point of view
- Now also in Korean, Chinese, Spanish and Thai
- Interface improvements and bug fixes
```

**韓国語**（ko）
```
- 베스트 샷 추가: 나의 수족관을 걸으며 5초 영상을 찍어 올리고 좋아요를 모아 보세요
- 번식이나 긴 공사가 끝나면 iPhone 알림으로 알려 드립니다(설정에서 끌 수 있습니다)
- 번식 시설 추가: 새끼의 모습과 색이 다른 개체도 만날 수 있습니다
- 생물이 900종 이상으로 늘었습니다. 아마미오섬, 대만 컨딩, 라자암팟 등 새로운 채집지도 추가했습니다
- 나의 수족관을 관람객의 시선으로 걸을 수 있습니다
- 이제 한국어로 플레이할 수 있습니다
- 화면 개선과 버그 수정
```

**繁體中文**（zh-Hant）
```
- 新增「最佳鏡頭」：漫步自己的水族館，拍下5秒影片並發佈，收集大家的讚
- 繁殖或長時間工程完成時，會以 iPhone 通知告訴你（可在設定中關閉）
- 新增繁殖設施，可以看到幼體的模樣與不同顏色的個體
- 生物增加到900種以上，並新增奄美大島、台灣墾丁、拉賈安帕特等採集地
- 可以用訪客的視角漫步自己的水族館
- 現在支援繁體中文
- 改善畫面並修正錯誤
```

**简体中文**（zh-Hans）
```
- 新增“最佳镜头”：漫步自己的水族馆，拍下5秒视频并发布，收集大家的赞
- 繁殖或长时间工程完成时，会以 iPhone 通知告诉你（可在设置中关闭）
- 新增繁殖设施，可以看到幼体的模样与不同颜色的个体
- 生物增加到900种以上，并新增奄美大岛、台湾垦丁、拉贾安帕特等采集地
- 可以用访客的视角漫步自己的水族馆
- 现在支持简体中文
- 改善画面并修复错误
```

**スペイン語（メキシコ）**（es-MX）
```
- Mejor toma: recorre tu acuario, graba un video de 5 segundos, publícalo y reúne «me gusta»
- Recibe una notificación en tu iPhone cuando termine una cría o una obra larga (puedes desactivarla en los ajustes)
- Nueva instalación de cría, con crías y variaciones de color
- Ya son más de 900 especies, con nuevos sitios de expedición como Amami Oshima, Kenting (Taiwán) y Raja Ampat
- Recorre tu propio acuario desde la mirada de un visitante
- Ahora disponible en español
- Mejoras de la interfaz y corrección de errores
```

**タイ語**（th）
```
- เพิ่ม "ช็อตเด็ด": เดินชมพิพิธภัณฑ์ของคุณ ถ่ายวิดีโอ 5 วินาที โพสต์ แล้วสะสมไลก์
- รับการแจ้งเตือนบน iPhone เมื่อการเพาะพันธุ์หรือการก่อสร้างที่ใช้เวลานานเสร็จสิ้น (ปิดได้ในการตั้งค่า)
- เพิ่มศูนย์เพาะพันธุ์ พบกับลูกสัตว์และตัวที่มีสีแตกต่าง
- สัตว์น้ำเพิ่มเป็นกว่า 900 ชนิด พร้อมจุดสำรวจใหม่ เช่น เกาะอามามิโอชิมะ เขิ่นติง (ไต้หวัน) และราชาอัมปัต
- เดินชมพิพิธภัณฑ์ของคุณจากมุมมองของผู้เข้าชม
- เล่นเป็นภาษาไทยได้แล้ว
- ปรับปรุงหน้าจอและแก้ไขข้อผิดพลาด
```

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
Send expedition teams to the seas and rivers of Japan and oceans around the world to collect over 900 species — fish, jellyfish, shrimp and crabs, sea slugs and more. Everything you find is recorded in your Field Guide.

■ Care and grow
Match each tank's water temperature, and keep your creatures happy with feeding and cleaning. Better exhibits bring more visitors, raising your income and aquarium level.

■ Play with others
Visit friends' aquariums and join an Alliance for joint expeditions. Share your favorite tank with a URL, or post a 5-second video of your aquarium to Best Shot and collect likes.

■ Aquarium stamps
Visit real aquariums in Japan to collect a stamp and receive each aquarium's signature creature (your location is used only when you collect a stamp).

* Your save data is stored in your account. Sign in with an email address, Apple or Google to play.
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

## 韓国語（한국어）
App Store Connect の「App情報」でローカリゼーションに「韓国語」を足し、版のページと App内課金の各商品に下の文を入れる（未入力）。アプリの画面が端末の言語で韓国語になる版（`CFBundleLocalizations` に ko を入れた版）を審査に出すときに入れる。画像は当面、英語の版を使う。

- **アプリ名**（30文字まで）：`Aquarium Studio: 수족관 만들기`（1.2.2 の次の版から。1.2.2 は `Aquarium Studio - Akusuta`）
- **サブタイトル**（30文字まで）：`3D 수족관 건설·경영 시뮬레이션`
- **プロモーション用テキスト**：
```
고래상어도 돌고래도 갯민숭달팽이도 나의 수족관에. 수조를 놓고 전 세계의 바다에서 생물을 모아, 관람객으로 북적이는 수족관을 만들어 보세요.
```
- **概要**：
```
Aquarium Studio는 3D로 나만의 수족관을 만들고 키우는 수족관 건설·경영 시뮬레이션 게임입니다.

■ 수족관 만들기
작은 수조에서 시작해 거대한 대형 수조, 돌고래 스타디움, 별관까지 건물을 넓혀 가세요. 수조 안의 바위와 유목, 산호도 자유롭게 배치할 수 있습니다.

■ 생물 모으기
일본의 바다와 강, 전 세계의 바다로 조사대를 보내 물고기, 해파리, 새우와 게, 갯민숭달팽이 등 900종 이상의 생물을 모으세요. 모은 생물은 도감에 기록됩니다.

■ 키우고 북적이게
수조마다 수온을 맞추고 먹이 주기와 청소로 생물의 행복도를 높이세요. 전시가 충실해지면 관람객이 늘고 수입과 레벨이 올라갑니다.

■ 함께 즐기기
친구의 수족관을 방문하고 동맹에서 합동 조사를 떠나 보세요. 마음에 드는 수조는 URL로 공유할 수 있습니다. 수족관을 걸으며 찍은 5초 영상을 베스트 샷에 올리고 좋아요를 모아 보세요.

■ 수족관 스탬프
일본의 실제 수족관을 방문하면 스탬프를 찍고 그 수족관의 대표 생물을 받을 수 있습니다(위치 정보는 스탬프를 찍을 때만 사용합니다).

※ 저장 데이터는 계정에 보관됩니다. 플레이하려면 이메일 주소, Apple 또는 Google로 로그인해야 합니다.
※ 앱 내 구입이 있습니다.
```
- **キーワード**（100文字まで）：`수족관,물고기,아쿠아리움,수조,육성,경영,시뮬레이션,도감,바다,해파리,고래상어,돌고래,갯민숭달팽이,방치형,3D`
- **マーケティングURL**：`https://yoshi-ochi.github.io/AquariumStudio/?lang=ko&utm_source=appstore`

| 商品ID | 表示名 | 説明 |
|---|---|---|
| aquastu.dia300〜dia22000 | `다이아 300개`（数は商品ごと） | `게임에서 쓰는 다이아 300개`（数は商品ごと） |
| aquastu.pass.30days | `관장 패스(30일)` | `30일간 방치 수입 상한 24시간, 조사대+1 등` |
| aquastu.unlock.team1 | `조사대 영구 해금(1번째)` | `동시에 보낼 수 있는 조사대가 1대 늘어납니다` |
| aquastu.unlock.team2 | `조사대 영구 해금(2번째)` | `동시에 보낼 수 있는 조사대가 1대 더 늘어납니다` |
| aquastu.unlock.bigwood | `대형 유목 세트` | `대형 유목 10종을 한꺼번에 해금합니다` |
| aquastu.unlock.slugstage | `갯민숭달팽이관` | `갯민숭달팽이 전용 건물과 채집 모드를 해금합니다` |

## 繁體中文（台灣・香港）
App Store Connect の「App情報」でローカリゼーションに「中国語（繁体字）」を足し（台湾と香港で共通の1つ）、版のページと App内課金の各商品に下の文を入れる（未入力）。アプリの画面が端末の言語で繁体字になる版（`CFBundleLocalizations` に zh-Hant を入れた版）を審査に出すときに入れる。画像は当面、英語の版を使う。

- **アプリ名**（30文字まで）：`Aquarium Studio：水族館建造`（1.2.2 の次の版から。1.2.2 は `Aquarium Studio - Akusuta`）
- **サブタイトル**（30文字まで）：`3D水族館建造經營模擬`
- **プロモーション用テキスト**：
```
鯨鯊、海豚、海蛞蝓，都能住進你的水族館。擺放魚缸，從世界各地的海洋收集生物，打造訪客絡繹不絕的水族館。
```
- **概要**：
```
Aquarium Studio 是一款用 3D 打造、培育自己水族館的建造經營模擬遊戲。

■ 建造水族館
從小小的魚缸開始，擴建到巨大的大型魚缸、海豚表演場與別館。魚缸裡的岩石、沉木與珊瑚也能自由佈置。

■ 收集生物
派調查隊前往日本的海洋與河川、世界各地的海域，收集魚類、水母、蝦蟹、海蛞蝓等超過900種生物。收集到的生物會記錄在圖鑑裡。

■ 培育與熱鬧經營
為每個魚缸調整水溫，透過餵食與清潔提升生物的幸福度。展示越豐富，訪客越多，收入與等級也隨之提升。

■ 一起玩
參觀好友的水族館，加入聯盟進行聯合調查。喜歡的魚缸可以用網址分享，也能把漫步館內拍下的5秒影片發佈到「最佳鏡頭」收集讚。

■ 水族館戳章
造訪日本的真實水族館，蓋下戳章並獲得該館的代表生物（位置資訊僅在蓋章時使用）。

※ 存檔資料保存在帳號中。遊玩需要以電子郵件、Apple 或 Google 登入。
※ 本應用程式提供 App 內購買。
```
- **キーワード**（100文字まで）：`水族館,魚,海洋,魚缸,養成,經營,模擬,圖鑑,水母,鯨鯊,海豚,海蛞蝓,放置,3D`
- **マーケティングURL**：`https://yoshi-ochi.github.io/AquariumStudio/?lang=zh-TW&utm_source=appstore`

| 商品ID | 表示名 | 説明 |
|---|---|---|
| aquastu.dia300〜dia22000 | `300顆鑽石`（数は商品ごと） | `遊戲中使用的300顆鑽石`（数は商品ごと） |
| aquastu.pass.30days | `館長通行證（30天）` | `30天內離線收益上限24小時、調查隊+1等` |
| aquastu.unlock.team1 | `調查隊永久解鎖（第1隊）` | `可同時派出的調查隊增加1隊` |
| aquastu.unlock.team2 | `調查隊永久解鎖（第2隊）` | `可同時派出的調查隊再增加1隊` |
| aquastu.unlock.bigwood | `大型沉木組` | `一次解鎖全部10種大型沉木` |
| aquastu.unlock.slugstage | `海蛞蝓館` | `解鎖海蛞蝓專用建築與採集模式` |

## スペイン語（Español・メキシコ）
App Store Connect の「App情報」でローカリゼーションに「スペイン語（メキシコ）」を足し、版のページと App内課金の各商品に下の文を入れる（未入力）。アプリの画面が端末の言語でこの言語になる版（`CFBundleLocalizations` に es を入れた版）を審査に出すときに入れる。画像は当面、英語の版を使う。

- **アプリ名**（30文字まで）：`Aquarium Studio: Tu acuario 3D`（1.2.2 の次の版から。1.2.2 は `Aquarium Studio - Akusuta`）
- **サブタイトル**（30文字まで）：`Crea tu acuario 3D`
- **プロモーション用テキスト**：
```
Tiburones ballena, delfines y babosas marinas en tu propio acuario. Coloca peceras, reúne criaturas de mares de todo el mundo y llena tus salas de visitantes.
```
- **概要**：
```
Aquarium Studio es un juego de simulación en 3D en el que construyes y administras tu propio acuario.

■ Construye tu acuario
Empieza con unas peceras pequeñas y crece hasta tener una pecera gigante, un estadio de delfines y un anexo. Decora cada pecera con rocas, troncos y corales a tu gusto.

■ Reúne criaturas
Envía equipos de expedición a los mares y ríos de Japón y a océanos de todo el mundo para reunir más de 900 especies: peces, medusas, camarones y cangrejos, babosas marinas y más. Todo lo que encuentres queda registrado en tu guía de especies.

■ Cuídalas y haz crecer tu acuario
Ajusta la temperatura del agua de cada pecera y mantén felices a tus criaturas con comida y limpieza. Mejores exhibiciones atraen más visitantes y suben tus ingresos y tu nivel.

■ Juega con otros
Visita los acuarios de tus amigos y únete a una alianza para hacer expediciones conjuntas. Comparte tu pecera favorita con un enlace o publica en Mejor toma un video de 5 segundos de tu acuario y reúne «me gusta».

■ Sellos de acuarios
Visita acuarios reales de Japón para conseguir su sello y la criatura emblemática de cada uno (tu ubicación solo se usa al obtener un sello).

* Tus datos de juego se guardan en tu cuenta. Para jugar, inicia sesión con un correo electrónico, Apple o Google.
* Contiene compras dentro de la app.
```
- **キーワード**（100文字まで）：`acuario,peces,oceano,mar,pecera,simulacion,tycoon,coleccion,medusa,tiburon,delfin,idle,3d`
- **マーケティングURL**：`https://yoshi-ochi.github.io/AquariumStudio/?lang=es&utm_source=appstore`

| 商品ID | 表示名 | 説明 |
|---|---|---|
| aquastu.dia300〜dia22000 | `300 diamantes` | `300 diamantes para usar en el juego` |
| aquastu.pass.30days | `Pase de director (30 días)` | `30 días: 24 h de ingresos, +1 equipo` |
| aquastu.unlock.team1 | `Equipo de expedición extra 1` | `Envía un equipo más a la vez` |
| aquastu.unlock.team2 | `Equipo de expedición extra 2` | `Envía otro equipo más a la vez` |
| aquastu.unlock.bigwood | `Set de troncos grandes` | `Desbloquea los 10 troncos grandes` |
| aquastu.unlock.slugstage | `Sala de babosas marinas` | `Desbloquea la sala y el modo de babosas` |

## タイ語（ไทย）
App Store Connect の「App情報」でローカリゼーションに「タイ語」を足し、版のページと App内課金の各商品に下の文を入れる（未入力）。アプリの画面が端末の言語でこの言語になる版（`CFBundleLocalizations` に th を入れた版）を審査に出すときに入れる。画像は当面、英語の版を使う。

- **アプリ名**（30文字まで）：`Aquarium Studio สร้างอควาเรียม`（1.2.2 の次の版から。1.2.2 は `Aquarium Studio - Akusuta`）
- **サブタイトル**（30文字まで）：`สร้างพิพิธภัณฑ์สัตว์น้ำ 3D`
- **プロモーション用テキスト**：
```
ฉลามวาฬ โลมา และทากทะเล มาอยู่ในพิพิธภัณฑ์สัตว์น้ำของคุณ วางตู้ปลา รวบรวมสัตว์น้ำจากทะเลทั่วโลก แล้วทำให้ห้องจัดแสดงคึกคักไปด้วยผู้เข้าชม
```
- **概要**：
```
Aquarium Studio คือเกมจำลองการสร้างและบริหารพิพิธภัณฑ์สัตว์น้ำของคุณเองแบบ 3D

■ สร้างพิพิธภัณฑ์สัตว์น้ำ
เริ่มจากตู้ปลาเล็กๆ แล้วขยายเป็นตู้ปลาขนาดยักษ์ สนามโชว์โลมา และอาคารเสริม จัดวางหิน ขอนไม้ และปะการังในตู้ได้ตามใจชอบ

■ สะสมสัตว์น้ำ
ส่งทีมสำรวจไปยังทะเลและแม่น้ำของญี่ปุ่นและมหาสมุทรทั่วโลก เพื่อสะสมสัตว์น้ำกว่า 900 ชนิด ทั้งปลา แมงกะพรุน กุ้งปู ทากทะเล และอื่นๆ ทุกชนิดที่พบจะถูกบันทึกในสมุดภาพ

■ ดูแลและเติบโต
ปรับอุณหภูมิน้ำให้เหมาะกับแต่ละตู้ ให้อาหารและทำความสะอาดเพื่อให้สัตว์น้ำมีความสุข การจัดแสดงที่ดีขึ้นจะดึงดูดผู้เข้าชม เพิ่มรายได้และเลเวล

■ เล่นกับผู้อื่น
เยี่ยมชมพิพิธภัณฑ์ของเพื่อน เข้าร่วมพันธมิตรเพื่อสำรวจร่วมกัน และแชร์ตู้ปลาโปรดด้วยลิงก์ หรือโพสต์วิดีโอ 5 วินาทีของพิพิธภัณฑ์คุณใน "ช็อตเด็ด" เพื่อสะสมไลก์

■ ตราประทับพิพิธภัณฑ์สัตว์น้ำ
ไปเยือนพิพิธภัณฑ์สัตว์น้ำจริงในญี่ปุ่นเพื่อรับตราประทับและสัตว์น้ำประจำที่นั้น (ใช้ตำแหน่งของคุณเฉพาะตอนรับตราประทับ)

* ข้อมูลการเล่นเก็บไว้ในบัญชีของคุณ ต้องล็อกอินด้วยอีเมล Apple หรือ Google เพื่อเล่น
* มีการซื้อภายในแอป
```
- **キーワード**（100文字まで）：`พิพิธภัณฑ์สัตว์น้ำ,ตู้ปลา,ปลา,ทะเล,เกมจำลอง,บริหาร,สะสม,แมงกะพรุน,ฉลาม,โลมา,เลี้ยงปลา,3D`
- **マーケティングURL**：`https://yoshi-ochi.github.io/AquariumStudio/?lang=th&utm_source=appstore`

| 商品ID | 表示名 | 説明 |
|---|---|---|
| aquastu.dia300〜dia22000 | `เพชร 300 เม็ด` | `เพชร 300 เม็ดสำหรับใช้ในเกม` |
| aquastu.pass.30days | `พาสผู้อำนวยการ (30 วัน)` | `30 วัน: รายได้สะสม 24 ชม. ทีม +1` |
| aquastu.unlock.team1 | `ปลดล็อกทีมสำรวจถาวร 1` | `ส่งทีมสำรวจพร้อมกันได้เพิ่ม 1 ทีม` |
| aquastu.unlock.team2 | `ปลดล็อกทีมสำรวจถาวร 2` | `ส่งทีมสำรวจพร้อมกันได้เพิ่มอีก 1 ทีม` |
| aquastu.unlock.bigwood | `ชุดขอนไม้ใหญ่` | `ปลดล็อกขอนไม้ใหญ่ครบ 10 แบบ` |
| aquastu.unlock.slugstage | `อาคารทากทะเล` | `ปลดล็อกอาคารและโหมดทากทะเล` |

## 簡体字中国語（简体中文）
App Store Connect の「App情報」でローカリゼーションに「中国語（簡体字）」を足し、版のページと App内課金の各商品に下の文を入れる（未入力）。アプリの画面が端末の言語でこの言語になる版（`CFBundleLocalizations` に zh-Hans を入れた版）を審査に出すときに入れる。画像は当面、英語の版を使う。中国本土には配信しない（シンガポール・マレーシアなど向け）。

- **アプリ名**（30文字まで）：`Aquarium Studio：水族馆建造`（1.2.2 の次の版から。1.2.2 は `Aquarium Studio - Akusuta`）
- **サブタイトル**（30文字まで）：`3D水族馆建造经营模拟`
- **プロモーション用テキスト**：
```
鲸鲨、海豚、海蛞蝓，都能住进你的水族馆。摆放鱼缸，从世界各地的海洋收集生物，打造访客络绎不绝的水族馆。
```
- **概要**：
```
Aquarium Studio 是一款用 3D 打造、培育自己水族馆的建造经营模拟游戏。

■ 建造水族馆
从小小的鱼缸开始，扩建到巨大的大型鱼缸、海豚表演场与别馆。鱼缸里的岩石、沉木与珊瑚也能自由布置。

■ 收集生物
派调查队前往日本的海洋与河川、世界各地的海域，收集鱼类、水母、虾蟹、海蛞蝓等超过900种生物。收集到的生物会记录在图鉴里。

■ 培育与经营
为每个鱼缸调整水温，通过喂食与清洁提升生物的幸福度。展示越丰富，访客越多，收入与等级也随之提升。

■ 一起玩
参观好友的水族馆，加入联盟进行联合调查。喜欢的鱼缸可以用链接分享，也能把漫步馆内拍下的5秒视频发布到“最佳镜头”收集赞。

■ 水族馆印章
造访日本的真实水族馆，盖下印章并获得该馆的代表生物（位置信息仅在盖章时使用）。

※ 存档数据保存在账号中。游玩需要以电子邮件、Apple 或 Google 登录。
※ 本应用提供 App 内购买。
```
- **キーワード**（100文字まで）：`水族馆,鱼,海洋,鱼缸,养成,经营,模拟,图鉴,水母,鲸鲨,海豚,海蛞蝓,放置,3D`
- **マーケティングURL**：`https://yoshi-ochi.github.io/AquariumStudio/?lang=zh-CN&utm_source=appstore`

| 商品ID | 表示名 | 説明 |
|---|---|---|
| aquastu.dia300〜dia22000 | `300颗钻石` | `游戏中使用的300颗钻石` |
| aquastu.pass.30days | `馆长通行证（30天）` | `30天内离线收益上限24小时、调查队+1等` |
| aquastu.unlock.team1 | `调查队永久解锁（第1队）` | `可同时派出的调查队增加1队` |
| aquastu.unlock.team2 | `调查队永久解锁（第2队）` | `可同时派出的调查队再增加1队` |
| aquastu.unlock.bigwood | `大型沉木组` | `一次解锁全部10种大型沉木` |
| aquastu.unlock.slugstage | `海蛞蝓馆` | `解锁海蛞蝓专用建筑与采集模式` |
