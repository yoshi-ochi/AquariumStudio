/**
 * 自動生成：npm run catch:plan（tools/catch-plan.mjs。手で直してもよい。次に作り直すときも、いまの割り当てをできるだけ残す）
 * 採取地 → 漁法 → 捕れる種。上限は catchLimit.js（漁法5つ・1漁法10種。ウミウシはウミウシモードで別に数える）。モデル待ちの種も席を取ってある。
 */
export const CATCH = {
  // 相模湾
  iso: {
    setnet: 'akakurage datsu matsukasauo murasakidako kagokaki takanoha masaba suzuki houbou gonzui',
    gill: 'ebisuzame iseebi nekozame makogarei sayori mimiika kurodai nizadai nenbutsu oniokoze',
    pots: 'utsubo honegai uchiwaebi kinchakudai hakofugu kasago semiebi torautsubo manamako ishidai',
    takotsubo: 'madako iidako',
    diving: 'kurohoshiishimochi hanagasakurage datehaze benikurage nabeka kabutogani nijiginpo amakusakurage hanahaze nishikiteppouebi kadorina mitsuirameri otomeumiushi daiotatejima shiroibara kanzashi yaguruma surugaryugu tatehidaibo honkuroshitanashi',
  },
  // 三陸沖
  sanriku: {
    trawl: 'ankou magarei madara surume nametagarei yumekasago nichirinhitode makogarei kichiji suketou',
    gill: 'ainame mola katsuo umazura hoshigarei kujime kemushikajika kitsunemebaru kuromebaru masaba',
    boatseine: 'maiwashi katakuchi',
    bouke: 'sanma',
    pots: 'zuwai fusaginpo mizudako dainanginpo dangouo manamako kusauo hotategai itomakihitode umazura',
    diving: 'hanasakiumiushi shirohokuyo ezokasuri hanayagi oomino suginoha emuramino umifukuro nekojita kozakuramino',
  },
  // 慶良間諸島
  reef: {
    setnet: 'akahata takasago takokurage harisenbon chouchouuo soushihagi umeiromodoki tenguhagi yosujifuedai ginkakurage',
    gill: 'inuzame onikamasu hanamino kasumiaji torafuzame ojisan onidarumaokoze kobanzame madaraei isomaguro',
    oikomi: 'shimayakko hifukiaigo deba misuji kiirohagi togecho fuuraicho hatatate tsunodashi sorasuzume',
    pots: 'okayadokari goemonkoshioriebi keramahanadai yashigani kingyohana gosikiebi horagai monhanashako oyabiccha yosujiryukyu',
    diving: 'chinanago nishikianago yashahaze habukurage otohime seguroumihebi kakure rurisuzume murasame akebono kanokouroko kisujikanten rujumino usagimo kusairomo madarakocho bobusan hanabimo hanadensha tsunozaya',
  },
  // オホーツク海
  okhotsk: {
    setnet: 'karafutomasu benizake hokke ginzake masunosuke kemushikajika nishin kitayuureikurage matsukawa komai',
    gill: 'ookamiuo nishin hakkaku komai matsukawa suketou tezurumozuru magarei taraba benizake',
    longline: 'ohyou kaluga kichiji nezumizame magarei',
    pots: 'taraba kegani fuusen clione hotategai nichirinhitode',
    diving: 'clione fuusen kitayuureikurage urikurage hotategai nichirinhitode oshoromino akebonoumiushi zakurosuginoha sakuramino kuroheriamefurashi kotohime hagoromo fujitaumiushi shirohokuyo kadorina',
  },
  // 小笠原諸島
  ocean: {
    setnet: 'seanettle bluejelly tobiuo megamouth aoigai maaji manta jinbei aoumigame buri',
    pole: 'kanpachi shiira binnaga kihada gomasaba ojisan maaji kuromaguro isomaguro hirenagakanpachi',
    longline: 'akamanbou tsumajiro yogore hohojirozame darumazame bashou yoshikirizame kuromaguro makajiki mebachi',
    troll: 'isomaguro burimodoki tsumuburi hirenagakanpachi kurokajiki hirasouda suma sugi buri bashou',
    diving: 'hikariboya osagame mizukurage kobanzame katsuonoeboshi ginkakurage himeumigame seguroumihebi pelagia tsumajiro kongasuri aomino cinderella mikado koibo hanabimo',
  },
  // グレートバリアリーフ
  gbr: {
    gill: 'greensawfish barramundi tongarisakata tsumaguro shinonome oguromejirozame torafuzame',
    oikomi: 'hagi2 rokusenyakko hashinagachou gomamongara sazanamiyakko somewakeyakko ruriyakko nettaisuzume otomebera kanmuribudai',
    longline: 'shinonome oguromejirozame tsumaguro sujiara torafuzame tamakai greensawfish tongarisakata',
    pots: 'onihitode moyoufugu shimakinchakufugu sarasahata arafuraoose nishikiebi umiusagi suijigai hoshidakara sazanamihagi',
    diving: 'mimicoctopus adeyakko perculaclown tamakai isoginchakuebi mejirodako anboina hanabirakumanomi hanahige tsubame accordion colemani shiraito elisabeth otohimeumiushi hyomon shiranamiiro fujiiro akateniro merenge',
  },
  // 駿河湾の深海
  deep: {
    trawl: 'mitsumatayariuo mendako houraieso nagazueeso tenganmuneeso ookuchihoshieso onikinme yoroiitachiuo gisu torinoashi',
    setnet: 'ryugu tachiuo izukasago megamouth',
    gill: 'takaashi nokogiri akoudai megamouth yumekasago ryugu tachiuo mitsukurizame kinmedai yoroizame',
    longline: 'mizuuo mitsukurizame yoroizame aburabouzu ginzame kinmedai kagurazame ibarahige tenguginzame nanyoukinme',
    pots: 'sakuraebi chochin akagutsu midorifusaankou akazaebi oenkouga nutaunagi okinaebisu pelicanankou senjunamako',
  },
  // ガラパゴス諸島
  galapagos: {
    setnet: 'madaraotobi hammer',
    gill: 'galashark gingame madaraotobi itachizame hammer',
    longline: 'galashark itachizame hammer madaraotobi',
    pots: 'batfish kingangel',
    diving: 'galapenguin kingangel gingame marineiguana',
  },
  // 隠岐諸島
  oki: {
    setnet: 'kurosoi echizenkurage kobudai kyusen sawara mejina hirame kue madai kijihata',
    pole: 'shiromebaru akamebaru kidai isaki chidai hiramasa kasago kurodai madai kijihata',
    squid: 'kensakiika aoriika surume',
    pots: 'ira ishidai umazura uchiwaebi aoigai kawahagi kasago kijihata kue kobudai',
    diving: 'ishigakidai kawahagi nipponumishida kuroawabi suzumedai minokasago hirasuzuki sazae nihonkumohitode itomakihitode hiroumiushi hikariumiushi edaumiushi matsukasa yamatomeribe kiiroumikocho akaonimino jiboga fujieramino chigomino',
  },
  // 富山湾
  toyama: {
    trawl: 'shiroebi norogenge nodoguro zarabikunin kusauo ankou madara tezurumozuru surume nichirinhitode',
    setnet: 'echizenkurage aoigai hirame buri surume kabutokurage',
    gill: 'hirame buri surume aoigai ankou madara tezurumozuru sazae nichirinhitode',
    pots: 'benizuwai mizudako zuwai sazae norogenge ankou shiroebi aoigai zarabikunin kusauo',
    diving: 'kabutokurage itomakihitode nichirinhitode sazae amefurashi akaeramino goshikimino yubiwamino koyanagi midoriamamo kuromidorigai shiroumiushi myojintsubame aoumiushi',
  },
  // 男鹿半島
  oga: {
    trawl: 'madara hokke magarei surume',
    kakemawashi: 'zuwai madara',
    setnet: 'yariika surume buri kitsunemebaru kurosoi hokke',
    gill: 'madara hokke kurosoi magarei fusaginpo ainame surume buri kitsunemebaru yariika',
    pots: 'zuwai mizudako fusaginpo ainame',
    diving: 'yamatoumiushi emuramino aoumiushi ezokasuri kozakuramino suginoha',
  },
  // パラオ
  palau: {
    trawl: 'kairoudouketsu irokaeruankou kumadorikaeruankou aohitode manjuuhitode paipuuni kobuhitode baikanamako',
    gill: 'rouninaji onihiraaji gingame harisenbon ojisan onidarumaokoze umeiromodoki tenguhagi kasumiaji yosujifuedai',
    longline: 'nemuribuka tsumaguro sujiara tsumajiro oguromejirozame shinonome torafuzame madaraei yakkoei',
    pots: 'heraldkogane tatejimayakko mizorechou misujichou onihatatate nanyoutsubame akakukuri kokutenfugu oumugai hanagoi',
    diving: 'hamakumanomi sejirokumanomi touakakumanomi flameangel hekoayu kubiakahaze hatatatehaze akebonohaze nishikiteguri pygmyseahorse annaumiushi tengumo minamiaomo internet shimofurikamesan seguroryugu konshibori shirotasuki tosakaryugu senhime',
  },
  // ハワイ諸島
  hawaii: {
    setnet: 'yosujifuedai ginkakurage aoumigame tenguhagi harisenbon',
    gill: 'itachizame aoumigame harisenbon ojisan darumazame kasumiaji yosujifuedai tenguhagi',
    oikomi: 'akahimeji gomachou hanagurochou kiirohagi togecho fuuraicho tsunodashi hatatate fueyakko flameangel',
    pots: 'aonomehata paipuuni hatatate flameangel tenguhagi hoshidakara kiirohagi tasukimongara fueyakko tsuyubera',
    diving: 'fueyakko furisodeebi tasukimongara miyakotenguhagi seguro chouhan sazanamifugu futairohanagoi kugibera tsuyubera erafuriiro marmalade homurayubi karasukisewata kyarameru shirousagi midoriryugu iromino chigirefushiera chidorimidorigai',
  },
  // モルディブ
  maldives: {
    trawl: 'scalyfoot',
    oikomi: 'rokusensuzume tsunodashi hatatate gomamongara tatejimakinchaku mongara nanyouhagi nisefuurai irobudai kanmuribudai',
    longline: 'jinbei nemuribuka oguromejirozame tsumaguro madaraei',
    pots: 'irobudai kingyohana hanahige akamongara yukatahata barahata hatatate zebrautsubo dokuutsubo nijihagi',
    diving: 'kumanomi zebrautsubo dokuutsubo kanmuribudai nanyouhagi mongara nijihagi nisefuurai madaraei mitsuboshikuro sanguineus shojoumiushi senten mozaiku sorairoibo keramamino fujinami buchiumiushi akafuchiryugu migakibudou',
  },
  // 紅海
  redsea: {
    setnet: 'aoumigame harisenbon hammer manta jinbei',
    gill: 'hammer manta hanamino jinbei tsumaguro aoumigame harisenbon onidarumaokoze',
    oikomi: 'misuji deba tsunodashi gomamongara hirenagahagi murehatatate kanmuribera mitsuboshikuro tatejimakinchaku akamongara',
    pots: 'kingyohana mitsuboshikuro misuji deba hirenagahagi akamongara yukatahata barahata kanmuribera gomamongara',
    diving: 'herayagara hirenagahagi murehatatate onidarumaokoze tatejimakinchaku akamongara yukatahata barahata kanmuribera minamihakofugu quadricolor hoshizora fusenumiushi toumonkocho misugai madarairo nishikiumiushi tsurugachigomino yubinouhanagasa kiiroumiushi',
  },
  // 地中海
  mediterranean: {
    setnet: 'gilthead seabass officinalis ubazame mola mizukurage obikurage pelagia',
    gill: 'mola atlbluefin gilthead seabass officinalis angelshark ubazame',
    longline: 'angelshark mekajiki atlbluefin dusky ubazame',
    pots: 'palinurus muraena vulgaris madako dusky',
    diving: 'obikurage dusky pelagia mizukurage muraena atromaculata felimarepicta peregrina affinis mizutamaumiushi mukademeribe nekojita hagoromo',
  },
  // モントレー湾
  monterey: {
    trawl: 'mizuhikiika shigiunagi pelicanankou senjunamako vampire fukurounagi yumenamako mitsumatayariuo',
    setnet: 'seanettle kuromaguro mola ginzake masunosuke mizukurage purplestriped',
    longline: 'leopardshark whitesturgeon batray giantseabass lingcod swellshark kuromaguro',
    squid: 'humboldtsquid mizuhikiika',
    diving: 'wolfeel garibaldi purplestriped cabezon kelpbass sheephead mizukurage nobilis janboamefurashi catalinae spanishshawl opalescens lionmeribe hanayagi akebonoumiushi oomino shirohokuyo',
  },
  // カリブ海
  caribbean: {
    setnet: 'cownoseray lookdown taimai shiira hammer jinbei aoumigame harisenbon madaraotobi',
    oikomi: 'queenangel spadefish frenchangel rockbeauty foureye queentrigger bluetang frenchgrunt shiira porkfish',
    longline: 'komorizame oomejirozame lemonshark reefshark bonnethead itajara hirashumoku madaraotobi itachizame bashou',
    pots: 'daiougusoku spinylobster greenmoray porkfish bluehead nassau hanaokoze vulgaris limulus shiira',
    diving: 'frenchangel rockbeauty foureye queentrigger bluetang southernray frenchgrunt royalgramma spotteddrum hogfish lettuce nishikitsubame iromino',
  },
  // アマゾン川
  amazon: {
    setnet: 'arapaima arowana piranha polkadot denkiunagi oscar angelfish redtail discus neontetra',
    gill: 'arowana piranha denkiunagi arapaima colossoma corydoras royalpleco redtail angelfish polkadot',
    longline: 'redtail piraiba motoro corydoras royalpleco',
    pots: 'redtail corydoras royalpleco',
    diving: 'polkadot angelfish oscar matamata discus neontetra cardinaltetra hatchet rummynose motoro',
  },
  // 四万十川
  shimanto: {
    setnet: 'bora ayu amago oikawa kawamutsu oosanshouuo akame yamame mahaze nihonunagi',
    gill: 'kawamutsu oikawa mahaze medaka koi namazu ayu akame amago oosanshouuo',
    longline: 'namazu kajika kawayoshinobori',
    pots: 'ishigame mokuzugani suppon nihonunagi dojou kajika kawayoshinobori namazu',
    diving: 'amago akame oosanshouuo ayu yamame oyanirami kajika kawayoshinobori',
  },
  // 琵琶湖
  biwa: {
    setnet: 'oikawa ugui medaka kawayoshinobori miyakotanago tairikubaratanago kamuruchi wakasagi ayu honmoroko',
    gill: 'tairikubaratanago kamuruchi wakasagi honmoroko biwamasu nigorobuna koi namazu ayu oikawa',
    longline: 'gigi namazu kawayoshinobori',
    pots: 'tenagaebi gigi ishigame dojou suppon kamuruchi namazu kawayoshinobori',
    diving: 'miyakotanago ayu kawayoshinobori',
  },
  // 釧路湿原
  kushiro: {
    setnet: 'benizake iwana yamame wakasagi shishamo oshorokoma ugui',
    gill: 'shishamo ugui benizake wakasagi yamame iwana oshorokoma',
    diving: 'iwana oshorokoma yamame',
  },
  // オーストラリア東岸
  eastaus: {
    gill: 'lungfish hohojirozame portjackson',
    boatseine: 'weedysea leafysea bigbelly',
    beachseine: 'weedysea leafysea bigbelly',
    longline: 'hohojirozame portjackson',
    diving: 'weedysea leafysea portjackson bigbelly bluegroper bennetti splendidus benishibori tamamiru zougeiro aomino bobusan misugai',
  },
  // 南極海
  antarctic: {
    trawl: 'krill icefish',
    longline: 'daiouhouzukiika toothfish',
    squid: 'daiouhouzukiika',
    diving: 'emperorpenguin adelie',
  },
  // メコン川
  mekong: {
    setnet: 'snakehead asianarowana archerfish pakaho datnioid betta harlequin',
    gill: 'snakehead asianarowana pakaho datnioid archerfish betta harlequin',
    diving: 'archerfish betta harlequin',
  },
  // ギニア湾
  guinea: {
    trawl: 'bouengyo',
    setnet: 'manta shiira',
    gill: 'shiira manta',
    longline: 'bashou manta',
    troll: 'bashou shiira',
  },
  // ミシシッピ川
  mississippi: {
    setnet: 'alligatorgar bluegill largemouth tarpon paddlefish lakesturgeon limulus channelcat',
    gill: 'alligatorgar bluegill largemouth paddlefish tarpon lakesturgeon limulus channelcat',
    longline: 'channelcat lakesturgeon',
    pots: 'kamitsukigame americazarigani snapping channelcat',
    diving: 'limulus',
  },
  // 紀伊半島・串本
  kushimoto: {
    trawl: 'kouika honegai houbou oniokoze uchiwaebi gangaze manamako umisaboten kidai himeji',
    setnet: 'hedai shimaaji urumeiwashi akakamasu umisuzume usubahagi genrokudai mahata koshoudai akaei',
    gill: 'nekozame nizadai takanoha sawara suzuki nenbutsu mejina kurodai hirame kagokaki',
    pots: 'ishigani somenyadokari madako utsubo iseebi kijihata kasago ishidai kawahagi semiebi',
    diving: 'ooumishida keyarimushi shoujougai kitamakura takonomakura sukashikashipan nishikibera rappauni hakofugu tatsu komidoriryugu sagamiryugu neakamino sesujimino hanamidorigai komonumiushi gomafubirodo miyakoumiushi gerberamino sakishimamino',
  },
  // 瀬戸内海
  seto: {
    trawl: 'shako kurumaebi himeji houbou oniokoze kabutogani makogarei manamako nihonkumohitode itomakihitode',
    setnet: 'kouika akaei umitanago haokoze kusafugu higanfugu shousaifugu mejina akakurage sayori',
    gill: 'konoshiro gazami ainame hirame suzuki kurodai umazura sawara mimiika bora',
    pole: 'madai nenbutsu kijihata kasago kobudai kyusen akamebaru kuromebaru shiromebaru chidai',
    diving: 'tatsu isoginpo ginpo umisaboten amimehagi hoshisasanoha mizukurage kawahagi gonzui nijiginpo',
  },
  // 八丈島
  hachijo: {
    setnet: 'yarimanbou ushimanbou kuromejina budai2 hamafuefuki aigo ikegatsuo korodai maaji tobiuo',
    gill: 'meshirozame shiira manta kinmedai mejina nizadai buri mola hammer aoumigame',
    pole: 'katsuo kuromaguro kanpachi isomaguro ishigakidai hiramasa hirenagakanpachi kihada binnaga gomasaba',
    pots: 'asahigani zourieb iseebi semiebi ishidai kinchakudai sorasuzume torautsubo oyabiccha murehatatate',
    diving: 'hanaika gangaze honsomewake hyoumondako shirakodai kongoufugu aoyagara ibaratatsu kaeruankou yamabukibera hiramirumidorigai udefuritsunozaya enbinoaruda serisuiro ryumoniro shirahime miyamaumiushi kumogata futaironishiki shirayuki',
  },
  // 八重山諸島
  yaeyama: {
    trawl: 'moulinrouge irokaeruankou kumadorikaeruankou aohitode onihitode manjuuhitode gangaze kaeruankou hanaokoze rappauni',
    gill: 'hanamino harisenbon ojisan chouchouuo takasago inuzame onikamasu kobanzame soushihagi umeiromodoki',
    oikomi: 'budai amamisuzume nanyouhagi tsunodashi hatatate akebono shimayakko togecho fuuraicho mongara',
    pots: 'yaitohata shichisenbera deba otohime akahata rurisuzume murasame okayadokari misuji kiirohagi',
    diving: 'kudagonbe kinchakugani sakasakurage ibarakanzashi kamisoriuo nishikifuuraiuo sumirenagahanadai akanehanagoi azahata nokogiridai renge buchedenoel konpeito pineapple yukiyama kuroshitanashi bekkouhikari ishigakiryugu pandatsuno ichigomiruku',
  },
  // フィリピン・アニラオ
  philippines: {
    trawl: 'onihitode manjuuhitode irokaeruankou kumadorikaeruankou aohitode tongarisakata kobuhitode paipuuni baikanamako',
    gill: 'harisenbon ojisan tenguhagi yosujifuedai madaraei onidarumaokoze umeiromodoki kasumiaji isomaguro torafuzame',
    oikomi: 'budai mongara nanyouhagi yosujiryukyu somewakeyakko heraldkogane akakukuri akahimeji miyakotenguhagi mizorechou',
    pots: 'gosikiebi yashigani mitsuboshikuro nijihagi ruriyakko tatejimayakko zebrautsubo dokuutsubo horagai seguro',
    diving: 'namidakurohagi manjuuishimochi ukonhanegai ryuukyuuumishida kumadori himejako hanaumishida hikarikinmedai kobushime akashimashirahige ookonohamino hiodoshiyubi uchiwamidorigai kimadarakocho konayukitsubame kurosujiuroko sweetjelly kurofuchikocho hohobenimo mizoreumiushi',
  },
  // インドネシア・スラウェシ島
  sulawesi: {
    gill: 'tsumaguro harisenbon ojisan oguromejirozame umeiromodoki torafuzame shinonome yosujifuedai onidarumaokoze madaraei',
    oikomi: 'gomamongara budai mongara nanyouhagi chouhan onihatatate namidakurohagi nijihagi heraldkogane misujichou',
    pole: 'kasumiaji isomaguro moyoufugu shimakinchakufugu tsuyubera nokogiridai kokutenfugu sazanamifugu kugibera akahimeji',
    pots: 'gosikiebi yashigani sazanamiyakko rokusenyakko hashinagachou nanyoutsubame sarasahata monhanashako ruriyakko akakukuri',
    diving: 'amanogawa kobuhitode tsubame hagi2 hanahige hamakumanomi hanabirakumanomi touakakumanomi perculaclown kamisoriuo konohamidorigai kikamoyo igaguri tatsunamigai iboyagimino arari kiiroibo kamenokofushiera janomeamefurashi hibusamino',
  },
  // 南アフリカ・ケープ
  southafrica: {
    setnet: 'osagame mola hammer aoumigame shiira',
    gill: 'katsuo mola hammer aoumigame shiira ebisuzame osagame yoshikirizame hohojirozame pajamashark',
    pole: 'redroman shiira kihada binnaga katsuo',
    longline: 'maonaga aozame shiroshumoku ebisuzame yoshikirizame hohojirozame yogore mebachi mekajiki kurokajiki',
    pots: 'pajamashark shiira redroman',
    diving: 'aomino',
  },
  // メキシコの川と洞窟
  mexcave: {
    setnet: 'alligatorgar bluegill largemouth blindcave channelcat',
    gill: 'alligatorgar bluegill largemouth channelcat blindcave',
    longline: 'channelcat',
    pots: 'channelcat',
    diving: 'blindcave',
  },
  // メイン湾
  maine: {
    trawl: 'onibouzugisu lumpsucker',
    setnet: 'kitayuureikurage mola',
    gill: 'lumpsucker mola yoshikirizame atlbluefin',
    longline: 'yoshikirizame atlbluefin',
    pots: 'americanlobster lumpsucker',
  },
  // インドネシア・バリ島
  bali: {
    gill: 'harisenbon ojisan umeiromodoki torafuzame yosujifuedai madaraei onidarumaokoze tenguhagi onihiraaji taimai',
    oikomi: 'budai mongara nanyouhagi namidakurohagi mizorechou seguro irobudai yosujiryukyu sazanamiyakko tatejimayakko',
    pole: 'kasumiaji isomaguro kokutenfugu sazanamifugu kugibera kanmuribera futairohanagoi azahata moyoufugu shimakinchakufugu',
    pots: 'gosikiebi yashigani miyakotenguhagi tatejimakinchaku misujichou nisefuurai sumirenagahanadai akanehanagoi somewakeyakko chouhan',
    diving: 'gomahagi aburayakko kirinmino yakkoei nettaimino baikanamako hagebudai kakure takokurage sejirokumanomi furieriibo madaraumiushi hanaotome kurosujiryugu ryuguumiushi kiibokinuhada yubiumiushi tentoumiushi lemonumiushi adeyakamino',
  },
  // 屋久島
  yakushima: {
    setnet: 'aoyagara ikegatsuo soushihagi chouchouuo korodai aigo',
    gill: 'soushihagi chouchouuo korodai aigo aoyagara ikegatsuo',
    oikomi: 'chouchouuo korodai aigo yamabukibera oyabiccha honsomewake sorasuzume murehatatate soushihagi',
    pots: 'semiebi torautsubo honsomewake gangaze zourieb somenyadokari hanaokoze rappauni kaeruankou sorasuzume',
    diving: 'sorasuzume oyabiccha soushihagi murehatatate hanahaze hanaika nishikiteppouebi kongoufugu ibaratatsu hyoumondako mukademino sarasaumiushi murasakiumikocho kannatsunozaya konekoumiushi setoryugu akaboshiumiushi tsutsuishimino miamira chirimen',
  },
  // アフリカの川と湖
  africa: {
    setnet: 'polypterus nileperch goliathtiger elephantnose africanlungfish tropheus brichardi butterflyfish electriccat',
    gill: 'polypterus nileperch goliathtiger africanlungfish electriccat tropheus brichardi butterflyfish elephantnose',
    longline: 'electriccat',
    pots: 'electriccat',
    diving: 'tropheus brichardi elephantnose butterflyfish',
  },
  // 有明海
  ariake: {
    trawl: 'heikegani',
    pots: 'warasubo heikegani',
    diving: 'shiomaneki mutsugorou tobihaze',
  },
};
