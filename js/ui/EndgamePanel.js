/**
 * EndgamePanel.js — Bước 8: Cổng Mê Cung Ramiris (Làng → khu "Cổng Mê Cung", sau Chương 6)
 * ------------------------------------------------------------------------------------------
 * Tab 1 Mê Cung   : kỷ lục, chọn checkpoint xuất phát (Tầng 1 / sau mỗi Thủ Hộ), danh sách Thủ Hộ
 * Tab 2 Đột Kích  : 6 Ma Vương, kỷ lục điểm / hạng, bảng xếp hạng top 10, nút bắt đầu
 * Tab 3 Ultimate  : nâng cấp Raphael / Beelzebuth / Uriel / Megiddo (mở khi kỷ lục ≥ 50)
 * Điều khiển: ←→ đổi tab · ↑↓ chọn · Enter xác nhận · Esc đóng · chuột / cảm ứng.
 */
(function () {
  'use strict';
  const T = window.Tensura;
  const FONT = '"Segoe UI", Tahoma, sans-serif';
  const TABS = ['🌀 Mê Cung 100 Tầng', '👑 Đột Kích Bát Tinh', '✦ Ultimate Skill'];

  class EndgamePanel {
    constructor(tab = 0) {
      this.tab = tab;
      this.sel = 0;
      this.rows = [];
      this.tabRects = [];
      this.btn = null;
    }
    _E() { return T.Endgame; }
    _items() {
      const E = this._E();
      if (this.tab === 0) return E.checkpoints();
      if (this.tab === 2) return Object.keys(E.ultDefs());
      return [];
    }
    _act() {
      const E = this._E();
      const G = T.GameState;
      if (this.tab === 0) {
        const f = this._items()[this.sel];
        if (!f) return;
        T.UI.close();
        G.setHp(G.getStats().maxHp);
        G.setMp(G.getStats().maxMp);
        T.SceneManager.change('LABYRINTH_ENDGAME', { stageId: 'LAB', floor: f, startFloor: f, newRun: true }, { fade: 0.6 });
      } else if (this.tab === 1) {
        if (!E.raidUnlocked()) { T.toast(`🔒 Đạt cấp ${(E.raidCfg().unlock || {}).level || 50} để mở Đột Kích Bát Tinh`); return; }
        T.UI.close();
        G.setHp(G.getStats().maxHp);
        G.setMp(G.getStats().maxMp);
        T.SceneManager.change('OCTAGRAM_RAID', {}, { fade: 0.6 });
      } else {
        const id = this._items()[this.sel];
        if (id) E.upgrade(id);
      }
    }
    update(dt, I) {
      if (I.wasPressed('left')) { this.tab = (this.tab + TABS.length - 1) % TABS.length; this.sel = 0; }
      if (I.wasPressed('right')) { this.tab = (this.tab + 1) % TABS.length; this.sel = 0; }
      const n = this._items().length;
      if (n && I.wasPressed('up')) this.sel = (this.sel - 1 + n) % n;
      if (n && I.wasPressed('down')) this.sel = (this.sel + 1) % n;
      if (I.wasPressed('Enter') || I.wasPressed('Space')) this._act();
      const m = I.mouse;
      if (m.clicked) {
        const hit = T.Panels.ui.hit;
        this.tabRects.forEach((r, i) => { if (hit(r, m)) { this.tab = i; this.sel = 0; } });
        this.rows.forEach((r, i) => { if (hit(r, m)) { if (this.sel === i) this._act(); else this.sel = i; } });
        if (hit(this.btn, m)) this._act();
      }
    }

    render(ctx) {
      const X = 60, Y = 24, W = 840, H = 492;
      const U = T.Panels.ui;
      U.frame(ctx, X, Y, W, H, '🌀 Cổng Mê Cung Ramiris — Endgame');
      this.tabRects = TABS.map((t, i) => {
        const r = { x: X + 14 + i * 272, y: Y + 48, w: 264, h: 34 };
        U.row(ctx, r, t, { selected: i === this.tab });
        return r;
      });
      this.rows = [];
      this.btn = null;
      const y0 = Y + 94;
      if (this.tab === 0) this._labyrinth(ctx, X, y0, W, U);
      else if (this.tab === 1) this._raid(ctx, X, y0, W, U);
      else this._ultimates(ctx, X, y0, W, U);
      ctx.font = `11px ${FONT}`;
      ctx.fillStyle = 'rgba(200,210,255,0.55)';
      ctx.textBaseline = 'middle';
      ctx.textAlign = 'left';
      const G = T.GameState;
      ctx.fillText(`←→ đổi tab · ↑↓ chọn · Enter xác nhận   |   Ma Tố ${G.data.player.magicules} · Mảnh Hồn Ma Vương ${G.countItem('demon_lord_soul')} · Lõi Mê Cung ${G.countItem('labyrinth_core')}`, X + 16, Y + H - 14);
    }

    _labyrinth(ctx, X, y0, W, U) {
      const E = this._E();
      const L = E.state().labyrinth;
      const cfg = E.lab();
      U.textBlock(ctx, [
        { t: `Kỷ lục: Tầng ${L.best}/${cfg.floors || 100} · Lượt vào: ${L.runs} · Chinh phục: ${L.clears}`, bold: true, color: '#ffe9a0', size: 15 },
        { t: `Chỉ số quái tăng theo tầng: ×${E.scaleFor(1)} (Tầng 1) → ×${E.scaleFor(50)} (Tầng 50) → ×${E.scaleFor(100)} (Tầng 100). Mỗi tầng hồi ${Math.round((cfg.healPerFloor || 0.2) * 100)}% HP/MP.`, size: 12, color: '#c8d0f0' },
      ], X + 18, y0, W - 36, 19);
      U.textBlock(ctx, [{ t: 'Xuất phát từ', bold: true, color: '#9fe3ff' }], X + 18, y0 + 52, 200);
      const cps = E.checkpoints();
      this.rows = cps.slice(0, 10).map((f, i) => {
        const r = { x: X + 18, y: y0 + 74 + i * 32, w: 250, h: 28 };
        U.row(ctx, r, `▶ Tầng ${f}`, { selected: i === this.sel, right: `×${E.scaleFor(f)}` });
        return r;
      });
      // Thủ Hộ
      const gx = X + 290;
      U.textBlock(ctx, [{ t: 'Thủ Hộ Mê Cung (mỗi 10 tầng)', bold: true, color: '#9fe3ff' }], gx, y0 + 52, 400);
      Object.entries(cfg.guardians || {}).forEach(([f, g], i) => {
        const m = T.DataTables.monster(g.monster) || {};
        const done = L.best >= Number(f);
        const named = ['20', '40', '70', '80', '100'].includes(f);
        U.textBlock(ctx, [{ t: `${done ? '✔' : '○'} Tầng ${f}: ${(m.name || g.monster).split(' — ')[0]}`, color: done ? '#9af0b0' : named ? '#ffd86b' : '#e8eeff', bold: named, size: 13 }], gx + (i >= 5 ? 270 : 0), y0 + 76 + (i % 5) * 24, 270, 18);
      });
      const uf = cfg.ultimateUnlockFloor || 50;
      U.textBlock(ctx, [
        { t: L.ultimateUnlocked ? `✦ Đã mở: nâng cấp Ultimate Skill · Trang bị Thần Thoại (Đỏ) bộ Uy Áp Chân Long rơi từ Tầng ${uf + 1}` : `🔒 Vượt Tầng ${uf}: mở nâng cấp Ultimate Skill & trang bị Thần Thoại (Đỏ) — bộ Khế Ước hiếm Uy Áp Chân Long`, color: L.ultimateUnlocked ? '#ff7a7a' : '#aab4e0', size: 13 },
      ], gx, y0 + 210, 530, 18);
      const b = { x: X + W - 250, y: y0 + 330, w: 232, h: 42 };
      U.row(ctx, b, `▶ Vào Mê Cung — Tầng ${cps[this.sel] || 1}`, { selected: true });
      this.btn = b;
    }

    _raid(ctx, X, y0, W, U) {
      const E = this._E();
      const R = E.state().raid;
      const cfg = E.raidCfg();
      const lock = !E.raidUnlocked();
      U.textBlock(ctx, [
        { t: `Kỷ lục: ${R.best} điểm${R.bestRank ? ` (Hạng ${R.bestRank})` : ''} · Lượt: ${R.runs} · Hoàn thành: ${R.clears} · Mảnh Hồn đã săn: ${R.shards}`, bold: true, color: '#ffe9a0', size: 15 },
        { t: `Đánh lần lượt ${(cfg.bosses || []).length} Ma Vương trong 1 đấu trường, hồi ${Math.round((cfg.healBetween || 0.35) * 100)}% giữa các vòng. Điểm = cơ bản + thưởng tốc độ + thưởng ít trúng đòn; hoàn thành +${(cfg.score || {}).clearBonus || 0}. Hạng S/A/B/C thưởng thêm Mảnh Hồn Ma Vương.`, size: 12, color: '#c8d0f0' },
      ], X + 18, y0, W - 36, 18);
      (cfg.bosses || []).forEach((id, i) => {
        const m = T.DataTables.monster(id) || {};
        U.textBlock(ctx, [{ t: `${i + 1}. ${m.name || id}  ·  ×${E.raidScale(i)}`, color: m.greyboxColor || '#fff', bold: true, size: 13 }], X + 18, y0 + 66 + i * 24, 360, 18);
      });
      U.textBlock(ctx, [{ t: 'Bảng xếp hạng (top 10)', bold: true, color: '#9fe3ff' }], X + 420, y0 + 62, 300);
      if (!R.scores.length) U.textBlock(ctx, [{ t: 'Chưa có lượt nào.', color: '#aab4e0' }], X + 420, y0 + 86, 300);
      R.scores.slice(0, 10).forEach((s, i) => {
        const rk = (cfg.ranks || []).find((r) => r.id === s.rank) || {};
        const d = new Date(s.at);
        U.textBlock(ctx, [{ t: `#${i + 1}  ${s.rank}  ${s.score} điểm · ${s.rounds}/${(cfg.bosses || []).length} vòng · Lv${s.lv} · ${d.getDate()}/${d.getMonth() + 1}`, color: rk.color || '#fff', size: 13, bold: i === 0 }], X + 420, y0 + 86 + i * 22, 400, 18);
      });
      const b = { x: X + W - 250, y: y0 + 330, w: 232, h: 42 };
      U.row(ctx, b, lock ? `🔒 Đạt cấp ${(cfg.unlock || {}).level || 50} mở khóa` : '⚔ Bắt đầu Đột Kích', { selected: !lock, disabled: lock });
      this.btn = b;
    }

    _ultimates(ctx, X, y0, W, U) {
      const E = this._E();
      const G = T.GameState;
      const open = E.ultUnlocked();
      U.textBlock(ctx, [{ t: open ? 'Nâng cấp bằng Ma Tố + Mảnh Hồn Ma Vương (Đột Kích) + Lõi Mê Cung (Thủ Hộ). Chi phí tăng theo cấp.' : `🔒 Vượt Tầng ${E.lab().ultimateUnlockFloor || 50} Mê Cung để mở nâng cấp Ultimate Skill.`, bold: true, color: open ? '#ffe9a0' : '#ff9ab0' }], X + 18, y0, W - 36, 18);
      const ids = this._items();
      this.rows = ids.map((id, i) => {
        const d = E.ultDefs()[id];
        const lv = E.ultLevel(id);
        const c = E.ultCost(id);
        const chk = E.canUpgrade(id);
        const r = { x: X + 18, y: y0 + 34 + i * 70, w: W - 36, h: 62 };
        const pips = '◆'.repeat(lv) + '◇'.repeat(Math.max(0, (d.maxLevel || 5) - lv));
        U.row(ctx, r, `${d.icon} ${d.name}   ${pips}`, {
          selected: i === this.sel, disabled: !chk.ok && lv < (d.maxLevel || 5) && !open, color: d.color,
          sub: `${d.desc}${lv ? ` · hiện tại Cấp ${lv}` : ''}`,
          right: lv >= (d.maxLevel || 5) ? 'TỐI ĐA' : chk.ok ? `Nâng cấp: ${c.magicules} Ma Tố · ${c.items.map((it) => `${it.qty} ${(T.DataTables.item(it.id) || {}).name}`).join(' · ')}` : `🔒 ${chk.reason}`,
        });
        return r;
      });
      void G;
    }
  }

  T.Panels.EndgamePanel = EndgamePanel;
})();
