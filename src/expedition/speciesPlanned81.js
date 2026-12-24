/**
 * 2026-12-24 に追加が決まった候補（docs/model/candidates.md）のうち、採取地にすむ59種（底の生き物30・魚29）。モデル待ち。
 * 項目は speciesPlanned70.js と同じ。at は分布する採取地、methods は実際に獲れる漁法（どこの何の漁法に載せるかは catchTable.js が決める）。
 * 生き物ガチャの種は speciesPlanned81Herp.js（両生類・爬虫類）と speciesPlanned81Land.js（哺乳類・鳥）。
 */
const q = (id, name, sci, form, len, rarity, appeal, body, belly, fin, methods, at, note, extra = {}) =>
  ({ id, name, sci, form, len, rarity, slots: 1, appeal, colors: { body, belly, fin }, methods: methods.split(' '), at: at.split(' '), note, ...extra });

export const PLANNED_81 = [
  // ---- 貝 ----
  q('kuroawabi', 'クロアワビ', 'Haliotis discus', 'shell', 0.17, 2, 5, 0x3e4a42, 0xd8cfc0, 0x2a2e2a, 'diving', 'iso oki kushimoto', '平たい殻の巻貝。殻に並ぶ穴から水を出し、広い足で岩に強く吸い付く。夜にアラメやカジメなどの海藻を食べる。'),
  q('sazae', 'サザエ', 'Turbo sazae', 'shell', 0.1, 1, 3, 0x5e5a44, 0xd8cdb4, 0x3e3c30, 'diving gill', 'iso oki toyama kushimoto', '石のように硬いふたをもつ巻貝。殻のとげは、波の荒い海で育つと長くなりやすいとされる。海藻を食べる。'),
  q('hoshidakara', 'ホシダカラ', 'Cypraea tigris', 'shell', 0.09, 2, 5, 0xe6dcc8, 0xf6f0e4, 0x3a2a22, 'diving', 'reef palau gbr hawaii', '黒い水玉のある大きなタカラガイ。外套膜で殻を包みこんで磨くので、表面はいつも陶器のようにつややか。'),
  q('umiusagi', 'ウミウサギ', 'Ovula ovum', 'shell', 0.08, 3, 8, 0xf8f6f0, 0xffffff, 0x1c1a1e, 'diving', 'reef palau gbr philippines', '真っ白な殻を、白い点を散らした黒い外套膜で包む巻貝。ソフトコーラルの上で暮らし、それを食べる。'),
  q('okinaebisu', 'オキナエビス', 'Mikadotrochus beyrichii', 'shell', 0.09, 4, 40, 0xd8906a, 0xf0dcc4, 0xb8603a, 'trawl pots', 'deep', '殻の口に長い切れ込みがある、「生きた化石」とよばれる巻貝。やや深い岩場にすみ、海綿などを食べる。'),
  q('suijigai', 'スイジガイ', 'Harpago chiragra', 'shell', 0.2, 2, 6, 0xd8c4a4, 0xf0c8a8, 0x8a5a3e, 'diving', 'reef palau gbr', '殻のふちから6本の太い突起がのび、漢字の「水」に見える巻貝。沖縄では火よけの魔よけとして家につるす。'),
  q('hotategai', 'ホタテガイ', 'Mizuhopecten yessoensis', 'shell', 0.16, 1, 4, 0xc8a890, 0xf2ece0, 0x6a4a4a, 'trawl diving', 'okhotsk sanriku', '外套膜のふちに小さな目がたくさん並ぶ二枚貝。ヒトデが近づくと、殻を開け閉めして水を噴き、泳いで逃げる。'),
  q('shoujougai', 'ショウジョウガイ', 'Spondylus regius', 'shell', 0.12, 3, 10, 0xd8583a, 0xf0d0b8, 0xe8a080, 'diving', 'kushimoto reef philippines', '長いとげを放射状にのばす二枚貝。片方の殻で岩に付き、一生をその場所で過ごす。'),
  q('himejako', 'ヒメジャコ', 'Tridacna crocea', 'shell', 0.12, 3, 10, 0xd0c4a8, 0x2a6ac8, 0x3ab8a0, 'diving', 'reef palau gbr', 'サンゴの岩に穴をあけてうまるシャコガイ。青や緑にかがやく外套膜に藻をすまわせ、藻が作る栄養をもらう。'),
  q('ukonhanegai', 'ウコンハネガイ', 'Ctenoides ales', 'shell', 0.07, 3, 12, 0xd8482a, 0xf0a080, 0xf4f0ff, 'diving', 'reef palau philippines sulawesi', '外套膜のふちが稲妻のように光って見える二枚貝。発光ではなく、細かな粒が光をはね返している。岩のすき間にすむ。'),
  // ---- ウニ・ヒトデ・ナマコ ----
  q('paipuuni', 'パイプウニ', 'Heterocentrotus mamillatus', 'urchin', 0.25, 2, 7, 0x8a2e26, 0xc85a40, 0xe0a890, 'diving', 'reef hawaii palau', '鉛筆のように太いとげをもつウニ。昼はサンゴのすき間にとげを突っ張ってはさまり、夜に出てきて藻を食べる。'),
  q('rappauni', 'ラッパウニ', 'Toxopneustes pileolus', 'urchin', 0.13, 3, 8, 0xe0c8c4, 0xf4ece4, 0xb87a8a, 'diving', 'iso kushimoto reef', '花びらのような毒のある器官で体がおおわれたウニ。触ると危険。小石や貝がらを体にのせていることが多い。'),
  q('takonomakura', 'タコノマクラ', 'Clypeaster japonicus', 'urchin', 0.11, 2, 4, 0xb89a4a, 0xd8c890, 0x8a6e34, 'diving trawl', 'iso kushimoto', '厚く平たい殻のウニ。背に花びらのような模様がある。砂の上をゆっくり動き、海藻や貝がらをかぶる。'),
  q('sukashikashipan', 'スカシカシパン', 'Astriclypeus mannii', 'urchin', 0.13, 2, 4, 0x8a6a52, 0xc0a488, 0x6a4e3c, 'diving trawl', 'iso kushimoto', 'お菓子のように平たい円盤形のウニ。殻に細長い穴が5つあく。短いとげを動かして砂の中に浅くもぐる。'),
  q('kobuhitode', 'コブヒトデ', 'Protoreaster nodosus', 'starfish', 0.25, 2, 5, 0xe0c4a0, 0xf0e0c8, 0x2e2220, 'diving', 'reef palau philippines sulawesi', '背中に黒っぽい円すい形のこぶが並ぶ大きなヒトデ。浅い砂地や海草の生えた所で、小さな生き物や有機物を食べる。'),
  q('itomakihitode', 'イトマキヒトデ', 'Patiria pectinifera', 'starfish', 0.12, 1, 2, 0x2a4a7a, 0xd88a4a, 0xc8442e, 'diving', 'iso sanriku oki toyama seto', '青緑の地に赤いまだら模様のヒトデ。腕が短く、糸巻きのような形をしている。日本の磯でよく見られる。'),
  q('nichirinhitode', 'ニチリンヒトデ', 'Solaster paxillatus', 'starfish', 0.35, 3, 9, 0xc8603a, 0xe8b07a, 0xa04a2e, 'diving trawl gill', 'sanriku okhotsk toyama', '太陽の光のように8〜10本ほどの腕を広げる、冷たい海の大きなヒトデ。ほかのヒトデも食べる。'),
  q('tezurumozuru', 'オキノテヅルモヅル', 'Gorgonocephalus eucnemis', 'brittlestar', 0.6, 4, 35, 0xd8a888, 0xf0d8c4, 0xb87e60, 'trawl gill', 'okhotsk toyama', '5本の腕が細かく枝分かれしたクモヒトデの仲間。腕をかごのように広げ、流れてくるオキアミなどをからめとる。'),
  q('nihonkumohitode', 'ニホンクモヒトデ', 'Ophioplocus japonicus', 'brittlestar', 0.17, 1, 2, 0x7a7060, 0xb8ac98, 0x5a5044, 'diving', 'iso oki seto', '丸く平たい体から、5本の細い腕をのばすヒトデの親せき。昼は石の下にかくれ、腕をくねらせて素早くはう。'),
  q('baikanamako', 'バイカナマコ', 'Thelenota ananas', 'seacucumber', 0.55, 2, 7, 0xb8542e, 0xd88a5a, 0x7a3420, 'diving', 'reef palau gbr', '背中に、花びらやパイナップルを思わせる大きな突起が並ぶナマコ。砂を口に入れ、中の栄養をとる。'),
  q('yumenamako', 'ユメナマコ', 'Enypniastes eximia', 'seacucumber', 0.2, 4, 40, 0xb83a4a, 0xd86a70, 0x8a2436, 'trawl', 'deep monterey', '赤く透きとおった体で、深海を泳ぐナマコ。体の前の膜をあおいで舞い上がり、底におりて泥を食べる。'),
  // ---- ウミユリ・ウミシダ ----
  q('torinoashi', 'トリノアシ', 'Metacrinus rotundus', 'crinoid', 0.45, 4, 45, 0xc8a87a, 0xe4d0a8, 0x9a7a54, 'trawl', 'deep', '植物のような姿をした、ヒトデやウニの仲間。長い茎の先で羽のような腕を広げ、流れてくる小さな餌を集める。', { zone: 'cold' }),
  q('moulinrouge', 'ムーランルージュ', 'Proisocrinus ruberrimus', 'crinoid', 0.8, 4, 50, 0xc81e2a, 0xe85a50, 0x941420, 'trawl', 'yaeyama', '深海にすむ真っ赤なウミユリ。この名は通称で、赤い風車という意味。太い茎で立ち、たくさんの腕を広げる。', { zone: 'cold' }),
  q('nipponumishida', 'ニッポンウミシダ', 'Anneissia japonica', 'crinoid', 0.25, 2, 6, 0x7a4a2e, 0xc89a5a, 0x4e3020, 'diving', 'iso oki kushimoto', '羽のような腕を40本ほど広げ、水中の小さな餌を集めるウミシダ。相模湾では、10月ごろに一斉に卵を産むことで知られる。'),
  q('ooumishida', 'オオウミシダ', 'Tropiometra afra', 'crinoid', 0.4, 2, 7, 0x2e2622, 0xd8b03a, 0x1e1816, 'diving', 'iso kushimoto hachijo', '太く長い10本の腕をもつ大型のウミシダ。岩の上に立ち、腕を広げて流れてくる餌を待つ。'),
  q('hanaumishida', 'ハナウミシダ', 'Comaster nobilis', 'crinoid', 0.3, 3, 10, 0xe8b82a, 0xf4e08a, 0x3a5a34, 'diving', 'reef palau gbr philippines', '黄色や緑の腕をたくさん広げ、花が咲いたように見えるサンゴ礁のウミシダ。腕の間に小さなエビやカニがすむ。'),
  q('ryuukyuuumishida', 'リュウキュウウミシダ', 'Anneissia bennetti', 'crinoid', 0.28, 2, 7, 0x4a5a3a, 0xc8b85a, 0x2e3a26, 'diving', 'reef palau philippines sulawesi', 'たくさんの腕を茂みのように広げるウミシダ。サンゴや岩の高い所に、巻枝という短い足でしっかりつかまる。'),
  // ---- そのほかの底の生き物 ----
  q('somenyadokari', 'ソメンヤドカリ', 'Dardanus pedunculatus', 'crab', 0.1, 2, 6, 0xc87a5a, 0xf0d8c4, 0x5a8a5a, 'pots diving', 'iso kushimoto reef', '貝がらにイソギンチャクをつけて歩くヤドカリ。敵のタコを遠ざけるのに役立つ。引っ越すときは、イソギンチャクも移しかえる。'),
  q('umisaboten', 'ウミサボテン', 'Cavernularia obesa', 'seapen', 0.25, 2, 6, 0xe0b88a, 0xf4e4c8, 0xc89a6a, 'diving trawl', 'iso seto kushimoto', '小さなポリプが集まってできた、サボテンのような姿の刺胞動物。昼は砂の中で縮み、夜にふくらむ。触れると青緑色に光る。'),
  q('keyarimushi', 'ケヤリムシ', 'Sabellastarte japonica', 'tubeworm', 0.12, 1, 4, 0x8a5a44, 0xf0e4d4, 0xb8806a, 'diving', 'iso kushimoto seto', '管の中にすむゴカイの仲間。花のように開くえらで呼吸し、餌も集める。影がさすと一瞬で引っこむ。'),

  // ---- サメ・エイ ----
  q('greensawfish', 'グリーンソーフィッシュ', 'Pristis zijsron', 'shark', 5, 4, 70, 0x8a8a5e, 0xe8e6d8, 0x7a7a54, 'gill longline', 'gbr', '歯のような突起が並ぶ、のこぎり形の長い吻をもつエイ。吻を振って魚を打ち、底の獲物を探る。絶滅が心配されている。'),
  q('bonnethead', 'ウチワシュモクザメ', 'Sphyrna tiburo', 'shark', 1, 3, 16, 0x8a9094, 0xeceae4, 0x747a7e, 'gill longline', 'caribbean', '頭がシャベルのように丸い、小さなシュモクザメ。カニやエビをよく食べ、海草も消化できることが知られている。'),
  q('swellshark', 'スウェルシャーク', 'Cephaloscyllium ventriosum', 'shark', 0.9, 2, 7, 0x8a6e4a, 0xd8c8a4, 0x5a4430, 'pots gill', 'monterey', '敵におそわれると水をのんで体をふくらませ、岩のすき間にはまりこむサメ。青い光を受けると緑色の蛍光を出す。'),
  q('pajamashark', 'パジャマシャーク', 'Poroderma africanum', 'shark', 0.95, 3, 14, 0xc8c4b8, 0xf0ece0, 0x2a2826, 'pots longline', 'southafrica', '頭から尾まで黒い縦じまが走る、南アフリカのサメ。昼は岩穴で休み、夜にタコやイカなどを探す。'),
  q('arafuraoose', 'アラフラオオセ', 'Eucrossorhinus dasypogon', 'shark', 1.2, 4, 45, 0x9a8a6a, 0xd8ccb0, 0x5a4c38, 'diving pots', 'gbr', '口のまわりに、枝分かれしたひげ状の皮ふが並ぶ平たいサメ。サンゴにまぎれて動かず、近づいた魚を丸のみにする。'),
  q('cownoseray', 'カウノーズレイ', 'Rhinoptera bonasus', 'ray', 0.9, 2, 9, 0x7a6248, 0xeee8dc, 0x64503a, 'setnet gill', 'caribbean', '頭の先がくぼみ、牛の鼻のように見えるエイ。大きな群れで泳ぎ、かたい歯で貝をかみくだく。'),
  q('batray', 'カリフォルニアトビエイ', 'Myliobatis californica', 'ray', 1.2, 2, 9, 0x4a4238, 0xe8e2d6, 0x3a342c, 'gill longline', 'monterey', 'ケルプの森や砂地を、はばたくように泳ぐエイ。ひれと鼻先で砂を掘り、貝やカニを探して食べる。'),
  q('tongarisakata', 'トンガリサカタザメ', 'Rhynchobatus australiae', 'shark', 2.3, 3, 26, 0x9a9484, 0xece8dc, 0x868070, 'gill longline trawl', 'gbr philippines', '前半分はエイ、後ろ半分はサメのように見えるエイの仲間。砂底で貝やカニを食べる。絶滅が心配されている。'),
  q('motoro', 'ポタモトリゴン・モトロ', 'Potamotrygon motoro', 'ray', 0.55, 3, 14, 0x7a5c3a, 0xeee4d0, 0xe89a3a, 'diving longline', 'amazon', '黒くふちどられた橙色の目玉模様が並ぶ、南アメリカの淡水エイ。昼は川底の砂にもぐる。尾に毒のとげをもつ。'),
  // ---- 東太平洋・北大西洋・南半球の魚 ----
  q('giantseabass', 'ジャイアントシーバス', 'Stereolepis gigas', 'grouper', 1.9, 4, 55, 0x3a3c3e, 0x9a9c98, 0x2a2c2e, 'longline pole', 'monterey', 'カリフォルニアのケルプの森にすむ巨大魚。50年以上生きる。とりすぎで減り、いまは守られている。'),
  q('lingcod', 'リングコッド', 'Ophiodon elongatus', 'grouper', 1.1, 2, 9, 0x6a6a4a, 0xb8b494, 0x54543a, 'pole longline', 'monterey', '大きな口と鋭い歯をもつアイナメの仲間。身が青緑色の個体もいる。冬はオスが岩場で卵を守る。'),
  q('lumpsucker', 'ランプサッカー', 'Cyclopterus lumpus', 'lump', 0.4, 3, 12, 0x5a7a7a, 0xb8c4b0, 0x4a6668, 'gill trawl', 'maine', 'こぶの列がある丸い体の魚。腹の吸盤で岩にはりつく。オスは春に赤くなり、メスが去ったあとの卵を守る。'),
  q('bigbelly', 'ビッグベリーシーホース', 'Hippocampus abdominalis', 'seahorse', 0.25, 3, 14, 0xd8b04a, 0xf0dca0, 0x8a6a2a, 'diving beachseine', 'eastaus', 'おなかが大きくふくらんだ、世界最大級のタツノオトシゴ。オスは腹の袋をふくらませてメスに見せ、中で子を育てる。'),
  q('redroman', 'レッドローマン', 'Chrysoblephus laticeps', 'perch', 0.4, 2, 7, 0xd85a34, 0xf4d8c4, 0xc84a2a, 'pole pots', 'southafrica', '赤い体に白い帯が入る、南アフリカだけにすむタイの仲間。メスとして育ち、大きくなるとオスに変わる。'),
  // ---- 西大西洋の魚 ----
  q('greenmoray', 'グリーンモレイ', 'Gymnothorax funebris', 'eel', 1.8, 3, 16, 0x6a8a3a, 0x8aa04e, 0x56722e, 'pots diving', 'caribbean', '全身が緑色に見える大型のウツボ。皮ふは青っぽく、体をおおう黄色い粘液と重なって緑色になる。'),
  q('porkfish', 'ポークフィッシュ', 'Anisotremus virginicus', 'perch', 0.3, 2, 5, 0xe8c83a, 0xc8d8e0, 0xf0d040, 'pots oikomi', 'caribbean', '黄と青の細い縦じまに、顔の2本の黒い帯が目立つイサキの仲間。若い魚はほかの魚の寄生虫を食べる。'),
  q('bluehead', 'ブルーヘッドラス', 'Thalassoma bifasciatum', 'perch', 0.15, 2, 4, 0x3a9a5a, 0x5ac07a, 0x2a4ac8, 'pots diving', 'caribbean', '大きなオスだけが青い頭になるベラ。群れからオスがいなくなると、大きなメスが数日のうちにオスへ変わり始める。'),
  q('lookdown', 'ルックダウン', 'Selene vomer', 'disc', 0.3, 2, 6, 0xc8d0d8, 0xe8eef2, 0xb0b8c0, 'setnet pole', 'caribbean', '紙のように薄い銀色の体と、高く切り立ったひたいをもつアジの仲間。正面から見ると、ほとんど線にしか見えない。', { school: true }),
  q('spadefish', 'アトランティックスペードフィッシュ', 'Chaetodipterus faber', 'bat', 0.45, 2, 6, 0xc0c8cc, 0xe4e8ea, 0x3a4048, 'pole oikomi', 'caribbean', '銀色の丸い体に黒い帯が入る、大西洋のツバメウオの仲間。大きな群れで泳ぎ、クラゲなどを食べる。'),
  q('nassau', 'ナッソーグルーパー', 'Epinephelus striatus', 'grouper', 0.7, 3, 12, 0xb08a64, 0xe4d4bc, 0x7a5a40, 'pots pole', 'caribbean', '体の5本の帯と、尾の付け根の黒い斑が目印のハタ。冬の満月のころ、決まった場所に集まって卵を産む。絶滅が心配されている。'),
  q('itajara', 'イタヤラ', 'Epinephelus itajara', 'grouper', 2, 4, 55, 0x8a7a54, 0xc8bc98, 0x6e6042, 'longline pole', 'caribbean', '体重300kgを超える、大西洋で最大のハタ。若い魚はマングローブで育つ。浮き袋を震わせて低い音を出す。'),
  // ---- 西太平洋の魚 ----
  q('barramundi', 'バラマンディ', 'Lates calcarifer', 'perch', 1.1, 2, 10, 0x8a9488, 0xe4e6de, 0x5e665c, 'gill setnet', 'gbr', '川と海を行き来する大きな魚。オスとして育ち、数年たつとメスに変わる。暗い所で目が光って見える。'),
  q('amanogawa', 'アマノガワテンジクダイ', 'Pterapogon kauderni', 'perch', 0.07, 3, 10, 0xd8dce0, 0xf0f2f4, 0x16161a, 'diving', 'sulawesi', '黒い帯と長くのびたひれに白い点が光る魚。インドネシアのバンガイ諸島などにすむ。オスが口の中で卵と子を守る。'),
  q('manjuuishimochi', 'マンジュウイシモチ', 'Sphaeramia nematoptera', 'perch', 0.07, 2, 5, 0xd8d0a0, 0xe8e4c8, 0xb84a3a, 'diving', 'palau philippines sulawesi', '頭は黄色、まん中は黒い帯、後ろは赤い水玉と、体の模様が3つに分かれるテンジクダイの仲間。目は赤い。'),
  q('shichisenbera', 'シチセンベラ', 'Choerodon fasciatus', 'perch', 0.25, 3, 10, 0xe87a3a, 0xb8c8d8, 0x3a6ac8, 'diving pots', 'reef gbr yaeyama', '橙色と青白い帯が並ぶ美しいベラ。青い牙のような歯で石をどかし、下にいるカニや貝を食べる。'),
  q('hikarikinmedai', 'ヒカリキンメダイ', 'Anomalops katoptron', 'perch', 0.18, 4, 40, 0x2a2628, 0x3e383a, 0xa8f0e8, 'diving', 'palau philippines sulawesi', '目の下の発光器を裏返して、光を点滅させる魚。光は中にすむ細菌が出す。月のない夜に群れで浅場へ上がる。'),
  // ---- 淡水魚 ----
  q('lakesturgeon', 'レイクスタージョン', 'Acipenser fulvescens', 'cod', 1.5, 3, 26, 0x6a6452, 0xd8d0bc, 0x565040, 'gill longline', 'mississippi', '北アメリカの湖と川にすむチョウザメ。口のひげで底の餌を探し、吸いこんで食べる。メスは100年以上生きることがある。'),
  q('colossoma', 'コロソマ', 'Colossoma macropomum', 'disc', 0.75, 2, 9, 0x4a4a3a, 0xa89a6a, 0x2e2e26, 'gill pole', 'amazon', '「タンバキ」ともよばれる大型のカラシンの仲間。水につかった森で、落ちてきた木の実や種を丈夫な歯でかみくだく。'),
  q('blindcave', 'ブラインドケーブ・カラシン', 'Astyanax mexicanus', 'perch', 0.08, 2, 8, 0xf0c8bc, 0xf8e4dc, 0xe8b0a4, 'diving', 'mexcave', 'メキシコの洞窟にすむ、目がなく色のうすい魚。体の側線で水の動きを感じ、暗闇でもぶつからずに泳ぐ。', { school: true }),
];
