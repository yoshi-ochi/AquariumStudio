import { installConfirm } from './ui/confirmClick.js';
import './style.css';
import './breeding/breed.css';
import '@fontsource/m-plus-rounded-1c/500.css';
import '@fontsource/m-plus-rounded-1c/700.css';
import './ui/theme.css';
import './ui/iconBtn.css';
import * as THREE from 'three';
import { SceneManager } from './core/scene.js';
import { QUALITY, setLowQuality } from './core/quality.js';
import { CameraController } from './core/controls.js';
import { generatePreviews } from './core/previewRenderer.js';
import { SKIN_SAMPLES, sampleKey, buildSkinSample } from './decor/skinSample.js';
import { loadThumbManifest, splitThumbs, takeCachedShots, keepShots, putShot } from './core/thumbCache.js';
import { Economy } from './management/economy.js';
import { Inventory } from './management/inventory.js';
import { HALL_DEFS, INTERIOR_DEFS, ALL_DEFS, CATEGORY, getDef } from './tanks/tankData.js';
import { buildObject, disposeObject } from './tanks/tankBuilder.js';
import { setSwayTime } from './flora/floraMaterial.js';
import { TankManager } from './tanks/tankManager.js';
import { setRockEdit } from './tanks/rockLod.js';
import { viewCover } from './core/viewCover.js';
import { TankCustomizer, format as formatParam } from './tanks/tankCustom.js';
import { HallInteraction } from './interaction/hallInteraction.js';
import { InteriorInteraction } from './interaction/interiorInteraction.js';
import { ViewInteraction } from './interaction/viewInteraction.js';
import { LightInteraction } from './interaction/lightInteraction.js';
import { updateCaustics } from './tanks/sandLook.js';
import { InteriorCamera } from './interior/interiorCamera.js';
import { Room } from './room/room.js';
import { CELL, FloorPlan } from './room/floorPlan.js';
import { setRoomWalls } from './room/wallLook.js';
import { defaultRoomSettings, defaultLight, normalizeLight, zoneLookOf, setZoneLook } from './room/roomData.js';
import { findRunByKey, hallRuns, placeEmbedded, holesFor, inPartWall } from './room/embed.js';
import { PartWalls } from './room/partWalls.js';
import { SkyTanks } from './room/skyTanks.js';
import { normalizeLook } from './tanks/tankLook.js';
import { flowPatch } from './tanks/tankFlowUi.js';
import { poolLandPatch } from './tanks/landUi.js';
import { Splash, splashButton } from './ui/splash.js';
import { beginBoot, bootShown, lightBoot } from './core/bootGuard.js';
import { Catalog } from './ui/catalog.js';
import { hostsFirst } from './ui/hostCards.js';
import { AppShell } from './ui/shell.js';
import { RoomPanel } from './ui/roomPanel.js';
import { WallPicker } from './interaction/wallPicker.js';
import { toast } from './ui/toast.js';
import { gain, setRewardPreviews, rewardBusy, creatureGains } from './ui/rewardReveal.js';
import { setupRenderSettings } from './ui/renderSettings.js';
import { setupAudioSettings } from './ui/audioSettings.js';
import { setupNoticeSettings } from './ui/noticeSettings.js';
import { setupNotices } from './notify/setupNotices.js';
import { createSound } from './audio/sound.js';
import { setupSchoolLab } from './expedition/school/schoolLab.js';
import { segToggle } from './ui/segToggle.js';
import { WAVE_PARAMS, bakeWaves, waveCacheKey } from './water/waveBaker.js';
import { loadCached, saveCached, loadShipped } from './water/waveCache.js';
import { setWaveData, updateWater } from './water/waterSurface.js';
import { LAYOUT_VERSION } from './io/layoutIO.js';
import { writeJournal, writeJournalLater, markJournalSynced, pendingJournal } from './online/localJournal.js';
import { ShareApi, sendUrl } from './share/shareTank.js';
import { shareUrl } from './share/shareData.js';
import { choose, askConfirm } from './ui/dialog.js';
import { Online } from './online/online.js';
import { countPageView } from './online/pageView.js';
import { AutoSave } from './online/autoSave.js';
import { AccountPanel } from './ui/accountPanel.js';
import { runLoginGate } from './ui/loginGate.js';
import { showNewSpecies } from './ui/newSpecies.js';
import { coin } from './ui/currency.js';
import { watchScrollReset } from './ui/scrollReset.js';
import { Hud } from './ui/hud.js';
import { BottomNav } from './ui/bottomNav.js';
import { GameSheet } from './ui/gameSheet.js';
import { ExpeditionView } from './ui/expeditionViews.js';
import { CreatureView } from './ui/creatureView.js';
import { StockView } from './ui/stockView.js';
import { useCatchItem } from './ui/catchUse.js';
import { showVisitSplash } from './ui/visitSplash.js';
import { startLiveUpdate, updateOnLaunch, liveUpdateBooted, liveUpdateBootFailed, reloadApp } from './app/liveUpdate.js';
import { createVisitWalk } from './visit/visitWalk.js';
import { createShot } from './shot/shotMode.js';
import { createShotBoard } from './shot/shotBoard.js';
import { ShotApi } from './shot/shotApi.js';
import { welcomeBack } from './ui/welcomeBack.js';
import { Expeditions } from './expedition/expeditions.js';
import { Operations } from './management/operations.js';
import { CleanView, StaffView, ShopView } from './ui/opsViews.js';
import { finishCleaning, needsCleaning } from './tanks/tankCleaning.js';
import { icon } from './ui/icons.js';
import { ib, setIb, fillIcons, esc } from './ui/iconBtn.js';
import { AllianceApi } from './online/allianceApi.js';
import { AllianceView } from './ui/allianceView.js';
import { newToken } from './ui/allianceClaims.js';
import { MapPage } from './ui/mapPage.js';
import { LifeSystems } from './game/lifeSystems.js';
import { BUILDING_VERSION, STORY_H, FLOOR_COUNT, START_ZONES, ATRIUM_TANK_POS, BASEMENT, isWing, isExtraFloor, isSlugFloor, SLUG_RECT, floorLevel, wingCount, slugCount, floorOrder, DEFAULT_LAYOUT, LAYOUT, WALL_EDITS, zonesUpToLevel, getZone, setLayout, setWallEdits, setZoneNames, zoneAt, zoneCenter, ZONES, floorLabel, GRID_X, GRID_Z0, CELL_SIZE } from './building/blueprint.js';
import { ViewModes } from './building/viewModes.js';
import { buildLowerShell, buildWingShell, disposeShell } from './building/exterior.js';
import { OutdoorScenery } from './building/outdoorScenery.js';
import { WallInteraction } from './interaction/wallInteraction.js';
import { pickLayout } from './ui/layoutPicker.js';
import { ZoneLabels } from './building/zoneLabels.js';
import { DolphinPool } from './building/dolphinPool.js';
import { SeaPen } from './building/seaPen.js';
import { researchBonus } from './building/backyardData.js';
import { SeaPenScene } from './building/seaPenScene.js';
import { SeaPenView } from './ui/seaPenView.js';
import { PoolView } from './ui/poolView.js';
import { DinerView } from './ui/dinerView.js';
import { ShopTabs } from './ui/shopTabs.js';
import { RefuseView } from './ui/refuseView.js';
import { setupRefusePrompt } from './ui/refusePrompt.js';
import { ExpandPanel } from './ui/expandPanel.js';
import { ZoneView } from './building/buildingViews.js';
import { migrateToLayout, relocateInvalid, migrateLayoutV4, migrateGridV5, migrateGridV6, migrateWingV6, zonesForLegacyStage } from './building/migrate.js';
import { FishingScene } from './expedition/fishingScene.js';
import { zoneOf } from './expedition/husbandry.js';
import { isSlugId } from './expedition/slugMode.js';
import { isHungry } from './expedition/husbandry.js';
import { allianceBonus, allianceLevel } from './expedition/creatureData.js';
import { CREATURES, DESTINATIONS, DEFAULT_HOME, relocateCost } from './expedition/creatureData.js';
import { setGrowthSource } from './expedition/growth.js';
import { buildCreature } from './expedition/creatureBuilder.js';
import { loadCreatureConfig } from './expedition/creatureConfig.js';
import { loadRemoteContent } from './content/remoteContent.js';
import { installHoldRepeat } from './ui/holdRepeat.js';
import { applyCreatureReset, CREATURE_RESET } from './online/betaReset.js';
import { TankView } from './ui/tankView.js';
import { TankShots } from './tanks/tankShots.js';
import { BuildView } from './ui/buildView.js';
import { MailView } from './ui/mailView.js';
import { Tutorial } from './ui/tutorial.js';
import { Guide } from './ui/guide.js';
import { RankingView } from './ui/rankingView.js';
import { Minigames } from './minigames/minigames.js';
import { MinigameApi } from './online/minigameApi.js';
import { MinigamePlayer } from './ui/minigamePlayer.js';
import { MinigameView } from './ui/minigameView.js';
import { BuildInPlace } from './interaction/buildInPlace.js';
import { GroupMover } from './interaction/groupMover.js';
import { GroupRemover } from './interaction/groupRemover.js';
import { Renovator } from './interaction/renovator.js';
import { setCustomHandler, registerCustomIds } from './tanks/customTanks.js';
import { touchAppeal } from './tanks/appealVersion.js';
import { tankLabel } from './tanks/tankLabel.js';
import { prebuildRocks, clearPrebuiltRocks } from './tanks/rockPrebuild.js';
import { Wallet } from './management/wallet.js';
import { Items } from './management/items.js';
import { Construction } from './management/construction.js';
import { PASS } from './management/walletData.js';
import { Builder } from './building/builder.js';
import { Daily } from './game/daily.js';
import { showLoginBonus } from './ui/loginBonus.js';
import { showGuestNotice } from './ui/guestNotice.js';
import { MissionView } from './ui/missionView.js';
import { OFFLINE_MAX_HOURS } from './game/gameData.js';
import { Purchases } from './online/purchases.js';
import { StoreView } from './ui/storeView.js';
import { Gacha } from './gacha/gacha.js';
import { Decor } from './decor/decor.js';
import { countDecorUse } from './decor/decorUse.js';
import { COUNT_FROM, byCount } from './decor/decorData.js';
import { Reserve } from './reserve/reserve.js';
import { ReserveView } from './reserve/reserveView.js';
import { FieldView } from './reserve/fieldView.js';
import { returnTankToStock } from './breeding/variants.js';
import { FryButton } from './breeding/fryButton.js';
import { setVariantShotsReady } from './breeding/variantShots.js';
import { setBreedShotsReady } from './breeding/shotQueue.js';
import { NurseryTanks } from './breeding/nurseryTanks.js';
import { GachaView } from './ui/gachaView.js';
import { StampView } from './ui/stampView.js';
import { StampBook } from './stamps/stampBook.js';
import { startNews, deliverNews } from './online/news.js';
import { t as tr, LOCALE, lang, LANGS, setLang } from './i18n/i18n.js';

countPageView('game'); // Web版を開いた回数（日ごとの合計。supabase/page_views.sql）

fillIcons();
installConfirm(); // index.html に直接書いたボタンの中身

const $ = (id) => document.getElementById(id);
const MIN_SPLASH_MS = 1800;
const POOL_APPEAL = 30; // プールの設備そのものの魅力（生き物は展示した分を別に数える）
const OUTDOOR_APPEAL = { marine: 60, store: 20, diner: 30 };
const THEME_BONUS = 1.25;
const HINT = {
  home: tr('水槽をタップすると名前・展示生物・エサ・掃除を管理できます ・ ドラッグで回転 / 2本指でズーム'),
  pick: tr('編集する部屋をタップしてください（真上から見た部屋で編集します）'),
  hall: tr('タップで選択・ドラッグで移動 ・ 何もない所のドラッグで画面を移動 / 2本指でズーム'),
  place: tr('床をタップして設置 ・ もう一度カードを押すとキャンセル'),
  interior: tr('ドラッグで移動（岩の上にも積める）・ はみ出した部分はガラス面でカット'),
  grow: tr('パネルの説明どおりに本体をドラッグ ・ 2本指で視点操作'),
};

// 古いブラウザ向け：角丸の描画を四角で代用する
CanvasRenderingContext2D.prototype.roundRect ??= function roundRect(x, y, w, h) {
  this.rect(x, y, w, h);
};

async function boot() {
  const startedAt = performance.now();
  startLiveUpdate(); // iPhone アプリ：この版で起動できたと知らせる（src/app/liveUpdate.js）
  installHoldRepeat(); // 出資・＋−などのボタンは長押しで連続タップ
  const guard = beginBoot(); // 起動の途中で続けて落ちていたら、軽い起動にする（core/bootGuard.js）
  if (lightBoot && !QUALITY.low) setLowQuality(true);
  const splash = new Splash({ root: $('splash'), canvas: $('splash-canvas'), bar: $('splash-bar'), label: $('splash-label'), still: lightBoot });
  // iPhone アプリ：新しい版があれば、重い準備の前に取って切り替える（切り替えるときはここで読み込み直す。Web版は素通り）
  await updateOnLaunch((r) => splash.step('latest', r, tr('データを読み込み中… {0}%', [Math.round(r * 100)])));

  // 軽い起動でも落ち続けるときは、自動では始めない（新しい版は上で受け取れるので、直った版が出れば抜けられる）
  if (guard.stop) await splash.ask(tr('起動の途中で続けて止まりました。ほかのアプリを閉じるか、端末を再起動してからお試しください。'), tr('もう一度起動する'));

  // ---- コア -----------------------------------------------------------------
  const sceneMgr = new SceneManager($('viewport'));
  // 水槽の一覧（掃除）に出す写真。撮れたら開いている一覧を描き直す（まとめて1回）
  let shotRedraw = 0;
  const tankShots = new TankShots(sceneMgr.renderer, {
    onShot: () => {
      clearTimeout(shotRedraw);
      shotRedraw = setTimeout(() => gameSheet.view === 'clean' && gameSheet.render(), 200);
    },
  });
  const cameraCtl = new CameraController(sceneMgr.camera, sceneMgr.renderer.domElement);
  const economy = new Economy();
  const inventory = new Inventory();
  const expeditions = new Expeditions();
  setGrowthSource((id) => expeditions.pieces(id)); // 展示の大きさ・集客は在庫側の成長（ピース）で決める
  const ops = new Operations();
  // ダイヤ・アイテム・建築の工事（docs/monetization.md）
  const wallet = new Wallet({ economy });
  const items = new Items({ wallet });
  const construction = new Construction();
  const gacha = new Gacha({ expeditions });
  const stamps = new StampBook({ expeditions }); // 現実の水族館のスタンプ帳（src/stamps）
  const decor = new Decor({ economy, wallet, getUse: () => countDecorUse(manager.objects.values(), roomSettings.lights) }); // 内装ガチャのデザイン・館内オブジェと大型流木
  const reserve = new Reserve({ economy, wallet }); // Lv6 の環境保護区
  expeditions.getBonusTeams = () => wallet.extraTeams();
  wallet.addEventListener('payfail', (e) => toast(e.detail, { error: true }));
  wallet.addEventListener('granted', (e) => gain([{ kind: 'dia', n: e.detail.n, note: e.detail.reason }]));
  let home = null; // 自分の立地 { lat, lon }
  const manager = new TankManager(sceneMgr.scene);
  const room = new Room(sceneMgr.scene, sceneMgr);
  let roomSettings = defaultRoomSettings();

  // ---- 事前準備（スプラッシュの裏で）：サムネイル撮影と水面モーション ----------
  // 配信サムネイル（GitHub Pages）を使い、無い物・形が変わった物だけ端末で撮影する
  // 管理者が編集した生物の設定（レア度・採取地・成長など）を先に反映する
  splash.step('data', 0, tr('生き物のデータを読み込み中…'));
  await loadRemoteContent(); // アプリに入っていない新しい生き物を取り寄せる（管理者設定より前）
  await loadCreatureConfig();
  const manifest = await loadThumbManifest();
  const objThumbs = splitThumbs('d', ALL_DEFS, manifest);
  const fishThumbs = splitThumbs('c', CREATURES, manifest);
  const skinThumbs = splitThumbs('s', SKIN_SAMPLES, manifest);
  const previews = objThumbs.urls;
  for (const [id, url] of fishThumbs.urls) previews.set(`creature:${id}`, url);
  setRewardPreviews(previews);
  // 配信画像が無い物は、前に端末で撮って保存した画像を使う（2回目からの起動を速くする）
  const objLocal = await takeCachedShots('d', objThumbs.missing);
  const fishLocal = await takeCachedShots('c', fishThumbs.missing);
  for (const [id, url] of objLocal.cached) putShot(previews, id, url);
  for (const [id, url] of fishLocal.cached) putShot(previews, `creature:${id}`, url);
  const skinLocal = await takeCachedShots('s', skinThumbs.missing);
  const putSkin = (d, url) => url && putShot(previews, sampleKey(d), url);
  for (const d of SKIN_SAMPLES) putSkin(d, skinThumbs.urls.get(d.id) ?? skinLocal.cached.get(d.id));
  const shoot = objLocal.rest.length + fishLocal.rest.length + skinLocal.rest.length;
  splash.step('shots', 0);
  const progress = (off) => (i, n, def) => splash.step('shots', (off + i) / shoot, tr('{0} を撮影中… ({1}/{2})', [def.name, off + i, shoot]));
  const objShots = await generatePreviews(objLocal.rest, buildObject, { dispose: disposeObject, onProgress: progress(0) });
  for (const [id, url] of objShots) putShot(previews, id, url);
  const creatureShots = await generatePreviews(fishLocal.rest, buildCreature, { dispose: disposeObject, transparent: true, onProgress: progress(objLocal.rest.length) });
  for (const [id, url] of creatureShots) putShot(previews, `creature:${id}`, url);
  if (skinLocal.rest.length) {
    const shots = await generatePreviews(skinLocal.rest, buildSkinSample, { dispose: disposeObject, onProgress: progress(objLocal.rest.length + fishLocal.rest.length) });
    for (const d of skinLocal.rest) putSkin(d, shots.get(d.id));
    keepShots('s', skinLocal.rest, shots);
  }
  keepShots('d', objLocal.rest, objShots);
  keepShots('c', fishLocal.rest, creatureShots);
  const waveKey = waveCacheKey();
  // 水面の動き：端末に保存した物 → 配信している計算済みの物（public/waves）→ 端末で計算、の順
  splash.step('waves', 0, tr('水面の動きを読み込み中…'));
  let waves = await loadCached(waveKey);
  if (!waves) {
    waves = await loadShipped(waveKey);
    if (!waves) waves = await bakeWaves(WAVE_PARAMS, (r) => splash.step('waves', r, tr('水面の動きを計算中…')));
    await saveCached(waveKey, waves);
  }
  setWaveData(waves);
  splash.step('setup', 0, tr('水族館を準備中…'));

  // ---- 部屋 -----------------------------------------------------------------
  let wallsDirty = false;
  let unlocked = new Set(START_ZONES); // 解放済みのエリア
  let slugOwned = false; // ウミウシ館の権利（purchases.js。セーブを読み直してもウミウシ館1Fを戻す）
  const zoneLabels = new ZoneLabels(sceneMgr.scene);
  const pool = new DolphinPool(sceneMgr.scene);
  const scenery = new OutdoorScenery(sceneMgr.scene);
  // 屋外生け簀（レベル5で解放。100m×100m を区切って展示）
  const seaPen = new SeaPen();
  const penScene = new SeaPenScene(sceneMgr.scene, seaPen);
  pool.isOpen = () => unlocked.has('pool');
  manager.extraExhibitAppeal = () => seaPen.appeal() + pool.appeal();
  manager.extraExhibits = () => [...seaPen.exhibits, pool.exhibit, ...reserve.exhibits];
  manager.themeBonus = (tank) => {
    const theme = zoneAt(tank.userData.floor, tank.position.x, tank.position.z)?.theme;
    const ids = Object.keys(tank.userData.creatures ?? {});
    // ウミウシ館（theme 'slug'）はウミウシだけの水槽
    return theme && ids.length && ids.every((id) => (theme === 'slug' ? isSlugId(id) : zoneOf(id) === theme)) ? THEME_BONUS : 1;
  };
  /** 大水槽ホールを解放したら、最初の1回だけ吹き抜けの大水槽を据え付ける（撤去・移動は自由） */
  function ensureAtriumTank() {
    if (!unlocked.has('atrium') || roomSettings.atriumGiven) return;
    roomSettings.atriumGiven = true;
    if ([...manager.objects.values()].some((o) => manager.defOf(o).atrium) || inventory.count('atriumTank') > 0) return;
    manager.add('atriumTank', { ...ATRIUM_TANK_POS, floor: 0 });
    manager.setFloor(economy.floor);
  }
  /** 階段で行ける上下の階（なければ null） */
  function stairsTo(floor, dir) {
    // ウミウシ館だけの階（3F 以上）は、ウミウシ館の中だけでつながる（本館・別館の階段からは行かない）
    const slugOnly = isSlugFloor(floor);
    const list = floorOrder(unlocked).filter((f) => (f === floor || ZONES.some((z) => z.floor === f && unlocked.has(z.id))) && (slugOnly ? !isWing(f) : !isSlugFloor(f))).sort((a, b) => floorLevel(a) - floorLevel(b));
    const k = list.indexOf(floor) + (dir === 'up' ? 1 : -1);
    return list.indexOf(floor) < 0 || k < 0 || k >= list.length ? null : list[k];
  }
  /** 階段をタップしたときの、上下の階へ移動するメニュー（タップした位置に出す） */
  function openStairsMenu(stairs, e) {
    let pop = document.getElementById('stairs-pop');
    if (!pop) {
      pop = document.createElement('div');
      pop.id = 'stairs-pop';
      document.body.append(pop);
      pop.addEventListener('click', (ev) => {
        const b = ev.target.closest('button[data-floor]');
        pop.hidden = true;
        if (b) views.goFloor(+b.dataset.floor);
      });
      document.addEventListener('pointerdown', (ev) => !ev.target.closest('#stairs-pop') && (pop.hidden = true));
    }
    const item = (dir) => {
      const to = stairsTo(stairs.userData.floor, dir);
      return to == null ? '' : `<button data-floor="${to}">${ib(dir, tr('{0}へ', [floorLabel(to)]), floorLabel(to))}</button>`;
    };
    const items = item('up') + item('down');
    pop.innerHTML = `<b>${tr('階段')}</b>${items || `<small>${tr('ほかの階はまだありません')}</small>`}`;
    pop.style.left = `${Math.min(e.clientX, innerWidth - 150)}px`;
    pop.style.top = `${Math.min(e.clientY, innerHeight - 130)}px`;
    pop.hidden = false;
  }
  /** 埋め込み水槽を壁に合わせ直し、穴あきの壁を作り直す */
  function refreshRoom() {
    const runs = hallRuns(room.plan, manager); // 部屋の壁と、置いた「壁」
    const holes = [];
    for (const tank of manager.embeddedObjects()) {
      const def = manager.defOf(tank);
      const e = tank.userData.embed;
      const run = findRunByKey(runs, e.key, e.along);
      if (run && run.key !== e.key) e.key = run.key; // 壁の種類が変わった（外壁 → 仕切り壁など）
      if (run && placeEmbedded(tank, def, run, e)) {
        holes.push(...holesFor(def, e, run, runs));
      } else if (def.wallMount) {
        manager.remove(tank);
        economy.earn(def.price);
        toast(tr('{0} の取り付け先の壁がなくなったため、撤去しました（全額返金）', [def.name]));
      } else {
        delete tank.userData.embed;
        const b = room.plan.bounds(CELL.FLOOR);
        if (inPartWall(e)) tank.position.y = 0; // 置いた「壁」を撤去した：その場の床へ下ろす
        else tank.position.set(b.cx, 0, b.cz);
        toast(tr('{0} の埋め込み先の壁がなくなったため、床に戻しました', [def.name]));
      }
    }
    manager.refreshElevations();
    room.rebuild(holes);
    wallsDirty = false;
  }
  let afterApplyRoom = () => {}; // 館内編集の十字線など（操作の準備ができてから差し替える）
  function applyRoom(reframe) {
    // 別館と一緒にできるエリア（連絡通路）
    for (const z of ZONES) if (z.auto && unlocked.has(z.auto)) unlocked.add(z.id);
    room.setStage(economy.stage, economy.floor, unlocked);
    pool.setLayout();
    penScene.setLayout();
    zoneLabels.update(economy.floor, unlocked);
    const under = economy.floor === BASEMENT; // 地下では屋外（プール・景観・生け簀）を出さない
    room.setUnderground(under);
    pool.setUnlocked(unlocked.has('pool') && !under);
    scenery.group.visible = !under;
    penScene.setVisible(!under);
    scenery.sync(LAYOUT.id, unlocked);
    manager.extraAppeal = (unlocked.has('pool') ? POOL_APPEAL : 0) + Object.entries(OUTDOOR_APPEAL).reduce((s, [id, n]) => s + (unlocked.has(id) ? n : 0), 0);
    ensureAtriumTank();
    room.applyLook(roomSettings);
    room.setLights(roomSettings.lights);
    refreshRoom();
    afterApplyRoom();
    syncGround();
    if (reframe) cameraCtl.frameBounds(room.plan.bounds(CELL.FLOOR));
  }

  // ---- 上の階の表示：今の階を床の高さ0に置いたまま、地面・屋外・下の階の外壁を階の高さだけ下げる ----
  // 下の階の外壁と別館の外観は、間取り・階・建てた階数が変わったときに作り直す（起動時の間取りのまま残さない）
  let lowerShell = null;
  let wingShell = null;
  let viewMode = 'floor'; // 表示の切り替え（ViewModes の mode）
  function syncGround() {
    const floorView = viewMode === 'floor';
    const level = floorLevel(economy.floor);
    const drop = floorView && level > 0 ? level * STORY_H : 0;
    room.grass.position.y = -0.03 - drop;
    for (const g of [scenery.group, pool.group, penScene.group]) g.position.y = -drop;
    // 下の階の外壁（地面からの高さが分かるように）。いちばん上が今の階の床の高さ
    const levels = Math.max(1, Math.min(level, FLOOR_COUNT));
    const shellKey = `${LAYOUT.id}:${levels}:${level >= FLOOR_COUNT}`;
    if (drop > 0 && lowerShell?.userData.key !== shellKey) {
      if (lowerShell) disposeShell(lowerShell);
      lowerShell = buildLowerShell(levels, level >= FLOOR_COUNT);
      lowerShell.userData.key = shellKey;
      sceneMgr.scene.add(lowerShell);
    }
    if (lowerShell) {
      lowerShell.visible = drop > 0;
      lowerShell.position.y = -drop;
    }
    // 別館は今の階より下の階だけ外観を出す（今の階は館内として表示している）。今の階にも別館の部屋があれば屋上は出さない
    const wingAll = wingCount(unlocked);
    const wings = Math.max(0, Math.min(level, wingAll));
    const slugs = Math.max(0, Math.min(level, slugCount(unlocked))); // ウミウシ館も同じ
    // 今の階に別館・ウミウシ館の部屋があれば、下の階の天面は床と重なるので作らない
    const here = (prefix) => ZONES.some((z) => z.floor === economy.floor && z.id.startsWith(prefix) && unlocked.has(z.id));
    const open = { wingOpen: here('wing'), slugOpen: here('slug') };
    const key = `${LAYOUT.id}:${wings}:${slugs}:${wings < wingAll}:${open.wingOpen}:${open.slugOpen}`;
    if (wingShell?.userData.key !== key) {
      if (wingShell) disposeShell(wingShell);
      wingShell = buildWingShell(wings, slugs, wings >= wingAll, open);
      wingShell.userData.key = key;
      sceneMgr.scene.add(wingShell);
    }
    wingShell.visible = floorView && wings + slugs > 0;
    wingShell.position.y = -drop;
  }
  const partWalls = new PartWalls({ room, manager, getSettings: () => roomSettings, onMoved: () => (wallsDirty = true) });
  applyRoom(true);
  const views = new ViewModes({
    sceneMgr, cameraCtl, room, manager, pool, scenery, labels: zoneLabels, railEl: $('view-rail'),
    getFloor: () => economy.floor,
    getUnlocked: () => unlocked,
    onFloor: (floor) => changeFloor(floor),
    onModeChange: (m) => {
      view.enabled = m === 'floor' && mode === 'home';
      viewMode = m;
      syncGround();
      document.body.dataset.view = m;
    },
    onWalk: () => startStroll(),
  });
  document.body.dataset.view = 'floor';
  await splash.paint('setup', 0.5); // 部屋づくり（重い）のあとに1コマ描く。このあとの最初の館の配置も重い

  // ---- 選択パネル・カタログ ---------------------------------------------------
  const customizer = new TankCustomizer({
    getAppeal: (o) => manager.appealOf(o), // 詳細パネルの「集客」：その水槽の中の生き物と置き物の分
    scene: sceneMgr.scene,
    camera: sceneMgr.camera,
    panelEl: $('detail-panel'),
    gizmoEl: $('gizmo'),
    getDef,
    stairsTo,
    getDecorLeft: (def) => decor.leftDef(def),
    getGrowMode: () => interior.growMode,
    getFloraRadius: () => interior.floraRadius,
    getSkins: (kind) => decor.ownedSkins(kind),
    getWallLook: (o) => partWalls.lookOf(o),
    onAction: (action, obj, value) => {
      if (action.startsWith('pwall-') || action === 'look-color-pwall') {
        partWalls.edit(obj, action, value);
        if (action !== 'look-color-pwall') customizer.renderPanel(); // 色を選んでいる間は描き直さない
        return;
      }
      if (action.startsWith('skin-')) {
        if (!decor.canUseSkin(getDef(obj.userData.defId).skin, action.slice(5))) return;
        manager.setSkin(obj, action.slice(5));
        customizer.renderPanel(); // 選択中の印と残りの数（同じ物の select は描き直さない）
        return;
      }
      if (action === 'param-stand-h') {
        manager.setStandHeight(obj, value);
        return customizer.syncSize();
      }
      if (action.startsWith('stand-h-')) {
        const std = getDef(obj.userData.defId).size.h;
        manager.setStandHeight(obj, action === 'stand-h-reset' ? std : (obj.userData.height ?? std) + Number(action.slice(8)) / 100);
        return customizer.renderPanel();
      }
      if (action.startsWith('land-') || action === 'param-land-h') return interior.setLand(obj, action, value);
      if (action.startsWith('rockshape-')) return interior.setRockShape(obj, action === 'rockshape-random' ? 'random' : +action.slice(10));
      if (action.startsWith('grow-')) return interior.setGrowMode(action === 'grow-off' ? null : action.slice(5));
      if (action === 'param-flora-size') return interior.setFloraSize(obj, value);
      if (action === 'param-item-sink') return interior.setSink(obj, value);
      if (action === 'param-flora-radius') return (interior.floraRadius = value);
      if (action === 'param-embed-ratio') return hall.setEmbedParam(obj, 'ratio', value);
      if (action === 'param-embed-bottom') return hall.setEmbedParam(obj, 'bottom', value);
      if (action === 'embed') return hall.embed(obj);
      if (action === 'tank-edit') return openTankSheet(obj, 'manage');
      if (action === 'param-bubbles') return (obj.userData.bubbles = value);
      if (action.startsWith('look-') || action === 'param-tanklight-intensity' || action === 'param-side-alpha' || action === 'param-sand-depth' || action === 'param-flow-strength') return changeTankLook(obj, action, value);
      if (action === 'unembed') return hall.unembed(obj);
      if (action === 'stairs-up' || action === 'stairs-down') {
        const to = stairsTo(obj.userData.floor, action === 'stairs-up' ? 'up' : 'down');
        if (to != null) views.goFloor(to);
        return;
      }
      if (action === 'lock') {
        if (obj.userData.interiorItem) return interior.setLocked(obj, !obj.userData.locked); // 解除できるのは1つだけ
        obj.userData.locked = !obj.userData.locked;
        customizer.syncLock();
        customizer.renderPanel();
        return;
      }
      if (action === 'renovate') {
        customizer.deselect();
        return renovator.open(obj); // 改修工事（renovator.js）
      }
      if (action === 'group-move') {
        customizer.deselect();
        return mover.start(obj); // 一括移築（groupMover.js）
      }
      if (action === 'group-remove') {
        customizer.deselect();
        return remover.start(obj); // まとめて撤去（groupRemover.js）
      }
      if (action === 'copy') return hall.enabled ? hall.copy(obj) : toast(tr('館内レイアウト編集でコピーできます'));
      if (action === 'share') return shareTank(obj);
      if (obj.userData.locked && (action.startsWith('rotate') || action === 'delete')) return;
      const target = obj.userData.interiorItem ? interior : hall;
      if (action === 'rotate-left') target.rotate(obj, 1);
      else if (action === 'rotate-right') target.rotate(obj, -1);
      else if (action === 'delete') target.remove(obj);
      else if (action === 'interior') enterInteriorEdit(obj, 'hall');
    },
  });

  /** 水槽の見た目パネルの操作 */
  function changeTankLook(tank, action, value) {
    const look = normalizeLook(tank.userData.look);
    const side = customizer.lookSide;
    let rerender = true;
    const flow = flowPatch(look, action, value); // 水の流れ（tankFlowUi.js）
    const land = poolLandPatch(look, action); // 海獣水槽の陸の仕上げ（landUi.js）
    if (land) manager.setTankLook(tank, { land });
    else if (flow) {
      manager.setTankLook(tank, { flow });
      rerender = action !== 'param-flow-strength';
    } else if (action.startsWith('look-side-')) customizer.lookSide = action.slice(10);
    else if (action.startsWith('look-swatch-')) {
      // 透明（0%）のまま色を選んだら、見えるように不透明にする
      manager.setTankLook(tank, { [side]: { color: action.slice(12), alpha: look[side].alpha > 0 ? look[side].alpha : 1 } });
    } else if (action === 'param-side-alpha') {
      manager.setTankLook(tank, { [side]: { ...look[side], alpha: value } });
      rerender = false;
    } else if (action === 'look-sand-on' || action === 'look-sand-off') manager.setTankLook(tank, { sand: { ...look.sand, on: action === 'look-sand-on' } });
    else if (action.startsWith('look-sandtype-')) manager.setTankLook(tank, { sand: { ...look.sand, type: action.slice(14) } });
    else if (action === 'param-sand-depth') {
      manager.setTankLook(tank, { sand: { ...look.sand, depth: value } });
      rerender = false;
    } else if (action === 'look-caustics') manager.setTankLook(tank, { caustics: !look.caustics });
    else if (action === 'look-frame-on') manager.setTankLook(tank, { frame: true });
    else if (action === 'look-frame-off') manager.setTankLook(tank, { frame: false });
    else if (action.startsWith('look-framecolor-')) manager.setTankLook(tank, { frameColor: action.slice(16) });
    else if (action === 'look-light') manager.setTankLook(tank, { light: { on: !look.light.on } });
    else if (action.startsWith('look-lightpreset-')) manager.setTankLook(tank, { light: { color: action.slice(17) } });
    else if (action.startsWith('look-lighttype-')) manager.setTankLook(tank, { light: { type: action.slice(15) } });
    else if (action === 'look-color-lightColor') {
      manager.setTankLook(tank, { light: { color: value } });
      rerender = false;
    } else if (action === 'param-tanklight-intensity') {
      manager.setTankLook(tank, { light: { intensity: value } });
      rerender = false;
    }
    if (rerender) {
      customizer.renderPanel();
      if (gameSheet.view === 'tank') gameSheet.render();
    }
  }

  const roomPanel = new RoomPanel({
    el: $('room-panel'),
    getSettings: () => roomSettings,
    getSkins: (kind) => decor.ownedSkins(kind),
    getPlan: () => room.plan,
    getLevel: () => economy.stage.level,
    onChange: (kind, value) => {
      if (kind === 'look') room.applyLook(roomSettings);
      else if (kind === 'lights') room.setLights(roomSettings.lights);
      else if (kind === 'light-update') room.updateLight(value, roomSettings.lights[value]);
      else if (kind === 'light-mode') lightCtl.enabled = value;
      else if (kind === 'light-select') room.setSelectedLight(value);
      else if (kind === 'wall-mode') {
        wallCtl.setEnabled(value);
        room.setWallEditing(value);
        syncHall();
        if (value) customizer.deselect();
      } else if (kind === 'wall-pick') {
        wallPick.show(value?.zone ?? null, value?.wall);
        syncHall();
        if (value) customizer.deselect();
      }
    },
  });

  // 建築の注文窓口：コインを払って工事を始め、完了したら解放する（同時に1件）
  const builder = new Builder({
    construction, economy, seaPen, items, wallet, toast, getUnlocked: () => unlocked,
    onZone: (id) => unlockZone(id),
    onStage: () => finishStage(),
    onPen: () => {
      seaPen.unlock();
      toast(tr('屋外生け簀が完成しました'));
    },
    onReserve: (id) => {
      reserve.openParcel(id);
      toast(tr('環境保護区の区画が整備されました'));
    },
    onLongDone: (job) => life.buildDone(job),
    onPenCell: ({ edit, ...r }) => {
      // 形の変更：工事中に生き物が増えて入りきらないなどで変えられなければ、もとの形のまま
      if (edit != null && seaPen.getSection(edit)) {
        const ok = seaPen.resizeSection(edit, r);
        toast(ok ? tr('生け簀の区画を変更しました') : tr('区画を変更できませんでした（ほかの区画と重なるか、生き物が入りきりません）'), { error: !ok });
        return;
      }
      if (seaPen.rectOf([r.x0, r.z0], [r.x1, r.z1])) seaPen.addSection(r);
      toast(tr('生け簀の区画が完成しました'));
    },
    onPenPlan: (plots) => {
      const back = Object.entries(seaPen.applyPlan(plots));
      for (const [id, n] of back) expeditions.give(id, n);
      const n = back.reduce((sum, [, k]) => sum + k, 0);
      toast(n ? tr('生け簀の再区画整備が完成しました（{0}匹は在庫へ戻しました）', [n.toLocaleString(LOCALE)]) : tr('生け簀の再区画整備が完成しました'));
    },
    onChange: () => {
      shell.update();
      if (gameSheet.view) gameSheet.render();
    },
  });
  // 地下展示室・別館・屋外生け簀の解放（レイアウト編集の「増築」タブからだけ）
  const expandPanel = new ExpandPanel({
    el: $('expand-panel'), economy, getUnlocked: () => unlocked, seaPen, builder,
    onSeaPen: () => gameSheet.openPanel('seapen'),
    onStore: () => gameSheet.openStore(0, 'items'),
  });

  const catalog = new Catalog({
    tabsEl: $('catalog-tabs'),
    cardsEl: $('catalog-cards'),
    previews,
    economy,
    onSelect: (id) => {
      const active = mode === 'interior-edit' ? interior : hall;
      if (active.placing?.def.id === id) return active.cancelPlacement();
      // 水槽は在庫から設置する。無ければ取引先を開く
      if (mode === 'hall-edit' && !editRoom) return toast(tr('先に編集する部屋をタップしてください'));
      if (mode === 'hall-edit' && getDef(id).category === CATEGORY.TANK && inventory.count(id) <= 0) {
        toast(tr('在庫がありません。取引先から購入できます'));
        return gameSheet.openItems('supplier');
      }
      if (getDef(id).unlock === 'gacha' && decor.leftDef(getDef(id)) <= 0) return toast(tr('持っている数をすべて置いています。内装ガチャで当たると増えます'));
      active.startPlacement(id);
    },
    // 内装ガチャの物：在庫の数（×数字）。水槽：持っていれば所持数、無ければ値段（押すと取引先が開く）
    priceLabel: (def) => (def.unlock === 'gacha' && byCount() ? `×${decor.leftDef(def)}` : def.category !== CATEGORY.TANK ? null : inventory.count(def.id) > 0 ? tr('所持 {0}', [inventory.count(def.id)]) : `<b class="card-buy">${tr('購入 {0}', [coin(def.price)])}</b>`),
    // 内装ガチャの物は出るまで並べない。大型流木はダイヤで解放してから置ける
    isOwned: (def) => decor.ownsDef(def),
    onUnlock: async (def) => {
      if (!(await askConfirm({ title: tr('{0}を解放', [def.name]), text: tr('{0}ダイヤで解放すると、以後はコインで何個でも置けます。', [def.diaPrice]), ok: tr('{0}ダイヤで解放', [def.diaPrice]) }))) return;
      if (await decor.unlockWithDia(def)) toast(tr('{0}を解放しました', [def.name]));
      catalog.refresh();
    },
    onTab: (id, extra) => {
      if (mode !== 'hall-edit') return;
      hall.cancelPlacement();
      roomPanel.setVisible(extra && id === 'room');
      expandPanel.setVisible(extra && id === 'expand');
      inPlace.setActive(extra && id === 'build' && !!editRoom); // 水槽建造も部屋を選んでから
      if (!extra) shell.setHint(editRoom ? HINT.hall : HINT.pick);
    },
  });

  // ---- 操作 -----------------------------------------------------------------
  // ライトのハンドルは他の操作より先にイベントを取るため、最初に作る
  const lightCtl = new LightInteraction({
    sceneMgr, cameraCtl, room, manager,
    getSettings: () => roomSettings,
    onSelect: (i) => roomPanel.selectLight(i),
    onChanged: () => roomPanel.render(), // 向き・傾きの表示を合わせる
    onAdd: (x, z) => roomPanel.addLightAt(x, z),
  });
  const wallPick = new WallPicker({ sceneMgr, room, onPick: (w) => roomPanel.selectWall(w) }); // 見た目を変える壁を選ぶ
  /** 物の操作は、部屋を選んでいて、壁の操作（間取り・見た目）をしていないときだけ */
  const syncHall = () => hall.setEnabled(!wallCtl.enabled && !wallPick.enabled && mode === 'hall-edit' && !!editRoom);
  const wallCtl = new WallInteraction({
    sceneMgr, room, manager, toast,
    getBrush: () => roomPanel.brush,
    onChanged: () => {
      applyRoom(false);
      room.setWallEditing(true);
    },
  });
  // 水槽のほか、イルカプールと生け簀もタップで展示の画面を開く
  const view = new ViewInteraction({
    sceneMgr, manager, onTankTap: (tank) => openTank(tank, { sheet: !visitWalk.own }), // 歩いている間は水槽だけを映す（管理は ✎ から）
    onStairsTap: (stairs, e) => openStairsMenu(stairs, e),
    // 部屋の床を長押し：部屋の中から見渡すプレビュー
    onFloorLongPress: (e) => {
      if (roomView || visitWalk.walking) return;
      const zone = floorZoneAt(e);
      if (zone && zone.type !== 'outdoor') enterRoomView(zone.id);
    },
    isBusy: () => !!shot && shot.state !== 'off', // 撮影の構図を決める間に水槽を開かない
    extraTargets: () => [
      ...(pool.group.visible ? [[pool.water, () => gameSheet.openPanel('pool')]] : []),
      ...(penScene.group.visible ? [[penScene.group, () => gameSheet.openPanel('seapen')]] : []),
      // 売店は商品の補充、食堂は料理の提供（どちらも店舗運営の中のタブ）
      ...scenery.facilities.map(([obj, kind]) => [obj, () => { shopTabs.tab = kind; gameSheet.openPanel('shop'); }]),
    ],
  });
  new SkyTanks({ room, manager, getUnlocked: () => unlocked });
  const hall = new HallInteraction({
    sceneMgr, cameraCtl, manager, economy, inventory, customizer, room, toast,
    getUnlocked: () => unlocked,
    onPlacementChange: (id) => {
      catalog.setActive(id);
      shell.setHint(id ? HINT.place : HINT.hall);
    },
    onChanged: () => shell.update(),
    onDecorUsed: () => catalog.refresh(), // 内装ガチャの物の残りの数
    getDecorLeft: (def) => decor.leftDef(def),
    onWallsChanged: () => (wallsDirty = true),
    onTankRemoved: (tank) => {
      returnTankToStock(tank, expeditions); // アルビノなども一緒に戻す
    },
    // コピーした水槽があれば、館内レイアウト編集の間だけ「貼り付け」を出す
    onClipboard: (show) => {
      const b = $('btn-paste');
      b.hidden = !show;
      b.classList.toggle('active', hall.pasting);
      if (hall.pasting) setIb(b, 'pasteEnd', tr('貼り付け終了'));
      else setIb(b, 'paste', tr('水槽を貼り付け'), hall.clipboards.length > 1 ? hall.clipboards.length : '');
    },
  });
  afterApplyRoom = () => hall.refreshCenters();
  const inPlace = new BuildInPlace({
    sceneMgr, cameraCtl, manager, economy, hall, toast,
    panelEl: $('build-panel'),
    onPlaced: (obj) => {
      shell.update();
      customizer.select(obj);
    },
  });
  // 一括移築：選んだ物を位置関係を保ったまま別の場所・別の階へ（確定するまで物は動かさない）
  const mover = new GroupMover({
    sceneMgr, manager, hall, toast, floorLabel,
    panelEl: $('move-panel'),
    getFloor: () => economy.floor,
    getFloorOrder: () => floorOrder(unlocked),
    goFloor: (f) => views.goFloor(f),
    topView: (v) => moverTopView(v),
    lockCamera: (on) => cameraCtl.setEnabled(!on), // 見本をドラッグしている間はカメラを動かさない
    onEnd: () => {
      cameraCtl.setEnabled(true);
      if (moverCam) camRestore(moverCam); // 別の階を見ていたら、移築を始める前の引きの画面へ
      moverCam = null;
    },
    onCommit: (at) => {
      // 別の階へ移したときは、移した先の部屋を真上から見た編集の画面にする
      const zone = !editRoom && zoneAt(at.floor, at.x, at.z);
      if (zone && unlocked.has(zone.id)) enterRoomEdit(zone.id);
      shell.update();
      autoSave.flush().catch((err) => console.warn(err.message));
    },
  });
  // まとめて撤去：複数の物を選んで撤去する・部屋の物をすべて撤去する
  const remover = new GroupRemover({
    sceneMgr, manager, hall, toast, floorLabel,
    panelEl: $('move-panel'),
    getFloor: () => economy.floor,
    isBreeding: (tank) => !!life.backyard.breeding.jobs[tank.userData.uid],
    onCommit: () => {
      shell.update();
      autoSave.flush().catch((err) => console.warn(err.message));
    },
  });
  /** 部屋の「クリア」は、部屋を選んでいる間だけ出す */
  const syncRoomClear = () => {
    $('btn-room-clear').hidden = mode !== 'hall-edit' || !editRoom;
    roomBackBtn.hidden = $('btn-room-clear').hidden;
  };
  $('btn-room-clear').addEventListener('click', () => {
    if (!editRoom) return;
    hall.cancelPlacement();
    customizer.deselect();
    remover.clearRoom(editRoom.zone, getZone(editRoom.zone).name);
  });
  /** 一括移築で別の階を選んだとき：見本のまわりを、部屋の編集と同じく真上から見る（タップした所に見本が来る） */
  let moverCam = null;
  function moverTopView({ x, z, w, d }) {
    if (!moverCam) moverCam = camSave();
    const cam = sceneMgr.camera;
    const t = Math.tan(THREE.MathUtils.degToRad(cam.fov / 2));
    const half = Math.max(w, d, 6) / 2 + 3;
    const h = Math.max(half / t, half / (t * cam.aspect)) * 1.25 + 4;
    const c = cameraCtl.controls;
    Object.assign(c, { minDistance: 4, maxDistance: Math.max(h * 3, 40), minPolarAngle: 0, maxPolarAngle: 0.0001, enablePan: true, enableZoom: true, enableRotate: false, screenSpacePanning: true });
    c.touches = { ONE: THREE.TOUCH.PAN, TWO: THREE.TOUCH.DOLLY_PAN };
    c.mouseButtons = { LEFT: THREE.MOUSE.PAN, MIDDLE: THREE.MOUSE.DOLLY, RIGHT: THREE.MOUSE.PAN };
    // 下のパネルに隠れないよう、見本が画面の上寄りに来るように注視点を手前へずらす
    c.target.set(x, 0, z + h * t * 0.15);
    cam.position.set(c.target.x, h, c.target.z + 0.001);
    c.update();
  }
  // 改修工事：建造水槽の寸法を変える（確定までは水槽を変えない）
  const renovator = new Renovator({
    sceneMgr, manager, hall, economy, toast,
    panelEl: $('renovate-panel'),
    onCommit: (tank) => {
      tankShots.invalidate(tank); // 大きさが変わったので写真を撮り直す
      shell.update();
      customizer.select(tank);
      autoSave.flush().catch((err) => console.warn(err.message));
    },
  });
  hall.isBusy = () => inPlace.active || mover.active || remover.active || renovator.active;
  const interiorCam = new InteriorCamera(cameraCtl);
  // 観客の目線で館内を歩く（訪問中はエントランスから。自分の館は「館内を歩く」ボタンから。src/visit/）
  const visitWalk = createVisitWalk({ sceneMgr, cameraCtl, room, manager, views, getUnlocked: () => unlocked, getFloor: () => economy.floor, stairsTo });
  // ベストショットの撮影（src/shot/。iPhone アプリは 1.2.2 から）
  const shot = createShot({
    sceneMgr, visitWalk, toast, hold: (on) => holdLoop(on), drawFrame: (dt) => drawShotFrame(dt),
    getLevel: () => economy.stage.level,
    getAlliance: async () => (await allianceApi.refresh({ maxAge: 600000 }))?.alliance.name ?? null,
  });
  /** 自分の館を観客の目線で歩く（いま見ている階から）。「俯瞰で見る」でホームに戻る */
  function startStroll() {
    if (visiting || mode !== 'home' || views.mode !== 'floor' || interiorCam.busy) return;
    if (guide.active) return toast(tr('案内を終えてから歩けます'));
    exitRoomView();
    gameSheet.close();
    friendPanel.close();
    mapPage.close();
    shell.toggleMenu(false);
    views.tween = null; // 全館・外観から戻るカメラの移動を止める
    visitWalk.start({ own: true });
  }
  const interior = new InteriorInteraction({
    sceneMgr, cameraCtl, manager, economy, customizer, toast,
    onPlacementChange: (id) => {
      catalog.setActive(id);
      shell.setHint(id ? HINT.place : HINT.interior);
    },
    onChanged: () => shell.update(),
    onExitRequest: () => onDone(),
    onGrowChange: (m) => shell.setHint(m ? HINT.grow : HINT.interior),
    // 元に戻すボタン：水槽内編集の間だけ出し、戻せる操作が無ければ押せない
    onHistory: (h) => {
      $('btn-clear').hidden = !h.tank;
      $('btn-undo').hidden = !h.tank;
      $('btn-undo').disabled = !h.size;
      setIb($('btn-undo'), 'undo', tr('元に戻す'), h.size || '');
    },
  });
  $('btn-undo').addEventListener('click', () => interior.undo());
  $('btn-clear').addEventListener('click', () => interior.clearLayout());
  // 貼り付け：コピーが複数あれば選んでから置く。置いている間は「貼り付け終了」
  $('btn-paste').addEventListener('click', async () => {
    if (hall.pasting) return hall.cancelPlacement();
    if (hall.clipboards.length < 2) return hall.paste();
    const k = await choose({ title: tr('どのレイアウトを貼り付けますか'), text: tr('新しくコピーした順です（5件まで）。置いたあとも続けて置けます'), buttons: hall.clipboards.map((c, i) => ({ key: String(i), label: c.label, kind: i === 0 ? 'primary' : '' })) });
    if (k !== null) hall.paste(hall.clipboards[+k]);
  });

  // ---- モード ---------------------------------------------------------------
  //   home（館内の閲覧）→ 水槽タップ → tank（水槽の閲覧）→ ✎ → interior-edit
  //   home → ✎ → hall-edit（館内レイアウト編集）→ 水槽の「水槽内」→ interior-edit
  let mode = 'home';
  let focusTank = null;
  let interiorFrom = null;

  function goHome() {
    leaveRoomEdit();
    mode = 'home';
    hall.setEnabled(false);
    room.setEditVisible(false);
    roomPanel.setVisible(false);
    expandPanel.setVisible(false);
    inPlace.setActive(false);
    mover.end();
    remover.end();
    renovator.close();
    customizer.deselect();
    view.enabled = views.mode === 'floor';
    shell.setMode('home');
    shell.setHint(homeHint());
  }

  /** sheet: false なら水槽の管理シートを開かず、水槽だけを映す */
  function openTank(tank, { sheet = true } = {}) {
    if (interiorCam.busy) return;
    exitRoomView();
    focusTank = tank;
    mode = 'tank';
    view.enabled = false;
    $('btn-paste').hidden = true; // 貼り付けは館内レイアウト編集の間だけ
    interiorCam.enter(tank);
    shell.setMode('tank', tankLabel(manager, tank));
    shell.setHint('');
    fryButton.update();
    if (sheet) openTankSheet(tank);
  }

  /** ほかの画面（メール・繁殖施設）から、別の階の水槽でもその水槽を映す */
  function showTank(uid) {
    const tank = manager.objects.get(uid);
    if (!tank || visiting || interiorCam.busy) return;
    gameSheet.close();
    mapPage.close();
    if (mode !== 'home') goHome();
    views.goFloor(tank.userData.floor);
    if (views.tween) {
      // 外観・全館からの切り替えは、カメラの移動を待たずに終わらせる
      cameraCtl.camera.position.copy(views.tween.pos);
      cameraCtl.controls.target.copy(views.tween.target);
      views.tween = null;
    }
    openTank(tank, { sheet: false });
  }

  /** 水槽の管理シート（名前・展示生物・エサ・掃除） */
  function openTankSheet(tank, tab = 'manage') {
    if (visiting) return;
    friendPanel.close();
    tankView.open(tank, tab);
    gameSheet.openPanel('tank');
  }

  // 水槽の編集シートの「見た目」タブ：ボタン・スライダー・色は館内レイアウトの詳細パネルと同じ処理へ
  {
    const sheet = $('game-sheet');
    const target = () => (gameSheet.view === 'tank' && tankView.tank && manager.objects.has(tankView.tank.userData.uid) ? tankView.tank : null);
    sheet.addEventListener('click', (e) => {
      const b = e.target.closest('button[data-action]');
      const t = target();
      if (b && t) customizer.onAction(b.dataset.action, t);
    });
    sheet.addEventListener('input', (e) => {
      const t = target();
      if (!t) return;
      const look = e.target.closest('input[data-look]');
      if (look) return customizer.onAction(`look-color-${look.dataset.look}`, t, look.value);
      const p = e.target.closest('input[data-param]');
      if (!p) return;
      customizer.onAction(`param-${p.dataset.param}`, t, Number(p.value));
      const out = p.parentElement.querySelector('output');
      if (out) out.textContent = formatParam(p.dataset.fmt, p.value);
    });
  }

  function enterHallEdit() {
    exitRoomView();
    visitWalk.endOwn();
    views.setMode('floor');
    mode = 'hall-edit';
    view.enabled = false;
    customizer.allowEmbed = true;
    // 部屋を選んでから編集する（水槽内の編集から戻ったときは、その部屋の編集のまま）
    hall.setEnabled(!!editRoom);
    room.setEditVisible(true);
    catalog.setDefs(HALL_DEFS, [{ id: 'build', label: tr('水槽建造'), icon: 'tankNew' }, { id: 'room', label: tr('部屋'), icon: 'roller' }, { id: 'expand', label: tr('増築'), icon: 'expand' }]);
    shell.setMode('hall-edit', hallTitle());
    syncRoomClear();
    shell.setHint(editRoom ? HINT.hall : HINT.pick);
  }

  function enterInteriorEdit(tank, from) {
    if (interiorCam.busy) return;
    interiorFrom = from;
    focusTank = tank;
    hall.setEnabled(false);
    roomPanel.setVisible(false);
    expandPanel.setVisible(false);
    inPlace.setActive(false);
    mover.end();
    remover.end();
    renovator.close();
    customizer.deselect();
    customizer.allowEmbed = false;
    gameSheet.close();
    if (from === 'hall') interiorCam.enter(tank);
    interior.attach(tank);
    mode = 'interior-edit';
    syncRoomClear();
    if (!visiting) life.state.flags.interior = true;
    catalog.setDefs(hostsFirst(INTERIOR_DEFS, tank.userData.creatures)); // 着底生物は、この水槽のウミウシが乗る物から並べる
    shell.setMode('interior-edit', tr('{0} の水槽内', [tankLabel(manager, tank)]));
    shell.setHint(HINT.interior);
  }

  function onDone() {
    if (interiorCam.busy) return;
    if (mode === 'hall-edit') return goHome();
    if (mode === 'interior-edit') {
      if (interior.tank) tankShots.invalidate(interior.tank); // 中を変えたので写真を撮り直す
      interior.detach();
      if (interiorFrom === 'tank') {
        mode = 'tank';
        shell.setMode('tank', tankLabel(manager, focusTank));
        shell.setHint('');
        openTankSheet(focusTank);
      } else {
        interiorCam.exit();
        enterHallEdit();
      }
    }
  }

  function changeFloor(floor) {
    if (!economy.setFloor(floor)) return;
    exitRoomView();
    leaveRoomEdit();
    hall.cancelPlacement();
    customizer.deselect();
    manager.setFloor(economy.floor);
    applyRoom(false);
    // 別館だけの階（3F〜）など、いま見ている所に床のない階へ移ったときは、その階の全体が収まるように寄せる
    const b = room.plan.bounds(CELL.FLOOR);
    const t = cameraCtl.controls.target;
    if (t.x < b.x0 - 4 || t.x > b.x1 + 4 || t.z < b.z0 - 4 || t.z > b.z1 + 4) cameraCtl.frameBounds(b);
    renovator.close();
    remover.refresh();
    mover.refresh(); // 一括移築の途中なら、移す先の見本をこの階で調べ直す
  }

  const shell = new AppShell({
    economy,
    manager,
    getFloorOrder: () => floorOrder(unlocked),
    onBack: () => {
      if (mode !== 'tank' || interiorCam.busy) return;
      if (gameSheet.view === 'tank') gameSheet.close();
      interiorCam.exit();
      goHome();
    },
    onEdit: () => {
      if (visiting) return;
      if (mode === 'home') enterHallEdit();
      // 水槽に注目している間：水槽の編集シート（生物・飼育／見た目／水槽内レイアウト）を開く。✕で閉じてもここから開き直せる
      else if (mode === 'tank') openTankSheet(focusTank);
    },
    onShare: () => {
      if (mode === 'tank' && focusTank) shareTank(focusTank);
    },
    onDone,
    onFloorChange: (floor) => views.goFloor(floor),
    getStageJob: () => construction.find('stage'),
    onUpgrade: () => {
      const job = construction.find('stage');
      if (job) return builder.boost('stage', job.id);
      builder.orderStage(); // 工事が終わると finishStage
    },
  });

  /** 昇格の工事が終わった：レベルを上げ、レベルに応じたエリアを解放して建物へ反映する */
  function finishStage() {
    if (!economy.completeUpgrade()) return;
    const opened = zonesUpToLevel(economy.stage.level).filter((id) => !unlocked.has(id));
    opened.forEach((id) => unlocked.add(id));
    applyRoom(false);
    if (opened.length) toast(tr('{0} を解放しました', [opened.map((id) => getZone(id).name).join('、')]), { duration: 5000 });
    if (gameSheet.view) gameSheet.render();
    shell.update();
    toast(tr('「{0}」に拡張しました！', [economy.stage.name]));
  }

  /** 現在の状態を保存用データにする */
  function snapshot() {
    return { version: LAYOUT_VERSION, creatureReset: CREATURE_RESET, savedAt: new Date().toISOString(), economy: economy.toJSON(), life: life.toJSON(), inventory: inventory.toJSON(), expedition: expeditions.toJSON(), ops: ops.toJSON(), seaPen: seaPen.toJSON(), dolphinPool: pool.toJSON(), wallet: wallet.toJSON(), items: items.toJSON(), construction: construction.toJSON(), daily: daily.toJSON(), minigames: minigames.toJSON(), gacha: gacha.toJSON(), stamps: stamps.toJSON(), decor: decor.toJSON(), reserve: reserve.toJSON(), ...(home && { home }), room: { ...roomSettings, building: BUILDING_VERSION, layout: LAYOUT.id, unlocked: [...unlocked], walls: WALL_EDITS }, objects: manager.serialize() };
  }

  let pendingLayout = null; // 初期設定で選んだ間取り
  function resetLights() {
    const c = zoneCenter(getZone('entrance'));
    roomSettings.lights = [defaultLight(c.x, c.z, 'entrance')];
  }

  // ---- カメラの操作設定の保存と復元 ----
  function camSave() {
    const c = cameraCtl.controls;
    return { pos: sceneMgr.camera.position.clone(), target: c.target.clone(), min: c.minDistance, max: c.maxDistance, minPolar: c.minPolarAngle, maxPolar: c.maxPolarAngle, pan: c.enablePan, zoom: c.enableZoom, rotate: c.enableRotate, speed: c.rotateSpeed, ssp: c.screenSpacePanning, touches: { ...c.touches }, mouse: { ...c.mouseButtons } };
  }
  function camRestore(s) {
    const c = cameraCtl.controls;
    Object.assign(c, { minDistance: s.min, maxDistance: s.max, minPolarAngle: s.minPolar, maxPolarAngle: s.maxPolar, enablePan: s.pan, enableZoom: s.zoom, enableRotate: s.rotate, rotateSpeed: s.speed, screenSpacePanning: s.ssp, touches: s.touches, mouseButtons: s.mouse });
    c.target.copy(s.target);
    sceneMgr.camera.position.copy(s.pos);
    c.update();
  }

  // ---- ホーム：部屋の床をタップすると、部屋の中央の目の高さから壁や天井を見渡すプレビュー ----
  let roomView = null; // { zone, saved }
  const previewBtn = document.createElement('button');
  previewBtn.id = 'preview-exit';
  previewBtn.hidden = true;
  document.body.append(previewBtn);
  previewBtn.addEventListener('click', () => exitRoomView());
  function enterRoomView(zoneId) {
    const zone = getZone(zoneId);
    if (!zone) return;
    const c = cameraCtl.controls;
    const cam = sceneMgr.camera;
    if (!roomView) roomView = { saved: camSave() };
    roomView.zone = zoneId;
    const center = zoneCenter(zone);
    // 注視点のすぐ後ろにカメラを置き、回転で見渡す（距離はほぼ0）
    const dir = new THREE.Vector3().subVectors(c.target, cam.position).setY(0);
    if (dir.lengthSq() < 1e-6) dir.set(0, 0, -1);
    dir.normalize();
    c.target.set(center.x, 1.6, center.z);
    cam.position.copy(c.target).addScaledVector(dir, -0.05);
    Object.assign(c, { minDistance: 0.05, maxDistance: 0.05, minPolarAngle: 0.15, maxPolarAngle: Math.PI - 0.15, enablePan: false, enableZoom: false, enableRotate: true, rotateSpeed: -0.45 });
    c.update();
    setIb(previewBtn, 'close', tr('{0} のプレビューを終わる', [zone.name]), esc(zone.name));
    previewBtn.hidden = false;
    shell.setHint(tr('ドラッグで部屋の中を見渡せます'));
  }
  function exitRoomView() {
    if (!roomView) return;
    const { saved } = roomView;
    roomView = null;
    camRestore(saved);
    previewBtn.hidden = true;
    if (mode === 'home') shell.setHint(homeHint());
  }

  // ---- レイアウト編集：部屋をタップして、その部屋を真上から見た2Dの画面で編集する ----
  let editRoom = null; // { zone, saved }
  const roomBackBtn = $('room-back');
  /** 上のバーの題名：部屋を選んでいる間はその部屋の名前 */
  const hallTitle = () => (editRoom ? getZone(editRoom.zone).name : tr('館内レイアウト編集'));
  roomBackBtn.addEventListener('click', () => leaveRoomEdit());
  function enterRoomEdit(zoneId) {
    const zone = getZone(zoneId);
    if (!zone || editRoom) return;
    editRoom = { zone: zoneId, saved: camSave() };
    // 部屋の外接矩形が画面に収まる高さの真上から見下ろす（回転なし・1本指で移動・2本指でズーム）
    const xs = zone.rects.flatMap((r) => [r[0], r[2] + 1]).map((i) => (i - GRID_X / 2) * CELL_SIZE);
    const zs = zone.rects.flatMap((r) => [r[1], r[3] + 1]).map((j) => (j - GRID_Z0) * CELL_SIZE);
    const [x0, x1, z0, z1] = [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)];
    const cam = sceneMgr.camera;
    const t = Math.tan(THREE.MathUtils.degToRad(cam.fov / 2));
    const h = Math.max((z1 - z0) / 2 / t, (x1 - x0) / 2 / (t * cam.aspect)) * 1.25 + 4;
    const c = cameraCtl.controls;
    Object.assign(c, { minDistance: 4, maxDistance: Math.max(h * 2, 30), minPolarAngle: 0, maxPolarAngle: 0.0001, enablePan: true, enableZoom: true, enableRotate: false, screenSpacePanning: true });
    c.touches = { ONE: THREE.TOUCH.PAN, TWO: THREE.TOUCH.DOLLY_PAN };
    c.mouseButtons = { LEFT: THREE.MOUSE.PAN, MIDDLE: THREE.MOUSE.DOLLY, RIGHT: THREE.MOUSE.PAN };
    // 下のカタログに隠れないよう、注視点を少し手前（画面の下側）へずらす
    c.target.set((x0 + x1) / 2, 0, (z0 + z1) / 2 + (z1 - z0) * 0.12);
    cam.position.set(c.target.x, h, c.target.z + 0.001);
    c.update();
    room.setFocusZone(zoneId);
    roomPanel.setFocus(zoneId);
    syncHall();
    inPlace.setActive(catalog.activeTab === 'build');
    $('mode-title').textContent = hallTitle();
    roomBackBtn.hidden = false;
    syncRoomClear();
    shell.setHint(hall.placing ? HINT.place : HINT.hall);
  }
  /** 2Dの部屋の編集から、部屋を選ぶ画面に戻る */
  function leaveRoomEdit() {
    if (!editRoom) return;
    const { saved } = editRoom;
    editRoom = null;
    hall.cancelPlacement();
    customizer.deselect();
    camRestore(saved);
    room.setFocusZone(null);
    roomPanel.setFocus(null);
    roomBackBtn.hidden = true;
    syncRoomClear();
    inPlace.setActive(false);
    renovator.close();
    if (mode === 'hall-edit') {
      $('mode-title').textContent = hallTitle();
      hall.setEnabled(false);
      shell.setHint(HINT.pick);
    }
  }
  // 部屋を選ぶ画面：床のタップでその部屋の編集へ
  {
    const dom = sceneMgr.renderer.domElement;
    let down = null;
    dom.addEventListener('pointerdown', (e) => (down = e.isPrimary ? { x: e.clientX, y: e.clientY, t: performance.now() } : null));
    dom.addEventListener('pointerup', (e) => {
      const d = down;
      down = null;
      if (!d || mode !== 'hall-edit' || editRoom || views.mode !== 'floor' || inPlace.active || mover.active || remover.active || renovator.active) return;
      if (Math.hypot(e.clientX - d.x, e.clientY - d.y) > 8 || performance.now() - d.t > 500) return;
      const zone = floorZoneAt(e);
      if (zone) enterRoomEdit(zone.id);
    });
  }
  /** 画面の点の下の床の、解放済みのエリア */
  function floorZoneAt(e) {
    const r = sceneMgr.renderer.domElement.getBoundingClientRect();
    const ray = new THREE.Raycaster();
    ray.setFromCamera(new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1), sceneMgr.camera);
    const p = ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), new THREE.Vector3());
    const zone = p && zoneAt(economy.floor, p.x, p.z);
    return zone && unlocked.has(zone.id) ? zone : null;
  }

  /** 新しいアカウント：選んだ間取りのエントランスに最初の水槽を置く */
  function startNewAquarium(layoutId) {
    setLayout(layoutId);
    setWallEdits(null);
    roomSettings.zoneNames = setZoneNames({});
    roomSettings.zoneLook = {};
    roomSettings.wallLook = [];
    roomSettings.atriumGiven = false;
    unlocked = new Set(START_ZONES);
    if (slugOwned) unlocked.add('slug1');
    manager.clear();
    resetLights();
    economy.setFloor(0);
    manager.setFloor(0);
    applyRoom(false);
    const b = room.plan.bounds(CELL.FLOOR);
    manager.add('stand60', { x: b.cx, z: b.z0 + 0.3 });
    manager.add('tank60', { x: b.cx, z: b.z0 + 0.3 });
    applyRoom(true);
  }

  /** 廃止したお土産店・カフェの置物は撤去して代金を返す（在庫の分も） */
  function refundOldShops() {
    let yen = 0;
    for (const o of [...manager.objects.values()]) {
      const def = manager.defOf(o);
      if (def.id !== 'souvenirShop' && def.id !== 'cafe') continue;
      manager.remove(o);
      yen += def.price;
    }
    for (const id of ['souvenirShop', 'cafe']) {
      const n = inventory.count(id);
      for (let k = 0; k < n; k++) inventory.take(id);
      yen += getDef(id).price * n;
    }
    if (yen > 0) {
      economy.earn(yen);
      saveAfterLoad = true;
      life.mail.add({ key: 'shops-retired', kind: 'room', title: tr('お土産店・カフェの置物を払い戻しました'), body: tr('売店・食堂のエリアに置き換えたため、置物を撤去して {0}コインを払い戻しました。館内エリアで売店・食堂を開けます。', [yen.toLocaleString(LOCALE)]) });
    }
  }
  let saveAfterLoad = false; // 読み込み時の救済で中身が変わった（すぐクラウドへ保存する）
  /** 保存用データから状態を復元する。β版の生物データのリセットを行ったら true */
  function applySnapshot(data) {
    const reset = applyCreatureReset(data);
    if (mode !== 'home') goHome();
    visitWalk.endOwn();
    views.setMode('floor');
    setLayout(data.room?.layout ?? pendingLayout ?? DEFAULT_LAYOUT);
    // 間取りを広げる前（版4未満）の壁の編集は、壁の位置が変わるので使わない
    const builtVer = data.room?.building ?? 0;
    const oldBuilding = data.room?.layout && builtVer < BUILDING_VERSION;
    const oldGrid = data.room?.layout && builtVer < 4; // 間取りを広げる前（版3まで）
    if (data.room?.layout && builtVer === 4) migrateGridV5(data); // 敷地の格子を左右に広げた
    if (data.room?.layout && builtVer < 6) migrateGridV6(data, builtVer); // 格子を北へ広げ、別館をプールの奥へ移した
    setWallEdits(data.room?.layout && !oldGrid ? data.room.walls : null);
    // 建造した水槽の定義を先に登録する（ID に寸法が入っている）
    registerCustomIds([...(data.objects ?? []).map((o) => o.defId), ...Object.keys(data.inventory?.stock ?? {}), ...(data.inventory?.orders ?? []).map((o) => o.defId)]);
    economy.fromJSON(data.economy);
    inventory.fromJSON(data.inventory);
    expeditions.fromJSON(data.expedition);
    ops.fromJSON(data.ops);
    seaPen.fromJSON(data.seaPen);
    pool.fromJSON(data.dolphinPool);
    if (!visiting) {
      // ダイヤ・アイテム・工事・毎日のダイヤは自分の水族館のものだけ（訪問先のは読まない）
      wallet.fromJSON(data.wallet);
      items.fromJSON(data.items);
      construction.fromJSON(data.construction);
      gacha.fromJSON(data.gacha);
      stamps.fromJSON(data.stamps);
      decor.fromJSON(data.decor);
      reserve.fromJSON(data.reserve);
    }
    if (!visiting) refundOldShops();
    if (!visiting) home = data.home ?? null;
    roomSettings = { ...defaultRoomSettings(), ...(data.room ?? {}) };
    // 照明は置いた部屋に属する（以前の、全階共通だった照明は1階のその位置の部屋へ）
    roomSettings.lights = roomSettings.lights.map(normalizeLight).map((l) => (l.zone ? l : { ...l, zone: zoneAt(0, l.x, l.z)?.id ?? 'entrance' }));
    roomSettings.zoneNames = setZoneNames(roomSettings.zoneNames);
    roomSettings.zoneLook = { ...roomSettings.zoneLook };
    roomSettings.wallLook = !oldGrid && Array.isArray(roomSettings.wallLook) ? roomSettings.wallLook : []; // 格子の番号で持つので、間取りを作り直すときは消す
    manager.deserialize(data.objects);
    if (!visiting) decor.coverUse(); // 以前「解放」で置いた物は、置いた数だけ持っていることにする
    unlocked = new Set([...START_ZONES, ...(data.room?.building ? data.room.unlocked ?? [] : zonesForLegacyStage(economy.stage.level))]);
    // 以前にレベルアップ済みのセーブにも、レベルに応じたエリアを反映する
    zonesUpToLevel(economy.stage.level).forEach((id) => unlocked.add(id));
    if (slugOwned && !visiting) unlocked.add('slug1');
    if (!data.room?.layout) {
      // 間取りを選ぶ前のセーブを、選んだ間取りへ移す
      migrateToLayout({ manager, unlocked, wasBuilding: !!data.room?.building, inventory, expeditions, economy });
      resetLights();
      economy.setFloor(0);
    } else if (oldBuilding) {
      // 間取りを広げた：物を元のエリアの新しい位置へ移し、置けない物だけ空いている場所へ（照明は置き直す）
      if (oldGrid) migrateLayoutV4({ manager });
      if (builtVer < 6) migrateWingV6({ manager, moved: oldGrid });
      // 版5：屋外ひろば・自然再現エリアを廃止し、左に海獣広場・売店・食堂を設けた。置けなくなった物だけ移す
      relocateInvalid({ manager, unlocked, inventory, expeditions, economy });
      if (oldGrid) resetLights();
    }
    delete roomSettings.plan;
    manager.setFloor(economy.floor);
    life.fromJSON(data.life, { own: !visiting, oldShops: data.life ? 0 : data.ops?.shops ?? 0 });
    if (!visiting) daily.fromJSON(data.daily);
    if (!visiting) minigames.fromJSON(data.minigames);
    if (!visiting) {
      const shown = new Set(manager.exhibits.flatMap((t) => Object.entries(t.userData.creatures ?? {}).filter(([, n]) => n > 0).map(([id]) => id)));
      if (life.repairDiscoveries(shown)) saveAfterLoad = true;
      // ふ化待ちがあったころのガチャの卵は、生き物にして渡す（発見の報酬とメールがあるので life を読んだあと）
      const seen = { ...expeditions.seen };
      const hatched = gacha.releaseEggs();
      if (hatched.length) {
        saveAfterLoad = true;
        gain(creatureGains(hatched, false, seen));
        life.mail.add({ key: 'gacha-eggs-retired', kind: 'room', title: tr('ふ化中の卵がすべてかえりました'), body: tr('ガチャで引いた生き物は、ふ化を待たずにすぐ手に入るようになりました。ふ化中だった卵の生き物{0}匹を、在庫に入れました。', [hatched.length]) });
      }
    }
    // 別館の階が未建設なら本館へ戻す
    if (isExtraFloor(economy.floor) && !floorOrder(unlocked).includes(economy.floor)) {
      economy.setFloor(0);
      manager.setFloor(0);
    }
    applyRoom(true);
    views.syncRail();
    shell.update();
    return reset;
  }

  // ---- オンライン：クラウド保存・フレンド・訪問 -------------------------------
  const online = new Online();
  const shotApi = shot ? new ShotApi(online) : null;
  shot?.connect(shotApi);
  let visiting = null; // { mine: 自分のスナップショット }
  /** ホームの操作の案内。訪問中は水槽の管理ができないので出さない（歩き方の案内は visit/walkUi.js） */
  const homeHint = () => (visiting ? '' : HINT.home);

  // ---- 水槽の共有（URL を知っている人がログインなしで見られる。src/share/） ----
  const shareApi = new ShareApi(online);
  let sharing = false;
  async function shareTank(obj) {
    if (visiting) return toast(tr('自分の水族館の水槽だけ共有できます'));
    if (!online.user) return toast(tr('共有するにはログインしてください'), { error: true });
    if (sharing) return;
    sharing = true;
    const title = obj.userData.name || getDef(obj.userData.defId).name;
    try {
      const old = await shareApi.find(obj.userData.uid);
      let pick = 'update';
      if (old) {
        pick = await choose({
          title: tr('この水槽は共有中です'),
          text: tr('これまでに {0} 回見られました。\n共有した時点の姿が表示されています。', [old.views]),
          buttons: [{ key: 'update', label: tr('今の水槽で更新して送る'), kind: 'primary' }, { key: 'send', label: tr('URL だけ送る') }, { key: 'stop', label: tr('共有をやめる'), kind: 'danger' }],
        });
        if (!pick) return;
      }
      if (pick === 'stop') {
        await shareApi.unshare(obj.userData.uid);
        return toast(tr('共有をやめました。URL を開いても表示されなくなります'));
      }
      let url = shareUrl(old?.id);
      if (pick === 'update') {
        toast(tr('共有の準備中…（水槽を撮影しています）'), { duration: 4000 });
        url = await shareApi.share(manager, obj);
      }
      life.state.flags.shared = true; // 目標「水槽を共有する」
      const r = await sendUrl(url, title);
      if (r === 'copied') toast(tr('共有ページの URL をコピーしました。LINE やインスタに貼り付けて送れます'), { duration: 4000 });
    } catch (e) {
      toast(e.message ?? String(e), { error: true, duration: 4000 });
    } finally {
      sharing = false;
    }
  }
  /** 訪問先のセーブを5分間だけ覚えておく（続けて訪問しても読み直さない＝転送量を減らす） */
  const VISIT_CACHE_MS = 5 * 60 * 1000;
  const visitCache = new Map();
  async function loadVisit(id) {
    const hit = visitCache.get(id);
    if (hit && Date.now() - hit.at < VISIT_CACHE_MS) return structuredClone(hit.data);
    const data = await online.load(id);
    if (data) visitCache.set(id, { at: Date.now(), data: structuredClone(data) });
    return data;
  }
  /** フレンド・同盟の仲間の水族館を訪問する。pose：歩き始める場所（ベストショットを撮った所） */
  async function visitAquarium(id, name, pose = null) {
    // 読み込みの間は訪問の画面を出す（速く読めても最低3秒）
    const splash = showVisitSplash(name);
    let data;
    try {
      data = await loadVisit(id);
    } catch (err) {
      await splash.close();
      throw err;
    }
    if (!data) {
      await splash.close();
      return toast(tr('{0} さんはまだ水族館を保存していません', [name]), { error: true });
    }
    await prebuildRocks(data.objects); // 岩の形を少しずつ先に作る（反映のあいだ読み込み画面が止まる時間を短くする）
    beginVisit(data, name, pose);
    clearPrebuiltRocks();
    await splash.close();
  }
  /** 読み込んだ相手のセーブで訪問を始める（エントランスか、pose の場所から、観客の目線で入館する） */
  function beginVisit(data, name, pose = null) {
    if (!visiting) visiting = { mine: snapshot() };
    gameSheet.close();
    mapPage.close();
    applySnapshot(data);
    document.body.classList.add('visiting');
    $('visit-label').textContent = tr('{0} さんの水族館', [name]);
    $('visit-bar').hidden = false;
    hud.setVisit({ name });
    shell.setHint(homeHint());
    visitWalk.start({ pose: pose && floorOrder(unlocked).includes(pose[0]) ? pose : null });
  }

  const autoSave = new AutoSave({
    save: (data, force, urgent) => online.save(data, force, urgent),
    getSnapshot: () => snapshot(),
    isPaused: () => !!visiting || !online.user,
    onState: (s) => hud.setSaveState(s),
    onConflict: () => ($('save-conflict').hidden = false),
    // 端末内の控え（急に閉じてもクラウドへ届かなかった変更を次回に送り直す）
    // ふだんは小分けに圧縮して書く（画面を止めない）。閉じる瞬間（urgent）はその場で書く
    keep: (s, urgent) => online.user && (urgent ? writeJournal(online.user.id, s, online.rev) : writeJournalLater(online.user.id, s, online.rev).catch((err) => console.warn(err.message))),
    onSaved: () => online.user && markJournalSynced(online.user.id, online.rev),
  });
  $('btn-conflict-load').addEventListener('click', async () => {
    try {
      const data = await online.load();
      if (data) applySnapshot(data);
      autoSave.markLoaded();
      $('save-conflict').hidden = true;
      toast(tr('最新のデータを読み込みました'));
    } catch (err) {
      toast(err.message, { error: true });
    }
  });
  $('btn-conflict-keep').addEventListener('click', async () => {
    $('save-conflict').hidden = true;
    if (await autoSave.overwrite()) toast(tr('この端末の内容で保存しました'));
    else toast(tr('保存できませんでした'), { error: true });
  });
  // ユーザー設定（メニュー → ユーザー設定）。フレンドは同盟の画面で扱う
  const friendPanel = new AccountPanel({
    blocks: shotApi,
    el: $('friend-sheet'),
    online,
    toast,
    onSave: async () => {
      if (visiting) return toast(tr('訪問中は保存できません'), { error: true });
      await autoSave.saveNow();
      toast(tr('クラウドに保存しました'));
    },
    onLoad: async () => {
      if (visiting) return toast(tr('訪問中は読み込めません'), { error: true });
      const data = await online.load();
      if (!data) return toast(tr('クラウドにまだ保存がありません'));
      applySnapshot(data);
      autoSave.markLoaded();
      toast(tr('クラウドから読み込みました'));
    },
    beforeSignOut: () => autoSave.flush(),
    onSignOut: () => notices.notifier.clear().finally(() => location.reload()), // スプラッシュのログインへ戻る
    onRedeem: (code) => purchases.redeem(code), // 配布コード（Web 版だけ。付与はサーバー）
  });
  $('btn-online').addEventListener('click', () => {
    shell.toggleMenu(false);
    friendPanel.open();
  });

  // ---- 上部バー・下部メニュー・アイテム ---------------------------------------
  // プレイヤーアイコン：これまでの「その他」のメニュー（拡張・館内エリア・フレンド・保存など）を開く
  const hud = new Hud({ el: $('hud'), economy, online, wallet, onAccount: () => !visiting && shell.toggleMenu(), onStore: () => !visiting && gameSheet.openStore() });
  /** ウミウシ館の区画（ワールド座標。カメラを合わせる） */
  function slugBounds() {
    const [i0, j0, i1, j1] = SLUG_RECT;
    const x0 = (i0 - GRID_X / 2) * CELL_SIZE, z0 = (j0 - GRID_Z0) * CELL_SIZE, x1 = (i1 + 1 - GRID_X / 2) * CELL_SIZE, z1 = (j1 + 1 - GRID_Z0) * CELL_SIZE;
    return { x0, z0, x1, z1, cx: (x0 + x1) / 2, cz: (z0 + z1) / 2, w: x1 - x0, d: z1 - z0 };
  }
  /** エリアを解放して建物を作り直す */
  function unlockZone(id) {
    unlocked.add(id);
    applyRoom(false);
    views.syncRail();
    shell.update();
    const z = getZone(id);
    toast(z.wing || z.slug ? tr('{0} を建設しました', [z.name]) : tr('{0} を解放しました', [z.name]));
    // 別館・ウミウシ館は建てたらその階へ移動して見せる（ウミウシ館はその棟を映す）
    if (z.wing || z.slug) {
      gameSheet.close();
      views.goFloor(z.floor);
      cameraCtl.frameBounds(z.slug ? slugBounds() : room.plan.bounds(CELL.FLOOR));
    }
  }
  const life = new LifeSystems({
    isUnlocked: (id) => unlocked.has(id),
    sceneMgr, room, manager, economy, ops, inventory, expeditions, previews, toast,
    getHome: () => home, goalEl: $('goal-card'), wallet, items,
  });
  life.offlineHours = () => (wallet.hasPass() ? PASS.offlineHours : OFFLINE_MAX_HOURS);
  life.extraCostPerSec = () => reserve.stats().net / 3600;
  reserve.addEventListener('reward', (e) => life.mail.addReward(e.detail)); // 初めての保護
  reserve.addEventListener('unpaid', (e) => e.detail && life.mail.add({ key: `reserve-unpaid:${new Date().toDateString()}`, kind: 'room', title: tr('環境保護区の維持費が払えていません'), body: tr('コインが足りないため、保護区の効果（来館者の増加）が止まっています。収入を増やすか、保護している生き物を減らしてください。') }));
  const daily = new Daily({ wallet, mail: life.mail, toast, streak: { get: () => life.state.streak, set: (s) => (life.state.streak = s) }, payCoin: (n) => {
    economy.earn(n);
    gain([{ kind: 'coin', n }]);
  }, scale: () => economy.stage.visitorFactor / 4 });
  life.dailyInfo = () => daily.info;
  // 連続ログインボーナス：渡したらすぐ保存し、画面を出す（閉じると獲得アイテム一覧）
  let loginShown = null;
  const saveStreak = () => autoSave.flush().catch((err) => console.warn(err.message));
  daily.addEventListener('restored', saveStreak);
  daily.addEventListener('login', () => {
    saveStreak();
    loginShown = showLoginBonus(daily);
  });
  if (import.meta.env.DEV) window.__daily = daily;
  let dailyReady = false; // セーブを反映してスプラッシュを閉じてから（ログインボーナスなどを渡す）
  daily.isActive = () => !visiting && dailyReady;
  const purchases = new Purchases({ wallet, items, online, decor });
  // 配布コードの限定種（色違い）：サーバーで受け取った数だけ在庫へ入れ、獲得アイテム一覧に出す
  purchases.onPromo = (list) => {
    const seenBefore = { ...expeditions.seen };
    for (const [id, n] of list) for (let i = 0; i < n; i++) expeditions.discover(id);
    gain(creatureGains(list.flatMap(([id, n]) => Array(n).fill(id)), false, seenBefore));
  };
  // ウミウシ館の権利があれば1Fを建てる（セーブに無いときだけ。他人の水族館を見ているときは何もしない）
  purchases.onSlugStage = () => {
    slugOwned = true;
    if (!visiting && !unlocked.has('slug1')) unlockZone('slug1');
  };
  // 総合レベルのランキング（イベント画面のタブ）。点数は5分ごとに送る
  const rankingView = new RankingView({ manager, expeditions, online, previews, isVisiting: () => !!visiting, onLoaded: () => gameSheet.view === 'event' && gameSheet.render() });
  life.panels.event.view.ranking = rankingView;
  setInterval(() => document.visibilityState === 'visible' && rankingView.submit().catch((err) => console.warn(err.message)), 300000);
  // ミニゲーム（イベント画面のタブ。毎日3種・★とランキングの報酬。src/minigames/）。遊んでいる間は館内を描画しない
  const minigames = new Minigames({ wallet, economy, items, api: new MinigameApi(online) });
  const renderEvent = () => gameSheet.view === 'event' && gameSheet.render();
  const mgView = new MinigameView({ minigames, toast, isVisiting: () => !!visiting, onChange: renderEvent, onReward: (r) => life.mail.addReward(r) });
  mgView.player = new MinigamePlayer({ minigames, onClose: () => { mgView.refresh(); renderEvent(); } });
  life.panels.event.view.minigames = mgView;
  minigames.addEventListener('change', renderEvent);
  // 操作の案内（チュートリアル・目標の進め方）：押す場所を指のマークで示す
  const guide = new Guide();
  if (import.meta.env.DEV) Object.assign(window, { __guide: guide, __hall: hall, __manager: manager, __life: life, __ex: expeditions, __decor: decor, __builder: builder, __reserve: reserve, __daily: daily, __mini: minigames }); // 開発用：動作を調べる
  const _box = new THREE.Box3();
  const _v = new THREE.Vector3();
  const guideEnv = {
    /** 画面に映っている水槽（生き物のいる水槽・画面の中央に近い水槽を優先）の画面上の位置 */
    tankRect() {
      if (mode !== 'home' || mapPage.isOpen || gameSheet.view) return null;
      const cam = sceneMgr.camera;
      const W = innerWidth;
      const H = innerHeight;
      let best = null;
      for (const t of manager.tanks) {
        if (!t.visible) continue;
        _box.setFromObject(t);
        let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
        for (let k = 0; k < 8; k++) {
          _v.set(k & 1 ? _box.max.x : _box.min.x, k & 2 ? _box.max.y : _box.min.y, k & 4 ? _box.max.z : _box.min.z).project(cam);
          if (_v.z > 1) continue;
          const sx = ((_v.x + 1) / 2) * W;
          const sy = ((1 - _v.y) / 2) * H;
          x0 = Math.min(x0, sx); y0 = Math.min(y0, sy); x1 = Math.max(x1, sx); y1 = Math.max(y1, sy);
        }
        const cx = (x0 + x1) / 2;
        const cy = (y0 + y1) / 2;
        if (!(x1 > x0) || cx < 40 || cx > W - 40 || cy < 120 || cy > H - 140) continue;
        const life_ = Object.values(t.userData.creatures ?? {}).some((n) => n > 0) ? 0 : 1;
        const score = life_ * 1e6 + Math.hypot(cx - W / 2, cy - H / 2);
        if (!best || score < best.score) best = { score, x0, y0, x1, y1 };
      }
      if (!best) return null;
      // 小さい水槽はタップしやすい大きさで示し、大きすぎる水槽は中央の一部だけを示す（周りを暗くしすぎない）
      const w = Math.min(Math.max(best.x1 - best.x0, 56), W * 0.6);
      const h = Math.min(Math.max(best.y1 - best.y0, 56), H * 0.4);
      return new DOMRect((best.x0 + best.x1) / 2 - w / 2, (best.y0 + best.y1) / 2 - h / 2, w, h);
    },
    pinRect: (id) => mapPage.pinRect(id),
    firstDest: () => (DESTINATIONS.find((d) => d.stage <= economy.stage.level) ?? DESTINATIONS[0]).id,
  };
  const tutorial = new Tutorial({ guide, env: guideEnv, getState: () => life.state, getStats: () => life.stats(), economy, toast });
  // ミッションの画面。左上のボタンからは、ボタンに出ているほう（デイリーか章ごとの目標）のタブを開く
  const missionView = new MissionView({
    daily, life,
    onGuide: (g) => {
      gameSheet.close();
      tutorial.guideGoal(g);
    },
    onGo: (go) => goMission(go),
    onChange: () => gameSheet.view === 'mission' && gameSheet.render(),
  });
  const openMissions = (tab = 'daily') => {
    missionView.tab = tab;
    gameSheet.openPanel('mission');
  };
  life.onGoalTap = () => {
    const d = daily.info;
    openMissions(d.done >= d.total && !d.ready && life.currentGoal ? 'section' : 'daily');
  };
  /** デイリーミッションをタップ：それを進める画面を開く（go は missionData.js） */
  function goMission(go) {
    if (visiting) return;
    if (go === 'mini') {
      life.panels.event.view.act('ev-tab', 'mini');
      return gameSheet.openPanel('event');
    }
    if (go !== 'trip') return gameSheet.openPanel(go);
    // 帰った隊がいるか、全部の隊が出ていれば隊の一覧へ。出せる隊があれば、行き先を選ぶ地図へ
    const back = expeditions.trips.some((t) => expeditions.isDone(t));
    if (!back && expeditions.canDepart(economy.stage.level)) {
      gameSheet.close();
      return mapPage.isOpen ? undefined : mapPage.open();
    }
    expeditionView.focus = null;
    gameSheet.openPanel('expedition');
  }
  minigames.addEventListener('played', () => daily.count('minis'));
  // 案内の判定に使う数（4回/秒だけ計算する）
  let guideCtx = null;
  let guideCtxAt = 0;
  const guideState = (time) => {
    if (!guideCtx || time - guideCtxAt > 0.25) {
      guideCtx = { ...life.stats(), mode, mapOpen: mapPage.isOpen, sheet: gameSheet.view ?? null };
      guideCtxAt = time;
    }
    return guideCtx;
  };
  $('btn-tutorial').addEventListener('click', () => {
    shell.toggleMenu(false);
    tutorial.restart();
  });
  // 来館者（人の表示）の表示・非表示。端末ごとに覚える。非表示の間は人の動きの計算も止まる
  let showVisitors = true;
  try { showVisitors = localStorage.getItem('aq.visitors') !== 'off'; } catch { /* 保存できない環境 */ }
  const setVisitors = segToggle([$('btn-visitors-on'), $('btn-visitors-off')], (i) => {
    showVisitors = i === 0;
    try { localStorage.setItem('aq.visitors', showVisitors ? 'on' : 'off'); } catch { /* 保存できない環境 */ }
  });
  setVisitors(showVisitors ? 0 : 1);
  // 言語（選ぶと読み込み直す。src/i18n/i18n.js）
  const selLang = $('sel-lang');
  selLang.append(...Object.entries(LANGS).map(([id, name]) => Object.assign(new Option(name, id, false, id === lang), { lang: id })));
  selLang.addEventListener('change', () => setLang(selLang.value));
  // 音（src/audio/）：BGM と、見ている水槽の音（流れ・鳴く生き物）。メニューで BGM・水槽の音・音量
  const sound = createSound();
  setupAudioSettings(sound, $);
  setupRenderSettings({ sceneMgr, buttons: [$('btn-quality-std'), $('btn-quality-low')], lostBox: $('gl-lost'), reloadButton: $('btn-gl-reload') });
  setupSchoolLab($('btn-quality-std').closest('.menu-row'), sceneMgr.renderer); // 群れのインスタンス描画の試作（隠しメニュー。expedition/school/）
  const allianceApi = new AllianceApi(online);
  // ベストショットのタイムライン（イベント画面のタブ。src/shot/）
  if (shotApi) {
    life.panels.event.view.shots = createShotBoard({
      api: shotApi, toast, isVisiting: () => !!visiting, onChange: renderEvent,
      onReward: (r) => life.mail.addReward(r),
      tokens: { get: () => life.state.shotToken, renew: () => (life.state.shotToken = newToken()) }, // 報酬の受け取りの合い言葉（セーブに入れる）
      save: () => autoSave.saveNow(),
      getAllies: async () => (await allianceApi.refresh({ maxAge: 600000 }))?.members ?? [],
      onVisit: (id, name, pose) => visitAquarium(id, name, pose).catch((err) => toast(err.message, { error: true })),
    });
  }
  const fishingScene = new FishingScene($('fishing-scene')); // 漁法と合同調査の採取の再現（全画面）
  const allianceView = new AllianceView({
    mailbox: life.mail, scene: fishingScene,
    api: allianceApi, online, economy, expeditions, toast,
    onVisit: (id, name) => visitAquarium(id, name),
    onChanged: () => mapPage.refresh(),
    // 成果の受け取りの合い言葉（セーブに入れる。allianceClaims.js）と、受け取った直後の保存
    tokens: { get: () => life.state.jointToken, renew: () => (life.state.jointToken = newToken()) },
    save: () => autoSave.flush(),
  });
  if (import.meta.env.DEV) window.__ally = allianceView; // 開発用：同盟の画面をログインなしで試す
  const expeditionView = new ExpeditionView({ economy, expeditions, toast, previews, getHome: () => home, getDiscount: () => researchBonus(life.backyard.level('field')), getCapacity: () => life.backyard.capacity, fishing: fishingScene, items, wallet, hasSlug: () => unlocked.has('slug1'), onChange: () => gameSheet.view === 'expedition' && gameSheet.render() });
  // 地図で選んだ仲間の水族館
  const placeView = {
    pin: null,
    html() {
      const name = String(this.pin?.label ?? '').replace(/[&<>"']/g, '');
      return `<div class="st-sum"><b>${tr('{0} さんの水族館', [name])}</b><small>${this.pin?.kind === 'ally' ? tr('同盟の仲間') : tr('フレンド')}</small><button data-act="place-visit" class="primary">${ib('enter', tr('訪問する'))}</button></div>`;
    },
    act(act) {
      if (act !== 'place-visit') return false;
      visitAquarium(this.pin.id, this.pin.label).catch((err) => toast(err.message, { error: true }));
      return true;
    },
  };
  const mapPage = new MapPage({
    el: $('map-page'), toast,
    getHome: () => home,
    getLevel: () => economy.stage.level,
    isTripDone: (dest) => expeditions.trips.some((t) => t.dest === dest && expeditions.isDone(t)),
    loadPlaces: async () => {
      if (!online.user) return [];
      await allianceApi.refresh({ maxAge: 600000 }); // 仲間の立地はめったに変わらない
      const allies = (allianceApi.state?.members ?? []).filter((m) => m.id !== online.user.id).map((m) => ({ ...m, kind: 'ally' }));
      const { friends } = await online.friends();
      const others = friends.filter((f) => !allies.some((a) => a.id === f.id));
      return [...allies, ...others.map((p) => ({ ...p, kind: 'friend' }))];
    },
    onDest: (id) => {
      expeditionView.focus = id;
      gameSheet.openPanel('expedition');
    },
    onPlace: (pin) => {
      placeView.pin = pin;
      gameSheet.openPanel('place');
    },
    onTrips: () => {
      expeditionView.focus = null;
      gameSheet.openPanel('expedition');
    },
    onStamps: () => gameSheet.openPanel('stamps'),
    onZukan: () => gameSheet.openPanel('zukan'),
    getMoveCost: () => relocateCost(economy.stage.level),
    canAfford: (cost) => economy.canAfford(cost),
    // 地図の確認ボタン（費用を出した「ここに移転する」）を押したときだけ呼ばれる。できなかったら false
    onHomeSet: (p) => {
      if (visiting) return toast(tr('訪問中は立地を変えられません'), { error: true }), false;
      const old = home;
      if (old) {
        const cost = relocateCost(economy.stage.level);
        if (!economy.canAfford(cost)) return toast(tr('移転には {0}コインが必要です', [cost.toLocaleString(LOCALE)]), { error: true }), false;
        economy.spend(cost);
      }
      home = p;
      expeditions.rescaleTrips(old ?? DEFAULT_HOME, p);
      mapPage.refresh();
      if (gameSheet.view === 'expedition') gameSheet.render();
      toast(old ? tr('立地を移転しました。採取地までの時間と費用が変わります') : tr('立地を設定しました'));
      if (online.user) allianceApi.setLocation(p).catch((err) => console.error(err));
      return true;
    },
  });
  // 展示水槽で生まれた稚魚の回収：繁殖施設の空いているカプセルへ移し、その画面を開く
  const breeding = life.backyard.breeding;
  const nursery = new NurseryTanks({ manager, getJobs: () => breeding.jobs });
  function collectFry(uid) {
    if (visiting || interiorCam.busy) return;
    const seed = breeding.births.of(uid)?.seed;
    const capsule = breeding.adopt(uid);
    if (capsule == null) return;
    for (const m of life.mail.items) if (m.kind === 'baby' && !m.done && m.data.uid === uid && m.data.seed === seed) life.mail.finish(m.id, tr('稚魚を育成カプセルに移しました'));
    if (gameSheet.view === 'tank') gameSheet.close();
    interiorCam.exit();
    goHome();
    openBreed(capsule);
    toast(tr('稚魚を育成カプセルに移しました'));
  }
  function openBreed(capsule = null) {
    if (capsule != null) life.panels.breed.view.focus(capsule);
    gameSheet.openPanel('breed');
  }
  const fryButton = new FryButton({ el: $('fry-btn'), births: breeding.births, getTank: () => (mode === 'tank' && !visiting ? focusTank : null), onCollect: collectFry });
  life.panels.breed.view.onShowTank = showTank;
  life.panels.breed.view.onLayout = () => {
    gameSheet.close();
    enterHallEdit();
  };
  life.panels.backyard.view.onBreed = () => openBreed();
  breeding.addEventListener('change', () => {
    fryButton.update();
    if (gameSheet.view === 'breed') gameSheet.render();
  });

  const cleanView = new CleanView({ manager, economy, ops, toast, getTanks: () => manager.tanks, onChanged: () => shell.update(), thumb: (t) => tankShots.url(t) });
  const tankView = new TankView({
    manager, expeditions, economy, previews, toast, cleanView,
    careView: life.panels.care.view,
    // 館内レイアウト編集から開いたときは、水槽内の編集を終えたら館内レイアウト編集へ戻る
    onInterior: (tank) => enterInteriorEdit(tank, mode === 'hall-edit' ? 'hall' : 'tank'),
    lookHtml: (tank) => customizer.lookHtml(tank),
    onShare: (tank) => shareTank(tank),
    onGrow: (id) => {
      life.panels.zukan.view.focus(id); // 図鑑の育成カードを開く
      gameSheet.openPanel('zukan');
      requestAnimationFrame(() => document.querySelector('.cg-pop')?.scrollIntoView({ block: 'center' }));
    },
    onChanged: () => {
      shell.update();
      if (mode === 'tank' && focusTank) shell.setMode('tank', tankLabel(manager, focusTank));
    },
  });
  const mailView = new MailView({ mailbox: life.mail, manager, expeditions, economy, wallet, items, ops, cleanView, careView: life.panels.care.view, allianceView, previews, toast, breeding: life.backyard.breeding, onOpenClean: () => gameSheet.openPanel('clean'), onOpenBreed: () => openBreed(), onShowTank: showTank });
  tankView.births = breeding.births;
  tankView.onFry = collectFry;
  expeditions.addEventListener('claimed', (e) => {
    life.mail.count('trips');
    life.mail.count('caught', e.detail.length);
  });
  const syncMailBadge = () => {
    const n = life.mail.unread;
    $('mail-badge').hidden = !n;
    $('mail-badge').textContent = n > 99 ? '99+' : n;
    $('side-mail').classList.toggle('has-mail', life.mail.pending > 0);
  };
  life.mail.addEventListener('change', () => {
    syncMailBadge();
    if (gameSheet.view === 'mail') gameSheet.render();
  });
  // スクロールする画面は開くたびに先頭から表示する
  watchScrollReset(['editor', 'detail-panel', 'room-panel', 'build-panel', 'expand-panel', 'menu-sheet', 'friend-sheet', 'layout-picker', 'map-page', 'fishing-scene', 'offline-report']);
  // 環境保護区：フィールドのある区画のカードをタップすると、全画面のフィールドに入って泳いで見て回る。生き物の追加はフィールドの中の一覧から
  const reserveView = new ReserveView({
    reserve, expeditions, economy, previews, builder, toast,
    onEnter: (id) => {
      gameSheet.close();
      fieldView.open(id);
    },
  });
  const fieldView = new FieldView($('reserve-field'), { reserve, panel: { html: (id) => reserveView.parcelHtml(id), act: (act, id) => reserveView.act(act, id), input: (el) => reserveView.input(el) } });
  fieldView.onClose = () => {
    reserveView.sel = null;
    gameSheet.openPanel('reserve');
  };
  if (import.meta.env.DEV) window.__field = fieldView;
  const gachaView = new GachaView({ gacha, decor, wallet, purchases, previews, toast, onChange: () => gameSheet.view === 'gacha' && gameSheet.render() });
  // 店舗運営：売店と食堂のタブ
  const shopTabs = new ShopTabs({
    store: new ShopView({ ops, economy, inventory, onPlace: (id) => { gameSheet.close(); mapPage.close(); if (mode !== 'hall-edit') enterHallEdit(); hall.startPlacement(id); } }),
    diner: new DinerView({ expeditions, economy, previews, toast, isOpen: () => unlocked.has('diner') }),
  });
  setVariantShotsReady(() => gameSheet.view === 'zukan' && gameSheet.render());
  setBreedShotsReady(() => gameSheet.view === 'breed' && gameSheet.render());
  life.panels.zukan.view.onRefuse = () => gameSheet.openPanel('refuse');
  life.panels.zukan.view.onPlace = (dest, creature) => {
    expeditionView.aim(dest, creature); // 図鑑の地図の旗から
    gameSheet.openPanel('expedition');
  };
  const gameSheet = new GameSheet({
    el: $('game-sheet'), economy, inventory, expeditions, ops, previews, toast,
    panels: {
      expedition: { title: tr('採取遠征'), view: expeditionView },
      ally: { title: tr('同盟水族館'), view: allianceView },
      place: { title: tr('水族館'), view: placeView },
      clean: { title: tr('水槽の掃除'), live: true, view: cleanView },
      tank: { get title() { return tankView.title; }, view: tankView },
      build: { title: tr('水槽建造'), view: new BuildView({ economy, inventory, toast, onChange: () => gameSheet.view === 'build' && gameSheet.render() }) },
      staff: { title: tr('スタッフ'), live: true, view: new StaffView({ ops }) },
      shop: { title: tr('店舗運営'), get live() { return shopTabs.tab === 'store'; }, view: shopTabs }, // 食堂は数を選ぶので、定期的な描き直しはしない
      ...life.panels,
      mission: { title: tr('ミッション'), live: true, view: missionView },
      stamps: { title: tr('水族館スタンプ'), view: new StampView({ book: stamps, expeditions, previews, toast, save: () => autoSave.flush().catch((err) => console.warn(err.message)), canStamp: () => !visiting }) },
      gacha: { get title() { return gachaView.title; }, view: gachaView },
      store: { title: tr('ショップ'), live: true, view: new StoreView({ wallet, items, daily, purchases, builder, toast, onMissions: () => openMissions(), onChange: () => gameSheet.view && gameSheet.render() }) },
      mail: { title: tr('メール'), live: true, view: mailView },
      pool: { title: tr('イルカプール'), view: new PoolView({ pool, expeditions, previews, toast }) },
      refuse: { title: tr('受取拒否の設定'), view: new RefuseView({ expeditions, previews }) },
      seapen: {
        title: tr('屋外生け簀'),
        view: new SeaPenView({
          pen: seaPen, economy, expeditions, previews, toast, builder,
          onLook: () => {
            gameSheet.close();
            mapPage.close();
            if (mode !== 'home') goHome();
            visitWalk.endOwn();
            // 1階の表示に切り替え（階の表示も合わせる）、切り替えのカメラ移動を止めて生け簀を映す
            views.goFloor(0);
            views.tween = null;
            cameraCtl.frameBounds(penScene.bounds());
          },
        }),
      },
      reserve: { title: tr('環境保護区'), live: true, view: reserveView },
      zones: {
        title: tr('館内エリア'),
        view: new ZoneView({
          economy, getUnlocked: () => unlocked, onUnlock: (id) => builder.orderZone(id), builder,
          getLook: (id) => zoneLookOf(roomSettings, id),
          onLook: (id, kind, color) => {
            setZoneLook(roomSettings, id, kind ? { [kind]: color } : null);
            // 壁は1枚ごとの指定を消して、部屋の壁すべてに効かせる
            if (!kind || kind === 'wall') setRoomWalls(roomSettings, new FloorPlan(getZone(id).floor, unlocked), id, null);
            room.applyLook(roomSettings);
            if (!kind) gameSheet.render();
          },
          getDefault: () => roomSettings,
          // 全館の標準：個別に決めた所（部屋・壁1枚）は変わらず、決めていない所だけがこれに従う
          onDefault: (kind, prop, value) => {
            roomSettings[kind] = { ...roomSettings[kind], [prop]: value };
            room.applyLook(roomSettings);
          },
          onRename: (id, name) => {
            roomSettings.zoneNames = setZoneNames({ ...roomSettings.zoneNames, [id]: name });
            zoneLabels.update(economy.floor, unlocked);
            gameSheet.render();
            toast(tr('エリア名を「{0}」にしました', [getZone(id).name]));
          },
        }),
      },
    },
    creatureView: new CreatureView({ manager, expeditions, previews, toast, economy, onChanged: () => shell.update(), hasCafe: () => unlocked.has('diner') }),
    stockView: new StockView({ inventory, items, decor, previews, onUseCatch: (id) => useCatchItem({ id, items, expeditions, toast, claim: (seeds, mults) => mailView.claimTrips(seeds, mults) }) }),
    onPlace: (id) => {
      if (mode !== 'hall-edit') enterHallEdit();
      hall.startPlacement(id);
    },
  });
  setupRefusePrompt({ expeditions, canShow: () => !visiting && mode === 'home', onOpen: () => gameSheet.openPanel('refuse') });
  const bottomNav = new BottomNav({
    el: $('bottom-nav'),
    onSelect: (id) => {
      if (mode !== 'home' || visiting) return;
      const wasOpen = gameSheet.view;
      const itemsOpen = gameSheet.isItems;
      gameSheet.close();
      friendPanel.close();
      if (id === 'map') return mapPage.toggle();
      shell.toggleMenu(false);
      if (id === 'event') {
        mapPage.close();
        return wasOpen === 'event' ? undefined : gameSheet.openPanel('event');
      }
      if (id === 'layout') {
        mapPage.close();
        return enterHallEdit();
      }
      if (id === 'ally') {
        if (wasOpen === 'ally') return;
        gameSheet.openPanel('ally');
        return allianceView.load(() => gameSheet.view === 'ally' && gameSheet.render());
      }
      if (id === 'items') return itemsOpen ? undefined : gameSheet.openItems();
      if (id === 'shop') return wasOpen === id ? undefined : gameSheet.openPanel(id);
      if (wasOpen !== `feature:${id}`) gameSheet.openFeature(id);
    },
  });
  // 地図を開いている間は、地図のボタンを「水族館」（戻る）にする
  new MutationObserver(() => {
    const open = !mapPage.el.hidden;
    bottomNav.setButton('map', open ? 'layout' : 'map', open ? tr('水族館') : tr('地図'));
  }).observe(mapPage.el, { attributes: true, attributeFilter: ['hidden'] });
  // 開き直したときは前回の受け取り結果を消す（下の開閉処理より先に動かす）
  // 開き直したときは未読のあるタブを開き、前回の受け取り結果を消す（下の開閉処理より先に動かす）
  $('side-mail').addEventListener('click', () => mailView.reset(), true);
  $('side-gacha').addEventListener('click', () => gachaView.reset(), true); // 一覧から始める
  for (const [btn, id, ic] of [['side-mail', 'mail', 'mail'], ['side-clean', 'clean', 'clean'], ['side-care', 'care', 'care'], ['side-breed', 'breed', 'capsule'], ['side-gacha', 'gacha', 'egg'], ['side-zukan', 'zukan', 'zukan'], ['side-staff', 'staff', 'staff']]) {
    $(btn).querySelector('.sa-ico').innerHTML = icon(ic, 24);
    $(btn).addEventListener('click', () => {
      if (visiting) return;
      const open = gameSheet.view === id;
      gameSheet.close();
      if (!open) gameSheet.openPanel(id);
    });
  }
  for (const [btn, id] of [['btn-zones', 'zones'], ['btn-backyard', 'backyard'], ['btn-breed', 'breed'], ['btn-reserve', 'reserve']]) {
    $(btn).addEventListener('click', () => {
      shell.toggleMenu(false);
      gameSheet.openPanel(id);
    });
  }
  $('btn-event').addEventListener('click', () => {
    shell.toggleMenu(false);
    gameSheet.openPanel('event');
  });
  inventory.addEventListener('change', () => catalog.refresh());
  decor.addEventListener('change', () => catalog.refresh());
  // 遊んでいる間に、内装ガチャの物が「当たった数だけ」に替わったとき（訪問中は、戻って自分の館を読むときに数える）
  if (!byCount()) {
    setTimeout(() => {
      if (!visiting) decor.coverUse();
      customizer.renderPanel();
      if (gameSheet.view) gameSheet.render();
    }, COUNT_FROM - Date.now() + 50);
  }
  let lastDirty = -1;
  let lastHungry = -1;
  // 外注の完成チェック（閉じている間に完成した分も受け取る）
  setInterval(() => {
    if (visiting) return;
    inventory.collect();
    construction.tick(); // 終わった工事を完了させる（閉じている間に終わった分も）
    if ($('offline-report').hidden) daily.tick(); // 「おかえりなさい、館長」とログインボーナスを重ねない
    $('nav-map').classList.toggle('has-badge', expeditions.trips.some((t) => expeditions.isDone(t)));
    mapPage.refresh();
    for (const t of finishCleaning(manager.tanks)) {
      life.mail.count('cleans');
    }
    mailView.scan();
    life.mail.tickDay({ incomePerSec: economy.incomePerSec, visitors: economy.visitors, satisfaction: ops.satisfaction });
    const dirty = manager.tanks.filter((t) => needsCleaning(t)).length;
    if (dirty !== lastDirty) touchAppeal(); // 汚れは時間で進む。汚れた水槽の数が変わったら集客力を数え直す
    lastDirty = dirty;
    $('clean-badge').hidden = !dirty;
    $('clean-badge').textContent = dirty;
    $('side-sat').textContent = tr('満足度{0}%', [Math.round(ops.satisfaction)]);
    manager.updateCare();
    life.tick();
    reserve.tick(); // 環境保護区の維持費とエコツアー収入
    const hungry = manager.tanks.filter((t) => isHungry(t)).length;
    if (hungry !== lastHungry) touchAppeal(); // エサ切れも同じ
    lastHungry = hungry;
    $('care-badge').hidden = !hungry;
    $('care-badge').textContent = hungry;
    // 繁殖施設：繁殖水槽を置いたら出す。数は世話のできるカプセルと、水槽で生まれた赤ちゃん
    const babies = Object.keys(breeding.births.state.tanks).filter((uid) => breeding.births.of(uid).born).length;
    const breedTodo = breeding.careable().length + babies;
    $('side-breed').hidden = !life.backyard.breeders.length && !babies;
    $('breed-badge').hidden = !breedTodo;
    $('breed-badge').textContent = breedTodo;
    // 在庫で次のレベルに上げられる魚種がある（図鑑で育てられる）
    const shownBy = {};
    for (const t of manager.exhibits) for (const [id, n] of Object.entries(t.userData.creatures ?? {})) shownBy[id] = (shownBy[id] ?? 0) + n;
    const growable = CREATURES.filter((c) => expeditions.canLevelUp(c.id, shownBy[c.id] ?? 0)).length;
    $('zukan-badge').hidden = !growable;
    $('zukan-badge').textContent = growable;
  }, 1000);
  let returning = false; // 自分の館へ戻る準備の途中（もう一度押しても何もしない）
  $('btn-visit-end').addEventListener('click', async () => {
    if (!visiting || returning) return;
    returning = true;
    const mine = visiting.mine;
    await prebuildRocks(mine.objects).catch((err) => console.warn(err)); // 岩の形を先に少しずつ作る（戻る瞬間に長く止まらない）
    returning = false;
    visiting = null;
    visitWalk.stop();
    applySnapshot(mine); // 自分の館の俯瞰に戻る（applyRoom で全体が収まる位置へ）
    clearPrebuiltRocks();
    document.body.classList.remove('visiting');
    $('visit-bar').hidden = true;
    hud.setVisit(null);
    shell.setHint(homeHint());
    toast(tr('自分の水族館に戻りました'));
  });

  // 建造した水槽のサムネイルを撮る。まとめて1つの描画で順に撮る
  // （水槽ごとに描画を作ると、建造水槽の多いセーブで WebGL の上限を超えて本体の描画が切られ、読み込み直しを繰り返す）
  const pendingShots = [];
  let shooting = false;
  async function shootCustom() {
    shooting = true;
    try {
      await null; // 同じ読み込みで登録される水槽をまとめる
      while (pendingShots.length) {
        const shots = await generatePreviews(pendingShots.splice(0), buildObject, { dispose: disposeObject });
        shots.forEach((url, id) => putShot(previews, id, url));
        catalog.refresh();
        if (gameSheet.view) gameSheet.render();
      }
    } finally {
      shooting = false;
    }
  }
  setCustomHandler((def) => {
    pendingShots.push(def);
    if (!shooting) shootCustom().catch((err) => console.warn(err));
  });

  // 初期レイアウト（無料）：エントランスに水槽台＋60cm水槽
  startNewAquarium(DEFAULT_LAYOUT);
  goHome();

  // 開発時だけ：ブラウザのコンソールから状態を調べられるようにする
  if (import.meta.env.DEV) window.__app = { sceneMgr, manager, room, economy, inventory, expeditions, ops, get life() { return life; }, snapshot, applySnapshot, hud, get views() { return views; }, startNewAquarium, openTank: (t) => openTank(t), get cameraCtl() { return cameraCtl; }, visitWalk, beginVisit };

  // ---- ループ ---------------------------------------------------------------
  /**
   * 編集シート（＋詳細パネル）に隠れない領域の中央に視点の中心が来るよう、
   * カメラの投影をずらす（OrbitControls の注視点は変えない）。
   */
  let viewShift = 0;
  let editorTop = -1; // 編集シート（＋詳細パネル）の上端の、画面の下からの高さ
  const editorEl = $('editor');
  const panelEl = $('detail-panel');
  function updateViewShift() {
    const h = window.innerHeight;
    let top = h;
    if (!editorEl.hidden) top = editorEl.getBoundingClientRect().top;
    if (!editorEl.hidden && !panelEl.hidden) top = Math.min(top, panelEl.getBoundingClientRect().top);
    const target = Math.max(0, (h - top) / 2 - 20);
    if (editorTop !== h - top) document.documentElement.style.setProperty('--editor-h', `${(editorTop = h - top)}px`); // ヒントを編集シートの上に置く
    viewShift += (target - viewShift) * 0.2;
    sceneMgr.shiftView(viewShift < 0.5 ? 0 : viewShift);
  }

  /** 同盟に入っている間の来館者ボーナス */
  function allyBonus() {
    const a = allianceApi.state?.alliance;
    return a ? allianceBonus(allianceLevel(a.xp)) : 1;
  }

  /** 必要人員の計算に使う水族館の規模 */
  function opsContext() {
    const tanks = manager.tanks;
    return {
      potential: manager.totalAppeal() * economy.stage.visitorFactor,
      tanks: tanks.length,
      creatures: tanks.reduce((s, t) => s + Object.values(t.userData.creatures ?? {}).reduce((a, n) => a + n, 0), 0),
      level: economy.stage.level,
      showTanks: tanks.filter((t) => t.userData.defId === 'mammal').length * 2 + tanks.filter((t) => ['tunnel', 'cross'].includes(manager.defOf(t).shape)).length + (unlocked.has('pool') ? 4 : 0),
      labs: life.backyard.labCount,
      dirtyRatio: tanks.length ? tanks.filter((t) => needsCleaning(t)).length / tanks.length : 0,
    };
  }

  /** 「おかえりなさい、館長」。前のを閉じてから次を出す */
  let offlineShown = Promise.resolve();
  const showOffline = () => (offlineShown = offlineShown.then(() => !visiting && life.state.offline && welcomeBack($('offline-report'), { report: life.takeOffline(), economy, save: () => autoSave.flush().catch((err) => console.warn(err.message)) })));
  // iPhone の通知（アプリ版だけ）。裏に回して戻ったときも、留守の間の収入を起動時と同じ計算で渡す
  const notices = setupNotices({
    breeding, construction, wallet,
    isOwn: () => !visiting,
    isReady: () => introDone,
    isBusy: () => guide.active,
    offlineIncome: () => life.offlineSums(3600, ops.visitorMult).net > 0,
    onReturn: (at) => {
      life.settleOffline(new Date(at).toISOString(), ops.visitorMult);
      showOffline();
    },
    onOpen: (kind) => {
      if (kind === 'care') openBreed();
      else if (kind !== 'offline') gameSheet.openPanel('mail');
    },
  });
  setupNoticeSettings({ notifier: notices.notifier, after: $('btn-vol-0').closest('.menu-row') });

  const clock = new THREE.Clock();
  let drawing = false; // 起動画面の裏では館内を描かない（セーブの反映と重なると、iPhone でメモリが足りなくなる）
  let splashDone = false; // スプラッシュを閉じてから（セーブ反映後に）チュートリアルを判定する
  let introDone = false; // 起動時のお知らせ（新しい生き物）を閉じてからチュートリアルを出す（重ねない）
  let manual = false; // 録画中（開発用の録画・ベストショットの書き出し）は時計を止め、frame() を外から1コマずつ呼ぶ
  let lastFrame = 0;
  let cover = { state: 'show', top: 0, bottom: Infinity }; // 3D の画面のうち UI に隠れていない範囲（core/viewCover.js）
  const FROZEN_MS = 500; // 暗い幕・画面いっぱいのシートの下にある間、描き直す間隔
  let lastDrawn = 0;
  // 音の毎コマ（見ている水槽の音・BGM の下げ）。描画を止めている間も進める
  let soundAt = 0;
  const soundTank = () => ((mode === 'tank' || mode === 'interior-edit') && !interiorCam.busy && cover.state !== 'hidden' ? focusTank : null);
  sceneMgr.renderer.setAnimationLoop((t) => {
    sound.update(Math.min((t - soundAt) / 1000, 0.1), { tank: soundTank(), paused: mgView.player.isOpen });
    soundAt = t;
    // 間取りを選んでいる間・ミニゲームを遊んでいる間は裏の館内を描画しない
    if (!drawing || !$('layout-picker').hidden || manual || mgView.player.isOpen) return;
    // 120Hz の画面でも 60 コマ/秒まで（発熱を抑える。core/quality.js）
    if (t - lastFrame < 1000 / QUALITY.maxFps - 2) return;
    lastFrame = t;
    // 地図などで 3D の画面が全部隠れている間は描かず、経営だけ進める。暗い幕や画面いっぱいのシートの下にある間は
    // FROZEN_MS ごとに1コマだけ描く（読み込み直後・画面の向きを変えたあとも、幕の下の絵が古いままにならないように）。
    // 水槽の写真（掃除の一覧）の予約があるときは、隅に撮ったあと見えている所を描き直すので、いつもの1コマにする
    cover = viewCover();
    const still = cover.state === 'hidden' || (cover.state === 'frozen' && !tankShots.pending && t - lastDrawn < FROZEN_MS);
    if (still) return idleFrame(Math.min(clock.getDelta(), 0.1), clock.elapsedTime, cover.state === 'hidden');
    lastDrawn = t;
    // 館内・水槽内の編集で物を動かしている間は、影を毎コマ計算する
    sceneMgr.shadowsLive = mode === 'hall-edit' || mode === 'interior-edit';
    frame(Math.min(clock.getDelta(), 0.1), clock.elapsedTime);
  });
  /** 来館者の集まりやすさ（水槽の魅力 × 経営・同盟・イベントの倍率） */
  const visitorPower = () => manager.totalAppeal() * (visiting ? 1 : ops.visitorMult * allyBonus() * life.visitorMult * reserve.visitorMult);
  /** 3D を描かない間の1コマ：来館者・経営・案内だけ進める。shots：水槽の写真も撮る（画面が全部隠れていて、描き直しが要らないとき） */
  function idleFrame(dt, time, shots) {
    clock.elapsedTime = time;
    economy.update(dt, visitorPower());
    if (!visiting && introDone && !rewardBusy()) tutorial.check();
    if (guide.active) guide.update(guideState(time), !visiting && splashDone);
    if (!visiting) ops.update(dt, opsContext, economy);
    if (shots) tankShots.update();
  }
  /** これより引いて見ている間（m）は、影の計算の間隔を空ける（core/quality.js の farShadowInterval） */
  const FAR_VIEW = 30;
  /** ベストショットの書き出し：ふだんの毎コマの描画を止める・戻す */
  function holdLoop(on) {
    manual = on;
    shotFrames = 0;
    clock.getDelta();
  }
  let shotFrames = 0;
  /** ベストショットの1コマ：画面全体を dt 秒進めて描く。経営は実際にたった時間だけ進める（撮るほど早く進まないように） */
  function drawShotFrame(dt) {
    cover = { state: 'show', top: 0, bottom: Infinity };
    if (shotFrames++ % 5 === 0) sceneMgr.refreshShadows(); // 影は動画の中の時間で一定の間隔に
    const time = clock.elapsedTime;
    frame(dt, time + dt, Math.min(clock.getDelta(), 0.1));
  }
  /** 1コマ分の更新と描画（dt: 前のコマからの秒、time: 経過秒、gameDt: 経営を進める秒） */
  function frame(dt, time, gameDt = dt) {
    clock.elapsedTime = time;
    updateViewShift();
    partWalls.update();
    if (wallsDirty) refreshRoom();
    interiorCam.update(dt);
    updateWater(clock.elapsedTime);
    cameraCtl.update();
    sceneMgr.fitNear(sceneMgr.camera.position.distanceTo(cameraCtl.controls.target));
    visitWalk.update(dt, mode !== 'home' || interiorCam.busy || views.mode !== 'floor' || !!roomView || mapPage.isOpen);
    shot?.tick();
    zoneLabels.group.visible = views.mode === 'floor' && !visitWalk.onFoot; // 未解放の名札は壁越しに見えるので、歩いている間は隠す
    manager.updateClips();
    const editTank = mode === 'interior-edit' ? interior.tank : null;
    setRockEdit(editTank); // 水槽内の編集中：手元の水槽だけ岩を1個ずつ描く（tanks/rockLod.js）
    manager.updateLod(sceneMgr.camera, sceneMgr.output?.h ?? window.innerHeight, sceneMgr.viewFrustum(cover), editTank); // 遠くの水槽・画面の外の水槽は、生き物・置き物を描かない・動かさない。水槽内の編集中は、離れた水槽の中身も描かない
    manager.updateAeration(clock.elapsedTime);
    setSwayTime(clock.elapsedTime); // ソフトコーラル・海藻の揺れ
    manager.updateLife(clock.elapsedTime);
    nursery.update(clock.elapsedTime); // 繁殖水槽の中の子ども
    updateCaustics(clock.elapsedTime, sceneMgr.renderer, manager.tanks, sceneMgr.camera);
    penScene.update(clock.elapsedTime);
    pool.update(clock.elapsedTime);
    scenery.update(clock.elapsedTime);
    interior.update();
    economy.update(gameDt, visitorPower());
    views.update(dt);
    room.updateCeiling(sceneMgr.camera.position.y);
    if (views.mode === 'floor') manager.showSky(room.ceilingOn); // 天井の下から見ているときだけ、上の階の見上げ型の水槽を出す（room/skyTanks.js）
    const camDist = sceneMgr.camera.position.distanceTo(cameraCtl.controls.target);
    sceneMgr.farView = camDist > FAR_VIEW;
    room.updateCut(camDist, dt);
    room.updateOcclusion(sceneMgr.camera.position, cameraCtl.controls.target, dt);
    partWalls.updateCaps();
    life.crowd.setVisible(showVisitors && views.mode === 'floor' && mode !== 'interior-edit' && mode !== 'tank' && !mapPage.isOpen);
    if (!visiting && introDone && !rewardBusy()) tutorial.check(); // ログインボーナスなどの獲得アイテム一覧を閉じてから
    if (guide.active && mode === 'home') visitWalk.endOwn(); // 案内はホームのボタンを指すので俯瞰に戻す
    if (guide.active) guide.update(guideState(time), !visiting && splashDone);
    life.crowd.update(dt, economy.visitors, visiting ? 80 : ops.satisfaction);
    if (!visiting) ops.update(gameDt, opsContext, economy);
    customizer.update();
    tankShots.update(); // 本描画の前に（隅に描いた写真を上書きする）
    sceneMgr.render(cover);
  }
  if (import.meta.env.DEV) Object.assign(window.__app ?? {}, { QUALITY, sound, frame, setManual: (v) => (manual = v), setCover: (c) => (cover = c ?? viewCover()), setMode: (m) => shell.setMode(m), goHome: () => goHome(), gameSheet, mapPage, tankShots, interior, customizer, startStroll, shot });

  // 最低限見せる時間の残りは、バーを館の用意の終わりまで滑らかに進める
  await splash.glide('setup', 1, MIN_SPLASH_MS - (performance.now() - startedAt));
  liveUpdateBooted(); // 3D の用意まで届いた。遊んでいる間に出た版は裏で取る（切り替えは次の起動）
  splash.step('login', 0, tr('読み込み中…'));
  // 確認用：URL に ?splash を付けるとスプラッシュを閉じない
  if (new URLSearchParams(location.search).has('splash')) return;

  let lastSavedAt = null;
  let layoutChosen = false;
  let restored = false; // 端末内の控えから戻した
  let creatureResetDone = false; // β版の生物データのリセットを行った（すぐクラウドへ保存する）
  // ログイン必須：完了してそのアカウントのセーブを反映するまでスプラッシュを閉じない
  if (online.enabled) {
    await runLoginGate({
      online,
      host: $('login-host'),
      setLabel: (t) => splash.step('login', 0, t),
      onReady: async () => {
        const data = await online.load();
        // 間取りが未設定なら最初に選んでもらう
        // 読み込みの再試行では選び直しを求めない
        if (!data?.room?.layout && !pendingLayout) {
          pendingLayout = await pickLayout($('layout-picker'));
          layoutChosen = true;
        }
        // クラウドに届いていない端末内の控えがあれば、そちらを使う（急に閉じたときの最後の変更）
        const kept = pendingJournal(online.user.id, data, online.rev);
        if (kept) restored = true;
        const use = kept ?? data;
        // 岩の形を少しずつ先に作る（反映は1回のかたまりなので、岩の多い館で読み込み画面が長く止まらないように）
        if (use) await prebuildRocks(use.objects, (i, n) => n > 50 && splash.step('rocks', i / n, tr('水族館を読み込み中…')));
        await splash.creep('apply', 0.9, tr('水族館を組み立て中…')); // 反映は1回のかたまりなので、先に文字を出し、その間もバーを進める
        if (use && applySnapshot(use)) {
          creatureResetDone = true;
          life.mail.add({ key: `reset:creature${CREATURE_RESET}`, kind: 'room', title: tr('生き物のデータをリセットしました'), body: tr('β版の仕様変更（レア度・成長の見直し）にともない、捕まえた生き物・図鑑・成長と合同調査の記録をリセットしました。水族館のレイアウト・資金・同盟はそのまま残っています。') });
        } else if (!use) startNewAquarium(pendingLayout ?? DEFAULT_LAYOUT);
        clearPrebuiltRocks();
        lastSavedAt = use?.savedAt ?? null;
      },
    });
    autoSave.start();
    if (layoutChosen || restored || creatureResetDone || saveAfterLoad) autoSave.saveNow().catch((err) => console.warn(err.message));
    if (lastSavedAt) {
      life.settleOffline(lastSavedAt, ops.visitorMult);
      autoSave.flush(); // 受け取り待ちの収入をすぐ保存（同じ時間を二重に数えない）
    }
    // 同盟ボーナスの反映と、完了した合同調査のメール（30分ごとに確認。通信は1回）。
    // 完了の時刻は始まった時点で分かり、いちばん短い調査でも1時間かかるので、30分ごとでも知らせは遅れない
    const checkAlliance = () => allianceApi.refresh().then(() => allianceView.claims.sync()).catch((err) => console.warn(err.message));
    checkAlliance();
    // 同盟に入っていない人は確認しない（加入したら同盟画面を開いた時点で state が入る）
    setInterval(() => allianceApi.state && !visiting && document.visibilityState === 'visible' && checkAlliance(), 1800000);
    if (online.recovery) friendPanel.open(); // 再設定メールから来たら新しいパスワードの入力へ
    // 別タブでログアウトしたらこのタブも閉じる
    online.sb.auth.onAuthStateChange((event) => event === 'SIGNED_OUT' && notices.notifier.clear().finally(() => location.reload()));
  } else if (import.meta.env.DEV && new URLSearchParams(location.search).has('layout')) {
    startNewAquarium(await pickLayout($('layout-picker'))); // 開発用：オフラインで間取りを試す
  }
  drawing = true;
  await splash.paint('apply', 1); // 最初の1コマ（重い）を、起動画面を出したまま描く
  await splash.hide();
  splashDone = true;
  bootShown();
  if (guard.eased) toast(tr('前回うまく起動できなかったため、軽い表示で開きました（メニュー → 画質 で戻せます）'), { duration: 6000 });
  // 留守中の収入：スプラッシュのあとに「おかえりなさい、館長」で受け取る（メールには出さない）
  await showOffline();
  if (!lightBoot) tankShots.request(manager.tanks); // 一覧の写真を先に撮っておく
  // ダイヤ：有償の残高と権利を読み、閉じている間の1日の評価・今日のログインボーナスを渡す
  await purchases.load();
  // 運営からのお知らせ：メールの「システム」タブへ（他人の水族館を見ているときは届けない）
  const news = startNews({ sb: online.enabled ? online.sb : null, mailbox: life.mail, enabled: () => !visiting && !!online.user, onGift: (n) => {
    wallet.grant(n, tr('運営からのプレゼント'));
    autoSave.flush().catch((err) => console.warn(err.message));
  } });
  mailView.news = news;
  news.check(true);
  if (import.meta.env.DEV) window.__news = (rows) => deliverNews(life.mail, rows);
  dailyReady = true;
  daily.catchUp();
  daily.tick();
  await loginShown;
  // 前回から追加された魚種・採取地を知らせる（他人の水族館を見ているときは出さない）
  if (!visiting) await showNewSpecies({ previews, uid: online.user?.id, onOpenMap: () => mapPage.open(), quiet: tutorial.isNew() }).catch((err) => console.warn(err));
  introDone = true;
  notices.ready();
  // ゲストへ、アカウント登録の案内（1日1回）
  if (!visiting && !tutorial.isNew()) showGuestNotice({ online, onRegister: () => friendPanel.open('account') }).catch((err) => console.warn(err.message));
}

boot().catch((err) => {
  console.error(err);
  liveUpdateBootFailed(err);
  const label = document.getElementById('splash-label');
  if (!label) return;
  // 3D（WebGL）が使えないときは日本語で案内し、読み込み直せるようにする
  const gl = /WebGL/i.test(err?.message ?? '');
  label.textContent = gl ? tr('3D の表示を始められませんでした。ほかのアプリを閉じるか、端末を再起動してからお試しください。') : tr('起動に失敗しました：{0}', [err?.message ?? err]);
  splashButton(label, tr('読み込み直す'), () => reloadApp());
});
