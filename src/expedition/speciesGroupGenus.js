/**
 * 図鑑の小分類（speciesGroups.js）に入れる属。体形（form）は泳ぎと形のための区分で、分類とは合わない
 * （マグロの体形で作るサケ、ウナギの体形で作るギンザメなど）ため、学名の属で決める。
 * 同じ属の中で行き先が分かれる種だけは「属_種小名」で書く（金魚と同じ属のフナなど）。
 * ここに無い属は、体形ごとの既定（speciesGroups.js の FORM_SUB）に入る。
 * 新しい種を足したら npm run species:groups で、既定に落ちた種を確かめる。
 */
export const GENUS_LISTS = {
  // ---- 海の魚 ----
  'sea.reef': 'Amphiprion Chromis Dascyllus Chrysiptera Pomacentrus Abudefduf Hypsypops Pseudanthias Ostorhinchus Pterapogon Sphaeramia Synchiropus Stonogobiops Amblyeleotris Ptereleotris Nemateleotris Oxycirrhites Gramma Anomalops Monocentris',
  'sea.butterfly': 'Chaetodon Forcipiger Heniochus Chelmon Roa Microcanthus Zanclus Pygoplites Holacanthus Paracentropyge Pomacanthus Chaetodontoplus Centropyge Genicanthus Prionurus Zebrasoma Paracanthurus Acanthurus Ctenochaetus Naso Siganus Platax Chaetodipterus Selene',
  'sea.bream': 'Girella Pagrus Acanthopagrus Rhabdosargus Dentex Evynnis Chrysoblephus Lateolabrax Goniistius Lutjanus Gnathodentex Lethrinus Mulloidichthys Parupeneus Upeneus Parapristipoma Plectorhinchus Diagramma Haemulon Anisotremus Equetus Ditrema Sparus Dicentrarchus Paralabrax Lachnolaimus Oplegnathus Parajulis Labroides Gomphosus Coris Pseudolabrus Thalassoma Choerodon Cirrhilabrus Cheilinus Semicossyphus Achoerodus Scarus Cetoscarus Bolbometopon Chlorurus Calotomus',
  'sea.rock': 'Scorpaenichthys Sebastiscus Sebastes Helicolenus Scorpaena Hypodytes Inimicus Synanceia Pterois Dendrochirus Epinephelus Hyporthodus Cephalopholis Cromileptes Plectropomus Variola Stereolepis Hexagrammos Pleurogrammus Ophiodon Chelidonichthys Hemitripterus Podothecus Acanthogobius Arctoscopus Gadus Eleginus Paralichthys Pseudopleuronectes Microstomus Verasper Hippoglossus Lophiomus Halieutaea Antennarius Histrio Thymichthys Ogcocephalus Eumicrotremus Lethotremus Cyclopterus Liparis Chaenocephalus',
  'sea.pelagic': 'Megalops Trachurus Caranx Pseudocaranx Scomberoides Naucrates Seriola Elagatis Rachycentron Sardinops Etrumeus Konosirus Clupea Engraulis Mugil Katsuwonus Euthynnus Auxis Thunnus Gymnosarda Scomber Scomberomorus Istiophorus Kajikia Makaira Xiphias Caesio Pterocaesio Coryphaena Cypselurus Cololabis Hyporhamphus Strongylura Sphyraena Trichiurus Echeneis Lampris Mola Masturus',
  'sea.puffer': 'Stephanolepis Thamnaconus Rudarius Aluterus Balistoides Rhinecanthus Odonus Balistes Balistapus Ostracion Lactoria Diodon Takifugu Arothron Canthigaster',
  'sea.long': 'Muraena Gymnothorax Rhinomuraena Gymnomuraena Enchelycore Heteroconger Gorgasia Plotosus Petroscirtes Omobranchus Parablennius Dictyosoma Pholis Chirolophis Anarhichas Anarrhichthys Aulostomus Fistularia Aeoliscus Hippocampus Solenostomus Phyllopteryx Phycodurus Eptatretus',
  'sea.deep': 'Beryx Doederleinia Sebastolobus Erilepis Anoplogaster Himantolophus Melanocetus Chaunax Bothrocara Chauliodus Eurypharynx Idiacanthus Gigantura Nemichthys Alepisaurus Bathypterois Regalecus Latimeria Macropinna Argyropelecus Malacosteus Chiasmodon Careproctus Psychrolutes Hoplobrotula Coryphaenoides Pterothrissus Dissostichus',
  // ---- 淡水魚（汽水と、川で育つサケの仲間を含む） ----
  'river.salmon': 'Oncorhynchus Salvelinus Parahucho Plecoglossus Hypomesus Spirinchus',
  'river.carp': 'Carassius_buergeri Opsariichthys Candidia Tanakia Rhodeus Pseudaspius Gnathopogon Cyprinus Catlocarpio Coreoperca Cottus Rhinogobius Boleophthalmus Periophthalmus Odontamblyopus',
  'river.goldfish': 'Carassius Oryzias',
  'river.tropical': 'Pterophyllum Symphysodon Astronotus Toxotes Mikrogeophagus Apistogramma Labidochromis Tropheus Neolamprologus Paracheirodon Hyphessobrycon Nematobrycon Phenacogrammus Hemigrammus Astyanax Carnegiella Puntigrus Puntius Danio Celestichthys Tanichthys Trigonostigma Trichopodus Trichogaster Helostoma Betta Poecilia Xiphophorus Melanotaenia Nothobranchius Pantodon Gnathonemus Carinotetraodon Dichotomyctere',
  'river.catfish': 'Silurus Tachysurus Phractocephalus Pangasianodon Brachyplatystoma Ictalurus Malapterurus Corydoras Panaque Otocinclus Hypancistrus Synodontis Kryptopterus Chromobotia Pangio Misgurnus Anguilla Electrophorus',
  'river.predator': 'Micropterus Lepomis Lates Pygocentrus Colossoma Channa Hydrocynus Datnioides',
  'river.ancient': 'Arapaima Osteoglossum Scleropages Atractosteus Lepisosteus Polypterus Erpetoichthys Amia Neoceratodus Protopterus Acipenser Huso Polyodon Sacabambaspis',
  // ---- サメ・エイ ----
  'shark.open': 'Carcharhinus Rhincodon Carcharias Galeocerdo Prionace Carcharodon Isurus Lamna Alopias Negaprion Sphyrna Cetorhinus',
  'shark.bottom': 'Heterodontus Triaenodon Ginglymostoma Stegostoma Chiloscyllium Cephaloscyllium Poroderma Eucrossorhinus Orectolobus Triakis Mustelus Squatina Pristiophorus Notorynchus',
  'shark.deep': 'Somniosus Chlamydoselachus Mitsukurina Dalatias Isistius Megachasma Hexanchus Chimaera Rhinochimaera Etmopterus',
  'shark.ray': 'Mobula Hemitrygon Aetobatus Potamotrygon Taeniurops Hypanus Neotrygon Rhinoptera Myliobatis Rhina Rhynchobatus Pristis',
  // ---- ウミウシ ----
  'slug.chromo': 'Goniobranchus Chromodoris Glossodoris Mexichromis Hypselodoris Miamira Ceratosoma Doriprismatica Verconia Ardeadoris Felimare Felimida Cadlinella Thorunna Diversidoris',
  'slug.sap': 'Placida Stiliger',
  'slug.arminid': 'Dermatobranchus Armina',
  'slug.hare': 'Aplysia Dolabella Notarchus Pleurobranchus Pleurobranchaea Tomoberthella Clione',
  // ---- 哺乳類 ----
  'mammal.whale': 'Megaptera Physeter Balaenoptera Eschrichtius Eubalaena Balaena Berardius Ziphius Kogia',
  'mammal.dolphin': 'Tursiops Delphinapterus Stenella Lagenorhynchus Neophocaena Grampus Orcinus Inia Monodon Globicephala Cephalorhynchus Phocoenoides Pseudorca Lissodelphis Delphinus Phocoena Phocaena',
  'mammal.seal': 'Phoca Eumetopias Histriophoca Leptonychotes Pagophilus Pusa Odobenus Arctocephalus Otaria Zalophus Callorhinus Hydrurga Mirounga',
  'mammal.sirenia': 'Dugong Trichechus',
  'mammal.water': 'Pteronura Choeropsis Enhydra Hydrochoerus Castor Ornithorhynchus Ursus Aonyx Prionailurus Tapirus Nasalis Tragelaphus',
  // ---- 鳥類 ----
  'bird.sea': 'Phalacrocorax Larus Fratercula Pelecanus Diomedea Sula Morus Fregata Phaethon Sterna Chroicocephalus Uria Cepphus Larosterna',
  'bird.duck': 'Cygnus Anas Aix Sibirionetta Anser Podiceps Tachybaptus Tadorna Histrionicus Gallinula',
  'bird.heron': 'Phoenicopterus Phoeniconaias Balaeniceps Grus Ciconia Nipponia Ardea Egretta Nycticorax Platalea Eudocimus Balearica Scopus',
  'bird.shore': 'Himantopus Numenius Arenaria Calidris Vanellus Haematopus Recurvirostra',
  'bird.raptor': 'Haliaeetus Pandion Falco Bubo Tyto Sagittarius Ptilopsis Athene',
  'bird.parrot': 'Ara Nymphicus Ramphastos Cacatua Melopsittacus Aratinga Eolophus Buceros',
  // ---- 両生類・爬虫類 ----
  'herp.newt': 'Andrias Cryptobranchus Cynops Ambystoma Salamandra Proteus Pleurodeles Echinotriton Hynobius Triturus Siren Necturus Typhlonectes',
  'herp.turtle': 'Aldabrachelys Centrochelys Geoemyda Cuora Astrochelys Malacochersus Chelodina Platysternon Malaclemys',
  'herp.croc': 'Alligator Crocodylus Paleosuchus Tomistoma Gavialis Caiman',
  'herp.lizard': 'Varanus Gekko Eublepharis Pogona Iguana Basiliscus Plestiodon Takydromus Dracaena Hydrosaurus Chlamydosaurus Trioceros Ouroborus Uroplatus Amblyrhynchus',
};
