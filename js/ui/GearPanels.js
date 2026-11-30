/**
 * GearPanels.js — Bảng UI Bước 5 (canvas, chuột + cảm ứng + bàn phím)
 * -------------------------------------------------------------------
 *   EquipmentPanel       — 6 ô trang bị + vũ khí phụ · Mặc / Tháo / Phân rã · tóm tắt Bộ Khế Ước
 *   InventoryPanel       — tab Trang bị · Vật phẩm · Kỹ năng · Khế Ước (6 bộ Fatebound)
 *   ForgePanel           — Xưởng Rèn (Kaijin & Kurobe): Rèn bộ Boss · Cường hoá +1..+10 · Tẩy luyện
 *   PartyPanel           — Khu Đồng Hành: tab Đội hình (tối đa 2) · tab Đặt Tên
 *   NamingCeremonyPanel  — nghi thức Đặt Tên: hội tụ Ma Tố → chớp sáng tiến hoá → model mới
 *                          + Anime Standing Portrait có nhịp thở
 * Điều khiển chung: ↑↓ chọn · ←→ đổi tab / cột · Enter = nút chính · Esc / ✕ đóng · chạm/click.
 */
(function () {
  'use strict';
  const T = window.Tensura;
  const { Config } = T;
  const FONT = '"Segoe UI", Tahoma, sans-serif';
  const { frame, row, textBlock, hit } = T.Panels.ui;
  const X = 60, Y = 30, W = 840, H = 480;

  // ---------------- Tiện ích vẽ ----------------
  function tabs(ctx, names, cur, y = Y + 48) {
    return names.map((t, i) => {
      const r = { x: X + 14 + i * 168, y, w: 160, h: 30 };
      row(ctx, r, t, { selected: cur === i });
      return r;
    });
  }
  /** Danh sách cuộn theo lựa chọn. Trả về mảng rect theo CHỈ SỐ THẬT (mảng thưa). */
  function listView(ctx, items, sel, x, y, w, rowH, maxRows, draw) {
    const start = Math.max(0, Math.min(sel - Math.floor(maxRows / 2), items.length - maxRows));
    const rects = [];
    items.slice(start, start + maxRows).forEach((it, k) => {
      const r = { x, y: y + k * rowH, w, h: rowH - 4 };
      draw(it, r, start + k === sel);
      rects[start + k] = r;
    });
    if (items.length > maxRows) {
      ctx.fillStyle = 'rgba(200,210,255,0.5)';
      ctx.font = `11px ${FONT}`;
      ctx.textBaseline = 'top';
      ctx.fillText(`${sel + 1}/${items.length} ↕`, x + w - 50, y + maxRows * rowH);
    }
    return rects;
  }
  function gearRow(ctx, r, g, selected, right) {
    const G = T.GameState;
    const b = T.DataTables.equipment(g.base) || {};
    const slot = (T.DataTables.equipmentSlots()[b.slot] || {});
    const sig = g.sigils.map((s) => (T.Gear.setDef(s) || {}).icon || '◆').join('');
    row(ctx, r, `${g.isNew ? '✦ ' : ''}${slot.icon || ''} ${T.Gear.name(g)}`, {
      selected, color: T.Gear.color(g),
      sub: `${T.Gear.rarity(g.rarity).name} · ${slot.name || b.slot}  ${sig}`,
      right: right !== undefined ? right : G.isEquipped(g.uid) ? (G.data.altWeapon === g.uid ? 'Vũ khí phụ' : '✓ Đang mặc') : '',
    });
  }
  /** Thẻ chi tiết 1 món. */
  function gearCard(ctx, g, x, y, w) {
    if (!g) { textBlock(ctx, [{ t: '— Trống —', color: '#8a93b8' }], x, y, w); return y + 24; }
    const col = T.Gear.color(g);
    ctx.fillStyle = 'rgba(20,24,52,0.9)';
    ctx.fillRect(x - 6, y - 6, w + 12, 4);
    ctx.fillStyle = col;
    ctx.fillRect(x - 6, y - 6, w + 12, 2);
    const counts = T.Gear.setCounts(T.GameState.equippedGear());
    const lines = [
      { t: T.Gear.name(g), bold: true, size: 17, color: col },
      { t: `${T.Gear.rarity(g.rarity).name} · ${(T.DataTables.equipmentSlots()[T.Gear.slotOf(g)] || {}).name} · Cường hoá +${g.plus || 0}`, color: '#c9d2f0', gap: 2 },
      { t: T.Gear.statText(g).join(' · '), color: '#9af0b0', gap: 2 },
    ];
    for (const s of g.sigils) {
      const d = T.Gear.setDef(s);
      if (!d) continue;
      const n = counts[s] || 0;
      lines.push({ t: `${d.icon} ${d.name}${g.fixed === s ? ' (cố định)' : ''} — đang mặc ${n}/3`, bold: true, color: d.color });
      lines.push({ t: `   2 món: ${d.tiers['2'].desc}`, size: 12, color: n >= 2 ? '#ffe9a0' : '#8a93b8' });
      lines.push({ t: `   3 món: ${d.tiers['3'].desc}`, size: 12, color: n >= 3 ? '#ffe9a0' : '#8a93b8' });
    }
    return textBlock(ctx, lines, x, y, w, 19);
  }
  function buttons(ctx, defs, x, y, bw = 150) {
    return defs.map((d, i) => {
      const r = { x: x + i * (bw + 8), y, w: bw, h: 38 };
      row(ctx, r, d.label, { selected: i === 0 && !d.disabled, disabled: d.disabled, color: d.danger ? '#ff9aa8' : undefined });
      return r;
    });
  }
  function runButtons(I, rects, defs) {
    if (!I.mouse.clicked) return false;
    let ran = false;
    rects.forEach((r, i) => { if (hit(r, I.mouse) && defs[i] && !defs[i].disabled) { defs[i].run(); ran = true; } });
    return ran;
  }
  function sortGear(list) {
    const G = T.GameState;
    const ro = T.Gear.RARITY_ORDER;
    return list.slice().sort((a, b) => (G.isEquipped(b.uid) - G.isEquipped(a.uid)) || ro.indexOf(b.rarity) - ro.indexOf(a.rarity) || (b.plus || 0) - (a.plus || 0));
  }
  /** Các nút hành động cho 1 món (Mặc / Tháo / Phân rã / Vũ khí phụ). */
  function gearActions(panel, g) {
    const G = T.GameState;
    if (!g) return [];
    const acts = [];
    const eq = G.isEquipped(g.uid);
    const slot = T.Gear.slotOf(g);
    if (!eq || G.data.altWeapon === g.uid) acts.push({ label: '⬆ Mặc', run: () => { G.equipGear(g.uid); T.toast(`Đã mặc ${T.Gear.name(g)}`); } });
    else acts.push({ label: '⬇ Tháo', run: () => { if (G.data.equipment[slot] === g.uid) G.unequip(slot); } });
    if (slot === 'weapon' && G.data.altWeapon !== g.uid) acts.push({ label: '🔁 Làm vũ khí phụ', run: () => G.setAltWeapon(g.uid) });
    const sv = T.Gear.salvageValue(g);
    const pricey = T.Gear.RARITY_ORDER.indexOf(g.rarity) >= 2 || (g.plus || 0) > 0;
    acts.push({
      label: panel.confirmSalvage === g.uid ? `Xác nhận? +${sv.magicules}✦` : `♻ Phân rã +${sv.magicules}✦${sv.stones ? ' +💎' : ''}`,
      disabled: eq, danger: true,
      run: () => {
        if (pricey && panel.confirmSalvage !== g.uid) { panel.confirmSalvage = g.uid; return; }
        panel.confirmSalvage = null;
        const v = G.salvageGear(g.uid);
        if (v) T.toast(`Phân rã → +${v.magicules} Ma Tố${v.stones ? ` · +${v.stones} Đá Tinh Luyện` : ''}`);
      },
    });
    return acts;
  }
  function setSummary(ctx, x, y, w) {
    const counts = T.Gear.setCounts(T.GameState.equippedGear());
    const lines = [{ t: 'Bộ Khế Ước đang mặc', bold: true, color: '#9fe3ff' }];
    const entries = Object.entries(counts).sort((a, b) => b[1] - a[1]);
    if (!entries.length) lines.push({ t: 'Chưa có ấn ký nào.', color: '#8a93b8', size: 12 });
    for (const [s, n] of entries.slice(0, 4)) {
      const d = T.Gear.setDef(s);
      const tier = n >= 3 ? '3' : n >= 2 ? '2' : null;
      lines.push({ t: `${d.icon} ${d.name} ${n}/3${tier ? ' — ' + d.tiers[tier].desc : ''}`, size: 12, bold: !!tier, color: tier ? d.color : '#8a93b8' });
    }
    textBlock(ctx, lines, x, y, w, 18);
  }

  // =====================================================================
  //  TRANG BỊ — 6 ô
  // =====================================================================
  class EquipmentPanel {
    constructor() { this.slot = 0; this.col = 0; this.bag = 0; this.r = { slots: [], bag: [], btn: [] }; this.confirmSalvage = null; }
    onOpen() { T.GameState.data.ui.newEquip = false; }
    _slots() {
      const names = T.DataTables.equipmentSlots();
      return T.GameState.EQUIP_SLOTS.map((k) => ({ key: k, name: names[k].name, icon: names[k].icon })).concat([{ key: 'alt', name: 'Vũ khí phụ (nút ⟳)', icon: '🔁' }]);
    }
    _bag(key) {
      const want = key === 'alt' ? 'weapon' : key;
      return sortGear(T.GameState.bagGear().filter((g) => T.Gear.slotOf(g) === want));
    }
    _focus() {
      const G = T.GameState;
      const sl = this._slots()[this.slot];
      if (this.col === 1) return this._bag(sl.key)[this.bag] || null;
      return G.getGear(sl.key === 'alt' ? G.data.altWeapon : G.data.equipment[sl.key]);
    }
    _acts() {
      const G = T.GameState;
      const sl = this._slots()[this.slot];
      const g = this._focus();
      if (!g) return [];
      if (sl.key === 'alt') {
        if (this.col === 1) return [{ label: '🔁 Đặt làm vũ khí phụ', run: () => G.setAltWeapon(g.uid) }];
        return [{ label: '⬇ Bỏ vũ khí phụ', run: () => G.setAltWeapon(null) }];
      }
      return gearActions(this, g);
    }
    update(dt, I) {
      const slots = this._slots();
      const bag = this._bag(slots[this.slot].key);
      if (I.wasPressed('left')) this.col = 0;
      if (I.wasPressed('right') && bag.length) this.col = 1;
      const d = I.wasPressed('up') ? -1 : I.wasPressed('down') ? 1 : 0;
      if (d && this.col === 0) { this.slot = (this.slot + d + slots.length) % slots.length; this.bag = 0; this.confirmSalvage = null; }
      if (d && this.col === 1 && bag.length) { this.bag = (this.bag + d + bag.length) % bag.length; this.confirmSalvage = null; }
      const acts = this._acts();
      if ((I.wasPressed('Enter') || I.wasPressed('Space')) && acts[0]) acts[0].run();
      if (runButtons(I, this.r.btn, acts)) return;
      if (I.mouse.clicked) {
        this.r.slots.forEach((r, i) => { if (hit(r, I.mouse)) { this.slot = i; this.col = 0; this.bag = 0; } });
        this.r.bag.forEach((r, i) => { if (r && hit(r, I.mouse)) { this.bag = i; this.col = 1; } });
      }
      if (this.bag >= this._bag(this._slots()[this.slot].key).length) this.bag = 0;
    }
    render(ctx) {
      frame(ctx, X, Y, W, H, '🛡 Trang Bị — 6 Ô + Bộ Khế Ước');
      const G = T.GameState;
      const slots = this._slots();
      this.r.slots = slots.map((sl, i) => {
        const r = { x: X + 14, y: Y + 50 + i * 42, w: 300, h: 38 };
        const g = G.getGear(sl.key === 'alt' ? G.data.altWeapon : G.data.equipment[sl.key]);
        row(ctx, r, `${sl.icon} ${sl.name}`, { selected: i === this.slot && this.col === 0, sub: g ? T.Gear.name(g) : '— trống —', color: g ? T.Gear.color(g) : undefined, right: g ? `+${g.plus || 0}` : '' });
        return r;
      });
      setSummary(ctx, X + 16, Y + 352, 296);
      const cx = X + 332, cw = W - 346;
      const sl = slots[this.slot];
      const bag = this._bag(sl.key);
      gearCard(ctx, this._focus(), cx, Y + 52, cw);
      ctx.font = `bold 13px ${FONT}`;
      ctx.fillStyle = '#9fe3ff';
      ctx.textBaseline = 'top';
      ctx.fillText(`Trong túi (${bag.length}) — ← → đổi cột`, cx, Y + 248);
      this.r.bag = listView(ctx, bag, this.col === 1 ? this.bag : -1, cx, Y + 268, cw, 40, 3, (g, r, s) => gearRow(ctx, r, g, s));
      if (!bag.length) textBlock(ctx, [{ t: 'Không có món phù hợp trong túi.', color: '#8a93b8', size: 12 }], cx, Y + 272, cw);
      const acts = this._acts();
      this.r.btn = buttons(ctx, acts, cx, Y + H - 52, Math.min(180, (cw - 16) / Math.max(1, acts.length)));
      const s = G.getStats();
      textBlock(ctx, [{ t: `ATK ${s.atk} · DEF ${s.def} · HP ${s.maxHp} · MP ${s.maxMp} · Chí mạng ${Math.round(s.crit * 100)}% · Kỹ năng +${Math.round((s.skillPower || 0) * 100)}%`, size: 12, bold: true, color: '#ffd86b' }], cx, Y + H - 76, cw);
    }
  }

  // =====================================================================
  //  TÚI ĐỒ
  // =====================================================================
  class InventoryPanel {
    constructor() { this.tab = 0; this.sel = 0; this.r = { tabs: [], rows: [], btn: [] }; this.confirmSalvage = null; }
    onOpen() { T.GameState.data.ui.newItems = false; }
    onClose() { T.GameState.markItemsSeen(); } // bỏ dấu ✦ "mới" sau khi đã xem
    _list() {
      const G = T.GameState.data;
      if (this.tab === 0) return sortGear(T.GameState.data.gear);
      if (this.tab === 1) return G.inventory.map((s) => ({ id: s.id, qty: s.qty, def: T.DataTables.item(s.id) || {} }));
      if (this.tab === 2) return G.skills.absorbed.map((id) => ({ id, def: T.DataTables.skill(id) || {} }));
      return T.Gear.setIds();
    }
    _acts(it) {
      const G = T.GameState;
      if (!it) return [];
      if (this.tab === 0) return gearActions(this, it);
      if (this.tab === 2) {
        if (it.def.type !== 'active') return [];
        return [0, 1, 2, 3].map((i) => ({ label: `Ô ${i + 1}${G.data.skills.hotbar[i] === it.id ? ' ✓' : ''}`, run: () => G.setHotbar(i, it.id) }));
      }
      if (this.tab === 1 && it.def.type === 'consumable' && it.def.effect) {
        return [{ label: 'Dùng', run: () => {
          if (it.def.effect.hp) G.setHp(G.data.player.hp + it.def.effect.hp);
          if (it.def.effect.mp) G.setMp(G.data.player.mp + it.def.effect.mp);
          G.removeItem(it.id, 1);
          T.toast(`Đã dùng ${it.def.name}`);
        } }];
      }
      return [];
    }
    update(dt, I) {
      const list = this._list();
      if (I.wasPressed('left') || I.wasPressed('right')) { this.tab = (this.tab + (I.wasPressed('left') ? 3 : 1)) % 4; this.sel = 0; }
      if (I.wasPressed('up') && list.length) { this.sel = (this.sel - 1 + list.length) % list.length; this.confirmSalvage = null; }
      if (I.wasPressed('down') && list.length) { this.sel = (this.sel + 1) % list.length; this.confirmSalvage = null; }
      const acts = this._acts(list[this.sel]);
      if ((I.wasPressed('Enter') || I.wasPressed('Space')) && acts[0]) acts[0].run();
      if (runButtons(I, this.r.btn, acts)) return;
      if (I.mouse.clicked) {
        this.r.tabs.forEach((r, i) => { if (hit(r, I.mouse)) { this.tab = i; this.sel = 0; } });
        this.r.rows.forEach((r, i) => { if (r && hit(r, I.mouse)) { this.sel = i; this.confirmSalvage = null; } });
      }
      const n = this._list().length;
      if (this.sel >= n) this.sel = Math.max(0, n - 1);
    }
    render(ctx) {
      const G = T.GameState;
      frame(ctx, X, Y, W, H, `🎒 Túi Đồ — ✦ ${G.data.player.magicules} Ma Tố · 💎 ${G.countItem('magicule_stone')} Đá Tinh Luyện`);
      this.r.tabs = tabs(ctx, [`Trang bị (${G.data.gear.length})`, 'Vật phẩm', 'Kỹ năng (gắn ô)', 'Bộ Khế Ước'], this.tab);
      const list = this._list();
      const lx = X + 14, lw = 380, dx = X + 412, dw = W - 426;
      if (this.tab === 3) {
        // Tổng quan 6 bộ Fatebound
        const counts = T.Gear.setCounts(G.equippedGear());
        this.r.rows = listView(ctx, list, this.sel, lx, Y + 90, W - 28, 62, 6, (sid, r, s) => {
          const d = T.Gear.setDef(sid);
          const n = counts[sid] || 0;
          row(ctx, r, `${d.icon} ${d.name} — đang mặc ${n}/3`, { selected: s, color: n >= 2 ? d.color : undefined, sub: `2 món: ${d.tiers['2'].desc}   ·   3 món: ${d.tiers['3'].desc}`, right: n >= 3 ? 'BẬC 3 ✔' : n >= 2 ? 'BẬC 2 ✔' : '' });
        });
        this.r.btn = [];
        return;
      }
      this.r.rows = listView(ctx, list, this.sel, lx, Y + 90, lw, 44, 8, (it, r, s) => {
        if (this.tab === 0) return gearRow(ctx, r, it, s);
        if (this.tab === 1) return row(ctx, r, it.def.name || it.id, { selected: s, sub: it.def.type === 'consumable' ? 'Tiêu hao' : it.def.type === 'material' ? 'Nguyên liệu' : '', right: `×${it.qty}` });
        return row(ctx, r, `${it.def.icon || '✦'} ${it.def.name || it.id}`, { selected: s, sub: it.def.type === 'active' ? `Chủ động · ${it.def.mpCost} MP · hồi ${it.def.cooldown}s` : it.def.type === 'unique' ? 'Độc nhất' : 'Nội tại', right: G.data.skills.hotbar.includes(it.id) ? `Ô ${G.data.skills.hotbar.indexOf(it.id) + 1}` : '' });
      });
      const it = list[this.sel];
      if (!list.length) textBlock(ctx, [{ t: 'Trống.', color: '#8a93b8' }], lx + 6, Y + 96, lw);
      if (this.tab === 0) gearCard(ctx, it, dx, Y + 94, dw);
      else if (it) {
        const lines = [{ t: it.def.name || it.id, bold: true, size: 17, color: '#ffe9a0', gap: 4 }];
        if (it.def.description) lines.push({ t: it.def.description, color: '#dfe6ff' });
        if (it.def.effect) lines.push({ t: `Hiệu quả: ${Object.entries(it.def.effect).map(([k, v]) => `+${v} ${k.toUpperCase()}`).join(', ')}`, color: '#9af0b0' });
        if (this.tab === 2 && it.def.type === 'active') lines.push({ t: 'Chọn ô để gắn vào thanh kỹ năng HUD:', color: '#9fe3ff' });
        textBlock(ctx, lines, dx, Y + 94, dw, 21);
      }
      const acts = this._acts(it);
      this.r.btn = buttons(ctx, acts, dx, Y + H - 52, acts.length > 3 ? (dw - 24) / 4 : 140);
    }
  }

  // =====================================================================
  //  XƯỞNG RÈN — Kaijin & Kurobe
  // =====================================================================
  class ForgePanel {
    constructor() { this.tab = 0; this.sel = 0; this.r = { tabs: [], rows: [], btn: [] }; this.flash = null; }
    _list() {
      if (this.tab === 0) return Object.keys((T.Gear.cfg().recipes) || {});
      if (this.tab === 1) return sortGear(T.GameState.data.gear);
      return sortGear(T.GameState.data.gear.filter((g) => g.sigils.some((s) => s !== g.fixed)));
    }
    _say(t, col) { this.flash = { t, col, k: 1.6 }; }
    _acts(it) {
      const G = T.GameState;
      if (!it) return [];
      if (this.tab === 0) {
        const chk = T.Gear.canCraft(it);
        return [{ label: '🔨 Rèn', disabled: !chk.ok, run: () => {
          const res = T.Gear.craft(it);
          if (res.ok) {
            this._say(`Rèn thành công: ${T.Gear.name(res.inst)}!`, T.Gear.color(res.inst));
            T.StoryEngine.announce(`Kurobe đã rèn ${T.Gear.name(res.inst)}!`, { icon: '🔨', sub: T.Gear.sigilText(res.inst).join(' · ') });
          } else this._say(res.reason, '#ff9aa8');
        } }];
      }
      if (this.tab === 1) {
        const c = T.Gear.enhanceCost(it);
        return [{ label: c ? `⬆ Cường hoá +${it.plus || 0}→+${(it.plus || 0) + 1}` : 'Đã tối đa +10', disabled: !c, run: () => {
          const res = T.Gear.enhance(it);
          if (!res.ok) this._say(res.reason, '#ff9aa8');
          else if (res.success) { this._say(`Thành công! ${T.Gear.name(it)}`, '#9af0b0'); }
          else this._say('Thất bại... (không tụt cấp)', '#ffb0b0');
        } }];
      }
      const rc = T.Gear.cfg().reroll || {};
      return [
        { label: `🎲 Tẩy luyện (${rc.cost || 1} 💎)`, disabled: G.countItem(rc.stoneItem) < (rc.cost || 1), run: () => {
          const res = T.Gear.reroll(it);
          this._say(res.ok ? `Dòng mới: ${T.Gear.sigilText(it).join(' · ')}` : res.reason, res.ok ? '#c890ff' : '#ff9aa8');
        } },
        { label: `Đổi ${rc.stoneExchangeMagicules || 100}✦ → 1💎`, disabled: G.data.player.magicules < (rc.stoneExchangeMagicules || 100), run: () => {
          if (G.spendMagicules(rc.stoneExchangeMagicules || 100)) { G.addItem(rc.stoneItem, 1); this._say('+1 Đá Tinh Luyện', '#9fe3ff'); }
        } },
      ];
    }
    update(dt, I) {
      if (this.flash) { this.flash.k -= dt; if (this.flash.k <= 0) this.flash = null; }
      const list = this._list();
      if (I.wasPressed('left') || I.wasPressed('right')) { this.tab = (this.tab + (I.wasPressed('left') ? 2 : 1)) % 3; this.sel = 0; }
      if (I.wasPressed('up') && list.length) this.sel = (this.sel - 1 + list.length) % list.length;
      if (I.wasPressed('down') && list.length) this.sel = (this.sel + 1) % list.length;
      const acts = this._acts(list[this.sel]);
      if ((I.wasPressed('Enter') || I.wasPressed('Space')) && acts[0] && !acts[0].disabled) acts[0].run();
      if (runButtons(I, this.r.btn, acts)) return;
      if (I.mouse.clicked) {
        this.r.tabs.forEach((r, i) => { if (hit(r, I.mouse)) { this.tab = i; this.sel = 0; } });
        this.r.rows.forEach((r, i) => { if (r && hit(r, I.mouse)) this.sel = i; });
      }
      const n = this._list().length;
      if (this.sel >= n) this.sel = Math.max(0, n - 1);
    }
    render(ctx) {
      const G = T.GameState;
      frame(ctx, X, Y, W, H, `🔨 Xưởng Rèn — Kaijin & Kurobe   ● ${G.data.player.gold}  ✦ ${G.data.player.magicules}  💎 ${G.countItem('magicule_stone')}`);
      this.r.tabs = tabs(ctx, ['Rèn Bộ Boss', 'Cường Hoá +1..+10', 'Tẩy Luyện Khế Ước'], this.tab);
      const list = this._list();
      const lx = X + 14, lw = 380, dx = X + 412, dw = W - 426;
      const recipes = T.Gear.cfg().recipes || {};
      this.r.rows = listView(ctx, list, this.sel, lx, Y + 90, lw, 46, 7, (it, r, s) => {
        if (this.tab === 0) {
          const rc = recipes[it];
          const d = T.Gear.setDef(rc.fixedSigil) || {};
          const ok = T.Gear.canCraft(it).ok;
          row(ctx, r, rc.name, { selected: s, color: T.Gear.rarity(rc.rarity).color, sub: `${d.icon || ''} ${d.name || ''} (cố định)`, right: ok ? 'Đủ nguyên liệu' : '' });
        } else gearRow(ctx, r, it, s, this.tab === 1 ? `+${it.plus || 0}` : undefined);
      });
      if (!list.length) textBlock(ctx, [{ t: this.tab === 2 ? 'Không có món nào có dòng Khế Ước phụ.' : 'Chưa có trang bị.', color: '#8a93b8' }], lx + 6, Y + 96, lw);
      const it = list[this.sel];
      if (this.tab === 0 && it) {
        const rc = recipes[it];
        const preview = { uid: 'preview', base: rc.base, rarity: rc.rarity, plus: 0, sigils: [rc.fixedSigil], fixed: rc.fixedSigil };
        let yy = gearCard(ctx, preview, dx, Y + 94, dw) + 6;
        const cost = Object.entries(rc.cost).map(([k, v]) => {
          const have = k === 'gold' ? G.data.player.gold : G.countItem(k);
          return { t: `${have >= v ? '✔' : '✘'} ${k === 'gold' ? 'Vàng' : (T.DataTables.item(k) || {}).name || k}: ${have}/${v}`, size: 13, color: have >= v ? '#9af0b0' : '#ff9aa8' };
        });
        textBlock(ctx, [{ t: 'Nguyên liệu (Mảnh Hồn Boss: Thôn Phệ Boss để nhận)', bold: true, color: '#9fe3ff', size: 13 }, ...cost, { t: '+ 1 dòng Khế Ước phụ ngẫu nhiên', size: 12, color: '#aab4e0' }], dx, yy, dw, 19);
      } else if (it) {
        let yy = gearCard(ctx, it, dx, Y + 94, dw) + 8;
        if (this.tab === 1) {
          const c = T.Gear.enhanceCost(it);
          textBlock(ctx, [c ? { t: `Chi phí: ● ${c.gold} Vàng · ✦ ${c.magicules} Ma Tố · Thành công ${Math.round(c.rate * 100)}% · mỗi cấp +10% chỉ số`, size: 13, bold: true, color: '#ffd86b' } : { t: 'Đã đạt +10 tối đa.', color: '#9af0b0' }], dx, yy, dw, 19);
        } else {
          textBlock(ctx, [{ t: 'Đổi ngẫu nhiên các dòng Khế Ước KHÔNG cố định. Dòng cố định của đồ bộ Boss được giữ nguyên.', size: 12, color: '#aab4e0' }], dx, yy, dw, 18);
        }
      }
      const acts = this._acts(it);
      this.r.btn = buttons(ctx, acts, dx, Y + H - 52, 190);
      if (this.flash) {
        ctx.globalAlpha = Math.min(1, this.flash.k * 2);
        textBlock(ctx, [{ t: this.flash.t, bold: true, size: 15, color: this.flash.col }], dx, Y + H - 82, dw);
        ctx.globalAlpha = 1;
      }
    }
  }

  // =====================================================================
  //  KHU ĐỒNG HÀNH — Đội hình + Đặt Tên
  // =====================================================================
  class PartyPanel {
    constructor(tab = 0) { this.tab = tab; this.sel = 0; this.r = { tabs: [], rows: [], btn: [] }; }
    _list() {
      if (this.tab === 0) return T.GameState.data.companions.map((c) => c.id);
      return T.Naming.list().sort((a, b) => (b.can - a.can) || (a.named - b.named) || (a.locked - b.locked));
    }
    _acts(it) {
      const G = T.GameState;
      if (!it) return [];
      if (this.tab === 0) {
        const inP = G.data.party.includes(it);
        return [{ label: inP ? '✘ Rời đội' : '✔ Vào đội', run: () => { if (!G.toggleParty(it)) T.toast('Đội tối đa 2 — bỏ bớt 1 người trước.'); } }];
      }
      return [{ label: it.named ? '✓ Đã đặt tên' : `✨ Đặt Tên (${it.contract.magiculeCost}✦)`, disabled: !it.can, run: () => {
        const res = T.Naming.perform(it.id);
        if (res.ok) T.UI.open(new NamingCeremonyPanel(res));
        else T.toast(res.reason);
      } }];
    }
    update(dt, I) {
      const list = this._list();
      if (I.wasPressed('left') || I.wasPressed('right')) { this.tab = 1 - this.tab; this.sel = 0; }
      if (I.wasPressed('up') && list.length) this.sel = (this.sel - 1 + list.length) % list.length;
      if (I.wasPressed('down') && list.length) this.sel = (this.sel + 1) % list.length;
      const acts = this._acts(list[this.sel]);
      if ((I.wasPressed('Enter') || I.wasPressed('Space')) && acts[0] && !acts[0].disabled) acts[0].run();
      if (runButtons(I, this.r.btn, acts)) return;
      if (I.mouse.clicked) {
        this.r.tabs.forEach((r, i) => { if (hit(r, I.mouse)) { this.tab = i; this.sel = 0; } });
        this.r.rows.forEach((r, i) => { if (r && hit(r, I.mouse)) this.sel = i; });
      }
    }
    render(ctx) {
      const G = T.GameState;
      frame(ctx, X, Y, W, H, `🐺 Khu Đồng Hành & Đặt Tên   ✦ ${G.data.player.magicules} Ma Tố`);
      this.r.tabs = tabs(ctx, [`Đội hình (${G.data.party.length}/2)`, 'Đặt Tên'], this.tab);
      const list = this._list();
      const lx = X + 14, lw = 400, dx = X + 432, dw = W - 446;
      if (this.tab === 0) {
        this.r.rows = listView(ctx, list, this.sel, lx, Y + 90, lw, 48, 7, (id, r, s) => {
          const cs = T.Naming.companionStats(id);
          const inP = G.data.party.includes(id);
          row(ctx, r, `${cs.icon || '★'} ${T.Naming.displayName(id)}${T.Naming.isNamed(id) ? ' ✨' : ''}`, { selected: s, color: inP ? '#ffe9a0' : undefined, sub: `ATK ${cs.atk} · ${cs.range === 'ranged' ? 'Tầm xa' : 'Cận chiến'}`, right: inP ? `✓ Đội ${G.data.party.indexOf(id) + 1}` : '' });
        });
        const id = list[this.sel];
        if (id) {
          const c = T.DataTables.character(id) || {};
          const cs = T.Naming.companionStats(id);
          this._drawModel(ctx, T.Naming.modelFor(id), dx + 60, Y + 200);
          textBlock(ctx, [
            { t: T.Naming.displayName(id), bold: true, size: 18, color: '#ffe9a0' },
            { t: T.Naming.isNamed(id) ? c.title || '' : 'Chưa được đặt tên — sang tab Đặt Tên để tiến hoá', color: '#c9d2f0' },
            { t: `${cs.passiveLabel || ''}${T.Naming.isNamed(id) ? ' (×1.5 nhờ Đặt Tên)' : ''}`, color: '#9af0b0' },
            { t: `Hợp Kích: ${(cs.unison || {}).name || '—'}`, color: '#ffd86b' },
          ], dx + 130, Y + 110, dw - 130, 20);
        } else textBlock(ctx, [{ t: 'Chưa thu phục đồng hành nào.', color: '#8a93b8' }], lx + 6, Y + 96, lw);
      } else {
        this.r.rows = listView(ctx, list, this.sel, lx, Y + 90, lw, 48, 7, (it, r, s) => {
          row(ctx, r, `${it.named ? '✨' : it.locked ? '🔒' : '○'} ${it.char.name}`, { selected: s, disabled: it.locked, color: it.named ? '#ffe9a0' : it.can ? '#9af0b0' : undefined, sub: it.named ? (it.char.title || 'Đã đặt tên') : it.reason || 'Sẵn sàng', right: it.named ? '' : `${it.contract.magiculeCost}✦` });
        });
        const it = list[this.sel];
        if (it) {
          const id = it.contract.characterId;
          const before = (T.DataTables.character(id) || {}).unnamedModelId || (T.DataTables.character(id) || {}).modelId;
          const after = (T.DataTables.character(id) || {}).namedModelId || (T.DataTables.character(id) || {}).modelId;
          this._drawModel(ctx, before, dx + 50, Y + 210, 3);
          textBlock(ctx, [{ t: '➜', size: 26, bold: true, color: '#ffd86b' }], dx + 100, Y + 160, 40);
          this._drawModel(ctx, after, dx + 175, Y + 210, 3);
          const g = it.contract.grants || {};
          const lines = [
            { t: `${it.char.name} — ${it.char.title || ''}`, bold: true, size: 16, color: '#ffe9a0' },
            { t: `Chi phí: ${it.contract.magiculeCost} Ma Tố`, color: G.data.player.magicules >= it.contract.magiculeCost ? '#9af0b0' : '#ff9aa8' },
            { t: 'Hiệu quả: tiến hoá model · mở Standing Portrait có nhịp thở · ATK ×1.6 · nội tại ×1.5 · Hợp Kích ×1.5', size: 12, color: '#c9d2f0' },
          ];
          if (g.companion) lines.push({ t: `Gia nhập đội: ${T.DataTables.character(g.companion).name}`, size: 12, color: '#9fe3ff' });
          if (g.skills && g.skills.length) lines.push({ t: `Mở kỹ năng: ${g.skills.map((s) => (T.DataTables.skill(s) || {}).name).join(', ')}`, size: 12, color: '#c890ff' });
          if (it.locked) lines.push({ t: `🔒 ${it.reason}`, size: 12, color: '#ff9aa8' });
          textBlock(ctx, lines, dx, Y + 240, dw, 19);
        }
      }
      const acts = this._acts(list[this.sel]);
      this.r.btn = buttons(ctx, acts, dx, Y + H - 52, 220);
    }
    _drawModel(ctx, modelId, x, y, scale = 4) {
      if (!modelId) return;
      T.SpriteRenderer.drawActor(ctx, { modelId, x, y, scale, view: 'front', state: 'idle', frame: Math.floor(performance.now() / 170) % 4, showLabel: false });
    }
  }

  // =====================================================================
  //  NGHI THỨC ĐẶT TÊN — chớp sáng tiến hoá
  // =====================================================================
  class NamingCeremonyPanel {
    constructor(res) {
      this.res = res;
      this.t = 0;
      this.c = T.DataTables.character(res.charId) || {};
      this.parts = Array.from({ length: 60 }, () => ({ a: Math.random() * Math.PI * 2, d: 180 + Math.random() * 260, s: 1 + Math.random() * 3, sp: 0.6 + Math.random() * 0.8 }));
      this.portraitShown = false;
    }
    update(dt, I) {
      this.t += dt;
      if (this.t > 1.3 && !this.portraitShown) {
        this.portraitShown = true;
        T.PortraitLayer.show(this.res.charId, 'right'); // Anime Standing Portrait vừa mở khoá
        T.StoryEngine.announce(`Đặt Tên thành công: ${this.c.name}!`, { icon: '✨', sub: `${this.c.title || ''} — sức mạnh tăng vọt!`, dur: 2.6 });
      }
      if (this.t > 2.2 && (I.wasPressed('Enter') || I.wasPressed('Space') || I.wasPressed('confirm') || I.mouse.clicked)) this._close();
      if (this.t > 7) this._close();
    }
    onClose() { T.PortraitLayer.hideAll(); }
    _close() {
      T.UI.close();
      // Làm mới Làng để NPC / đồng hành đổi sang model sau khi đặt tên
      if (T.SceneManager.currentName === 'VILLAGE_HUB') T.SceneManager.change('VILLAGE_HUB', {}, { fade: 0.25 });
    }
    render(ctx) {
      const t = this.t;
      const cx = Config.VIEW_W / 2 - 120, cy = 330;
      ctx.fillStyle = 'rgba(2,4,14,0.92)';
      ctx.fillRect(0, 0, Config.VIEW_W, Config.VIEW_H);
      // Pha 1: Ma Tố hội tụ
      if (t < 1.2) {
        const k = t / 1.2;
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        for (const p of this.parts) {
          const d = p.d * (1 - k * p.sp);
          if (d < 0) continue;
          const a = p.a + k * 4;
          ctx.fillStyle = `rgba(120,220,255,${0.4 + k * 0.6})`;
          ctx.fillRect(cx + Math.cos(a) * d, cy - 50 + Math.sin(a) * d * 0.7, p.s * 2, p.s * 2);
        }
        const g = ctx.createRadialGradient(cx, cy - 50, 0, cx, cy - 50, 40 + k * 120);
        g.addColorStop(0, `rgba(200,240,255,${k * 0.8})`);
        g.addColorStop(1, 'rgba(120,200,255,0)');
        ctx.fillStyle = g;
        ctx.fillRect(cx - 200, cy - 250, 400, 400);
        ctx.restore();
        T.SpriteRenderer.drawActor(ctx, { modelId: this.res.before, x: cx, y: cy, scale: 5, view: 'front', state: 'idle', frame: Math.floor(t * 8) % 4, showLabel: false, flash: k });
      } else {
        // Pha 3: tia sáng xoay + model mới
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.translate(cx, cy - 60);
        for (let i = 0; i < 12; i++) {
          ctx.rotate(Math.PI / 6 + t * 0.02);
          ctx.fillStyle = `rgba(255,220,120,${0.08 + 0.05 * Math.sin(t * 3 + i)})`;
          ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-18, -320); ctx.lineTo(18, -320); ctx.closePath(); ctx.fill();
        }
        ctx.restore();
        T.SpriteRenderer.drawActor(ctx, { modelId: this.res.after, x: cx, y: cy, scale: 5, view: 'front', state: 'idle', frame: Math.floor(t * 6) % 4, showLabel: false, flash: Math.max(0, 1.6 - t) });
        ctx.textAlign = 'center';
        ctx.font = `bold 40px ${FONT}`;
        ctx.fillStyle = '#000';
        ctx.fillText(this.c.name, cx + 3, 120 + 3);
        ctx.fillStyle = '#ffd86b';
        ctx.fillText(this.c.name, cx, 120);
        ctx.font = `bold 16px ${FONT}`;
        ctx.fillStyle = '#c8f0ff';
        ctx.fillText(this.c.title || '', cx, 150);
        const a = this.res.statsBefore, b = this.res.statsAfter;
        ctx.font = `bold 14px ${FONT}`;
        ctx.fillStyle = '#9af0b0';
        if (a && b && a.atk !== undefined) ctx.fillText(`ATK ${a.atk} → ${b.atk}   ·   Nội tại ×1.5   ·   Hợp Kích ×1.5`, cx, 380);
        if (t > 2.2) {
          ctx.fillStyle = 'rgba(220,230,255,0.7)';
          ctx.font = `13px ${FONT}`;
          ctx.fillText('Chạm / Space để tiếp tục', cx, 420);
        }
        ctx.textAlign = 'left';
      }
      // Pha 2: chớp sáng
      if (t > 1.0 && t < 1.6) {
        ctx.fillStyle = `rgba(255,255,255,${1 - Math.abs(t - 1.15) / 0.45})`;
        ctx.fillRect(0, 0, Config.VIEW_W, Config.VIEW_H);
      }
    }
  }

  Object.assign(T.Panels, { EquipmentPanel, InventoryPanel, ForgePanel, PartyPanel, NamingCeremonyPanel });
})();
