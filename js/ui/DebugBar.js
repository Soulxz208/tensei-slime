/**
 * DebugBar.js — Thanh debug nhỏ góc trên (DOM)
 * --------------------------------------------
 * Nhảy nhanh: Làng / Hang Veldora / Mê Cung · Đổi dạng Slime↔Người
 * · Đổi vũ khí · Asset Gallery · +EXP · Reset Save.  Ẩn/hiện: phím ` hoặc F1.
 * Nhảy scene khi chưa có game → tự khởi tạo save mới (bỏ qua prologue).
 */
(function () {
  'use strict';
  const T = window.Tensura;

  const WEAPON_CYCLE = [null, 'tempest_katana', 'benimaru_odachi', 'gorikimaru', 'souei_ninjato', 'hakurou_katana', 'shuna_staff', 'kurobe_hammer', 'gobta_club', 'goblin_spear', 'goblin_dagger'];

  function ensureStarted() {
    const G = T.GameState;
    if (!G.data.storyFlags.gameStarted) {
      G.setFlags({ gameStarted: true, prologueDone: true });
      G.absorbSkill('predator');
      G.absorbSkill('great_sage');
    }
  }

  const DebugBar = {
    el: null,
    visible: true,

    init() {
      this.el = document.getElementById('debug-bar');
      try {
        const s = JSON.parse(localStorage.getItem(T.Config.SETTINGS_KEY) || '{}');
        if (s.debugVisible === false) this.visible = false;
      } catch (e) { /* bỏ qua */ }

      const buttons = [
        ['⭐ MAX & MỞ KHOÁ', () => this.unlockAll()], // Bước 22: Lv.100 + mở toàn bộ tính năng để test
        ['🌗 Pha kế', () => T.DayNight && T.DayNight.next()], // Bước 24: chuyển Ngày → Hoàng Hôn → Đêm (chỉ để test)
        ['🏘 Làng', () => this.jump('VILLAGE_HUB', {})],
        ['🐉 1-0 Hang', () => this.jump('DUNGEON_RUN', { stageId: '1-0', floor: 1 })],
        ['🌲 1-4 Làng', () => this.jump('DUNGEON_RUN', { stageId: '1-4', floor: 1 })],
        ['🛡 2-2 Shizue', () => this.jump('DUNGEON_RUN', { stageId: '2-2', floor: 1 })],
        ['🔥 2-3 Ifrit', () => this.jump('DUNGEON_RUN', { stageId: '2-3', floor: 1 })],
        ['🎲 Tầng mới', () => this.regenFloor()],
        ['🌀 Mê Cung', () => this.jump('LABYRINTH_ENDGAME', { stageId: 'LAB', floor: 1, newRun: true })],
        ['🌀 Tầng 20', () => this.jump('LABYRINTH_ENDGAME', { stageId: 'LAB', floor: 20, newRun: true })],
        ['🐉 Tầng 100', () => this.jump('LABYRINTH_ENDGAME', { stageId: 'LAB', floor: 100, newRun: true })],
        ['👑 Đột Kích', () => this.jump('OCTAGRAM_RAID', {})],
        ['📦 Nạp Asset', () => T.DevAssetLoader && T.DevAssetLoader.open()],
        ['✨ Test VFX', () => T.VfxTester && T.VfxTester.open()], // Bước 8.5: bắn thử 28 HD VFX vào Hình Nhân Rơm
        ['🗣 Nghe giọng', () => T.VoiceTester && T.VoiceTester.open()], // Bước 9: nghe thử giọng / SFX / BGM
        ['📖 +Chương', () => this.nextChapter()],
        ['💧 Slime⇄Người', () => this.toggleForm()],
        ['🗡 Vũ khí', () => this.cycleWeapon()],
        ['🐺 Đội', () => this.recruitAll()],
        ['🎁 Đồ & Ma Tố', () => this.lootKit()],
        ['⚔ 1-3 Boss', () => this.jump('DUNGEON_RUN', { stageId: '1-3', floor: 1 })],
        ['🍖 3-4 Geld', () => this.jump('DUNGEON_RUN', { stageId: '3-4', floor: 1 })],
        ['🌸 4-1 Milim', () => this.jump('DUNGEON_RUN', { stageId: '4-1', floor: 1 })],
        ['🦈 4-2 Charybdis', () => this.jump('DUNGEON_RUN', { stageId: '4-2', floor: 1 })],
        ['⚔ 5-1 Hinata', () => this.jump('DUNGEON_RUN', { stageId: '5-1', floor: 1 })],
        ['☀ 5-2 Megiddo', () => this.jump('DUNGEON_RUN', { stageId: '5-2', floor: 1 })],
        ['🎭 6-2 Clayman', () => this.jump('DUNGEON_RUN', { stageId: '6-2', floor: 1 })],
        ['🌟 Thức Tỉnh', () => { ensureStarted(); T.UI.open(new T.Panels.PrestigePanel()); }],
        ['Lv+10', () => { ensureStarted(); const G = T.GameState; let n = 0; const L = G.data.player.level + 10; while (G.data.player.level < L && n++ < 200) G.addExp(G.expToNext(G.data.player.level)); T.toast(`Lv ${G.data.player.level}`); }],
        ['+EXP', () => { ensureStarted(); T.GameState.addExp(100); T.GameState.addMagicules(50); T.GameState.addGold(100); T.toast('+100 EXP · +50 Ma Tố · +100 Vàng'); }],
        ['🖼 Gallery', () => T.SceneManager.change('ASSET_GALLERY', {})],
        ['♻ Reset Save', () => this.resetSave()],
      ];
      const title = document.createElement('span');
      title.className = 'dbg-title';
      title.textContent = 'DEBUG ▾';
      title.title = 'Chạm để thu gọn / mở (cảm ứng không có phím `)';
      title.addEventListener('click', () => {
        this.el.classList.toggle('collapsed');
        title.textContent = this.el.classList.contains('collapsed') ? 'DEBUG ▸' : 'DEBUG ▾';
        if (this.onToggle) this.onToggle();
      });
      this.el.appendChild(title);
      // Màn hình cảm ứng nhỏ: mặc định thu gọn để khung game rộng hơn
      if (window.matchMedia && window.matchMedia('(pointer: coarse)').matches) {
        this.el.classList.add('collapsed');
        title.textContent = 'DEBUG ▸';
      }
      for (const [label, fn] of buttons) {
        const b = document.createElement('button');
        b.type = 'button';
        b.textContent = label;
        b.addEventListener('click', (e) => {
          e.preventDefault();
          b.blur(); // trả focus về game để phím Space không "bấm" lại nút
          fn();
        });
        this.el.appendChild(b);
      }
      this.status = document.createElement('span');
      this.status.className = 'dbg-status';
      this.el.appendChild(this.status);

      T.events.on('save:done', () => this.setStatus('💾 đã lưu ' + new Date().toLocaleTimeString()));
      this.apply();
      if (/[?&]unlockall=1/.test(location.search)) setTimeout(() => this.unlockAll(), 1500); // Bước 22: ?unlockall=1
    },

    setStatus(t) {
      if (this.status) this.status.textContent = t;
    },
    toggle() {
      this.visible = !this.visible;
      this.apply();
      try {
        localStorage.setItem(T.Config.SETTINGS_KEY, JSON.stringify({ debugVisible: this.visible }));
      } catch (e) { /* bỏ qua */ }
    },
    apply() {
      this.el.classList.toggle('hidden', !this.visible);
      if (this.onToggle) this.onToggle(); // main.js co giãn lại khung game
    },

    jump(scene, params) {
      ensureStarted();
      T.SceneManager.change(scene, params);
    },

    toggleForm() {
      ensureStarted();
      const G = T.GameState;
      const form = G.toggleForm();
      // Tiện test gắn vũ khí: vào dạng Người mà tay không → tự cầm katana
      if (form === 'human' && !G.data.equipment.weapon) G.forceEquip('tempest_katana');
      T.toast(form === 'human' ? 'Dạng NGƯỜI (debug — bỏ qua điều kiện mở khoá)' : 'Dạng SLIME');
    },

    cycleWeapon() {
      ensureStarted();
      const G = T.GameState;
      const curG = G.getGear(G.data.equipment.weapon);
      const cur = curG ? curG.base : null;
      const next = WEAPON_CYCLE[(WEAPON_CYCLE.indexOf(cur) + 1) % WEAPON_CYCLE.length];
      if (next) G.equip(next); // dùng lại món cùng mẫu trong túi nếu có
      else G.unequip('weapon');
      const name = next ? T.DataTables.equipment(next).name : 'Tay không';
      T.toast(`Vũ khí: ${name}${G.data.player.form === 'slime' ? ' (chỉ thấy ở dạng Người)' : ''}`);
    },

    regenFloor() {
      ensureStarted();
      const sc = T.SceneManager.scenes.DUNGEON_RUN;
      if (T.SceneManager.currentName === 'DUNGEON_RUN' && sc.st) sc.regenerate();
      else this.jump('DUNGEON_RUN', { stageId: '1-1', floor: 1 });
    },

    /** Mở chương kế tiếp (và đánh dấu chương trước đã hoàn thành) để test khoá khu trong Làng. */
    nextChapter() {
      ensureStarted();
      const G = T.GameState;
      const n = G.data.progress.maxChapter;
      // Đánh dấu mọi ải của chương hiện tại đã xong + bật cờ cốt truyện tương ứng
      for (const s of (T.DataTables.chapterDef(n) || {}).stages || []) {
        if (!G.isStageCleared(s.id)) G.markStageCleared(s.id);
        if (s.onClear && s.onClear.setFlags) G.setFlags(s.onClear.setFlags);
        if (s.onClear && s.onClear.companion) G.addCompanion(s.onClear.companion);
      }
      G.setFlags({ veldoraMet: true, veldoraAbsorbed: true, arrivedGoblinVillage: true, waterBladeLearned: true });
      G.setChapterCleared(n);
      G.unlockChapter(n + 1);
      T.toast(`Debug: hoàn thành mọi ải Chương ${n} → mở Chương ${n + 1}`);
      if (T.SceneManager.currentName === 'VILLAGE_HUB') T.SceneManager.change('VILLAGE_HUB', {}, { fade: 0.2 });
    },

    /**
     * Bước 22: MỞ KHOÁ TOÀN BỘ để test — Lv.100, hoàn thành Chương 1–6 (mở Mê Cung 100 tầng, Đột Kích), mọi cờ cốt truyện,
     * mọi công trình Làng, toàn bộ kỹ năng, mọi đồng hành + Đặt Tên toàn bộ, Làng Tempest tối đa, vàng / Ma Tố / nguyên liệu
     * dồi dào, trang bị đủ 7 phẩm chất. (Định Hướng Tiến Hoá để bạn tự chọn trong bảng Thức Tỉnh.)
     */
    unlockAll() {
      ensureStarted();
      const G = T.GameState, DT = T.DataTables;
      G.setFlags({ prologueDone: true, hubTutorial: true, tutorialCompleted: true, veldoraMet: true, veldoraAbsorbed: true, arrivedGoblinVillage: true, waterBladeLearned: true, metOgres: true, direwolvesDefeated: true, rangaRecruited: true, dwarvesRecruited: true, forgeUnlocked: true, vestaMet: true });
      if (G.data.tutorial) G.data.tutorial.completed = true;
      for (let n = 1; n <= 6; n++) {
        for (const s of (DT.chapterDef(n) || {}).stages || []) {
          if (!G.isStageCleared(s.id)) G.markStageCleared(s.id);
          if (s.onClear && s.onClear.setFlags) G.setFlags(s.onClear.setFlags);
          if (s.onClear && s.onClear.companion) G.addCompanion(s.onClear.companion);
        }
        G.unlockChapter(n);
        G.setChapterCleared(n);
      }
      // toàn bộ kỹ năng
      const sk = (DT.raw.skills && DT.raw.skills.entries) || {};
      for (const id of Object.keys(sk)) { try { G.absorbSkill(id); } catch (e) { /* kỹ năng đặc biệt */ } }
      // đồng hành
      const chars = (DT.raw.characters && DT.raw.characters.entries) || {};
      for (const id of ['ranga', 'gobta', 'benimaru', 'shion', 'shuna', 'souei', 'hakurou', 'geld', 'gabiru', 'diablo', 'milim', 'veldora', 'shizue']) if (chars[id]) { try { G.addCompanion(id); } catch (e) { /* bỏ qua */ } }
      // cấp độ + tài nguyên
      let n = 0;
      while (G.data.player.level < 100 && n++ < 400) G.addExp(G.expToNext(G.data.player.level));
      G.addGold(999999); G.addMagicules(999999);
      for (let i = 0; i < 20 && n++ < 500; i++) G.addTempestXp(5000);
      for (const [id, q] of [['healing_potion', 99], ['magicule_stone', 99], ['soul_direwolf_leader', 20], ['soul_tempest_serpent', 20], ['leader_mane', 10], ['storm_scale', 10]]) { try { G.addItem(id, q); } catch (e) { /* vật phẩm không tồn tại */ } }
      // Đặt Tên toàn bộ (mở model tiến hoá + kỹ năng)
      let named = 0;
      if (T.Naming) for (const c of T.Naming.list()) { if (!c.named && T.Naming.perform(c.id).ok) named++; }
      // trang bị đủ 7 phẩm chất cho mọi ô
      const rs = ['normal', 'special', 'rare', 'unique', 'legend', 'god', 'genesis'];
      G.EQUIP_SLOTS.forEach((slot, i) => rs.forEach((r, j) => { if ((i + j) % 2 === 0 || r === 'genesis') G.addGear(T.Gear.create(T.Gear.randomBase(slot), { rarity: r })); }));
      const party = ['benimaru', 'shion', 'ranga'].filter((id) => (G.data.companions || []).includes(id) || chars[id]);
      if (party.length) { G.data.party = party.slice(0, 2); G._emit('party'); }
      if (T.SaveManager) T.SaveManager.save();
      T.toast(`Debug: Lv.${G.data.player.level} · mở Chương 1–6 + Mê Cung + Đột Kích · ${Object.keys(sk).length} kỹ năng · Đặt Tên ${named} đồng hành · tài nguyên tối đa`, 4200);
      if (T.SceneManager.currentName === 'VILLAGE_HUB') T.SceneManager.change('VILLAGE_HUB', {}, { fade: 0.2 });
    },

    /** Thu phục nhanh các đồng hành (chưa đặt tên) để thử AI + Hợp Kích + Đặt Tên. */
    recruitAll() {
      ensureStarted();
      const G = T.GameState;
      for (const id of ['ranga', 'gobta', 'benimaru', 'shion', 'shuna', 'souei', 'hakurou']) {
        G.addCompanion(id);
      }
      G.data.party = ['ranga', 'benimaru'];
      G._emit('party');
      T.toast('Debug: đã thu phục 7 đồng hành (CHƯA đặt tên) · Đội: Ranga + Benimaru · Đặt Tên ở Khu Đồng Hành');
    },

    /** Bước 5: đồ ngẫu nhiên đủ phẩm chất + nguyên liệu rèn bộ Boss + tài nguyên Đặt Tên. */
    lootKit() {
      ensureStarted();
      const G = T.GameState;
      const rs = ['normal', 'special', 'rare', 'unique', 'legend', 'god', 'genesis', 'rare'];
      rs.forEach((r, i) => G.addGear(T.Gear.create(T.Gear.randomBase(G.EQUIP_SLOTS[i % 6]), { rarity: r })));
      G.addItem('soul_direwolf_leader', 5);
      G.addItem('soul_tempest_serpent', 5);
      G.addItem('leader_mane', 1);
      G.addItem('storm_scale', 1);
      G.addItem('magicule_stone', 5);
      G.addGold(3000);
      G.addMagicules(2000);
      G.data.player.level = Math.max(G.data.player.level, 10);
      if (G.data.tempest.level < 2) G.addTempestXp(100);
      G.setFlags({ arrivedGoblinVillage: true, metOgres: true, direwolvesDefeated: true, rangaRecruited: true });
      G.addCompanion('ranga');
      G.unlockChapter(2);
      T.toast('Debug: +8 trang bị (đủ phẩm chất), Mảnh Hồn Boss, 5 Đá Tinh Luyện, 3000 Vàng, 2000 Ma Tố, mở Đặt Tên dàn Đại Quỷ');
    },

    resetSave() {
      if (!confirm('Xoá toàn bộ save và quay về màn hình Title?')) return;
      T.SaveManager.reset();
      T.toast('Đã xoá save.');
      T.SceneManager.change('TITLE', {});
    },
  };

  T.DebugBar = DebugBar;
})();
