/**
 * 自動生成：npm run catch:plan（tools/catch-plan.mjs。手で直してもよい。次に作り直すときも、いまの割り当てをできるだけ残す）
 * 採取地 → 漁法 → 捕れる種。上限は catchLimit.js（漁法5つ・1漁法10種。ウミウシはウミウシモードで別に数える）。モデル待ちの種も席を取ってある。
 */
export const CATCH = {
  // 相模湾
  iso: {
    setnet: 'kagokaki houbou gonzui akakurage takanoha masaba datsu amakusakurage matsukasauo murasakidako',
    gill: 'iseebi nekozame kurodai nizadai nenbutsu oniokoze makogarei sayori ebisuzame mimiika',
    pots: 'kasago hakofugu ishidai utsubo semiebi uchiwaebi kinchakudai torautsubo honegai kawahagi',
    takotsubo: 'madako iidako',
    diving: 'nabeka hanahaze datehaze nishikiteppouebi benikurage ebikurage kamikurage andonkurage bouzunira fuusenkurage bekkouhikari komidoriryugu neakamino tentoumiushi monkoumiushi kuchinashiiro himekomon kinuhadamodoki hakusenmino kanranumiushi',
  },
  // 三陸沖
  sanriku: {
    trawl: 'madara surume ankou magarei hotategai nichirinhitode akachouchin yumekasago nametagarei kusauo',
    gill: 'ainame mola katsuo umazura kuromebaru kitsunemebaru kujime kemushikajika hoshigarei makogarei',
    boatseine: 'maiwashi katakuchi kaginotekurage giyamankurage akachouchin',
    bouke: 'sanma',
    diving: 'fusaginpo manamako itomakihitode magaki maboya kaginotekurage giyamankurage himehitode dainanginpo dangouo ezokasuri umifukuro nekojita hanasakiumiushi gerberamino hanayagi kozakuramino oomino suginoha futasujimino',
  },
  // 慶良間諸島
  reef: {
    setnet: 'harisenbon akahata takokurage chouchouuo soushihagi tenguhagi yosujifuedai umeiromodoki takasago ibokurage',
    gill: 'hanamino kasumiaji torafuzame inuzame onikamasu ojisan onidarumaokoze kobanzame madaraei isomaguro',
    oikomi: 'tsunodashi deba hatatate misuji kiirohagi shimayakko togecho fuuraicho sorasuzume hifukiaigo',
    pots: 'kingyohana oyabiccha yosujiryukyu keramahanadai gosikiebi monhanashako yashigani okayadokari goemonkoshioriebi horagai',
    diving: 'otohime nishikianago rurisuzume murasame yashahaze akebono seguroumihebi habukurage shoujougai gaikotsupanda cinderella hanadensha setoiro yamabuki tsunokiibo nishikiryugu aosujitsubame senjumino ooarimo yuriyagai',
  },
  // オホーツク海
  okhotsk: {
    setnet: 'hokke karafutomasu benizake ginzake masunosuke kemushikajika nishin urikurage kitamizukurage kitayuureikurage',
    gill: 'ookamiuo nishin tezurumozuru hakkaku matsukawa suketou komai magarei taraba benizake',
    longline: 'kaluga kichiji ohyou nezumizame magarei',
    pots: 'taraba kegani fuusen clione hotategai nichirinhitode',
    diving: 'fuusen clione urikurage kitayuureikurage kitamizukurage hotategai nichirinhitode shirohokuyo kadorina kuroheriamefurashi kotohime hagoromo fujitaumiushi sakuramino akebonoumiushi oshoromino zakurosuginoha',
  },
  // 小笠原諸島
  ocean: {
    trawl: 'glassoctopus populi',
    pole: 'maaji shiira kanpachi gomasaba kihada binnaga ojisan kuromaguro isomaguro hirenagakanpachi',
    longline: 'kuromaguro bashou akamanbou tsumajiro yoshikirizame hohojirozame yogore darumazame mebachi makajiki',
    troll: 'buri isomaguro burimodoki hirenagakanpachi hirasouda suma kurokajiki tsumuburi sugi bashou',
    diving: 'mizukurage kobanzame osagame katsuonoeboshi ginkakurage pelagia hikariboya akasango sacabambaspis himeumigame hanabimo hoshizora kongasuri erafuriiro mikado furieriibo midoriryugu kiibokinuhada kouteiiro beniyakata',
  },
  // グレートバリアリーフ
  gbr: {
    gill: 'tongarisakata barramundi tsumaguro shinonome oguromejirozame torafuzame',
    oikomi: 'hagi2 gomamongara sazanamiyakko rokusenyakko somewakeyakko ruriyakko hashinagachou nettaisuzume otomebera kanmuribudai',
    longline: 'tsumaguro sujiara oguromejirozame shinonome torafuzame tamakai tongarisakata',
    pots: 'moyoufugu shimakinchakufugu sarasahata onihitode hoshidakara umiusagi suijigai oojakogai sazanamihagi nishikiebi',
    diving: 'tsubame tamakai hanahige adeyakko hanabirakumanomi perculaclown isoginchakuebi mimicoctopus mejirodako anboina madarairo accordion elisabeth renge kurosujiryugu lemonumiushi misujiaoiro hososujiiro toumonryugu sashakoyanagi',
  },
  // 駿河湾の深海
  deep: {
    trawl: 'mendako houraieso mitsumatayariuo tenganmuneeso ookuchihoshieso nagazueeso torinoashi onikinme yoroiitachiuo gisu',
    setnet: 'ryugu tachiuo megamouth izukasago atolla kurokamuri akachouchin',
    gill: 'takaashi nokogiri akoudai yumekasago ryugu tachiuo mitsukurizame kinmedai yoroizame ginzame',
    longline: 'kinmedai mizuuo mitsukurizame yoroizame ginzame aburabouzu kagurazame tenguginzame nanyoukinme ibarahige',
    pots: 'sakuraebi chochin akagutsu midorifusaankou akazaebi okinaebisu nutaunagi oenkouga pelicanankou senjunamako',
  },
  // ガラパゴス諸島
  galapagos: {
    setnet: 'madaraotobi hammer',
    gill: 'galashark gingame madaraotobi itachizame hammer',
    longline: 'galashark hammer itachizame madaraotobi',
    pots: 'batfish kingangel',
    diving: 'gingame kingangel galapenguin marineiguana',
  },
  // 隠岐諸島
  oki: {
    setnet: 'mejina madai hirame kijihata kobudai kyusen kurosoi kue sawara echizenkurage',
    pole: 'akamebaru shiromebaru isaki kidai chidai hiramasa kasago kurodai madai kijihata',
    squid: 'aoriika kensakiika surume',
    pots: 'hizaragai ira ishidai umazura uchiwaebi aoigai kawahagi kasago kijihata kue',
    diving: 'kawahagi ishigakidai kuroawabi sazae nihonkumohitode nipponumishida minokasago hirasuzuki suzumedai itomakihitode gomafubirodo fujieramino chigomino tsurugachigomino matsukasa yamatomeribe kiiroumikocho akaonimino kosodeumiushi pacificaomino',
  },
  // 富山湾
  toyama: {
    trawl: 'shiroebi norogenge nodoguro zarabikunin kusauo ankou nichirinhitode madara tezurumozuru surume',
    setnet: 'aoigai echizenkurage surume hirame buri kabutokurage',
    gill: 'tezurumozuru hirame buri sazae ankou nichirinhitode madara surume aoigai',
    pots: 'zuwai mizudako benizuwai himehitode itomakihitode norogenge ankou shiroebi aoigai sazae',
    diving: 'kabutokurage nichirinhitode himehitode sazae itomakihitode shiroumiushi jiboga amefurashi akaeramino goshikimino yubiwamino koyanagi midoriamamo kuromidorigai myojintsubame',
  },
  // 男鹿半島
  oga: {
    trawl: 'magarei madara hokke surume',
    kakemawashi: 'zuwai madara',
    setnet: 'yariika surume kitsunemebaru hokke kurosoi buri',
    gill: 'madara hokke buri kurosoi fusaginpo ainame magarei surume kitsunemebaru yariika',
    pots: 'zuwai mizudako fusaginpo ainame',
    diving: 'emuramino aoumiushi yamatoumiushi ezokasuri kozakuramino suginoha shiroumiushi amefurashi',
  },
  // パラオ
  palau: {
    trawl: 'irokaeruankou kumadorikaeruankou aohitode manjuuhitode kairoudouketsu paipuuni baikanamako kobuhitode',
    gill: 'rouninaji onihiraaji gingame harisenbon ojisan onidarumaokoze umeiromodoki hikarikinmedai yosujifuedai kasumiaji',
    longline: 'nemuribuka tsumaguro sujiara tsumajiro oguromejirozame shinonome madaraei torafuzame yakkoei',
    pots: 'hanagoi heraldkogane tatejimayakko mizorechou misujichou onihatatate nanyoutsubame akakukuri kokutenfugu oumugai',
    diving: 'nishikiteguri hamakumanomi sejirokumanomi touakakumanomi flameangel hekoayu kubiakahaze hatatatehaze akebonohaze pygmyseahorse shiranamiiro shirotasuki akateniro buchedenoel konpeito pineapple yukiyama dianaumiushi emairo fuchibeniiro',
  },
  // ハワイ諸島
  hawaii: {
    setnet: 'aoumigame tenguhagi yosujifuedai ginkakurage harisenbon',
    gill: 'itachizame harisenbon ojisan darumazame kasumiaji aoumigame yosujifuedai tenguhagi',
    oikomi: 'akahimeji gomachou hanagurochou kiirohagi togecho fuuraicho tsunodashi hatatate fueyakko miyakotenguhagi',
    pots: 'aonomehata hatatate flameangel hoshidakara paipuuni kiirohagi fuuraicho tasukimongara fueyakko seguro',
    diving: 'fueyakko miyakotenguhagi seguro chouhan sazanamifugu tasukimongara kugibera tsuyubera futairohanagoi furisodeebi konshibori kyarameru shirousagi marmalade kamenokofushiera hibusamino iboyagimino homurayubi chidorimidorigai karasukisewata',
  },
  // モルディブ
  maldives: {
    trawl: 'scalyfoot',
    oikomi: 'nanyouhagi rokusensuzume tsunodashi hatatate gomamongara akamongara mongara nijihagi nisefuurai irobudai',
    longline: 'jinbei nemuribuka oguromejirozame tsumaguro madaraei',
    pots: 'irobudai kingyohana hanahige tatejimakinchaku yukatahata barahata hatatate gomamongara zebrautsubo dokuutsubo',
    diving: 'mongara kumanomi mitsuboshikuro nijihagi nisefuurai zebrautsubo dokuutsubo kanmuribudai madaraei finifenmaa senten arari igaguri mozaiku koibo sorairoibo chigirefushiera keramamino migakibudou shiboriiro',
  },
  // 紅海
  redsea: {
    setnet: 'manta harisenbon ibokurage hammer jinbei aoumigame',
    gill: 'hammer jinbei aoumigame hanamino tsumaguro manta harisenbon onidarumaokoze',
    oikomi: 'misuji deba tsunodashi gomamongara hirenagahagi tatejimakinchaku murehatatate akamongara mitsuboshikuro kanmuribera',
    pots: 'kingyohana mitsuboshikuro misuji deba gomamongara hirenagahagi kanmuribera yukatahata barahata tatejimakinchaku',
    diving: 'hirenagahagi herayagara tatejimakinchaku murehatatate akamongara onidarumaokoze kanmuribera yukatahata barahata minamihakofugu nishikiumiushi quadricolor fujinami sanguineus buchiumiushi tatehidaibo fusenumiushi akafuchiryugu yubinouhanagasa toumonkocho',
  },
  // 地中海
  mediterranean: {
    setnet: 'ubazame gilthead seabass officinalis mola pelagia mizukurage obikurage cotylorhiza barreljelly',
    gill: 'mola atlbluefin gilthead seabass officinalis angelshark ubazame',
    longline: 'atlbluefin mekajiki angelshark dusky ubazame',
    pots: 'muraena palinurus vulgaris madako murasakiigai dusky',
    diving: 'obikurage murasakiigai umeboshiisoginchaku compassjelly cotylorhiza barreljelly katsuonokanmuri dusky mizukurage pelagia atromaculata felimarepicta mizutamaumiushi peregrina affinis mukademeribe hagoromo nekojita',
  },
  // モントレー湾
  monterey: {
    trawl: 'vampire mizuhikiika fukurounagi pelicanankou shigiunagi senjunamako yumenamako atolla daioukurage bumpysnailfish',
    setnet: 'seanettle mola kuromaguro ginzake masunosuke mizukurage purplestriped blacknettle atolla daioukurage',
    longline: 'leopardshark whitesturgeon kuromaguro',
    squid: 'humboldtsquid mizuhikiika',
    diving: 'garibaldi wolfeel purplestriped blacknettle cabezon kelpbass sheephead mizukurage nobilis janboamefurashi catalinae spanishshawl opalescens lionmeribe shirohokuyo hanayagi akebonoumiushi oomino',
  },
  // カリブ海
  caribbean: {
    setnet: 'atlanticnettle cannonball taimai aoumigame hammer harisenbon jinbei madaraotobi shiira',
    oikomi: 'queenangel frenchangel porkfish shiira rockbeauty foureye queentrigger bluetang frenchgrunt',
    longline: 'komorizame oomejirozame lemonshark reefshark itajara hirashumoku madaraotobi jinbei bashou itachizame',
    pots: 'daiougusoku porkfish bluehead nassau pinkugai hanaokoze spinylobster shiira vulgaris limulus',
    diving: 'royalgramma rockbeauty foureye queentrigger spotteddrum bluetang southernray frenchgrunt umiuchiwa hogfish iromino lettuce nishikitsubame',
  },
  // アマゾン川
  amazon: {
    setnet: 'arowana piranha denkiunagi angelfish arapaima polkadot oscar redtail discus neontetra',
    gill: 'arapaima arowana piranha denkiunagi corydoras royalpleco redtail polkadot oscar angelfish',
    longline: 'redtail piraiba corydoras royalpleco',
    pots: 'redtail corydoras royalpleco',
    diving: 'polkadot angelfish oscar discus neontetra cardinaltetra matamata hatchet rummynose arapaima',
  },
  // 有明海
  ariake: {
    trawl: 'heikegani',
    setnet: 'bizenkurage dofleinkurage',
    boatseine: 'bizenkurage dofleinkurage',
    pots: 'warasubo heikegani akategani',
    diving: 'shiomaneki hamaguri asari bizenkurage dofleinkurage akategani mutsugorou tobihaze magaki',
  },
  // 四万十川
  shimanto: {
    setnet: 'bora ayu amago oikawa kawamutsu oosanshouuo akame yamame mahaze nihonunagi',
    gill: 'oikawa kawamutsu mahaze medaka koi namazu ayu akame amago oosanshouuo',
    longline: 'namazu kajika kawayoshinobori',
    pots: 'ishigame nihonunagi dojou suppon mokuzugani kajika kawayoshinobori namazu',
    diving: 'ayu amago yamame akame oosanshouuo oyanirami kajika kawayoshinobori',
  },
  // 琵琶湖
  biwa: {
    setnet: 'oikawa ugui medaka kawayoshinobori miyakotanago tairikubaratanago kamuruchi wakasagi ayu honmoroko',
    gill: 'wakasagi tairikubaratanago kamuruchi koi namazu honmoroko biwamasu nigorobuna ayu oikawa',
    longline: 'gigi namazu kawayoshinobori',
    pots: 'gigi tenagaebi ishigame dojou suppon kamuruchi namazu kawayoshinobori',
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
    trawl: 'blobfish redhandfish',
    gill: 'lungfish hohojirozame portjackson',
    beachseine: 'bigbelly weedysea leafysea',
    longline: 'hohojirozame portjackson',
    diving: 'weedysea leafysea bigbelly colorjelly fluffycrab redhandfish portjackson bluegroper benishibori bobusan zougeiro bennetti kiiroumiushi kikamoyo splendidus madaraumiushi honkuroshitanashi tamamiru',
  },
  // 南極海
  antarctic: {
    trawl: 'krill kurokamuri strawberryfeather glacialglasssquid icefish daioukurage',
    setnet: 'kurokamuri daioukurage',
    longline: 'daiouhouzukiika toothfish',
    squid: 'daiouhouzukiika glacialglasssquid',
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
    setnet: 'manta shiira compassjelly',
    gill: 'manta shiira',
    longline: 'bashou manta',
    diving: 'compassjelly',
  },
  // ミシシッピ川
  mississippi: {
    setnet: 'alligatorgar bluegill largemouth lakesturgeon tarpon paddlefish limulus channelcat',
    gill: 'alligatorgar bluegill largemouth lakesturgeon tarpon paddlefish limulus channelcat',
    longline: 'channelcat lakesturgeon',
    pots: 'kamitsukigame americazarigani snapping channelcat',
    diving: 'limulus',
  },
  // 紀伊半島・串本
  kushimoto: {
    trawl: 'rappauni umisaboten oniokoze kouika honegai houbou uchiwaebi manamako nihonkumohitode gangaze',
    setnet: 'hikurage mahata koshoudai hedai shimaaji urumeiwashi umisuzume usubahagi genrokudai akakamasu',
    gill: 'sazae nekozame suzuki nizadai kagokaki takanoha nenbutsu sawara mejina kurodai',
    pots: 'somenyadokari ishigani kuroawabi hakofugu madako utsubo iseebi ishidai semiebi kasago',
    diving: 'kurohoshiishimochi hanagasakurage takonomakura sukashikashipan ooumishida keyarimushi togeumiera murasakihanaginchaku kitamakura nishikibera futaironishiki shirayuki miyamaumiushi kumogata mitsuirameri daiotatejima shiroibara kanzashi yaguruma sakishimamino',
  },
  // 瀬戸内海
  seto: {
    trawl: 'kabutogani himeji kurumaebi shako itomakihitode houbou oniokoze makogarei manamako umisaboten',
    setnet: 'akaei suzuki kouika haokoze umitanago kusafugu shousaifugu higanfugu mejina gonzui',
    gill: 'konoshiro gazami ainame hirame nenbutsu sawara umazura kawahagi sayori mimiika',
    pole: 'madai kijihata kasago kurodai kobudai kyusen akamebaru kuromebaru shiromebaru chidai',
    diving: 'tatsu nijiginpo isoginpo ginpo hoshisasanoha amimehagi nihonkumohitode umisaboten keyarimushi nabeka ryumoniro komonumiushi kiiroibo miyakoumiushi kuroshitanashi otomeumiushi hikariumiushi edaumiushi hiramirumidorigai arimoumiushi',
  },
  // 八丈島
  hachijo: {
    setnet: 'tobiuo bluejelly korodai kuromejina budai2 aigo hamafuefuki ikegatsuo ushimanbou yarimanbou',
    gill: 'meshirozame shiira manta kinmedai mejina nizadai buri aoumigame mola hammer',
    pole: 'maaji katsuo kuromaguro kanpachi isomaguro ishigakidai hiramasa hirenagakanpachi kihada binnaga',
    pots: 'asahigani zourieb iseebi semiebi somenyadokari ishidai kinchakudai magakigai torautsubo sorasuzume',
    diving: 'honsomewake hanaika gangaze kongoufugu shirakodai aoyagara ibaratatsu kaeruankou yamabukibera hyoumondako sarasaumiushi shirahime fujiiro hanaotome tsunozaya hiroumiushi surugaryugu shojoumiushi yubiumiushi kurofuchikocho',
  },
  // 八重山諸島
  yaeyama: {
    trawl: 'moulinrouge irokaeruankou kumadorikaeruankou aohitode manjuuhitode gangaze onihitode rappauni baikanamako paipuuni',
    gill: 'hanamino harisenbon ojisan chouchouuo takasago inuzame onikamasu kobanzame soushihagi umeiromodoki',
    oikomi: 'budai amamisuzume nanyouhagi tsunodashi hatatate akebono shimayakko togecho kiirohagi fuuraicho',
    pots: 'shichisenbera yaitohata deba otohime akahata rurisuzume murasame okayadokari misuji kingyohana',
    diving: 'chinanago nishikifuuraiuo kudagonbe nokogiridai sumirenagahanadai akanehanagoi azahata kinchakugani sakasakurage ibarakanzashi pandatsuno ichigomiruku kanokouroko serisuiro kisujikanten rujumino usagimo kusairomo madarakocho akaxenia',
  },
  // 屋久島
  yakushima: {
    setnet: 'chouchouuo korodai aigo aoyagara soushihagi murasakikurage karakasakurage choukurage ikegatsuo',
    gill: 'ikegatsuo soushihagi chouchouuo korodai aigo aoyagara',
    oikomi: 'murehatatate honsomewake yamabukibera sorasuzume oyabiccha chouchouuo soushihagi korodai aigo',
    pots: 'semiebi somenyadokari oyabiccha soushihagi rappauni gangaze zourieb kongoufugu kaeruankou hanaokoze',
    diving: 'magakigai isobana ootogetosaka iboyagi murasakikurage karakasakurage choukurage sorasuzume torautsubo hanahaze udefuritsunozaya enbinoaruda konekoumiushi sagamiryugu setoryugu ryuguumiushi akaboshiumiushi sesujimino tsutsuishimino hanamidorigai',
  },
  // インドネシア・バリ島
  bali: {
    gill: 'harisenbon ojisan umeiromodoki torafuzame tenguhagi yosujifuedai onidarumaokoze madaraei onihiraaji taimai',
    oikomi: 'budai mongara nanyouhagi mitsuboshikuro heraldkogane ruriyakko nanyoutsubame akakukuri yosujiryukyu sazanamiyakko',
    pole: 'kasumiaji isomaguro kokutenfugu sazanamifugu kugibera kanmuribera akahimeji sumirenagahanadai moyoufugu shimakinchakufugu',
    pots: 'gosikiebi yashigani shichisenbera namidakurohagi tatejimayakko mizorechou zebrautsubo dokuutsubo horagai kumogai',
    diving: 'kakure hirejako muchiyagi muchikaramatsu gomahagi aburayakko kirinmino nettaimino hagebudai yakkoei tosakaryugu annaumiushi tengumo senhime hiodoshiyubi uchiwamidorigai sweetjelly kimadarakocho konayukitsubame kurosujiuroko',
  },
  // フィリピン・アニラオ
  philippines: {
    trawl: 'vaderi tongarisakata kobuhitode onihitode paipuuni baikanamako irokaeruankou kumadorikaeruankou aohitode manjuuhitode',
    gill: 'harisenbon ojisan tenguhagi yosujifuedai madaraei onidarumaokoze umeiromodoki kasumiaji isomaguro torafuzame',
    oikomi: 'budai mongara nanyouhagi yosujiryukyu nijihagi miyakotenguhagi misujichou nisefuurai heraldkogane ruriyakko',
    pots: 'umiusagi gosikiebi yashigani shichisenbera sazanamiyakko somewakeyakko chouhan onihatatate monhanashako oojakogai',
    diving: 'namidakurohagi himejako ukonhanegai hanaumishida ryuukyuuumishida manjuuishimochi hikarikinmedai kumadori kobushime akashimashirahige minamiaomo colemani shiraito otohimeumiushi merenge internet shimofurikamesan kannatsunozaya seguroryugu ishigakiryugu',
  },
  // インドネシア・スラウェシ島
  sulawesi: {
    gill: 'hikarikinmedai tsumaguro harisenbon ojisan umeiromodoki torafuzame shinonome tenguhagi oguromejirozame onidarumaokoze',
    oikomi: 'tsubame hagi2 gomamongara budai mongara nanyouhagi hashinagachou irobudai namidakurohagi somewakeyakko',
    pole: 'kasumiaji isomaguro moyoufugu shimakinchakufugu tsuyubera nokogiridai azahata sarasahata kokutenfugu sazanamifugu',
    pots: 'hanahige gosikiebi yashigani shichisenbera rokusenyakko seguro akanehanagoi futairohanagoi suijigai tatejimayakko',
    diving: 'kamisoriuo kobuhitode amanogawa kumogai yakougai hatagoisoginchaku mizugamekaimen ukonhanegai ryuukyuuumishida manjuuishimochi mukademino murasakiumikocho hohobenimo mizoreumiushi miamira chirimen hyomon adeyakamino ookonohamino konohamidorigai',
  },
  // 南アフリカ・ケープ
  southafrica: {
    setnet: 'shiira osagame aoumigame mola hammer',
    gill: 'katsuo aoumigame mola hammer shiira ebisuzame osagame yoshikirizame hohojirozame aozame',
    pole: 'kihada binnaga katsuo shiira',
    longline: 'aozame maonaga shiroshumoku ebisuzame yoshikirizame hohojirozame yogore mebachi mekajiki kurokajiki',
    diving: 'osagame aomino janomeamefurashi tatsunamigai misugai daidaiumiushi mizutamaumiushi nekojita karasukisewata',
  },
  // メキシコの川と洞窟
  mexcave: {
    setnet: 'blindcave alligatorgar bluegill largemouth channelcat',
    gill: 'alligatorgar bluegill largemouth channelcat blindcave',
    longline: 'channelcat',
    pots: 'channelcat',
    diving: 'blindcave',
  },
  // メイン湾
  maine: {
    trawl: 'onibouzugisu hippasteria lumpsucker',
    setnet: 'kitayuureikurage atlanticnettle mola',
    gill: 'lumpsucker mola yoshikirizame atlbluefin',
    longline: 'yoshikirizame atlbluefin',
    pots: 'americanlobster lumpsucker',
  },
  // アフリカの川と湖
  africa: {
    setnet: 'polypterus nileperch goliathtiger elephantnose africanlungfish tropheus brichardi butterflyfish electriccat',
    gill: 'polypterus nileperch goliathtiger africanlungfish electriccat tropheus brichardi butterflyfish elephantnose',
    longline: 'electriccat',
    pots: 'electriccat',
    diving: 'tropheus brichardi elephantnose butterflyfish',
  },
};
