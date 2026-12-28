# 資料の索引（一元管理の入口）

仕様書・領域ごとの資料・手順書は、すべてこの `docs/` に置く。新しい資料を作ったら、この表に1行足す。

## 仕様書
| 資料 | 中身 |
|---|---|
| `docs/spec.md` | メインの仕様書（ゲームの機能・画面・フォルダの地図） |
| `docs/monetization.md` | 通貨と課金の設計（コイン・ダイヤ・ガチャ・繁殖・保護区・段階） |
| `docs/iphone-release.md` | iPhone アプリ版と App内課金の手順（外部サービスの設定） |
| `docs/social-login.md` | Google・Apple でのログイン（流れ・連携・削除時の取り消し・外部サービスの設定） |
| `docs/remote-content.md` | 配信コンテンツ（アプリの審査なしで新しい生き物を届ける仕組み・届かないもの・使用量） |
| `docs/best-shot.md` | 今日のベストショット（館内を歩く5秒動画のタイムライン・いいね・順位の報酬）の仕様 |
| `docs/dev-notes.md` | 開発の補足（機能ごとの仕組み・確かめたこと・未確認。触る機能の節だけ読む） |
| `docs/model/modes.md` | モデル作成の2つの方式（画像登録型・参照なし型）の決め方と、確認・本番への流れ |
| `docs/model/mammal.md` | 四足の哺乳類の作り方（骨格 → 筋肉 → 1枚の皮）と道具 `tools/mammal/` |
| `docs/model/fish.md`・`slug.md`・`creature.md` | モデルの作り方の蓄積とユーザーの指示（分類ごと） |
| `docs/model/morphs.md` | 実在の変色個体・品種（97種191点）のしくみ・塗り方・出典の確かさ |
| `docs/model/batch70-80.md` | 第70〜80弾（新種60種）の分担・組み立ての口・確認の道具（作り方のメモは `docs/model/batches/NN.md`） |
| `docs/model/juvenile.md`・`juvenile-sources.md` | 幼体（赤ちゃん）のモデル482種の作り方と、種ごとの調べ・出典 |
| `docs/model/batch87-106.md` | 第87〜94・101〜106弾（新種140種。89・90は廃止で欠番）の分担・弾と種の表（作り方は `batch70-80.md` と同じ） |
| `docs/model/fish-dive.md` | ダイビングで人気の93種（第60〜69弾）の数値と出典・推定の表 |
| `docs/stamps-species.md` | 水族館スタンプの代表種（38館）の表。選んだ理由・出典・確認日・確かさ |
| `docs/model/candidates.md` | 追加候補の一覧（出典・大きさ・特徴）。146種を採用済み。廃止した18種もここ（再び候補に入れない） |
| `docs/species-add.md` | 和名だけで仮登録した種の情報を補う手順（`npm run species:add`） |

## 領域ごとの資料（セッションはこの1つだけ読む）
| 領域 | 資料 | Skill |
|---|---|---|
| 開発 | `docs/areas/dev.md` | `dev-flow` |
| アプリ化（iOS） | `docs/areas/ios.md` | `ios-release` |
| モデル作成 | `docs/areas/model.md` | `fish-model`（魚類）・`slug-model`（ウミウシ）・`creature-model`（それ以外） |
| SNS | `docs/areas/sns.md` | `sns-post` |

そのほか：`admin/README.md`（管理者ツール）、`tools/fish-intake/README.md`（魚種追加ツール）、`worker/README.md`（共有 URL とベストショットの Worker）、`docs/sns/`（SNS の素材と台本）、`docs/sns/auto-post.md`（承認制の予約投稿）、`docs/admin-sales.md`（管理者ツールの「売上」タブの仕組みと準備）。

## セッション構成
| セッション | 最初に読むもの | 作業フォルダ | 主に使うプレビュー |
|---|---|---|---|
| 開発 | `dev-flow` | ワークツリー（作業ごと） | `dev`・`dev-offline`・`admin` |
| アプリ化（iOS） | `ios-release` | ワークツリー | `app-preview` |
| モデル作成（魚類） | `fish-model` | 本体のフォルダ（`reference/` があるため） | `model-viewer` |
| モデル作成（ウミウシ） | `slug-model` | ワークツリー | `model-viewer` |
| モデル作成（それ以外） | `creature-model` | ワークツリー | `model-viewer` |
| SNS（Instagram・Threads） | `sns-post` ＋ `docs/sns/auto-post.md` | ワークツリー | `dev-reel` |
| SNS（海外の Instagram） | `sns-post` ＋ `docs/sns/overseas.md` | ワークツリー | `dev-reel` |
| SNS（X） | `sns-post` ＋ `docs/sns/x.md` | ワークツリー | `dev-reel` |
| SNS（TikTok・YouTube） | `sns-post` ＋ `docs/sns/short-video.md` | ワークツリー | `dev-reel` |

- モデル作成の3つは、参考画像を使うか（画像登録型）使わないか（参照なし型）を、依頼の文から種ごとに決める（`docs/model/modes.md`）。
- セッションは作業が終わったら片付けてよい。残すものは資料（いまの状態・次にやること）と PR に書く。動画・参考画像など git 管理外の素材は、ワークツリーを消す前に本体のフォルダへ写す。
- 本体のフォルダ（`D:\claude_app\AquariumApp`）を使うのは「モデル作成（魚類）」だけにする。同じフォルダで2つのセッションが別のブランチを使うと、作業が混ざる。
- ワークツリーには `.env.local` が無いので、Web アプリはオフライン（ログインなし）で動く。ログインが要る確認は本体のフォルダか本番で行う。
- 参考画像（`reference/`）は git 管理外。ワークツリーからは本体のフォルダのものを読む（`model-viewer` は自動で探す）。

## デスクトップアプリから開く（`.claude/launch.json`）
| 起動名 | 開くもの | ポート |
|---|---|---|
| `dev` | Web アプリ（ゲーム本体） | 5173 |
| `dev-offline` | Web アプリ（Supabase なし） | 5174 |
| `dev-reel` | リールの撮影用（Supabase なし。5173・5174 がふさがっていても開ける） | 5178 |
| `admin` | 管理者ツール（要：管理者アカウントでログイン） | 5181 |
| `model-viewer` | 生成モデルの確認（全角度ドラッグ・参考画像と並べる） | 5182 |
| `model-editor` | モデルエディター（ドラッグで形を直す。保存するとゲームの形になる） | 5186 |
| `layout-viewer` | 間取りの確認（4つの間取りの外観・全館・各階の模型と、各階のマス目） | 5183 |
| `moss-lab` | 苔の殻（シェルテクスチャ）の試作。層の数・厚み・風の切り替えと負荷の計測 | 5183 |
| `fish-intake` | 魚種追加ツール（参考画像の登録） | 5180 |
| `minigame-lab` | ミニゲームの試作30本（遊んで採用・要改良・不採用を付ける。`tools/minigame-lab/README.md`） | 5195 |
| `app-preview` | iPhone アプリ用ビルドの確認（先に `npx vite build --mode app`） | 5177 |
| `prod-web` / `prod-admin` | 本番の Web アプリ / 管理者ツール | — |

Claude に「`dev` を開いて」「`model-viewer` で ○○ を見せて」と頼むと、右のプレビューに出る。

## 資料を新しく保つ仕組み
1. **置き場所を1つにする**：状況は `docs/areas/<領域>.md` の「いまの状態」「次にやること」だけに書く（メモリやセッションの会話に持たない）。
2. **書き換える**：書き足して履歴にしない。領域の資料は80行・20KB以内（`CLAUDE.md` は60行・8KB以内）。長い説明は `docs/dev-notes.md`・`docs/model/` に分ける。
3. **PR と一緒に直す**：`npm run docs:check` が、触ったファイルから領域を割り出し、その領域の資料が同じブランチで更新されていなければ知らせる。資料に書いたファイルが無くなっていないか、行数と大きさが上限を超えていないかも見る。
4. **自動で思い出す**：`gh pr create` の直前に、フック（`.claude/settings.json`）が同じ確認を走らせ、足りないものを Claude に伝える（止めはしない）。
