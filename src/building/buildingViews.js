import { icon } from '../ui/icons.js';
import { confirmAttr } from '../ui/confirmClick.js';
import { ib, capIb } from '../ui/iconBtn.js';
import { PLAN_FLOORS, WING_FLOORS, SLUG_FLOORS, isExtraFloor, ZONES, ZONE_TYPE, MAX_ZONE_NAME, defaultZoneName, floorLabel, getZone } from './blueprint.js';
import { jobHtml, boostButton, timeNote } from './builder.js';
import { zoneSeconds } from '../management/buildTimes.js';
import { FLOOR_TYPES, WALL_TYPES } from '../room/roomData.js';

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
import { EXPAND_COST, EXPAND_SLOTS } from './backyardData.js';
import { RESEARCH, researchCost } from './backyardData.js';
import { coin as yen } from '../ui/currency.js';
import { t } from '../i18n/i18n.js';


/** 館内エリアの解放と、解放済みエリアの名前・床と壁の色 */
export class ZoneView {
  constructor({ economy, getUnlocked, onUnlock, getLook, onLook, getDefault, onDefault, onRename, builder }) {
    Object.assign(this, { economy, getUnlocked, onUnlock, getLook, onLook, getDefault, onDefault, onRename, builder });
    this.editing = null;
  }

  _editor(z) {
    const look = this.getLook(z.id);
    const indoor = z.type !== ZONE_TYPE.OUTDOOR;
    const color = (kind, label) => `<label class="zn-color">${label}<input type="color" data-field="zone-${kind}" data-id="${z.id}" value="${look[kind]}"></label>`;
    return `<div class="gs-row wrap zn-edit zn-span"><div class="gs-info"><b>${t('エリアの編集')}</b><small>${t('元の名前：{0}', [esc(defaultZoneName(z.id))])}</small></div>
      <div class="tv-name"><input id="zn-name" value="${esc(z.name)}" maxlength="${MAX_ZONE_NAME}" aria-label="${t('エリア名')}"><button data-act="zone-rename" data-id="${z.id}" class="primary">${ib('check', t('名前を変更'))}</button></div>
      <div class="zn-colors">${indoor ? `${color('floor', t('床の色'))}${color('wall', t('壁の色'))}${color('ceiling', t('天井の色'))}` : `<small>${t('屋外エリアは色を変えられません')}</small>`}</div>
      <div class="gs-btns">${indoor ? `<button data-act="zone-color-reset" ${confirmAttr({ title: t('全館の設定に戻す'), text: t('このエリアだけに決めた床・壁・天井の素材と色を消して、全館の設定に戻します。'), ok: t('元に戻す') })} data-id="${z.id}">${ib('restore', t('床・壁・天井を全館の設定に戻す'))}</button>` : ''}<button data-act="zone-edit-done">${ib('close', t('閉じる'))}</button></div></div>`;
  }

  /** 全館の標準の床・壁・天井。エリアごとに決めた所と、壁1枚ごとに決めた所は変わらず、決めていない所だけがこれに従う */
  _defaults() {
    const d = this.getDefault();
    const types = (kind, list) => `<div class="seg">${list.map((x) => `<button data-act="zone-default-type" data-id="${kind}:${x.id}" class="${d[kind].type === x.id ? 'active' : ''}">${x.label}</button>`).join('')}</div>`;
    const color = (kind) => `<input type="color" data-field="zone-default-${kind}" value="${d[kind].color}" aria-label="${t('色')}">`;
    const row = (label, body) => `<div class="zn-def-row"><b>${label}</b>${body}</div>`;
    return `<div class="st-sum zn-defaults"><div class="st-head"><b>${t('全館の標準')}</b></div>
      <small>${t('床・壁・天井の標準の色と質感です。エリアや壁を個別に変えた所はそのままで、変えていない所だけがここに従います。')}</small>
      ${row(t('床'), types('floor', FLOOR_TYPES) + color('floor'))}
      ${row(t('壁'), types('wall', WALL_TYPES) + color('wall'))}
      ${row(t('天井'), color('ceiling'))}</div>`;
  }

  html() {
    const unlocked = this.getUnlocked();
    const level = this.economy.stage.level;
    // 地下展示室・別館は、解放済みのものだけ並べる（解放はレイアウト編集の「増築」タブから）
    const wings = [...WING_FLOORS, ...SLUG_FLOORS].filter((f) => isExtraFloor(f) && ZONES.some((z) => z.floor === f && unlocked.has(z.id)));
    const rows = [...PLAN_FLOORS, ...wings].map((floor) => {
      const items = ZONES.filter((z) => z.floor === floor && (!z.annex || unlocked.has(z.id))).map((z) => {
        const outdoor = z.type === ZONE_TYPE.OUTDOOR;
        if (unlocked.has(z.id)) {
          // 解放済み：床・壁の色見本つき。タップで名前と色の編集を下に開く
          const look = this.getLook(z.id);
          const swatch = outdoor ? '<i class="zn-sw out"></i>' : `<i class="zn-sw" data-zone="${z.id}" style="--f:${look.floor};--w:${look.wall}"></i>`;
          const tile = `<button class="zn-tile ${this.editing === z.id ? 'active' : ''}" data-act="zone-edit" data-id="${z.id}">${swatch}<b>${esc(z.name)}</b><small>${z.text}</small><span class="zn-tag">${ib('pencil', t('編集'))}</span></button>`;
          return this.editing === z.id ? tile + this._editor(z) : tile;
        }
        const lack = z.stage > level ? (z.wing ? t('レベル{0}で建設できます', [z.stage]) : t('ステージ{0}で解放', [z.stage])) : z.requires && !unlocked.has(z.requires) ? t('先に{0}を解放', [esc(getZone(z.requires).name)]) : '';
        const job = this.builder?.job('zone', z.id);
        const head = `<i class="zn-sw lock"></i><b>${esc(z.name)}</b><small>${z.text}</small>`;
        if (job) return `<div class="zn-tile building">${head}${jobHtml(job)}${boostButton(job)}</div>`;
        const ok = !lack && this.economy.canAfford(z.cost);
        return `<div class="zn-tile locked">${head}${lack ? `<span class="zn-tag">${icon('lock', 12)} ${lack}</span>` : ''}<button data-act="zone-open" data-id="${z.id}" class="primary" ${ok ? '' : 'disabled'}>${ib(z.wing ? 'hammer' : 'unlock', z.wing ? (z.requires ? t('増築') : t('建設')) : t('解放'), `${yen(z.cost)}${timeNote(zoneSeconds(z))}`)}</button></div>`;
      });
      return `<h4 class="gs-sub">${floorLabel(floor)}</h4><div class="zn-grid">${items.join('')}</div>`;
    });
    const pen = this.seaPen;
    return this._defaults() + rows.join('') + `<p class="gs-empty">${t('地下展示室・別館・屋外生け簀の増築は、レイアウト編集の「増築」タブから行えます。')}</p>`;
  }

  /** 色の選択はその場で建物に反映する */
  input(el) {
    const f = el.dataset.field;
    if (f?.startsWith('zone-default-')) {
      this.onDefault(f.slice(13), 'color', el.value);
      // エリアの色見本も、標準に従っている所はその場で合わせる（描き直すと色の選択が閉じる）
      for (const sw of el.ownerDocument.querySelectorAll('.zn-sw[data-zone]')) {
        const look = this.getLook(sw.dataset.zone);
        sw.style.setProperty('--f', look.floor);
        sw.style.setProperty('--w', look.wall);
      }
      return;
    }
    if (f === 'zone-floor' || f === 'zone-wall' || f === 'zone-ceiling') this.onLook(el.dataset.id, f.slice(5), el.value);
  }

  act(act, id, b) {
    if (act === 'zone-edit') this.editing = this.editing === id ? null : id;
    else if (act === 'zone-edit-done') this.editing = null;
    else if (act === 'zone-rename') this.onRename(id, b?.closest('.gs-list')?.querySelector('#zn-name')?.value ?? '');
    else if (act === 'zone-color-reset') this.onLook(id, null);
    else if (act === 'zone-default-type') {
      const [kind, type] = id.split(':');
      this.onDefault(kind, 'type', type);
    }
    if (act.startsWith('zone-') && act !== 'zone-open') return true;
    if (act === 'build-boost') {
      const [kind, jid] = id.split('|');
      this.builder?.boost(kind, jid);
      return true;
    }
    if (act !== 'zone-open') return false;
    this.onUnlock(id); // 払いと工事は builder（main.js）
    return true;
  }
}

/** バックヤード：魚の保持と研究。繁殖は繁殖施設（breeding/breedView.js）で行う */
export class BackyardView {
  constructor({ backyard, expeditions, economy }) {
    Object.assign(this, { backyard, expeditions, economy });
  }

  html() {
    const b = this.backyard;
    const research = RESEARCH.map((r) => {
      const lv = b.level(r.id);
      const cost = researchCost(lv);
      const max = cost == null;
      return `<div class="gs-row"><div class="gs-info"><b>${r.name} Lv${lv}</b><small>${r.text}</small></div>${max ? `<span class="zn-open">${t('最大（Lv100）')}</span>` : `<button data-act="lab-up" data-id="${r.id}" class="primary" ${b.points >= cost ? '' : 'disabled'}>${ib('lab', t('研究'), `${cost}pt`)}</button>`}</div>`;
    });
    const hold = this.expeditions;
    const holding = `<div class="st-sum"><div class="st-head"><b>${t('魚の保持 {0}/{1}枠', [hold.usedSlots, b.capacity])}</b><small>${t('拡張 {0}回', [b.expansions])}</small></div>
        <div class="st-bar"><i style="width:${Math.min(100, (hold.usedSlots / b.capacity) * 100)}%"></i></div>
        <small>${t('建物のレベル、地下の予備水槽、拡張工事で増えます。満杯だと捕れた魚を放流します。')}</small>
        <button data-act="hold-expand" class="primary" ${this.economy.canAfford(EXPAND_COST) ? '' : 'disabled'}>${ib('expand', t('拡張工事'), `+${EXPAND_SLOTS} ・ ${yen(EXPAND_COST)}`)}</button></div>`;
    return `${holding}<div class="st-sum"><div class="st-head"><b>${t('研究ポイント {0}pt', [Math.floor(b.points)])}</b><small>${t('{0}pt/分', [b.ratePerMin.toFixed(1)])}</small></div>
        <small>${t('研究室 {0}室 ・ 研究員 {1}人', [b.labCount, b.researchers])}</small>
        ${b.labCount ? '' : `<em class="gs-alert">${t('レイアウトでバックヤードに研究室を設置してください')}</em>`}
        ${b.labCount > b.researchers ? `<em class="gs-alert">${t('スタッフから研究員を配置してください')}</em>` : ''}</div>
      <h4 class="gs-sub">${t('研究')}</h4>${research.join('')}
      <button data-act="open-breed" class="primary tv-wide">${capIb('capsule', t('繁殖施設を開く'))}</button>`;
  }

  act(act, id) {
    const b = this.backyard;
    if (act === 'hold-expand') {
      if (this.economy.spend(EXPAND_COST)) b.expand();
    } else if (act === 'lab-up') b.upgrade(id);
    else if (act === 'open-breed') {
      this.onBreed?.();
      return false;
    } else return false;
    return true;
  }
}
