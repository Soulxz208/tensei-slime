# CLAUDE HANDOFF — Tensura 2D Chibi RPG Weapon Pack (27 Vũ Khí)

## 1. Quy chuẩn kỹ thuật
- **Kích thước khung**: `24×24 px` (`1x` native) và `96×96 px` (`4x` scale nearest-neighbor).
- **Đồng bộ phong cách**: Pixel art viền `#15101f`, đổ bóng 3 sắc độ, nền trong suốt 100% RGBA, khớp trực tiếp 27 model nhân vật trong `tensura_all_finalized_models_pack.zip`.
- **Cách gắn vũ khí động (`AssetRegistry`)**:
  1. Lấy tọa độ tay phải của nhân vật từ `neutral_hand_positions_1x.right` (khi `idle`/`walk`) hoặc `attack_right_hand_positions_1x[frame]` (khi `attack`).
  2. Tâm bàn tay vuông `4×4` nằm tại `(hand_x + 2, hand_y + 2)`.
  3. Đặt điểm `grip_anchor_1x` của vũ khí trùng với `(hand_x + 2 + equip_offset_1x[0], hand_y + 2 + equip_offset_1x[1])`.
  4. Xoay vũ khí quanh `grip_anchor_1x` theo mảng 6 góc `attack_angles_deg[frame]` khi chạy animation `attack` (11 FPS), và vẽ vệt chém theo `slash_color`.
  5. Khi nhân vật quay lưng (`back`), vẽ vũ khí ở lớp **sau thân** (hoặc lệch theo hướng tay) và khi lật ngang (`flipX = true`), lật toàn bộ container nhân vật + vũ khí qua trục tâm `x = 16`.

## 2. Danh sách 27 Vũ Khí ↔ 27 Model Nhân Vật
| # | ID Vũ Khí | Tên Tiếng Việt | Nhân Vật Sở Hữu | Bậc | Loại | Grip (1x) |
|---|---|---|---|---|---|---|
| 01 | `rimuru_water_blade` | Thủy Nhận Ma Pháp | Rimuru (Slime) (`rimuru_slime`) | SSR | magic_orbit | `[11, 13]` |
| 02 | `rimuru_tempest_katana` | Ma Cương Đao Tempest | Rimuru (Human) (`rimuru_human`) | UR | katana | `[5, 18]` |
| 03 | `rimuru_s1_katana` | Trường Đao Khởi Nguyên | Rimuru S1 (s1) (`s1`) | SSR | katana | `[5, 18]` |
| 04 | `shizue_flame_sword` | Hỏa Kiếm Ifrit | Shizue Izawa (`shizue`) | SSR | sword | `[5, 18]` |
| 05 | `veldora_storm_gauntlet` | Long Trảo Bão Tố | Veldora Tempest (`veldora`) | UR | gauntlet | `[12, 13]` |
| 06 | `milim_tenma_greatsword` | Thần Kiếm Tenma | Milim Nava (`milim`) | UR | greatsword | `[5, 18]` |
| 07 | `diablo_demon_claws` | Móng Vuốt Kéo Đen (2 Tay) | Diablo (`diablo`) | UR | claws | `[5, 17]` |
| 08 | `benimaru_guren_odachi` | Hồng Liên Thái Đao | Benimaru (`benimaru`) | UR | odachi | `[5, 18]` |
| 09 | `shuna_miko_staff` | Pháp Trượng Vu Nữ | Shuna (`shuna`) | SSR | staff | `[7, 16]` |
| 10 | `souei_shadow_ninjato` | Ám Ảnh Nhẫn Đao | Souei (`souei`) | SSR | ninjato | `[6, 17]` |
| 11 | `shion_gorikimaru` | Cự Đao Gorikimaru | Shion (`shion`) | SSR | greatsword | `[5, 18]` |
| 12 | `hakurou_master_katana` | Kiếm Thánh Trúc Diệp | Hakurou (`hakurou`) | SSR | katana | `[5, 18]` |
| 13 | `kurobe_forge_hammer` | Thần Chùy Rèn Đao | Kurobe (`kurobe`) | SR | hammer | `[7, 16]` |
| 14 | `gobta_wrapped_club` | Chùy Gỗ Quấn Băng | Gobta (`gobta`) | SR | club | `[6, 17]` |
| 15 | `rigurd_elder_staff` | Trượng Gỗ Trưởng Làng | Rigurd (Goblin Già) (`rigurd_elder_goblin`) | R | staff | `[8, 15]` |
| 16 | `rigurd_guardian_axe` | Chiến Phủ Hộ Vệ | Rigurd (Hobgoblin) (`rigurd_hobgoblin`) | SR | axe | `[6, 17]` |
| 17 | `goblin_npc_spear` | Giáo Săn Đầu Đá | Goblin NPC #1 (Tóc dựng) (`hair_01_spiky_brown`) | N | spear | `[7, 16]` |
| 18 | `goblin_npc_dagger` | Dao Găm Rừng Sâu | Goblin NPC #2 (Tóc bob) (`hair_02_bob_black`) | N | dagger | `[8, 15]` |
| 19 | `goblin_npc_shortbow` | Cung Gỗ Thợ Săn | Goblin NPC #3 (Búi cao) (`hair_03_topknot_grey`) | N | bow | `[13, 12]` |
| 20 | `goblin_npc_spiked_club` | Chùy Gai Tuần Tra | Goblin NPC #4 (Băng đô) (`hair_04_headband_red`) | N | club | `[6, 17]` |
| 21 | `kaijin_royal_hammer` | Búa Rèn Hoàng Gia | Kaijin (`kaijin`) | SSR | hammer | `[6, 17]` |
| 22 | `mildo_architect_mallet` | Búa Đục Kiến Trúc | Mildo (`mildo`) | SR | hammer | `[6, 17]` |
| 23 | `garm_armorsmith_axe` | Rìu Búa Giáp Sư | Garm (`garm`) | SR | axe | `[6, 17]` |
| 24 | `dold_jeweler_hammer` | Búa Kim Hoàn Đính Ngọc | Dold (`dold`) | SR | hammer | `[6, 17]` |
| 25 | `vesta_full_potion` | Bình Dược Phẩm Full Potion | Vesta (`vesta`) | SR | potion | `[11, 14]` |
| 26 | `gazel_hero_greatsword` | Vương Kiếm Anh Hùng | Gazel Dwargo (`gazel_dwargo`) | UR | greatsword | `[5, 18]` |
| 27 | `milim_dragon_knuckles` | Găng Tay Vuốt Rồng (2 Tay) | Milim Nava (`milim`) | UR | gauntlet | `[18, 9]` |

> **Ghi chú Đội hình Tam giác (`trio_64x48`)**: Gắn đồng thời 3 vũ khí `mildo_architect_mallet`, `garm_armorsmith_axe`, `dold_jeweler_hammer` theo tọa độ `trio_64x48_equip_mapping` trong `weapons_manifest.json`.
