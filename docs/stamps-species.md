# 水族館スタンプの代表種（37館×2種）

水族館スタンプ（`src/stamps/aquariums.js`）で、館ごとに渡す2種と、選んだ理由・出典。種を変えるときは、データとこの表を同じ PR で直す。仕組みは `docs/spec.md` の「水族館スタンプ」。

## 決まり
- 館ごとに2種で固定（2026-12-20 ユーザーの決定）。**1種目はその館だけのスタンプ限定**、2種目は採取地などでも手に入る種。
- 限定は館どうしで共有しない：1種目に置いた種は、ほかの館の1種目・2種目に置かない。
- **ジンベエザメは限定にしない**。
- **チンアナゴ・ヤマメ・キイロハギ・コウテイペンギン・ピラルクも限定にしない**（2026-12-20 ユーザーの決定）。
- 1種目はモデル待ちでもよい（表の「準備中」。できるまで2種目だけをわたす）。`src/stamps/aquariums.js` の1種目に置くだけで限定になり、採取地・合同調査・卵ガチャから外れる。月替わりの特集（`src/game/gameData.js`）に入っていたら、ほかの種に替える。
- 採取地の種を限定にするときは、その採取地に3種以上残ることを確かめる（3種未満だと地図から消える）。
- 看板の種がゲームの一覧に無いときは、予定種（モデル待ち）に足してから館に置く。2種目をスタンプ限定にはできないので、採取地のどこにもいない種は1種目に置く。
- 館の写真・文章は使わず、種の名前と自分たちの言葉の理由だけを書く。

## 調べ方と確かさ
- 確認日はすべて 2026-12-20。出典は公式サイトを優先し、足りない所だけ館の発表の転載・旅行誌・報道で補った。
- 共有をなくすために替えた8館は、候補を Gemini で出し、公式ページを開いて確かめた。
- 候補は Gemini で洗い出し、表に載せた2種と出典は、出典のページを開いて確かめた。
- 確かさ：高＝館の公式か館の発表で確認／中＝公式では種名や推し方がはっきりしない／低＝公式に名前はあるが、展示中か・推しているかを確認できない。

## 37館の表
| 館 | 1種目 | 理由 | 2種目 | 理由 | 出典 | 確かさ | 注意 |
|---|---|---|---|---|---|---|---|
| おたる水族館 | トド | 繁殖（1968年）の繁殖賞。ダイビングが名物で、2026年7月にも赤ちゃん誕生 | ゴマフアザラシ | 人工保育（1974年）の繁殖賞。海獣公園の顔 | [繁殖賞](https://otaru-aq.jp/fishes/awards)・[トドのダイビング](https://otaru-aq.jp/events/sealion/)・[赤ちゃん](https://otaru-aq.jp/choineta/news/news-37497) | 高 | セイウチは2026-12-14に死亡したため外した。海獣公園は冬期閉鎖 |
| 登別マリンパークニクス | メガネモチノウオ | 入口の高さ8mの水槽で「王様的な存在」と紹介（館の表記はナポレオンフィッシュ） | マイワシ | 銀河水槽の群泳ショー | [公式](https://nixe-aqua.com/)・[見どころ](https://nixe-aqua.com/wp01/attractions/)・[ニクス城](https://nixe-aqua.com/castle/) | 高 | 限定を重ねないため、キングペンギン（長崎の限定）を外した |
| サケのふるさと 千歳水族館 | シロザケ | 館名のとおりサケの館。千歳川に上る魚 | ベニザケ | 支笏湖ゾーンの主役「チップ」（湖で育つベニザケ＝ヒメマス）。美々川に上るベニザケも季節展示 | [1F](https://chitose-aq.jp/floor/1f.html) | 高 | 限定を重ねないため、イトウ（北の大地の限定）を外した |
| 北の大地の水族館（山の水族館） | イトウ | 1m級の群れの大水槽が看板 | ベニザケ | ヒメマス（湖で育つベニザケ）の群遊 | [公式](https://onneyu-aq.com/about/)・[イトウ](https://onneyu-aq.com/maximum)・[館の紹介](https://onneyu-aq.com/about/) | 高 | 限定を重ねないため、ピラルク（須磨の限定）を外した |
| 青森県営浅虫水族館 | キタオットセイ（準備中） | 海獣館で展示。冬の土曜に飼育員と歩く姿を見せる催しがある | バンドウイルカ | 通年の屋内イルカショーの主役 | [ショー](https://asamushi-aqua.com/event-program/345)・[まっぷる](https://www.mapple.net/article/33784/)・[海獣館](https://asamushi-aqua.com/area-map/330)・[オットセイの催し](https://asamushi-aqua.com/event-program/9649) | 1種目 高／2種目 中 | バンドウイルカは公式に種名がなく、2024年の旅行誌による。カマイルカ（のとじまの限定）を外した |
| 男鹿水族館GAO | ホッキョクグマ | 豪太・モモ・モモ太の3頭。館の顔 | ハタハタ | 秋田の県魚。通年展示 | [ハタハタ](https://www.gao-aqua.jp/news/53470.html)・[ホッキョクグマ](https://www.gao-aqua.jp/blog/53501.html) | 高 |  |
| 鶴岡市立加茂水族館 | オワンクラゲ | 地元の海に出る光るクラゲ。ノーベル賞の研究で館の名を広めた種 | ミズクラゲ | 直径5mの水槽に約1万匹 | [クラネタリウム](https://kamo-kurage.jp/floormap/floor01/)・[クラゲ図鑑](https://kamo-kurage.jp/shonaikurage/owankurage/) | 1種目 中／2種目 高 | 2種目は、館の図鑑で解説されているが、いま展示中かは確認できず |
| 仙台うみの杜水族館 | イロワケイルカ | 館内ガイドに種名で載る、白と黒の小さなイルカ | マイワシ | 約2万5千尾の大水槽 | [大水槽](https://www.uminomori.jp/umino/event/sol.html)・[館内](https://www.uminomori.jp/umino/guide/) | 高 |  |
| アクアマリンふくしま | サンマ | 通年展示と世界初の水槽内繁殖 | シーラカンス | 生態調査と標本の展示 | [サンマ](https://www.aquamarine.or.jp/events/exhibition_sanma2026/)・[シーラカンス](https://www.aquamarine.or.jp/animals/coelacanth/) | 高 | シーラカンスは標本と映像（生きた展示ではない） |
| アクアワールド茨城県大洗水族館 | シロワニ | 国内で唯一繁殖に成功。サメの種類数日本一の館 | マンボウ | 国内最大級の専用水槽 | [エリア](https://www.aquaworld-oarai.com/floor/zone/)・[繁殖](https://sp.jorudan.co.jp/zoo_aqua/news/jrd_250515_2.html)・[水槽](https://media.jreast.co.jp/articles/1077) | 高 |  |
| 鴨川シーワールド | シャチ | シャチのショーが看板 | シロイルカ | 1976年に日本で初めて飼育。50周年の催し | [50周年](https://www.kamogawa-seaworld.jp/event/event_info/15821/)・[シャチ](https://www.kamogawa-seaworld.jp/guide/program/orca/) | 高 | シロイルカのショーは2026年12月から休止 |
| 葛西臨海水族園 | コガタペンギン | 館の表記はフェアリーペンギン。豪州から有精卵を運んで繁殖 | クロマグロ | ドーナツ型の大水槽の群泳 | [見どころ](https://www.tokyo-zoo.net/kasai/exhibits/index.html)・[有精卵](https://www.tokyo-zoo.net/kasai/news/12156/index.html)・[マグロの現況](https://www.tokyo-zoo.net/kasai/news/13576/index.html) | 高 | 2028年の新館に向けてマグロの数を減らしている（展示は続く） |
| サンシャイン水族館 | ケープペンギン | 空を飛ぶように見える屋外水槽 | ミズクラゲ | クラゲエリア「海月空感」の横幅約14mの水槽 | [海月空感](https://sunshinecity.jp/aquarium/area/ocean-journey.html)・[種名](https://kids.rurubu.jp/article/29941/)・[ペンギン](https://sunshinecity.jp/aquarium/area/sky-journey.html) | 高 | 公式のクラゲのページに種名はなく、種名は報道による |
| すみだ水族館 | ミナミアメリカオットセイ（準備中） | 上からも下のトンネルからも泳ぎを見られるオットセイのプール | ミズクラゲ | 約500匹が漂う水盤の水槽「ビッグシャーレ」 | [オットセイ](https://www.sumida-aquarium.com/about/floor/fur-seal/)・[クラゲ](https://www.sumida-aquarium.com/about/floor/jellyfish/) | 高 | 限定を重ねないため、マゼランペンギン（うみがたりの限定）を外した |
| 新江ノ島水族館 | カタクチイワシ | シラス（カタクチイワシの子）の展示は世界初 | マイワシ | 相模湾大水槽の約8千匹の群れ | [相模湾](https://www.enosui.com/exhibition_sagami.php) | 高 |  |
| 横浜・八景島シーパラダイス | コツメカワウソ（準備中） | 「フォレストリウム」の主役。手にふれて、ごはんをあげる催しがある | シロイルカ | ふれあいとショーの人気者 | [アクアミュージアム](https://www.seaparadise.co.jp/aquaresorts/aquamuseum/)・[刷新](https://www.welcome.city.yokohama.jp/topics/tp_detail.php?tpid=T04725)・[フォレストリウム](https://www.seaparadise.co.jp/aquaresorts/aquamuseum/facility/labo11.html) | 高 | ホッキョクグマは2026-10-01に死亡したため外した（[館の発表](https://www.seaparadise.co.jp/file/202610_information.pdf)） |
| 上越市立水族博物館 うみがたり | マゼランペンギン | 飼育数が日本一 | コブダイ | 日本海の大水槽の魚として生きもの紹介に載る | [館内](https://www.umigatari.jp/joetsu/)・[コブダイ](https://www.umigatari.jp/joetsu/animals/kobudai/index.html)・[ペンギン](https://www.umigatari.jp/joetsu/animals/penguin/index.html) | 1種目 高／2種目 中 |  |
| 魚津水族館 | マツカサウオ | 世界で初めて発光を発見した館 | ホタルイカ | 富山湾の名物。発光の展示 | [館の歴史](https://www.uozu-aquarium.jp/about/)・[研究](https://www.uozu-aquarium.jp/research/) | 高 | ホタルイカの生きた展示は春だけ |
| のとじま水族館 | カマイルカ | 一番人気のイルカ・アシカショーに出る | ジンベエザメ | 専用館の主役。2026年9月に展示を再開 | [再開](https://www.notoaqua.jp/news/1150)・[ショー](https://www.notoaqua.jp/event/) | 高 |  |
| 沼津港深海水族館 | メンダコ | 一番人気 | シーラカンス | 館名にもある冷凍・剥製の標本 | [展示](https://www.numazu-deepsea.com/exhibition/)・[シーラカンス](https://www.numazu-deepsea.com/concept/coelacanth/) | 高 | メンダコは漁の時期に捕れたときだけ。シーラカンスは標本 |
| 世界淡水魚園水族館 アクア・トト ぎふ | メコンオオナマズ | 2階の看板。館の長期飼育の論文が2026年の学会の論文賞 | アユ | 長良川の上流の再現水槽の主役 | [3F](https://aquatotto.com/freshwater/3f)・[2F](https://aquatotto.com/freshwater/2f)・[お知らせ](https://aquatotto.com/) | 高 |  |
| 名古屋港水族館 | ナンキョクオキアミ（準備中） | 常設で展示するのはこの館だけ（館の説明）。世界で初めて繁殖に成功 | シロイルカ | 繁殖研究と公開トレーニング | [館内](https://nagoyaaqua.jp/floormap/)・[シロイルカ](https://nagoyaaqua.jp/friends/north/1215/)・[シャチ](https://nagoyaaqua.jp/friends/north/1223/) | 高 | 限定を重ねないため、シャチ（鴨川の限定）を外した |
| 蒲郡市竹島水族館 | タカアシガニ | 深海大水槽の主役 | オオグソクムシ | さわれるプールの定番 | [館内](https://www.takesuideepsea.com/%E9%A4%A8%E5%86%85map)・[大水槽](https://www.takesuideepsea.com/%E8%A4%87%E8%A3%BD-%E3%82%A2%E3%82%AF%E3%82%BB%E3%82%B9-1)・[紹介](https://www.walkerplus.com/spot/ar0623s06433/) | 高 |  |
| 鳥羽水族館 | ジュゴン | 国内で飼うのはこの館だけ。2027年に入館40周年 | ラッコ | 飼育40年を超える館の人気者（いまはメイ1頭） | [ラッコ](https://aquarium.co.jp/seaotter/)・[ジュゴン](https://aquarium.co.jp/event/newyear2027/) | 高 | ラッコのキラは2026-11-05に死亡（[報道](https://zoo-research.net/50-17)） |
| 滋賀県立琵琶湖博物館 | バイカルアザラシ | 「古代湖の世界」の展示のアザラシ。一生を淡水で暮らす | ビワコオオナマズ | 琵琶湖の主。2026年4月に新しい水槽 | [水族展示](https://www.biwahaku.jp/exhibition/aqua.html) | 高 |  |
| 京都水族館 | オオサンショウウオ | 入口「京の川」の主役。館の催しの顔 | ゴマフアザラシ | 床下とつながる筒型の水槽 | [アザラシ](https://www.kyoto-aquarium.com/about/floor/seal/)・[京の川](https://www.kyoto-aquarium.com/about/floor/kyoto-river/)・[公式](https://www.kyoto-aquarium.com/) | 1種目 高／2種目 中 | クラゲは大水槽「GURURI」が休止中のため見送り |
| 海遊館 | ワモンアザラシ | 2013年から展示。2021年に完全人工哺育 | ジンベエザメ | 大水槽「太平洋」の主役 | [展示](https://www.kaiyukan.com/about/exhibition/)・[ワモンアザラシ](https://www.kaiyukan.com/connect/laboratory/artificial_nursing/) | 高 | 2026-12-07からラッコ4頭を公開（[館の発表](https://www.kaiyukan.com/about/news/20784.html)）。ワモンアザラシはここでだけもらえるスタンプ限定種なので残した |
| 神戸須磨シーワールド | ロングノーズガー（準備中） | 前身の須磨海浜水族園が1977年に世界で初めて水槽内の繁殖に成功。いまはスマコレクションで展示 | バンドウイルカ | イルカショーの主役。開業後初の赤ちゃん（2025年2月） | [赤ちゃん](https://resemom.jp/release/prtimes/20250327/140135.html)・[シャチ](https://www.kobesuma-seaworld.jp/facilities/area/orca-stadium/)・[スマコレクション](https://www.kobesuma-seaworld.jp/facilities/area/aqua-live/suma-collection/) | 高 | 限定を重ねないため、シャチ（鴨川の限定）を外した |
| 串本海中公園 | アカウミガメ | 毎年の繁殖 | アオウミガメ | 毎年の繁殖 | [館の発表](https://iko-yo.net/facilities/1142/news/112863)・[紹介](https://www.kushimoto.co.jp/facilities_aqua.php) | 高 |  |
| 太地町立くじらの博物館 | コビレゴンドウ | 自然の入江のクジラショー | バンドウイルカ | ショーとふれあいの主役 | [館内のクジラ](https://www.kujirakan.jp/wptaiji/whales-in-the-museum/) | 高 |  |
| 島根県立しまね海洋館アクアス | トビウオ | 島根県の魚。日本海ゾーンの主役 | シロイルカ | 西日本ではこの館だけ。館生まれの子も展示 | [シロイルカ](https://aquas.or.jp/friends/dolphin-performance-pool/)・[西日本で唯一](https://www.walkerplus.com/spot/ar0832s16388/)・[日本海ゾーン](https://aquas.or.jp/friends/japan-seazone/) | 高 | シロイルカは2026年8月に1頭死亡（[館の発表](https://aquas.or.jp/newstopics/post-19524/)） |
| 宮島水族館 | スナメリ | 館の顔。瀬戸内海の食物連鎖の頂点として紹介 | タチウオ | 長期飼育は全国でも珍しい | [館内](https://miyajima-aqua.jp/floor/index.html) | 高 | **2026-12-01〜2027-03-31 は休館**（[営業案内](https://miyajima-aqua.jp/guide/)）。再開後に展示を確かめ直す |
| 下関市立しものせき水族館 海響館 | トラフグ | 下関の魚。フグの展示は約100種で世界一 | フンボルトペンギン | 国内最大級のペンギン村。生息地を再現 | [展示](https://www.kaikyokan.com/display.php)・[ペンギン](https://www.kaikyokan.com/cms/cp_sealife/penguinseibetu2026/) | 高 |  |
| 大分マリーンパレス水族館 うみたまご | セイウチ | 館の看板娘と紹介。ショーの主役 | バンドウイルカ | イルカショーの「ララ」 | [海獣](https://www.umitamago.jp/exhibition_guide/mammalian/)・[ショー](https://www.umitamago.jp/exhibition_guide/show/) | 高 |  |
| 長崎ペンギン水族館 | キングペンギン | 世界最長寿の「ぎん吉」 | フンボルトペンギン | 自然の海で泳ぐ「ふれあいペンギンビーチ」の主役 | [館内](https://penguin-aqua.jp/guidemap/)・[歴史](https://penguin-aqua.jp/history/)・[種名](https://www.mapple.net/article/8847/) | 高 |  |
| いおワールド かごしま水族館 | サツマハオリムシ | 鹿児島湾の火山ガスのわく海底にすむチューブワーム。公式サイトの題名でジンベエザメと並ぶ | ジンベエザメ | 黒潮大水槽の主役。放流調査も続ける | [公式](https://ioworld.jp/)・[調査](https://ioworld.jp/study/study-316)・[黒潮大水槽](https://ioworld.jp/place/area08) | 高 |  |
| 沖縄美ら海水族館 | ナンヨウマンタ | 同じ大水槽の主役 | ジンベエザメ | 「黒潮の海」大水槽の主役 | [黒潮への旅](https://churaumi.okinawa/area/the-kuroshio/) | 高 |  |

モデル待ちの2種目は無い（37館とも2種そろった）。
