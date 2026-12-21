# 水族館スタンプの代表種（38館）

水族館スタンプ（`src/stamps/aquariums.js`）で、館ごとに渡す種と、選んだ理由・出典。種を変えるときは、データとこの表を同じ PR で直す。仕組みは `docs/spec.md` の「水族館スタンプ」。

## 決まり（2026-12-20 ユーザーの決定）
- 館ごとに**1種**で、その種は**スタンプ限定**。同じ種を複数の館に置いてよい（シロイルカは4館、カマイルカとミナミアメリカオットセイは3館、トドとハナゴンドウは2館）。
- `src/stamps/aquariums.js` に置くだけで限定になり、採取地・合同調査・生き物ガチャから外れる（印を付けるのは `src/expedition/exclusive.js`）。水温と深海の判定は、もといた採取地のものを保つ。
- 限定にしない種：ジンベエザメ・チンアナゴ・ヤマメ・キイロハギ・コウテイペンギン・ピラルク・ホッキョクグマ・サンマ・シーラカンス。
- 限定でない哺乳類は、すべて海獣ガチャに入る（自動。`docs/monetization.md` の A-6）。限定から外れたペンギンは鳥類の生き物ガチャに入れる（データに `gacha: 'bird'`）。
- モデル待ちの種を置いてもよい。できるまで、その館はスタンプだけ（コインの報酬は 2026-12-20 に廃止）。いまはモデル待ちの館は無い。
- 採取地の種を限定にするときは、その採取地に3種以上残ることを確かめる（3種未満だと地図から消える）。月替わりの特集（`src/game/gameData.js`）に入っていたら、ほかの種に替える。
- 館の写真・文章は使わず、種の名前と自分たちの言葉の理由だけを書く。

## 調べ方と確かさ
- 確認日はすべて 2026-12-20。出典は公式サイトを優先し、足りない所だけ館の発表の転載・旅行誌・報道で補った。
- 候補は Gemini で洗い出し、表に載せた種と出典は、出典のページを開いて確かめた。
- 確かさ：高＝館の公式か館の発表で確認／中＝公式では種名や推し方がはっきりしない／低＝公式に名前はあるが、展示中か・推しているかを確認できない。

## 38館の表
| 館 | 限定種 | 理由 | 出典 | 確かさ | 注意 |
|---|---|---|---|---|---|
| おたる水族館 | トド | 繁殖（1968年）の繁殖賞。ダイビングが名物で、2026年7月にも赤ちゃん誕生 | [繁殖賞](https://otaru-aq.jp/fishes/awards)・[トドのダイビング](https://otaru-aq.jp/events/sealion/)・[赤ちゃん](https://otaru-aq.jp/choineta/news/news-37497) | 高 | セイウチは2026-12-14に死亡したため外した。海獣公園は冬期閉鎖 |
| 登別マリンパークニクス | メガネモチノウオ | 入口の高さ8mの水槽で「王様的な存在」と紹介（館の表記はナポレオンフィッシュ） | [公式](https://nixe-aqua.com/)・[ニクス城](https://nixe-aqua.com/castle/) | 高 |  |
| サケのふるさと 千歳水族館 | シロザケ | 館名のとおりサケの館。千歳川に上る魚 | [1F](https://chitose-aq.jp/floor/1f.html) | 高 |  |
| 北の大地の水族館（山の水族館） | イトウ | 1m級の群れの大水槽が看板 | [公式](https://onneyu-aq.com/about/)・[イトウ](https://onneyu-aq.com/maximum) | 高 |  |
| 青森県営浅虫水族館 | カマイルカ | 青森の海に回遊する種として館の特徴に挙げる。冬は食事の様子を間近で見せる催しが毎日ある | [館の特徴](https://asamushi-aqua.com/special-contents/feautures-of-the-aquarium-asamushi)・[お食事タイム](https://asamushi-aqua.com/event-program/346) | 高 |  |
| 男鹿水族館GAO | ハタハタ | 秋田の県魚。通年展示 | [ハタハタ](https://www.gao-aqua.jp/news/53470.html) | 高 |  |
| 鶴岡市立加茂水族館 | オワンクラゲ | 地元の海に出る光るクラゲ。ノーベル賞の研究で館の名を広めた種 | [クラゲ図鑑](https://kamo-kurage.jp/shonaikurage/owankurage/) | 中 | 館の図鑑で解説されているが、いま展示中かは確認できず |
| 仙台うみの杜水族館 | イロワケイルカ | 館内ガイドに種名で載る、白と黒の小さなイルカ | [館内](https://www.uminomori.jp/umino/guide/) | 高 |  |
| アクアマリンふくしま | オオグチボヤ | 「親潮アイスボックス」で生きた姿を展示。大きな口を開けたような深海のホヤ | [オオグチボヤ](https://www.aquamarine.or.jp/animals/predatory-tunicate/)・[展示エリア](https://www.aquamarine.or.jp/exhibition-area/area07-oyashio-ice-box/) | 高 | いまも展示中かは確認できず（深海の生き物は入れ替わる） |
| アクアワールド茨城県大洗水族館 | シロワニ | 国内で唯一繁殖に成功。サメの種類数日本一の館 | [エリア](https://www.aquaworld-oarai.com/floor/zone/)・[繁殖](https://sp.jorudan.co.jp/zoo_aqua/news/jrd_250515_2.html) | 高 |  |
| 鴨川シーワールド | シロイルカ | 1976年に日本で初めて飼育。50周年の催し | [50周年](https://www.kamogawa-seaworld.jp/event/event_info/15821/) | 高 | シロイルカのショーは2026年12月から休止 |
| 葛西臨海水族園 | ミナミイワトビペンギン | 国内最大級のペンギン展示場の1種。園の記事で子の成長記録も紹介 | [お知らせ](https://www.tokyo-zoo.net/kasai/)・[見どころ](https://www.tokyo-zoo.net/kasai/exhibits/index.html) | 高 | 夏は冷房室へ移るので見られない（2026年は5月〜10月） |
| サンシャイン水族館 | オタリア | 仕切りのない屋外のステージで、カリフォルニアアシカとともに間近に見られる | [生きもの](https://sunshinecity.jp/aquarium/animals/) | 高 |  |
| すみだ水族館 | ミナミアメリカオットセイ | 上からも下のトンネルからも泳ぎを見られるオットセイのプール | [オットセイ](https://www.sumida-aquarium.com/about/floor/fur-seal/) | 高 |  |
| 新江ノ島水族館 | ハナゴンドウ | イルカショースタジアムで、バンドウイルカとともに暮らす | [スタジアム](https://www.enosui.com/exhibition_stadium.php) | 高 |  |
| 横浜・八景島シーパラダイス | シロイルカ | ふれあいとショーの人気者 | [アクアミュージアム](https://www.seaparadise.co.jp/aquaresorts/aquamuseum/)・[ショー](https://www.seaparadise.co.jp/aquaresorts/aquamuseum/facility/aqua_stadium.html) | 高 | ホッキョクグマは2026-10-01に死亡したため外した（[館の発表](https://www.seaparadise.co.jp/file/202610_information.pdf)） |
| 上越市立水族博物館 うみがたり | サクラダンゴウオ | 公式サイトの「生きものたち」に並ぶ、日本海の小さな魚 | [館内](https://www.umigatari.jp/joetsu/)・[サクラダンゴウオ](https://www.umigatari.jp/joetsu/animals/sakuradangouo/index.html) | 高 |  |
| 魚津水族館 | ホタルイカ | 富山湾の名物。発光の展示 | [館の歴史](https://www.uozu-aquarium.jp/about/)・[研究](https://www.uozu-aquarium.jp/research/) | 高 | ホタルイカの生きた展示は春だけ |
| のとじま水族館 | カマイルカ | 一番人気のイルカ・アシカショーに出る | [ショー](https://www.notoaqua.jp/event/) | 高 |  |
| 沼津港深海水族館 | ラブカ | 「古代ザメ」として、館の紹介で見どころに挙がる深海のサメ | [公式](http://www.numazu-deepsea.com/)・[展示](https://www.numazu-deepsea.com/exhibition/) | 中 | 館の紹介に並ぶ。剥製の展示で、生きた展示があるかは確認できず |
| 世界淡水魚園水族館 アクア・トト ぎふ | メコンオオナマズ | 2階の看板。館の長期飼育の論文が2026年の学会の論文賞 | [2F](https://aquatotto.com/freshwater/2f)・[お知らせ](https://aquatotto.com/) | 高 |  |
| 名古屋港水族館 | シロイルカ | 繁殖研究と公開トレーニング | [館内](https://nagoyaaqua.jp/floormap/)・[シロイルカ](https://nagoyaaqua.jp/friends/north/1215/) | 高 |  |
| 蒲郡市竹島水族館 | オオグソクムシ | さわれるプールの定番 | [館内](https://www.takesuideepsea.com/%E9%A4%A8%E5%86%85map)・[紹介](https://www.walkerplus.com/spot/ar0623s06433/) | 高 |  |
| 鳥羽水族館 | ジュゴン | 国内で飼うのはこの館だけ。2027年に入館40周年 | [ジュゴン](https://aquarium.co.jp/event/newyear2027/) | 高 |  |
| 伊勢シーパラダイス | トド | 入口近くのトドプールで家族が暮らす。生きもの紹介の1番目 | [生きもの](https://ise-seaparadise.com/sea-animals/) | 高 |  |
| 滋賀県立琵琶湖博物館 | ビワコオオナマズ | 琵琶湖の主。2026年4月に新しい水槽 | [水族展示](https://www.biwahaku.jp/exhibition/aqua.html) | 高 |  |
| 京都水族館 | ミナミアメリカオットセイ | 館の生きもの紹介で、オオサンショウウオに続いて載る。入口近くの大きなプールで泳ぐ | [生きもの](https://www.kyoto-aquarium.com/about/animals/)・[オットセイ](https://www.kyoto-aquarium.com/about/floor/fur-seal/) | 高 |  |
| 海遊館 | カマイルカ | タスマン海の水槽で群れで泳ぐ | [展示](https://www.kaiyukan.com/about/exhibition/) | 高 |  |
| 神戸須磨シーワールド | ロングノーズガー | 前身の須磨海浜水族園が1977年に世界で初めて水槽内の繁殖に成功。いまはスマコレクションで展示 | [スマコレクション](https://www.kobesuma-seaworld.jp/facilities/area/aqua-live/suma-collection/) | 高 |  |
| 串本海中公園 | アカウミガメ | 毎年の繁殖 | [館の発表](https://iko-yo.net/facilities/1142/news/112863)・[紹介](https://www.kushimoto.co.jp/facilities_aqua.php) | 高 |  |
| 太地町立くじらの博物館 | コビレゴンドウ | 自然の入江のクジラショー | [館内のクジラ](https://www.kujirakan.jp/wptaiji/whales-in-the-museum/) | 高 |  |
| 島根県立しまね海洋館アクアス | シロイルカ | 西日本ではこの館だけ。館生まれの子も展示 | [シロイルカ](https://aquas.or.jp/friends/dolphin-performance-pool/)・[西日本で唯一](https://www.walkerplus.com/spot/ar0832s16388/) | 高 | シロイルカは2026年8月に1頭死亡（[館の発表](https://aquas.or.jp/newstopics/post-19524/)） |
| 宮島水族館 | ミナミアメリカオットセイ | 「はつこい庵」での食事タイムと、館内を歩くお散歩タイムがある | [イベント案内](https://miyajima-aqua.jp/event/index.html) | 高 | **2026-12-01〜2027-03-31 は休館**（[営業案内](https://miyajima-aqua.jp/guide/)）。再開後に展示を確かめ直す |
| 下関市立しものせき水族館 海響館 | トラフグ | 下関の魚。フグの展示は約100種で世界一 | [展示](https://www.kaikyokan.com/display.php) | 高 |  |
| 大分マリーンパレス水族館 うみたまご | ハナゴンドウ | イルカと間近に会える「あそびーち」で、名前つきで紹介 | [海獣](https://www.umitamago.jp/exhibition_guide/mammalian/) | 高 |  |
| 長崎ペンギン水族館 | コガタペンギン | 専用の飼育場がある、世界最小のペンギン | [ペンギン](https://penguin-aqua.jp/penguin/) | 高 |  |
| いおワールド かごしま水族館 | サツマハオリムシ | 鹿児島湾の火山ガスのわく海底にすむチューブワーム。公式サイトの題名でジンベエザメと並ぶ | [公式](https://ioworld.jp/) | 高 |  |
| 沖縄美ら海水族館 | ナンヨウマンタ | 同じ大水槽の主役 | [黒潮への旅](https://churaumi.okinawa/area/the-kuroshio/) | 高 |  |

2026-12-20 に第36弾で7種（10館）のモデルを作った：ミナミアメリカオットセイ・ハナゴンドウ・ロングノーズガー・オオグチボヤ・ミナミイワトビペンギン・オタリア・サクラダンゴウオ（形はユーザーの確認待ち。`docs/areas/model.md`）。
