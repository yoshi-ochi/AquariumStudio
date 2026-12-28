import { ib, tabIb } from '../ui/iconBtn.js';
import { creatureThumb } from '../ui/creatureThumb.js';
import { tankLabel } from '../tanks/tankLabel.js';
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
import { CREATURES, DESTINATIONS, JOINT_PROJECTS, RARITY_LIST, RARITY_NAME, DISCOVERY_REWARD, getCreature } from '../expedition/creatureData.js';
import { octagrams } from '../ui/octagram.js';
import { NOTES } from '../expedition/creatureNotes.js';
import { WATER, ensureCare, feed, feedCost, hasLife, isHungry, predatorConflict, tankHealth, waterMismatch, nextFeedIn, crowdFactor, zoneOf, FEED_INTERVAL } from '../expedition/husbandry.js';
import { EVENTS } from './gameData.js';
import { touchAppeal } from '../tanks/appealVersion.js';
import { monthEnd } from './monthly.js';
import { growPanel, growSpecies, shownCounts } from '../ui/growPanel.js';
import { part } from '../ui/sheetPatch.js';
import { updateQty } from '../ui/creatureGrid.js';
import { refuseRow, refuseAct } from '../ui/refuseView.js';
import { zukanMap } from '../ui/zukanMap.js';
import { coin as yen, dia } from '../ui/currency.js';
import { gain } from '../ui/rewardReveal.js';
import { EARN, cardFor } from '../management/walletData.js';
import { roadmapHtml } from '../breeding/roadmap.js';
import { colorSection, colorRow } from './zukanColors.js';
import { zukanGenres, genreTabs, subTabs, findGenre, nextGenre, genreOf, modeTabs, byRarity } from './zukanGenres.js';
import { rewardPool } from '../expedition/slugMode.js';
import { t as tr } from '../i18n/i18n.js';

const span = (s) => (s >= 3600 ? tr('{0}時間{1}分', [Math.floor(s / 3600), Math.floor((s % 3600) / 60)]) : tr('{0}分', [Math.max(1, Math.ceil(s / 60))]));

/** 飼育：幸福度・エサ・水温 */
export class CareView {
  constructor({ manager, economy, toast, onFed }) {
    Object.assign(this, { manager, economy, toast, onFed });
  }

  html() {
    const now = Date.now();
    const rows = this.manager.tanks.filter(hasLife).map((t) => {
      const care = ensureCare(t, now);
      const hp = Math.round(tankHealth(t, now) * 100);
      const cost = feedCost(t);
      const notes = [];
      if (isHungry(t, now)) notes.push(tr('お腹をすかせています'));
      if (waterMismatch(t) > 0) notes.push(tr('水温が合わない生物がいます'));
      if (predatorConflict(t)) notes.push(tr('捕食者と小さな生物が同居しています'));
    if (crowdFactor(t) < 1) notes.push(tr('過密でストレスを感じています'));
      const names = Object.keys(t.userData.creatures).map((id) => `${getCreature(id)?.name}（${WATER[zoneOf(id)].label.slice(0, 2)}）`).join('、');
      const seg = Object.entries(WATER).map(([k, w]) => `<button data-act="care-water" data-id="${t.userData.uid}:${k}" class="${care.water === k ? 'active' : ''}">${w.label}</button>`).join('');
      const next = nextFeedIn(t, now);
      return `<div class="gs-row wrap"><div class="gs-info"><b>${tr('{0} ・ 幸福度 {1}%', [esc(tankLabel(this.manager, t)), hp])}</b><small>${names}</small>
        ${notes.length ? `<em class="gs-alert">${notes.join('、')}</em>` : `<small>${tr('次のエサまで {0}', [span(next)])}</small>`}</div>
        <div class="gs-btns"><div class="sp-seg">${seg}</div><button data-act="care-feed" data-id="${t.userData.uid}" class="primary" ${this.economy.canAfford(cost) ? '' : 'disabled'}>${ib('feed', tr('エサやり'), yen(cost))}</button></div></div>`;
    });
    return `<p class="gs-empty">${tr('飼育員が足りていれば、エサやりは自動で行われます。繁殖は繁殖施設で行います。')}</p>${rows.join('') || `<p class="gs-empty">${tr('生き物を展示している水槽がありません。')}</p>`}`;
  }

  act(act, id) {
    if (act === 'care-water') {
      const [uid, water] = id.split(':');
      const t = this.manager.objects.get(+uid);
      if (t) ensureCare(t).water = water;
      touchAppeal(); // 水温が合うかで集客力が変わる
      return true;
    }
    if (act !== 'care-feed') return false;
    const t = this.manager.objects.get(+id);
    if (t && this.economy.spend(feedCost(t))) {
      feed(t);
      this.onFed();
      this.toast(tr('エサをあげました'));
    }
    return true;
  }
}

/**
 * 生き物図鑑。発見した魚種の成長（8角星形のピース）を表示し、タップした魚種のすぐ下に説明と育成カードを出す。
 * 育成（成長）はここで行う（在庫の同じ魚種を使う）。並べ方は 地域別 / レア度別 / 育成（ピースの多い順）。
 */
export class ZukanView {
  constructor({ expeditions, manager, previews, economy, state, toast, wallet, backyard }) {
    Object.assign(this, { expeditions, manager, previews, economy, state, toast, wallet, backyard });
    this.pick = null;
    this.mode = 'area';
    this.qty = 1;
  }

  /** レア度ごとのまとまり（金→緑）。報酬はなし */
  get starGroups() {
    return [...RARITY_LIST].reverse().map((n) => ({
      id: `rarity${n}`, name: tr('レア度 {0}', [RARITY_NAME[n]]), ids: CREATURES.filter((c) => c.rarity === n && (!c.retired || this.expeditions.seenCount(c.id) > 0)).map((c) => c.id),
    })).filter((g) => g.ids.length);
  }

  get groups() {
    const joint = [...new Set(JOINT_PROJECTS.flatMap((p) => p.pool))];
    // 生き物ガチャ限定種は見るだけ（達成報酬なし：コンプガチャ規制のため）
    const gacha = CREATURES.filter((c) => c.gacha && !c.visit).map((c) => c.id);
    const visit = CREATURES.filter((c) => c.visit).map((c) => c.id); // 水族館スタンプ限定種も同じ（現地に行けない人がいるため）
    const promo = CREATURES.filter((c) => c.promo).map((c) => c.id); // 配布コードの限定種も同じ（受け取れなかった人がいるため）
    // 採取地の達成はウミウシを数えない（ウミウシ館の課金で捕れるようになるため。need が達成に要る種）
    return [...DESTINATIONS.map((d) => ({ id: d.id, name: d.name, ids: d.pool, need: rewardPool(d.pool), reward: d.cost * 5 })), { id: 'joint', name: tr('合同調査'), ids: joint, reward: 3000000 }, ...(gacha.length ? [{ id: 'gacha', name: tr('生き物ガチャ'), ids: gacha, reward: 0 }] : []), ...(visit.length ? [{ id: 'visit', name: tr('水族館スタンプ'), ids: visit, reward: 0 }] : []), ...(promo.length ? [{ id: 'promo', name: tr('プレゼント'), ids: promo, reward: 0 }] : [])];
  }

  /** 育成：在庫があるか展示している魚種を、ピースの多い順に */
  get growGroups() {
    const ex = this.expeditions;
    const shown = shownCounts(this.manager);
    const ids = CREATURES.filter((c) => ex.count(c.id) > 0 || shown(c.id) > 0)
      .sort((a, b) => b.rarity - a.rarity || ex.pieces(b.id) - ex.pieces(a.id)).map((c) => c.id); // レア度の高い順、同じならピースの多い順
    return [{ id: 'grow', name: tr('育てられる魚種（ピースの多い順）'), ids }];
  }

  _pop(id, col) {
    // 並び：和名 → 学名 → レア度など → 全長・水温 → 説明 → 星の育成 → 採取できる場所 → 受取拒否 → 色違い → 繁殖ロードマップ
    const c = getCreature(id);
    const sci = c.sci || c.aka ? `<small class="zk-sci">${c.sci ? `<i>${c.sci}</i>` : ''}${c.aka ? tr('{0}別名 {1}', [c.sci ? tr(' ・ ') : '', c.aka]) : ''}</small>` : '';
    const facts = `<div class="zk-note"><small>${tr('全長 {0} ・ {1}', [c.len >= 1 ? `${c.len}m` : `${Math.round(c.len * 100)}cm`, WATER[zoneOf(id)].label])}</small><small class="zk-text">${NOTES[id] ?? ''}</small></div>`;
    const road = this.backyard ? roadmapHtml(this.backyard.breeding, this.expeditions, id) : '';
    return `<div class="cg-pop" style="--tip:${((col + 0.5) / 4) * 100}%">${growPanel({ expeditions: this.expeditions, manager: this.manager, id, qty: this.qty, sub: sci, note: facts, after: zukanMap(id, this.economy.stage.level) + refuseRow(this.expeditions, id) + (this.backyard ? colorRow(this, id) : '') + road })}</div>`;
  }

  html() {
    const ex = this.expeditions;
    const seen = (id) => ex.seenCount(id) > 0;
    const counted = (c) => !c.retired && !c.gacha && !c.visit && !c.promo; // 発見数にガチャ・スタンプ限定種は数えない
    const total = CREATURES.filter((c) => seen(c.id) && counted(c)).length;
    if (this.pick && !seen(this.pick)) this.pick = null;
    // ジャンルのタブ（成長できる種・受け取れる達成報酬があるジャンルに赤い点）
    const genres = zukanGenres((c) => !c.retired || seen(c.id));
    const genre = findGenre(genres, this.genre) ?? genres[0];
    this.genre = genre?.key;
    const shown = shownCounts(this.manager); // 展示中の数は1回で数える（種ごとに館の物を全部見直さない）
    const canUp = (id) => seen(id) && ex.canLevelUp(id, shown(id));
    const claimable = this.groups.filter((g) => g.reward && !this.state.zukan.includes(g.id) && (g.need ?? g.ids).length && (g.need ?? g.ids).every(seen));
    const claims = new Set(claimable.flatMap((g) => g.need ?? g.ids));
    const dots = new Set(genres.flatMap((g) => [g, ...g.subs]).filter((g) => g.ids.some((id) => canUp(id) || claims.has(id))).map((g) => g.key));
    const own = new Set(genre?.ids);
    const inGenre = (id) => own.has(id);
    const mode = this.mode;
    // ジャンルと並べ方のタブは一覧の上に固定する（スクロールしても見える）
    const tabs = `<div class="gs-sticky">${genreTabs(genres, this.genre, this.previews, dots)}${modeTabs(mode, 'zk-mode', '', true)}</div>${subTabs(genres, this.genre, this.previews, dots)}`; // 小分類は一覧と一緒に動く
    if (mode === 'color') return tabs + colorSection(this, genre);
    const all = mode === 'star' ? this.starGroups : mode === 'grow' ? this.growGroups : this.groups;
    // 選んだジャンルの種だけにする（地域の達成は、その地域の全ジャンルがそろったかで決める）
    // まとまりの中はレア度の高い順（育成は growGroups で並べ済み）
    const list = all.map((g) => ({ ...g, all: g.need ?? g.ids, ids: mode === 'area' ? byRarity(g.ids.filter(inGenre)) : g.ids.filter(inGenre) })).filter((g) => g.ids.length || mode === 'grow');
    // 詳細のカードは、タップした地域の所に1つだけ出す（その地域が今の一覧に無ければ最初の1か所）
    const home = list.some((g) => g.id === this.pickGroup && g.ids.includes(this.pick)) ? this.pickGroup : null;
    let opened = false;
    const sections = list.map((g) => {
      const got = g.ids.filter(seen).length;
      const done = mode === 'area' && g.all.length > 0 && g.all.every(seen);
      const claimed = this.state.zukan.includes(g.id);
      const at = opened || (home && g.id !== home) ? -1 : g.ids.indexOf(this.pick);
      if (at >= 0) opened = true;
      const rowEnd = at >= 0 ? Math.min(g.ids.length - 1, Math.floor(at / 4) * 4 + 3) : -1;
      const cells = g.ids.map((id, i) => {
        const cell = seen(id)
          ? `<button class="zk-cell ${this.pick === id && (!home || g.id === home) ? 'sel' : ''}" data-act="zk-pick" data-id="${g.id}|${id}">${creatureThumb(this.previews, id, `<i class="oct-badge">${octagrams(ex.pieces(id), { mini: true })}</i>`)}${ex.canLevelUp(id, shown(id)) ? `<i class="zk-up" aria-label="${tr('成長できます')}"></i>` : ''}${ex.refuses(id) ? `<i class="zk-refuse">${tr('受取拒否')}</i>` : ''}<small>${getCreature(id).name}</small></button>`
          : `<div class="zk-cell unknown"><span>？</span><small>${tr('未発見')}</small></div>`;
        // マスと詳細のカードは1つずつ部品にする（シートが変わった所だけ差し替える。sheetPatch.js）
        return i === rowEnd ? part(cell) + part(this._pop(this.pick, at % 4)) : part(cell);
      }).join('');
      const reward = done && !claimed && g.reward ? `<button data-act="zk-claim" data-id="${g.id}" class="primary">${ib('take', tr('達成報酬'), `${yen(g.reward)} ＋ ${dia(EARN.place)}`)}</button>` : '';
      const count = mode === 'grow' ? tr('{0}種', [g.ids.length]) : `${got}/${g.ids.length}`;
      return `<h4 class="gs-sub">${g.name} ${count}${mode === 'area' && claimed ? tr(' ・ 達成') : ''}</h4><div class="zk-grid">${cells || `<p class="gs-empty">${tr('在庫か展示中の生き物がいません。')}</p>`}</div>${reward}`;
    });
    const hint = `<p class="gs-empty">${tr('魚種をタップすると、在庫の同じ魚種を使って育てられます。育つほど体が大きくなり、集客とランキングの点数が上がります。')}</p>`;
    const reward = [...RARITY_LIST].reverse().map((r) => `${RARITY_NAME[r]} ${yen(DISCOVERY_REWARD[r])}`).join(tr(' ・ '));
    const gGot = genre ? genre.ids.filter((id) => seen(id) && counted(getCreature(id))).length : 0;
    const gAll = genre ? genre.ids.filter((id) => counted(getCreature(id))).length : 0;
    const head = `<p class="gs-empty zk-head"><b>${gAll ? tr('{0} {1}/{2}種', [genre?.name ?? '', gGot, gAll]) : tr('{0} {1}種', [genre?.name ?? '', genre?.ids.length ?? 0])}</b> ${tr('・ 全体 {0}/{1}種 ・ 新種の報酬（{2}）', [total, CREATURES.filter(counted).length, reward])}</p>`;
    return `${tabs}${head}${mode === 'grow' ? hint : ''}${sections.join('')}`;
  }

  /** 数のスライダー（再描画しない） */
  input(el) {
    if (el.dataset.field === 'cg-qty') this.qty = updateQty(el);
  }

  act(act, id) {
    if (act === 'rf-open') {
      this.onRefuse?.(); // 設定の画面へ（main.js）
      return false;
    }
    if (act === 'zk-place') {
      this.onPlace?.(...id.split('|')); // 採取画面へ（main.js）
      return false;
    }
    if (refuseAct(this.expeditions, act, id)) return true;
    if (act === 'zk-pick') {
      const [group, cid] = id.includes('|') ? id.split('|') : [null, id];
      const same = this.pick === cid && this.pickGroup === group;
      this.pick = same ? null : cid;
      this.pickGroup = group;
      this.qty = 1;
    } else if (act === 'zk-mode') this.mode = ['star', 'grow', 'color'].includes(id) ? id : 'area';
    else if (act === 'zk-genre') {
      this.genre = nextGenre(this.genre, id);
      this.pick = null;
    }
    else if (act === 'cg-qty') this.qty = +id;
    else if (act === 'zk-grow') {
      if (growSpecies(this, id)) this.qty = 1;
    } else if (act === 'zk-claim') {
      const g = this.groups.find((x) => x.id === id);
      if (g?.reward && !this.state.zukan.includes(id)) {
        this.state.zukan.push(id);
        this.economy.earn(g.reward);
        this.wallet?.grant(EARN.place, tr('{0} の図鑑を達成', [g.name]));
        gain([{ kind: 'coin', n: g.reward }]); // ダイヤは wallet の 'granted' から同じ一覧に入る
      }
    } else return false;
    return true;
  }

  /** ほかの画面（水槽など）から、その魚種の育成カードを開く */
  focus(id) {
    this.mode = 'grow';
    this.genre = genreOf(id); // その種のいるジャンルを開く
    this.pick = id;
    this.qty = 1;
  }
}

/** イベント開催 */
export class EventView {
  constructor({ economy, state, monthly, previews, getStats, toast, onStart, items }) {
    Object.assign(this, { economy, state, monthly, previews, getStats, toast, onStart, items });
    this.ranking = null; // RankingView（main で設定）
    this.minigames = null; // MinigameView（main で設定）
    this.shots = null; // ShotFeedView（main で設定。ベストショット）
    this.tab = 'event';
  }

  /** 報酬は水族館の規模に合わせて増やす（Lv1 で1倍） */
  get scale() {
    return this.economy.stage.visitorFactor / 4;
  }

  /** 描き終えたあと（gameSheet.js） */
  afterRender(el) {
    if (this.tab === 'shot') this.shots?.afterRender(el);
  }

  /** 今月の特集：特集の生き物・ミッション・記念バッジ */
  _monthlyHtml() {
    const mo = this.monthly;
    mo.ensure();
    const t = mo.theme;
    const shown = new Set(mo.shownFeatured());
    const sec = (monthEnd() - Date.now()) / 1000;
    const left = sec >= 86400 ? tr('{0}日{1}時間', [Math.floor(sec / 86400), Math.floor((sec % 86400) / 3600)]) : span(sec);
    const cells = t.featured.map((id) => `<div class="mo-cell ${shown.has(id) ? 'on' : ''}">${creatureThumb(this.previews, id)}<small>${getCreature(id).name}</small>${shown.has(id) ? `<i>${tr('展示中')}</i>` : ''}</div>`).join('');
    const rows = mo.missions().map(({ mission: m, have, need, done, claimed }) => {
      const btn = claimed
        ? `<button disabled>${ib('check', tr('受け取り済み'))}</button>`
        : `<button data-act="mo-claim" data-id="${m.id}" class="primary" ${done ? '' : 'disabled'}>${ib('take', tr('受け取る'), `${yen(m.reward * this.scale)}${m.badge ? tr('＋記念バッジ') : ''}`)}</button>`;
      // 記念バッジ付きは報酬のボタンが長いので、ボタンを次の行の右に回す（狭い画面で名前と重ならない）
      return `<div class="gs-row${m.badge ? ' wrap mo-wide' : ''}"><div class="gs-info"><b>${m.text}</b><div class="mo-bar"><span style="width:${(have / need) * 100}%"></span></div><small>${have} / ${need}</small></div>${btn}</div>`;
    });
    const badges = this.state.badges?.length ? `<p class="mo-badges">${tr('記念バッジ：{0}', [this.state.badges.map((b) => `<span>🏅 ${esc(b)}</span>`).join('')])}</p>` : '';
    return `<div class="mo-card"><small>${tr('今月の特集 ・ 残り {0}', [left])}</small><b>${t.name}</b><small>${t.text}</small>
      <small class="mo-bonus">${tr('特集の生き物 {0}/{1}種を展示中 ・ 来館者 +{2}%', [shown.size, t.featured.length, Math.round((mo.bonus - 1) * 100)])}</small></div>
      <div class="mo-grid">${cells}</div>${rows.join('')}${badges}<h4 class="gs-sub">${tr('館内イベント')}</h4>`;
  }

  html() {
    const now = Date.now();
    const active = this.state.event?.until > now ? this.state.event : null;
    const stats = this.getStats();
    const head = active
      ? `<div class="st-sum"><b>${tr('開催中：{0}', [EVENTS.find((e) => e.id === active.id).name])}</b><small>${tr('残り')} <span data-until="${active.until}"></span></small></div>`
      : `<p class="gs-empty">${tr('開催中は来館者が増えます。同時に開けるのは1つです。')}</p>`;
    const rows = EVENTS.map((e) => {
      const cool = (this.state.cooldown[e.id] ?? 0) - now;
      const lack = e.need(stats);
      const card = cardFor(e.id);
      const have = this.items.count(card.id);
      const ok = !active && cool <= 0 && !lack && (have > 0 || this.items.wallet.canAfford(card.price));
      const note = lack || (cool > 0 ? tr('次の開催まで {0}', [span(cool / 1000)]) : tr('{0}分間 ・ 来館者 {1}倍', [e.minutes, e.mult]));
      return `<div class="gs-row"><div class="gs-info"><b>${e.name}</b><small>${e.text}</small><small>${note}</small></div><button data-act="event-start" data-id="${e.id}" class="primary" ${ok ? '' : 'disabled'}>${have ? ib('ticket', tr('カードで開催（所持{0}）', [have]), `×${have}`) : ib('ticket', tr('カードを買って開催'), dia(card.price))}</button></div>`;
    });
    const tab = (id, ic, label) => `<button data-act="ev-tab" data-id="${id}" class="${this.tab === id ? 'active' : ''}">${tabIb(ic, label)}</button>`;
    const tabs = this.ranking ? `<div class="sp-seg zk-mode ev-tabs${this.shots ? ' four' : ''}">${tab('event', 'event', tr('特集・イベント'))}${this.shots ? tab('shot', 'camera', tr('ベストショット')) : ''}${tab('rank', 'trophy', tr('ランキング'))}${this.minigames ? tab('mini', 'gamepad', tr('ミニゲーム')) : ''}</div>` : '';
    if (this.ranking && this.tab === 'rank') return tabs + this.ranking.html();
    if (this.minigames && this.tab === 'mini') return tabs + this.minigames.html();
    if (this.shots && this.tab === 'shot') return tabs + this.shots.html();
    return tabs + this._monthlyHtml() + head + rows.join('');
  }

  act(act, id) {
    if (act === 'ev-tab') {
      this.tab = ['rank', 'mini', 'shot'].includes(id) ? id : 'event';
      if (this.tab === 'rank') this.ranking?.load();
      if (this.tab === 'mini') this.minigames?.open();
      if (this.tab === 'shot') this.shots?.open();
      return true;
    }
    if (this.ranking?.act(act, id)) return true;
    if (this.minigames?.act(act, id)) return true;
    if (this.shots?.act(act, id)) return true;
    if (act === 'mo-claim') {
      const got = this.monthly.claim(id, this.scale);
      if (got) {
        this.economy.earn(got.money);
        this.items.add(cardFor('feeding').id); // 特集のミッションでイベントカードももらえる
        gain([{ kind: 'coin', n: got.money }, { kind: 'item', id: cardFor('feeding').id }, got.badge && { kind: 'badge', name: got.badge }]);
      }
      return true;
    }
    if (act !== 'event-start') return false;
    const e = EVENTS.find((x) => x.id === id);
    const now = Date.now();
    if (this.state.event?.until > now || e.need(this.getStats())) return true;
    // イベントはカードで開く（持っていなければダイヤで買って使う）
    this.items.use(cardFor(id).id, { buy: true }).then((ok) => {
      if (!ok) return;
      this.state.event = { id, until: now + e.minutes * 60000 };
      this.state.cooldown[id] = now + (e.minutes + 30) * 60000;
      this.onStart();
      this.toast(tr('{0} を開催しました', [e.name]));
    });
    return true;
  }
}
