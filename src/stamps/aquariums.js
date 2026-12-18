import { t } from '../i18n/i18n.js';
/**
 * 水族館スタンプの対象（日本の水族館）。現地で位置情報を使うとスタンプが押され、その館の代表種がもらえる。
 *   lat / lon：施設の位置（OpenStreetMap で確認）。r：判定の半径 km（広い公園の中にある館は大きめ）
 *   species：代表種。n 回目の来館で、モデルのある種のうち (n - 1) 番目（一巡したら最初から）。モデル待ちの種は「準備中」
 * 来館限定の新種は speciesPlannedVisit.js（visit を持つ）。
 */
const a = (id, name, pref, lat, lon, species, r = 0.5) => ({ id, name, pref, lat, lon, r, species });

export const AQUARIUMS = [
  // ---- 北海道・東北 ----
  a('otaru', t('おたる水族館'), t('北海道'), 43.2370, 141.0114, ['todo', 'seiuchi', 'gomafuazarashi']),
  a('nixe', t('登別マリンパークニクス'), t('北海道'), 42.4551, 141.1828, ['kingpenguin']),
  a('chitose', t('サケのふるさと 千歳水族館'), t('北海道'), 42.8329, 141.6592, ['sake', 'itou']),
  a('yamano', t('北の大地の水族館（山の水族館）'), t('北海道'), 43.7548, 143.5008, ['itou', 'oshorokoma']),
  a('asamushi', t('青森県営浅虫水族館'), t('青森県'), 40.8976, 140.8628, ['bandou']),
  a('gao', t('男鹿水族館GAO'), t('秋田県'), 39.9423, 139.7045, ['hokkyokuguma', 'hatahata']),
  a('kamo', t('鶴岡市立加茂水族館'), t('山形県'), 38.7617, 139.7247, ['mizukurage', 'akakurage', 'hanagasakurage']),
  a('sendai', t('仙台うみの杜水族館'), t('宮城県'), 38.2711, 140.9805, ['maiwashi', 'bandou']),
  a('aquamarine', t('アクアマリンふくしま'), t('福島県'), 36.9426, 140.9011, ['sanma', 'seela']),
  // ---- 関東 ----
  a('oarai', t('アクアワールド茨城県大洗水族館'), t('茨城県'), 36.3333, 140.5939, ['mola', 'shirowani', 'hammer']),
  a('kamogawa', t('鴨川シーワールド'), t('千葉県'), 35.1155, 140.1195, ['shachi', 'shiroiruka', 'todo'], 0.6),
  a('kasai', t('葛西臨海水族園'), t('東京都'), 35.6404, 139.8621, ['kuromaguro', 'kogatapenguin'], 0.6),
  a('sunshine', t('サンシャイン水族館'), t('東京都'), 35.7291, 139.7203, ['capepenguin', 'ashika']),
  a('sumida', t('すみだ水族館'), t('東京都'), 35.7101, 139.8093, ['magellanpenguin', 'chinanago']),
  a('enoshima', t('新江ノ島水族館'), t('神奈川県'), 35.3101, 139.4794, ['maiwashi', 'bandou']),
  a('hakkeijima', t('横浜・八景島シーパラダイス'), t('神奈川県'), 35.3365, 139.6458, ['seiuchi', 'hokkyokuguma', 'shiroiruka'], 0.7),
  // ---- 中部 ----
  a('umigatari', t('上越市立水族博物館 うみがたり'), t('新潟県'), 37.1735, 138.2330, ['magellanpenguin']),
  a('uozu', t('魚津水族館'), t('富山県'), 36.7983, 137.3881, ['hotaruika']),
  a('notojima', t('のとじま水族館'), t('石川県'), 37.1487, 136.9822, ['jinbei']),
  a('numazu', t('沼津港深海水族館'), t('静岡県'), 35.0840, 138.8582, ['seela', 'mendako', 'rabuka']),
  a('aquatotto', t('世界淡水魚園水族館 アクア・トト ぎふ'), t('岐阜県'), 35.3718, 136.8104, ['megaloncatfish', 'oosanshouuo']),
  a('nagoya', t('名古屋港水族館'), t('愛知県'), 35.0910, 136.8780, ['shachi', 'shiroiruka', 'emperorpenguin']),
  a('takeshima', t('蒲郡市竹島水族館'), t('愛知県'), 34.8171, 137.2319, ['takaashi', 'ogusoku']),
  // ---- 近畿 ----
  a('toba', t('鳥羽水族館'), t('三重県'), 34.4820, 136.8453, ['rakko', 'jugon', 'sunameri']),
  a('biwako', t('滋賀県立琵琶湖博物館'), t('滋賀県'), 35.0736, 135.9351, ['biwakoonamazu']),
  a('kyoto', t('京都水族館'), t('京都府'), 34.9876, 135.7479, ['oosanshouuo']),
  a('kaiyukan', t('海遊館'), t('大阪府'), 34.6552, 135.4294, ['jinbei', 'wamonazarashi', 'kamairuka']),
  a('suma', t('神戸須磨シーワールド'), t('兵庫県'), 34.6444, 135.1275, ['shachi']),
  a('kushimoto', t('串本海中公園'), t('和歌山県'), 33.4836, 135.7378, ['aoumigame', 'akaumigame'], 0.7),
  a('taiji', t('太地町立くじらの博物館'), t('和歌山県'), 33.6019, 135.9458, ['kobiregondou', 'hanagondou']),
  // ---- 中国・四国 ----
  a('aquas', t('島根県立しまね海洋館アクアス'), t('島根県'), 34.9594, 132.1444, ['shiroiruka']),
  a('miyajima', t('宮島水族館'), t('広島県'), 34.2955, 132.3157, ['sunameri']),
  a('kaikyokan', t('下関市立しものせき水族館 海響館'), t('山口県'), 33.9544, 130.9424, ['torafugu', 'humboldt']),
  // ---- 九州・沖縄 ----
  a('umitamago', t('大分マリーンパレス水族館 うみたまご'), t('大分県'), 33.2590, 131.5356, ['seiuchi']),
  a('nagasaki', t('長崎ペンギン水族館'), t('長崎県'), 32.7582, 129.9468, ['kingpenguin']),
  a('kagoshima', t('いおワールド かごしま水族館'), t('鹿児島県'), 31.5960, 130.5648, ['jinbei']),
  a('churaumi', t('沖縄美ら海水族館'), t('沖縄県'), 26.6944, 127.8780, ['jinbei', 'nanyoumanta', 'manatee'], 0.7),
];

export const getAquarium = (id) => AQUARIUMS.find((x) => x.id === id);
