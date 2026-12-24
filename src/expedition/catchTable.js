/**
 * 自動生成：npm run catch:plan（tools/catch-plan.mjs。手で直してもよい。次に作り直すときも、いまの割り当てをできるだけ残す）
 * 採取地 → 漁法 → 捕れる種。上限は catchLimit.js（漁法5つ・1漁法10種。ウミウシはウミウシモードで別に数える）。モデル待ちの種も席を取ってある。
 */
export const CATCH = {
  // 相模湾
  iso: {
    setnet: 'kagokaki houbou gonzui akakurage takanoha masaba datsu matsukasauo murasakidako amakusakurage',
    gill: 'iseebi nekozame kurodai nizadai nenbutsu oniokoze makogarei sayori ebisuzame mimiika',
    pots: 'kasago hakofugu ishidai utsubo semiebi uchiwaebi kinchakudai torautsubo manamako honegai',
    takotsubo: 'madako iidako',
    diving: 'nabeka hanahaze datehaze nishikiteppouebi benikurage ebikurage kamikurage andonkurage bouzunira fuusenkurage kanranumiushi bekkouhikari monkoumiushi himekomon neakamino kinuhadamodoki tentoumiushi komidoriryugu hakusenmino kuchinashiiro',
  },
  // 三陸沖
  sanriku: {
    trawl: 'madara surume ankou magarei nichirinhitode yumekasago nametagarei akachouchin hotategai manamako',
    gill: 'ainame mola katsuo umazura kuromebaru kitsunemebaru kujime kemushikajika hoshigarei makogarei',
    boatseine: 'maiwashi katakuchi kaginotekurage giyamankurage akachouchin',
    bouke: 'sanma',
    diving: 'magaki maboya kaginotekurage giyamankurage himehitode dainanginpo dangouo fusaginpo itomakihitode manamako ezokasuri umifukuro nekojita hanasakiumiushi hanayagi kozakuramino oomino suginoha gerberamino futasujimino',
  },
  // 慶良間諸島
  reef: {
    setnet: 'harisenbon akahata takokurage chouchouuo soushihagi tenguhagi yosujifuedai umeiromodoki takasago ibokurage',
    gill: 'hanamino kasumiaji torafuzame inuzame onikamasu ojisan onidarumaokoze kobanzame madaraei isomaguro',
    oikomi: 'tsunodashi deba hatatate misuji kiirohagi shimayakko togecho fuuraicho sorasuzume hifukiaigo',
    pots: 'kingyohana oyabiccha yosujiryukyu keramahanadai gosikiebi monhanashako yashigani okayadokari goemonkoshioriebi horagai',
    diving: 'otohime nishikianago rurisuzume murasame yashahaze akebono seguroumihebi habukurage gaikotsupanda shoujougai cinderella hanadensha yamabuki tsunokiibo setoiro nishikiryugu aosujitsubame senjumino ooarimo yuriyagai',
  },
  // オホーツク海
  okhotsk: {
    setnet: 'hokke karafutomasu benizake ginzake masunosuke kemushikajika nishin urikurage kitamizukurage kitayuureikurage',
    gill: 'ookamiuo nishin tezurumozuru hakkaku matsukawa suketou komai magarei taraba benizake',
    longline: 'kaluga kichiji ohyou nezumizame magarei',
    pots: 'taraba kegani fuusen clione hotategai nichirinhitode',
    diving: 'fuusen clione urikurage kitayuureikurage hotategai kitamizukurage nichirinhitode kuroheriamefurashi kotohime hagoromo fujitaumiushi sakuramino akebonoumiushi oshoromino zakurosuginoha kadorina shirohokuyo',
  },
  // 小笠原諸島
  ocean: {
    trawl: 'populi glassoctopus',
    pole: 'maaji shiira kanpachi gomasaba kihada binnaga ojisan kuromaguro isomaguro hirenagakanpachi',
    longline: 'kuromaguro bashou akamanbou tsumajiro yoshikirizame hohojirozame yogore darumazame mebachi makajiki',
    troll: 'buri isomaguro burimodoki hirenagakanpachi hirasouda suma kurokajiki tsumuburi sugi bashou',
    diving: 'mizukurage kobanzame osagame katsuonoeboshi ginkakurage pelagia hikariboya himeumigame sacabambaspis akasango kongasuri mikado erafuriiro hanabimo furieriibo kouteiiro kiibokinuhada beniyakata hoshizora midoriryugu',
  },
  // グレートバリアリーフ
  gbr: {
    gill: 'tongarisakata barramundi tsumaguro shinonome oguromejirozame torafuzame',
    oikomi: 'hagi2 gomamongara sazanamiyakko rokusenyakko somewakeyakko ruriyakko hashinagachou nettaisuzume otomebera kanmuribudai',
    longline: 'tsumaguro sujiara oguromejirozame shinonome torafuzame tamakai tongarisakata',
    pots: 'moyoufugu shimakinchakufugu sarasahata onihitode hoshidakara umiusagi suijigai sazanamihagi nishikiebi oojakogai',
    diving: 'tsubame tamakai hanahige adeyakko hanabirakumanomi perculaclown isoginchakuebi mimicoctopus mejirodako anboina lemonumiushi madarairo accordion hososujiiro renge toumonryugu sashakoyanagi kurosujiryugu elisabeth misujiaoiro',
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
    pots: 'ira hizaragai ishidai umazura uchiwaebi aoigai kawahagi kasago kijihata kue',
    diving: 'kawahagi ishigakidai kuroawabi sazae itomakihitode nihonkumohitode nipponumishida minokasago hirasuzuki suzumedai fujieramino chigomino matsukasa yamatomeribe kiiroumikocho akaonimino gomafubirodo kosodeumiushi tsurugachigomino pacificaomino',
  },
  // 富山湾
  toyama: {
    trawl: 'shiroebi norogenge nodoguro zarabikunin kusauo ankou nichirinhitode madara tezurumozuru surume',
    setnet: 'aoigai echizenkurage surume hirame buri kabutokurage',
    gill: 'tezurumozuru hirame buri sazae ankou nichirinhitode madara surume aoigai',
    pots: 'zuwai mizudako benizuwai himehitode itomakihitode norogenge ankou shiroebi aoigai sazae',
    diving: 'kabutokurage nichirinhitode himehitode sazae itomakihitode shiroumiushi amefurashi akaeramino goshikimino yubiwamino koyanagi midoriamamo kuromidorigai myojintsubame jiboga',
  },
  // 男鹿半島
  oga: {
    trawl: 'magarei madara hokke surume',
    kakemawashi: 'zuwai madara',
    setnet: 'yariika surume kitsunemebaru hokke kurosoi buri',
    gill: 'madara hokke buri kurosoi fusaginpo ainame magarei surume kitsunemebaru yariika',
    pots: 'fusaginpo zuwai mizudako ainame',
    diving: 'yamatoumiushi aoumiushi emuramino ezokasuri kozakuramino suginoha shiroumiushi amefurashi',
  },
  // パラオ
  palau: {
    trawl: 'irokaeruankou kumadorikaeruankou aohitode manjuuhitode kairoudouketsu paipuuni baikanamako kobuhitode',
    gill: 'rouninaji onihiraaji gingame harisenbon ojisan onidarumaokoze umeiromodoki hikarikinmedai yosujifuedai kasumiaji',
    longline: 'nemuribuka tsumaguro sujiara tsumajiro oguromejirozame shinonome madaraei torafuzame yakkoei',
    pots: 'hanagoi heraldkogane tatejimayakko mizorechou misujichou onihatatate nanyoutsubame akakukuri kokutenfugu oumugai',
    diving: 'nishikiteguri hamakumanomi sejirokumanomi touakakumanomi flameangel hekoayu kubiakahaze hatatatehaze akebonohaze pygmyseahorse shiranamiiro shirotasuki dianaumiushi akateniro emairo fuchibeniiro buchedenoel konpeito pineapple yukiyama',
  },
  // ハワイ諸島
  hawaii: {
    setnet: 'aoumigame tenguhagi yosujifuedai ginkakurage harisenbon',
    gill: 'itachizame harisenbon ojisan darumazame kasumiaji aoumigame yosujifuedai tenguhagi',
    oikomi: 'akahimeji gomachou hanagurochou kiirohagi togecho fuuraicho tsunodashi hatatate fueyakko miyakotenguhagi',
    pots: 'aonomehata hatatate flameangel hoshidakara paipuuni kiirohagi tasukimongara fuuraicho fueyakko seguro',
    diving: 'fueyakko miyakotenguhagi seguro chouhan sazanamifugu tasukimongara kugibera tsuyubera futairohanagoi furisodeebi homurayubi chidorimidorigai karasukisewata konshibori kamenokofushiera shirousagi marmalade hibusamino kyarameru iboyagimino',
  },
  // モルディブ
  maldives: {
    trawl: 'scalyfoot',
    oikomi: 'rokusensuzume nanyouhagi tsunodashi hatatate gomamongara akamongara mongara nijihagi nisefuurai irobudai',
    longline: 'jinbei nemuribuka oguromejirozame tsumaguro madaraei',
    pots: 'irobudai kingyohana hanahige tatejimakinchaku yukatahata barahata hatatate gomamongara zebrautsubo dokuutsubo',
    diving: 'mongara kumanomi mitsuboshikuro nijihagi nisefuurai zebrautsubo dokuutsubo kanmuribudai madaraei finifenmaa migakibudou senten arari shiboriiro igaguri mozaiku sorairoibo koibo keramamino chigirefushiera',
  },
  // 紅海
  redsea: {
    setnet: 'manta harisenbon ibokurage hammer jinbei aoumigame',
    gill: 'hammer jinbei aoumigame hanamino tsumaguro manta harisenbon onidarumaokoze',
    oikomi: 'misuji deba tsunodashi gomamongara hirenagahagi tatejimakinchaku murehatatate akamongara mitsuboshikuro kanmuribera',
    pots: 'kingyohana mitsuboshikuro misuji deba gomamongara hirenagahagi kanmuribera yukatahata barahata tatejimakinchaku',
    diving: 'hirenagahagi herayagara tatejimakinchaku murehatatate akamongara onidarumaokoze kanmuribera yukatahata barahata minamihakofugu fujinami sanguineus nishikiumiushi buchiumiushi quadricolor fusenumiushi akafuchiryugu yubinouhanagasa toumonkocho tatehidaibo',
  },
  // 地中海
  mediterranean: {
    setnet: 'ubazame gilthead seabass officinalis mola pelagia mizukurage obikurage cotylorhiza barreljelly',
    gill: 'mola atlbluefin gilthead seabass officinalis angelshark ubazame',
    longline: 'atlbluefin mekajiki angelshark dusky ubazame',
    pots: 'muraena palinurus vulgaris madako murasakiigai dusky',
    diving: 'obikurage dusky cotylorhiza barreljelly umeboshiisoginchaku murasakiigai compassjelly katsuonokanmuri mizukurage pelagia atromaculata felimarepicta mizutamaumiushi peregrina affinis mukademeribe hagoromo nekojita',
  },
  // モントレー湾
  monterey: {
    trawl: 'vampire mizuhikiika fukurounagi pelicanankou shigiunagi senjunamako yumenamako bumpysnailfish atolla daioukurage',
    setnet: 'seanettle mola kuromaguro ginzake masunosuke mizukurage purplestriped blacknettle atolla daioukurage',
    longline: 'leopardshark whitesturgeon kuromaguro',
    squid: 'humboldtsquid mizuhikiika',
    diving: 'garibaldi wolfeel purplestriped cabezon kelpbass sheephead blacknettle mizukurage nobilis janboamefurashi catalinae spanishshawl opalescens lionmeribe shirohokuyo hanayagi akebonoumiushi oomino',
  },
  // カリブ海
  caribbean: {
    setnet: 'taimai cannonball atlanticnettle aoumigame hammer harisenbon jinbei madaraotobi shiira',
    oikomi: 'queenangel frenchangel porkfish shiira rockbeauty foureye queentrigger bluetang frenchgrunt',
    longline: 'komorizame oomejirozame lemonshark reefshark itajara hirashumoku madaraotobi jinbei bashou itachizame',
    pots: 'daiougusoku porkfish bluehead nassau hanaokoze spinylobster pinkugai shiira vulgaris limulus',
    diving: 'rockbeauty foureye queentrigger spotteddrum bluetang southernray frenchgrunt hogfish royalgramma umiuchiwa lettuce nishikitsubame iromino',
  },
  // アマゾン川
  amazon: {
    setnet: 'agassizii corypanda sterbai zebrapleco arapaima arowana piranha polkadot denkiunagi discus',
    gill: 'arapaima arowana piranha denkiunagi corydoras royalpleco emperortetra glowlight otocinclus ramirezi',
    longline: 'redtail piraiba corydoras royalpleco corypanda sterbai zebrapleco',
    pots: 'redtail sterbai zebrapleco corydoras royalpleco corypanda',
    diving: 'polkadot discus angelfish neontetra cardinaltetra oscar hatchet rummynose matamata blackphantom',
  },
  // 有明海
  ariake: {
    trawl: 'heikegani',
    setnet: 'bizenkurage dofleinkurage',
    boatseine: 'bizenkurage dofleinkurage',
    pots: 'warasubo heikegani akategani',
    diving: 'shiomaneki mutsugorou tobihaze hamaguri asari bizenkurage akategani dofleinkurage magaki',
  },
  // 四万十川
  shimanto: {
    setnet: 'bora amago koi oikawa kawamutsu oosanshouuo medaka dojou akame ayu',
    gill: 'koi oikawa kawamutsu medaka mahaze namazu ayu akame amago oosanshouuo',
    longline: 'namazu kajika kawayoshinobori',
    pots: 'dojou ishigame nihonunagi suppon mokuzugani kajika kawayoshinobori namazu',
    diving: 'ayu amago yamame akame oosanshouuo oyanirami kajika kawayoshinobori',
  },
  // 琵琶湖
  biwa: {
    setnet: 'ayu koi oikawa ugui miyakotanago tairikubaratanago kamuruchi wakasagi medaka dojou',
    gill: 'wakasagi tairikubaratanago kamuruchi namazu honmoroko biwamasu nigorobuna medaka koi oikawa',
    longline: 'gigi namazu kawayoshinobori',
    pots: 'gigi tenagaebi dojou ishigame suppon kamuruchi namazu kawayoshinobori',
    diving: 'miyakotanago kawayoshinobori ayu',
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
    diving: 'weedysea leafysea bigbelly portjackson bluegroper fluffycrab redhandfish colorjelly kiiroumiushi benishibori zougeiro bennetti splendidus tamamiru bobusan honkuroshitanashi kikamoyo madaraumiushi',
  },
  // 南極海
  antarctic: {
    trawl: 'krill icefish strawberryfeather glacialglasssquid kurokamuri daioukurage',
    setnet: 'kurokamuri daioukurage',
    longline: 'daiouhouzukiika toothfish',
    squid: 'daiouhouzukiika glacialglasssquid',
    diving: 'emperorpenguin adelie',
  },
  // メコン川
  mekong: {
    setnet: 'snakehead datnioid asianarowana harlequin kissinggourami clownloach glasscat betta archerfish sumatra',
    gill: 'snakehead datnioid asianarowana pakaho betta archerfish sumatra pearlgourami kuhli harlequin',
    diving: 'betta archerfish harlequin sumatra pearlgourami kissinggourami clownloach kuhli glasscat',
  },
  // ギニア湾
  guinea: {
    trawl: 'bouengyo',
    setnet: 'manta shiira compassjelly',
    gill: 'manta shiira',
    longline: 'bashou manta',
    diving: 'congotetra sakasanamazu compassjelly',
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
    trawl: 'umisaboten rappauni oniokoze kouika honegai houbou uchiwaebi nihonkumohitode gangaze manamako',
    setnet: 'mahata koshoudai hedai shimaaji urumeiwashi umisuzume usubahagi genrokudai akakamasu hikurage',
    gill: 'sazae nekozame suzuki nizadai kagokaki takanoha nenbutsu sawara mejina kurodai',
    pots: 'somenyadokari ishigani kuroawabi hakofugu madako utsubo iseebi kawahagi ishidai semiebi',
    diving: 'takonomakura sukashikashipan ooumishida keyarimushi kitamakura nishikibera togeumiera murasakihanaginchaku kurohoshiishimochi hanagasakurage futaironishiki shirayuki miyamaumiushi sakishimamino kumogata mitsuirameri daiotatejima shiroibara kanzashi yaguruma',
  },
  // 瀬戸内海
  seto: {
    trawl: 'himeji kurumaebi shako kabutogani umisaboten houbou oniokoze makogarei manamako nihonkumohitode',
    setnet: 'akaei kouika haokoze umitanago kusafugu shousaifugu higanfugu suzuki mejina gonzui',
    gill: 'konoshiro gazami ainame hirame nenbutsu sawara umazura sayori mimiika kawahagi',
    pole: 'madai kijihata kasago kurodai kobudai kyusen akamebaru kuromebaru shiromebaru chidai',
    diving: 'tatsu isoginpo ginpo hoshisasanoha amimehagi nijiginpo itomakihitode nihonkumohitode keyarimushi nabeka miyakoumiushi ryumoniro kuroshitanashi hiramirumidorigai kiiroibo arimoumiushi hikariumiushi komonumiushi otomeumiushi edaumiushi',
  },
  // 八丈島
  hachijo: {
    setnet: 'tobiuo korodai kuromejina budai2 aigo hamafuefuki ikegatsuo ushimanbou yarimanbou bluejelly',
    gill: 'meshirozame shiira manta kinmedai mejina nizadai buri aoumigame mola hammer',
    pole: 'maaji katsuo kuromaguro kanpachi isomaguro ishigakidai hiramasa hirenagakanpachi kihada binnaga',
    pots: 'asahigani zourieb iseebi semiebi somenyadokari ishidai kinchakudai magakigai torautsubo sorasuzume',
    diving: 'honsomewake hanaika gangaze kongoufugu shirakodai aoyagara ibaratatsu kaeruankou yamabukibera hyoumondako surugaryugu hiroumiushi kurofuchikocho fujiiro tsunozaya yubiumiushi hanaotome shojoumiushi shirahime sarasaumiushi',
  },
  // 八重山諸島
  yaeyama: {
    trawl: 'moulinrouge irokaeruankou kumadorikaeruankou aohitode manjuuhitode gangaze onihitode rappauni baikanamako paipuuni',
    gill: 'hanamino harisenbon ojisan chouchouuo takasago inuzame onikamasu kobanzame soushihagi umeiromodoki',
    oikomi: 'budai amamisuzume nanyouhagi tsunodashi hatatate akebono shimayakko togecho kiirohagi fuuraicho',
    pots: 'shichisenbera yaitohata deba otohime akahata rurisuzume murasame okayadokari misuji kingyohana',
    diving: 'nishikifuuraiuo kudagonbe nokogiridai sumirenagahanadai akanehanagoi azahata kinchakugani sakasakurage ibarakanzashi chinanago pandatsuno ichigomiruku kanokouroko kisujikanten rujumino usagimo kusairomo madarakocho akaxenia serisuiro',
  },
  // 屋久島
  yakushima: {
    setnet: 'chouchouuo korodai aigo aoyagara soushihagi murasakikurage karakasakurage choukurage ikegatsuo',
    gill: 'ikegatsuo soushihagi chouchouuo korodai aigo aoyagara',
    oikomi: 'murehatatate honsomewake yamabukibera sorasuzume oyabiccha chouchouuo soushihagi korodai aigo',
    pots: 'semiebi somenyadokari oyabiccha soushihagi rappauni gangaze zourieb kongoufugu kaeruankou hanaokoze',
    diving: 'isobana iboyagi ootogetosaka magakigai karakasakurage choukurage murasakikurage sorasuzume torautsubo hanahaze konekoumiushi setoryugu akaboshiumiushi tsutsuishimino ryuguumiushi sagamiryugu udefuritsunozaya sesujimino hanamidorigai enbinoaruda',
  },
  // インドネシア・バリ島
  bali: {
    gill: 'harisenbon ojisan umeiromodoki torafuzame tenguhagi yosujifuedai onidarumaokoze madaraei onihiraaji taimai',
    oikomi: 'budai mongara nanyouhagi mitsuboshikuro heraldkogane ruriyakko nanyoutsubame akakukuri yosujiryukyu sazanamiyakko',
    pole: 'kasumiaji isomaguro kokutenfugu sazanamifugu kugibera kanmuribera akahimeji sumirenagahanadai moyoufugu shimakinchakufugu',
    pots: 'gosikiebi yashigani shichisenbera namidakurohagi tatejimayakko mizorechou zebrautsubo dokuutsubo horagai kumogai',
    diving: 'gomahagi aburayakko kirinmino nettaimino hagebudai yakkoei kakure muchiyagi hirejako muchikaramatsu hiodoshiyubi uchiwamidorigai sweetjelly kimadarakocho konayukitsubame kurosujiuroko tosakaryugu annaumiushi tengumo senhime',
  },
  // フィリピン・アニラオ
  philippines: {
    trawl: 'vaderi tongarisakata kobuhitode onihitode paipuuni baikanamako irokaeruankou kumadorikaeruankou aohitode manjuuhitode',
    gill: 'harisenbon ojisan tenguhagi yosujifuedai madaraei onidarumaokoze umeiromodoki kasumiaji isomaguro torafuzame',
    oikomi: 'budai mongara nanyouhagi yosujiryukyu nijihagi miyakotenguhagi misujichou nisefuurai heraldkogane ruriyakko',
    pots: 'umiusagi gosikiebi yashigani shichisenbera sazanamiyakko somewakeyakko chouhan onihatatate monhanashako oojakogai',
    diving: 'namidakurohagi himejako ukonhanegai hanaumishida ryuukyuuumishida manjuuishimochi hikarikinmedai kumadori kobushime akashimashirahige minamiaomo ishigakiryugu internet shimofurikamesan seguroryugu merenge colemani shiraito otohimeumiushi kannatsunozaya',
  },
  // インドネシア・スラウェシ島
  sulawesi: {
    gill: 'hikarikinmedai tsumaguro harisenbon ojisan umeiromodoki torafuzame shinonome tenguhagi oguromejirozame onidarumaokoze',
    oikomi: 'tsubame hagi2 gomamongara budai mongara nanyouhagi hashinagachou irobudai namidakurohagi somewakeyakko',
    pole: 'kasumiaji isomaguro moyoufugu shimakinchakufugu tsuyubera nokogiridai azahata sarasahata kokutenfugu sazanamifugu',
    pots: 'hanahige gosikiebi yashigani shichisenbera rokusenyakko seguro akanehanagoi futairohanagoi suijigai tatejimayakko',
    diving: 'kobuhitode amanogawa hatagoisoginchaku mizugamekaimen kamisoriuo kumogai yakougai ukonhanegai ryuukyuuumishida manjuuishimochi konohamidorigai mukademino hyomon murasakiumikocho adeyakamino miamira chirimen hohobenimo mizoreumiushi ookonohamino',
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
    setnet: 'polypterus elephantnose nileperch brichardi goliathtiger africanlungfish tropheus butterflyfish electriccat',
    gill: 'polypterus nileperch goliathtiger africanlungfish electriccat elephantnose tropheus butterflyfish brichardi',
    longline: 'electriccat',
    pots: 'electriccat',
    diving: 'elephantnose tropheus brichardi butterflyfish',
  },
};
