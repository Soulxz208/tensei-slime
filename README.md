# Tempest Chronicles — Tensura Action-RPG (Bước 23 — 100% 3D HD-2D)

Game 2D Action-RPG kiểu *Soul Knight Prequel*. Viết bằng HTML5 Canvas và JavaScript thuần, không cần build tool.

## Chạy game

- **Cách 1:** double-click `index.html` (chạy qua `file://`). Dữ liệu được nạp từ các bundle trong `js/generated/`.
- **Cách 2 (nên dùng khi sửa JSON):** chạy `python3 -m http.server 8000` rồi mở `http://localhost:8000`. Khi chạy qua http, `DataTables` đọc thẳng `data/*.json`, nên sửa xong chỉ cần nhấn F5.

Chạy lại `node tools/build_bundles.js` mỗi khi bạn:
- thêm hoặc sửa pack sprite trong `assets/packs/`
- sửa `data/*.json` mà muốn chơi qua `file://`

## Điều khiển

| Phím | Tác dụng |
|---|---|
| WASD / phím mũi tên | Di chuyển |
| J / Space | Tấn công (Bước 1: quái chỉ nháy trắng) |
| E / Enter | Tương tác: nói chuyện, đi qua cổng, tiếp cận Veldora |
| Q | Đổi dạng Slime↔Người (cần cờ `humanFormUnlocked`) |
| E (trong làng) | Vào khu chức năng / nói chuyện với NPC (bấm vào Rigurd sẽ mở Bảng Nhiệm Vụ) |
| P | Cây Kỹ Năng Lai / Nhánh Thức Tỉnh |
| Esc | Lưu rồi về Title / bỏ qua hội thoại |
| `` ` `` hoặc F1 | Bật/tắt thanh Debug |

**Thanh Debug** gồm các nút: Làng · Hang Veldora · Mê Cung · Slime⇄Người (bỏ qua điều kiện mở khoá; khi tay không sẽ tự cầm katana) · Vũ khí (xoay vòng 5 vũ khí) · +EXP · Gallery · Reset Save.

**Asset Gallery** dùng để kiểm tra toàn bộ model:
- phím 1/2/3 đổi idle/walk/attack
- V đổi front/back
- F bật/tắt flipX
- W bật/tắt vũ khí

## Cấu trúc

```
index.html                 thứ tự nạp module (script thường, chạy được qua file://)
css/style.css              khung 16:9, portrait overlay + nhịp thở, debug bar
data/*.json                DataTables: monsters, skills, equipment, contracts, chapters, characters
assets/packs/              2 pack sprite gốc (giữ nguyên, không sửa)
  ├─ models_final/         Finalized Models Pack (master_manifest.json + manifest từng model)
  └─ sprites_master/       Sprites Master Pack (Ranga, Sói, Veldora rồng, quái chương 1-2)
assets/weapons/*.png       sprite vũ khí rời (gắn vào tay bằng code)
assets/portraits/          Animated WebP/GIF portrait (xem README.txt trong thư mục)
tools/build_bundles.js     gói manifest + data thành js/generated/*.js
js/core/
  Core.js                  Config (chuẩn sprite), Utils, EventBus, toast
  DataTables.js            nạp và truy vấn JSON, kiểm tra tham chiếu chéo
  GameState.js             level/EXP/HP/MP/Ma Tố/vàng/túi đồ/6 ô trang bị/kỹ năng/nhánh nghề/đồng hành/storyFlags/cấp Làng
  SaveManager.js           localStorage: autosave (debounce + 30 giây + khi đóng tab), migrate(), reset()
  AssetRegistry.js         đọc mọi định dạng manifest → model chuẩn; Greybox fallback; tay phải; vũ khí
  SceneManager.js          fade out → preload → enter → fade in
js/engine/
  Input.js  Animator.js  SpriteRenderer.js  World.js (TileMap greybox, Camera, Actor)
js/ui/
  PortraitLayer.js  DialogueBox.js  HUD.js  DebugBar.js
js/scenes/
  TitleScene  StoryCutsceneScene  WorldScene (lớp nền)  WorldScenes (VILLAGE_HUB / DUNGEON_RUN / LABYRINTH_ENDGAME)  AssetGalleryScene
```

## Chuẩn sprite mà AssetRegistry áp dụng

- `imageSmoothingEnabled = false` ở mọi lần vẽ. Canvas dùng `image-rendering: pixelated`.
- Kích thước khung: nhân vật và quái thường 32×32 (vẽ ở scale 3), Boss 48×48, Veldora Dạng Rồng 64×64.
- Chỉ dùng 2 góc nhìn `front` và `back`. Khi quay trái thì lật ngang bằng `flipX`. Hàng `side` của Ranga/Sói bị bỏ qua có chủ đích.
- Có 3 trạng thái `idle`, `walk`, `attack`. Đòn `attack` chạy một lần rồi tự về `idle`. Model thiếu trạng thái nào thì dùng `idle` thay (ví dụ Veldora rồng chỉ có idle).
- Gắn vũ khí:
  - Tay phải lấy theo `attack_right_hand_positions_1x[frame]` trong manifest. Khi idle/walk thì lấy `neutral_hand_positions_1x.right`.
  - Gazel/Vesta không có mảng đó, nên lấy `right_hand` ghi trong từng frame.
  - 3 anh em Người Lùn không có dữ liệu tay, nên dùng vị trí mặc định của `standard_specs`. Gallery ghi rõ là "tay: default".
  - Góc vung đọc từ `SWING_CURVE` trong `SpriteRenderer.js`.
  - View `front`: vũ khí vẽ trước thân, sau đó chép lại ô tay 4×4 đè lên chuôi. View `back`: vũ khí vẽ sau thân.
- Greybox: ID chưa có ảnh (boss 48×48, `direwolf_leader`, `labyrinth_guardian`, ...) được vẽ thành khối màu đúng kích thước, kèm nhãn tên. Ảnh tải lỗi cũng dùng Greybox.
- ID trùng giữa 2 pack được xử lý qua `ID_OVERRIDES` trong `AssetRegistry.js`: `sprites_master/veldora` đổi thành `veldora_dragon`, còn `veldora` là dạng người 32×32.

**Thêm model mới:** chép thư mục pack (có `manifest.json`) vào `assets/packs/<tên>/`, chạy `node tools/build_bundles.js`, rồi khai báo `spriteId`/`modelId` trong `data/*.json`.

## Bước 27 — Ma Vương & Bát Tinh, Falmuth, Con Rối Clayman, Portrait đợt 2

- Gói `assets/packs/octagram_models` (master_manifest, ảnh 1x): hinata, razen, falmuth_soldier, clayman_normal,
  clayman_awakened, clayman_puppet, ramiris, guy_crimson, luminous, leon, dino, apito, zegion — thay greybox của các Boss / lính.
  (Gói 53 model: 41 model còn lại đã có trong game, không chép trùng.)
- Gói `assets/packs/portraits_wave2`: Standing Portrait thở cho Hinata, Shizue, Benimaru, Shuna, Souei, Shion, Hakurou, Milim.
- Chiêu Boss theo Tensura Wiki (patternNames + VFX Sakuga riêng, vfxChar = chính Boss):
  Guy Crimson (Calamity Claw · Napalm Burst · Death Streak — chùm sáng đen xuyên vật chất · Nodens), Luminous (Embrace Drain ·
  Sanctuary Disintegration · Holy Field), Leon (Melt Breaker · Hundred Breaker · Hundred Prison · Light Speed Slash),
  Dino (Caliburn · Mana Bullet · Deep Bullet · Astaroth), Hinata (Melt Slash · Holy Field · Disintegration), Clayman
  (Demon Marionette — tơ rối tím), Razen (ma pháp không gian / triệu hồi), Apito (Độc Châm · Lethal Attack · Proserpina ·
  Ultraspeed Action), Zegion (Crumbling Wings · Dimension Ray · Multidimensional Barrier), Ramiris (Small World).
- **Dagruel** (tự dựng 32×32 từ khung Kurobe — giữ dáng / hướng / hoạt ảnh / vị trí tay, vẽ lại theo artwork: tóc xanh dựng,
  da rám + vạch xăm xanh, ngực trần quấn vải trắng, đai đá vàng nâu, quần tối, giày trắng, bao tay xám; script
  tái tạo được). Boss 64px; chiêu theo wiki: Hardening — Thiết Quyền · Tidal Wave (sóng năng lượng lan mọi hướng) ·
  Cự Nhân Xung Phong · All Things Destruction (phase 2, càng giận càng mạnh).
- Ifrit: Boss ải 2-3 có sẵn (dùng model Tinh Linh Lửa phóng 48px + VFX của Shizue) — chưa có sprite Ifrit riêng trong các gói.

## Bước 26 — Tỉ lệ & hướng vũ khí · Veldora dạng người · tối ưu hiệu năng

- Vũ khí vẽ ở 0.6–0.78× (trước 1× khung 24px — quá to so với thân 32px); tư thế nghỉ nghiêng xuống. Móng vuốt / găng
  (Diablo, Veldora, Milim) 0.5× và chĩa XUỐNG ra ngoài khi đứng / đi → không che mặt; khi đánh vẫn vung theo góc gốc.
- Veldora làm đồng hành / NPC / đồng minh dùng model dạng người `veldora` (models_final) thay vì rồng (`namedModelId`).
- Hiệu năng 3D: điện thoại bắt đầu độ phân giải ×1.0 (máy tính ×1.5); bóng đổ cập nhật cách khung ở mức vừa;
  tự điều chỉnh chất lượng theo fps đo thật mỗi 2s (cao ×1.5 · vừa ×1.0 · thấp ×0.75 + tắt bóng), nâng lại khi mượt ổn định.

## Bước 25 — Thuộc hạ tự tung Ultimate · Hắc Viêm Ngục to bằng vòm · nút dịch vào giữa

- Mỗi thuộc hạ có **Nộ riêng** (thanh vàng trên đầu): +9 mỗi đòn đánh, +3/giây khi đang giao chiến. Đầy 100 + có quái
  trong 260px → **tự phóng Ultimate từ chính thuộc hạ tới quái gần nhất** (sát thương vùng 4× tại mục tiêu; Souei: giăng tơ
  cả phòng). Nút Hợp Kích của Rimuru không còn kích hoạt chiêu của thuộc hạ.
- Hắc Viêm Ngục 3D: lõi lửa đen + gai nở to bằng vòm kết giới tím.
- Cụm nút Đánh / Kỹ năng / Dash / Bình máu / Hợp Kích dịch vào giữa (cảm ứng 48px, máy tính 28px).

## Bước 24 — Chu kỳ Ngày – Hoàng Hôn – Đêm (chỉ Thị Trấn Tempest) · sửa Hắc Viêm Ngục 3D

- `src/daynight.js`: thời gian trôi tự động, 1 vòng 6 phút (Bình Minh → Ngày → Hoàng Hôn → Đêm), nội suy smoothstep mượt.
  Ngày: nắng #FFF4D6 cường độ 1.15, sương xanh nhạt, đèn tắt. Hoàng Hôn: nắng #FF8A4C hạ thấp (bóng đổ dài), sương tím–cam.
  Đêm: ánh trăng #6085B8 cường độ 0.42, mọi đèn Làng bật sáng rực (2 đèn lồng Dinh Thự, lò rèn, tượng Slime, quầy Vesta,
  2 cổng; 8 PointLight dùng chung) + 24 đom đóm Ma Tố vàng–xanh. Nhân vật dịu theo ánh trăng.
  Icon Mặt Trời / Hoàng Hôn / Mặt Trăng cạnh trái Minimap (chỉ ở Làng). Debug "🌗 Pha kế" để test. Ải & Mê Cung không đổi.
- Hắc Viêm Ngục 3D: kết giới là quả cầu trọn vẹn; lửa đen là lõi cầu + 12 gai lửa toả từ TÂM quả cầu (không còn mọc từ mặt đất).

## Bước 23 — 100% 3D HD-2D · VFX 3D thật · Thao Ty Yêu Phược Trận

- **Bỏ chế độ 2D**: game khởi động thẳng vào 3D HD-2D (Three.js). Gỡ bộ vẽ thế giới 2D trong `LayeredRenderer`
  (chỉ còn điều phối + overlay: chấm dẫn đường, biển nổi, minimap), gỡ hàm vẽ 2D của `TownBuildings`, nút `3D⇄2D`
  (Cài Đặt & Debug), tham số `?mode=`. Thiết bị không có WebGL → thông báo cần WebGL.
  Canvas 2D vẫn dùng cho: texture nền / nhân vật + vũ khí động (offscreen), HUD Tempest Azure, Minimap, Túi đồ, Portrait,
  Đại Hiền Giả, hộp thoại, Impact Frame.
- **Dọn tải**: xoá 18MB spritesheet VFX cũ (`tensura_hd_vfx/sheets`) và ảnh nhà 2D (`tempest_town/*/*.png`) — chỉ giữ manifest
  (metadata chiêu + hitbox công trình). Làng không còn tải ảnh nhà 2D.
- **`src/vfx3d.js` — VFX kỹ năng 3D thật** (object pooling theo loại, PointLight động qua `R3D.flash`): vệt chém 3D nghiêng
  theo góc đánh (màu riêng 14 nhân vật) + sao chữ thập; Beelzebuth / Thôn Phệ (cầu hắc ám 3D + 7 xúc tu 3D uốn cong + xoáy siết
  + dòng hạt hút ngược + chữ thập trước tay); Hắc Viêm Ngục (vòm kết giới bán cầu 3D, lửa đen 3D giam trong vòm, lõi trắng,
  sụp, khói + cháy xém); Megiddo (thấu kính 3D ở độ cao 110–150, tia trụ lõi trắng viền vàng, chớp + khói); Hắc Lôi / Tử Vong
  Hắc Lôi (mây bão 3D + cột lốc 3D, sét ribbon ziczac lõi đen viền vàng–xanh ngọc, vòng điện); Drago Nova (cầu sao 3D + chữ thập
  + chùm trụ khổng lồ + 2 vòng xung kích 3D); Thủy Nhận (lưỡi đao nước 3D dẹt lướt sát sàn + hạt nước, vỡ thành sương).
  Các Ultimate còn lại (Shizue, Shuna, Geld, Gabiru, Gobta, Hakurou, Shion, Diablo) vẫn vẽ lớp vector chiếu theo camera 3D.
- **Thao Ty Yêu Phược Trận (Souei)**: 36 sợi tơ thép 3D bạc–xanh chàm giăng từ tường này sang tường kia của CẢ PHÒNG
  (độ cao 6–42) → khoá cứng mọi địch trong phòng 0.55s + vòng tơ quấn thân + tối cảnh 25% → loé trắng đồng loạt, sao chữ
  thập, chém toàn bộ địch trong phòng (2.4× ATK) + rung camera → tan thành hạt bạc.

## Bước 22 — VFX theo mô tả Tensura Wiki + nút MAX & MỞ KHOÁ

- **Debug → `⭐ MAX & MỞ KHOÁ`** (hoặc mở game với `?unlockall=1`): Lv.100, hoàn thành Chương 1–6 (mở Mê Cung 100 tầng,
  Đột Kích), mọi cờ cốt truyện / công trình Làng, toàn bộ kỹ năng, 13 đồng hành + Đặt Tên tất cả, Làng Tempest tối đa,
  999.999 Vàng / Ma Tố, 99 bình máu, trang bị đủ 7 phẩm chất. (Định Hướng Tiến Hoá để bạn tự chọn.)
- VFX làm lại theo wiki (`SakugaVFX.js`):
  · Hắc Viêm Ngục: cầu lửa đen bay tới → vòm kết giới trong suốt → lửa đen viền đỏ–tím GIAM trong vòm → lõi trắng → sụp, để lại vòng khói + đất cháy xém.
  · Megiddo: hàng chục giọt nước thấu kính nhỏ loé chữ thập → tia trắng–vàng siêu mảnh tức thời, gần thẳng đứng → chớp + khói tại điểm chạm.
  · Hắc Lôi (Veldora) / Tử Vong Hắc Lôi (Ranga: 3 cột lốc): mây bão đen xoáy + cột lốc đen–xanh đậm → sét lõi đen viền vàng–xanh ngọc, chớp trắng mặt đất.
  · Drago Nova: cầu tinh tú hồng–tím–trắng, 4 tia chữ thập cực dài xoay → chùm hồng–trắng lõi vàng + 2 vòng xung kích + chớp màn hình.
  · Thủy Nhận: tia nước siêu mảnh áp suất cao (vệt xoáy chạy dọc) → vỡ thành sương bọt trắng mảnh. Tơ Thép (Rimuru): sợi tơ bạc mảnh.
  · Tơ Thép (Souei): ~28 sợi tơ bạc đan chéo → khoá 0.3s → loé trắng đồng loạt, đứt đôi.
  · Hakurou: tàn ảnh sương → 1 đường cắt bạc siêu mảnh xuyên ngang → lá bay chậm. Shion: nhát bổ dọc tím đen viền đỏ + vết nứt sét trên đất.
  · Diablo: vòng ma trận + ngũ giác tinh đỏ máu–đen → 5 vệt vuốt xé lần lượt → bóng tối sụp nổ.

## Bước 21 — VFX chuẩn clip anime (khối đặc + viền neon + Cross-Flare) & môi trường ải 3D

**VFX (2D & 3D)** — chất liệu mới trong `SakugaVFX.js`: khối năng lượng ĐẶC, mép răng cưa sắc, viền neon 2 lớp,
sao chữ thập 4 cánh (`crossFlare`), bỏ hẳn kiểu xoáy nét dây mảnh.
- **Beelzebuth** 4 nhịp theo clip nguyên tác: (A 0.15s) điểm đen + Cross-Flare tím–hồng + vòng nén trước tay Rimuru →
  (B 0.45s) cầu sáng trắng–hồng vân tinh thể bị mây đen `#06020D` viền `#D946EF`→`#FF2E93` trùm kín, 7 móng vuốt răng cưa
  ôm quanh, quái trong vùng bị kéo vào tâm → (C 0.35s) cầu hắc ám nứt hồng → xoáy 7 nhánh sắc nhọn co rút, khung cảnh
  tối 30% → (D) dải bóng tối viền neon chảy ngược về tay Rimuru + Cross-Flare + chớp sáng tím 3D.
- Thôn Phệ (kỹ năng): mây đen viền neon + móng vuốt → xoáy 7 nhánh. Hắc Viêm / Hắc Viêm Ngục: khối lửa đen đặc viền
  đỏ–cam–tím + Cross-Flare đỏ. Megiddo: thấu kính loé chữ thập trắng → laser trắng lõi vàng THẲNG ĐỨNG + cột chớp.
  Drago Nova: Cross-Flare cực lớn + chùm tia + 2 vòng xung kích nằm ngang. Hắc Lôi: sét lõi đen viền vàng–cyan + chớp trắng cả phòng.
- **Chiêu của ai xuất phát từ người đó**: Vòng Ma Trận + Cross-Flare tụ lực dưới chân NGƯỜI TUNG; Hợp Kích của đồng đội
  nhắm quái gần chính đồng đội đó (trước đây dùng vị trí Rimuru nên các chiêu nổ chồng một chỗ).

**Môi trường ải 3D** (`src/props3d.js`, chỉ chế độ 3D) — mỗi loại vật thể = InstancedMesh:
thùng gỗ / chum gốm / rương (mở nắp), gốc cây, đá rêu, thạch nhũ (Cone), Đá Ma Thạch xanh/tím (cụm 3 tinh thể emissive),
quặng Ma Thạch, cỏ / hoa / Hipokute (2 mặt phẳng chéo chữ X đung đưa, Hipokute có quầng xanh ngọc).
Vỡ / đào → mảnh 3D văng ra, rơi và nảy trên sàn (pool 72 mảnh). Ải Rừng Jura / Rừng Cháy: vách bụi rậm thấp 3D
+ cây 3D thưa (~45% số cây cũ, chỉ dọc rìa vách) — Rừng Cháy dùng tán lửa và thân cháy sém.

## Bước 20 — HD Anime Sakuga VFX vẽ trực tiếp + Thị Trấn Tempest 3D khối thật

**`js/systems/SakugaVFX.js`** — thay toàn bộ spritesheet VFX cũ (không còn tải ảnh VFX), vẽ vector 60fps, sắc nét ở 2D lẫn 3D:
- Vệt chém lưỡi liềm **vát nhọn 2 đầu** (Bézier khép kín), lõi trắng, hào quang màu nguyên tố ('lighter'), 2–3 đường gió,
  sao 4 cánh ở điểm chạm. Bảng màu riêng 14 nhân vật; kiểu riêng: Benimaru lõi đen viền đỏ–tím, Shion/Veldora/Ranga sét,
  Hakurou kiếm bạc mảnh + lá trúc, Diablo 5 vuốt đen–đỏ máu, Milim cú đấm hồng neon + sao vàng, Gabiru mũi giáo.
- Ultimate: 0.25s tụ lực với **Vòng Ma Trận** (lục giác + vòng cổ tự) xoay dưới đất → **Impact Frame 35ms** (chớp tương phản
  + tia tốc độ hội tụ) + hit-stop 40ms + rung camera + chớp PointLight 3D đúng màu.
- Chiêu chủ lực: Beelzebuth/Thôn Phệ (lốc đen viền tím điện + cyan hút dải năng lượng), **Megiddo** (`ult_rimuru_megiddo` mới:
  thấu kính nước + laser trắng–vàng), Hắc Viêm Ngục (lồng cầu → lửa đen cel-shading + sóng xung kích), Hắc Lôi (sét răng cưa
  lõi đen viền vàng–cyan + vòng điện mặt đất), Drago Nova (cầu sao hồng–vàng + chùm hủy diệt + 2 vòng xung kích),
  Tơ Thép (lưới tơ bạc cắt đồng loạt), Thánh Quang Shuna (vòng hoa anh đào + cột sáng), Thuỷ Nhận (lưỡi gương + dải bọt
  + `fx_water_splash` khi trúng), lửa / vệt chém kỹ năng cũ cũng đổi sang nét Sakuga.
- Hiệu năng: hạt tính tất định từ seed (zero-GC), **object pooling** instance VFX + nén mảng tại chỗ, tối đa 4 Ultimate
  cùng lúc. Nút Debug "Test VFX" bắn thử đủ 29 chiêu (28 + Megiddo) vào Hình Nhân Rơm.

**`src/buildings3d.js`** (chỉ chế độ 3D; 2D giữ sprite cũ) — 6 công trình + 2 prop + rừng cây dựng khối 3D low-poly,
texture pixel 64×64 NearestFilter (1 texel/px), bệ đá + bậc thang, mái 2 mặt dốc nhô hiên, đổ bóng thật, gộp hình khối
theo vật liệu: Dinh Thự (2 tầng, mái chàm 2 tầng, sống vàng, huy hiệu Slime phát sáng, 2 lồng đèn có PointLight),
Xưởng Rèn (thân đá, mái đỏ nâu, ống khói nhả khói, hiên gỗ, lò rèn rực lửa nhấp nháy, đe sắt, thùng nước, biển búa),
Quảng Trường (hồ bát giác, 4 trụ tinh thể, 3 bậc, nước gợn, bệ cẩm thạch chữ thập vàng, tượng Slime bóng + 2 thác),
Phòng Pha Chế (tường gỗ–kem, mái rêu, cửa sổ tròn khung đồng, quầy 3 bình Full Potion), 2 Cổng (trụ khắc cổ tự, vòm,
tinh thể, xoáy AdditiveBlending quay + PointLight), Hình Nhân Rơm & Rương (rung lắc khi Rimuru chém gần),
cây Rừng Jura 3D (thân gỗ + 5 cụm tán đa diện hue-shifting, InstancedMesh).

## Bước 19 — Chế độ đồ hoạ 3D HD-2D (Three.js r128) song song bản 2D

`src/renderer3d.js` (`T.R3D`) — chỉ ĐỌC dữ liệu cảnh, không đụng di chuyển / va chạm / AI / chiến đấu.
- **Bật/tắt**: Bảng Cài Đặt (nút loa) → "Chế độ 3D (HD-2D)", hoặc nút `🧊 3D⇄2D` trên thanh Debug, hoặc `?mode=2d|3d`.
  Mặc định BẬT, lưu `localStorage['tensura_render_mode']`; không có WebGL / Three.js / gặp lỗi → tự về 2D.
- **Three.js**: cdnjs r128; mất mạng hoặc mở bằng file:// → bản cục bộ `vendor/three.min.js` (MIT).
- **Ghép lớp**: canvas WebGL `#game3d` nằm dưới canvas 2D. Thế giới (nền, vách, cây, nhà, nhân vật, vật thể, cửa phòng)
  vẽ bằng WebGL; canvas 2D trong suốt giữ HUD, Joystick, Modal, Hộp thoại, HD VFX, hạt, chữ nổi, biển tên…
  `camera.toScreen()` được chiếu qua camera 3D nên mọi hệ 2D cũ tự bám đúng vị trí 3D.
- **Camera**: PerspectiveCamera FOV 40°, nghiêng 40°, bám tâm camera 2D (lerp + rung camera sẵn có).
- **Thế giới**: mặt đất = PlaneGeometry dán lớp nền L0 (NearestFilter); vách hang / mỏ / mê cung = khối 3D thật
  (gộp 1 BufferGeometry, vách phía Nam để thấp để không che nhân vật); Làng / Rừng Jura / Rừng Cháy = tường cây
  standee (InstancedMesh); 8 công trình: phần đứng dựng tại mép trước hitbox + bậc thềm nằm phẳng + L3 glow cộng sáng.
- **Nhân vật**: standee đứng, vẽ `SpriteRenderer.drawActor` 1x vào canvas nhỏ (giữ vũ khí động theo tay) → texture
  (chỉ cập nhật khi đổi frame), alphaTest 0.45, bóng đổ thật. Z-buffer che Rimuru khi đi sau nhà / cây.
- **Ánh sáng**: DirectionalLight có bóng + Ambient + FogExp2 theo vùng; 6 PointLight dùng chung cho Tượng Slime,
  Lò Rèn, Cổng, Phòng Pha Chế, đèn / đá Ma Thạch của cảnh và chớp sáng HD VFX 0.4s đúng màu kỹ năng.
  Cảm Nhận Ma Lực ở 3D: giảm đèn thế giới, nhân vật (vật liệu không chịu sáng) vẫn sáng.
- **Hiệu năng**: pixelRatio ≤ 1.5, shadow map 1024, gộp hình khối, InstancedMesh, ~20–55 draw call / frame.

## Bước 18 — Map ải mới, điều khiển cảm ứng, khoá ngang, Cảm Nhận Ma Lực

- **Map ải** (`js/world/DungeonArt.js`, vẽ sẵn offscreen): Hang Veldora (đá lam–tím, rêu ngọc, vũng sáng, tinh thể Ma Tố),
  Hầm Mỏ Dwargon (sa thạch ấm, ván gỗ, đường ray, cột chống + đèn lồng), Bìa Rừng Rực Cháy (cỏ úa, tro, khe than hồng,
  tường cây tán lửa, tro tàn bay), Walpurgis & Mê Cung (cẩm thạch tím sáng, chỉ vàng). Vách đá 2.5D có mặt đứng + mép sáng.
  Giảm lớp tối môi trường (hang 0.38 · mỏ 0.3 · rừng cháy 0.12).
- **Cảm ứng**: nút Đánh r58, kỹ năng r33, các nút phụ r27–28 (bố cục riêng không chồng nhau); joystick r70 **nổi** —
  hiện ngay tại chỗ chạm ở nửa trái màn hình, nhả tay thì về vị trí gợi ý (mờ).
- **Khoá ngang**: máy đang dọc → cả khung game xoay 90° (toạ độ chạm đổi theo); Android/ứng dụng: `screen.orientation.lock`.
- **Cảm Nhận Ma Lực** (`js/systems/MagicSense.js`): chạm vùng trống → khung cảnh tối nhẹ ~1.8s, mọi model vẫn sáng
  (quầng lam đồng minh / hồng quái), sóng cảm nhận lan từ Rimuru, Đại Hiền Giả nhắc (hồi 12s).
- Dạng Slime không còn vũ khí nước bay lơ lửng. Quảng Trường Tượng Slime căn giữa lối đá (at 312,184).

## Bước 17 — Trùng tu Thị Trấn Tempest & Rừng Jura: 16-bit JRPG nắng ấm

`js/world/SunnyArt.js` — vẽ thủ tục 1 lần ra canvas offscreen (L0 nền + L1 bức tường rừng), mỗi frame chỉ `drawImage`:
- **Cỏ nắng 3 sắc** `#7BD453` / `#5CB845` / `#3F913A` loang hữu cơ (nhiễu fbm, không ô bàn cờ), cụm cỏ chữ V,
  bụi rậm xanh đậm có hoa vàng li ti, hoa dại, cọc rào gỗ nâu ấm (bờ Nam + `hub.json → fenceSegments`).
- **Đường đất cam-be** `#E3A46B` viền `#C9844F`, mép uốn lượn, cỏ ăn lẹm vào rìa, sỏi nhỏ.
  Đá lát sáng chỉ còn ở lõi Quảng Trường Tượng Slime và sân trước Dinh Thự (`hub.json → stoneRects`).
- **Cây tán tròn hue-shifting 4 bậc** (nắng trên-trái): đỉnh `#B8EA62` → thân `#5CC249` → gầm `#246941` → viền & khe
  `#1E1B38`, thân gỗ `#6E3B2E` rễ bám đất; 3 dáng cây + 2 dáng tán; bóng tán xanh chàm mờ đổ lệch xuống-phải.
- **Bức tường rừng** chồng tán dọc rìa Bắc/Đông/Tây (ô `F` trong layout) — thay hàng rào cũ.
- **Bờ sông Nam 2.5D**: cỏ rủ phủ vách đất `#7A3E36`/`#4A2331` sọc thớ dọc → viền bọt `#8BE0EB` → nước `#3B9CB5`;
  cầu ván ngang vàng nắng `#F2C166`/`#C4833F` có cọc 2 bên.
- **L3**: hạt nắng + lá nhỏ bay thưa. **Ải Rừng Jura** (theme `jura`: 1-4, 3-1…3-3, 4-1, 4-2, 5-1) dùng cùng bảng màu
  (cỏ nắng + mảng đất, vách = rừng cây), bỏ lớp tối môi trường. Rừng cháy / hang / mê cung giữ nguyên.
- **Quảng Trường Tượng Slime** mới (gói `tempest_slime_plaza_pack`, 96×92) — dời góc đặt để cửa giữ nguyên vị trí.
- 8 công trình & bố cục chức năng giữ nguyên.

## Bước 16 — Chơi trên điện thoại (toàn màn hình, PWA), đội hình tam giác, chống Greybox

- **Khung hình tràn viền**: chiều cao logic luôn 540; chiều ngang logic co giãn theo tỉ lệ màn hình (960 → tối đa 1280).
  Thế giới + HUD dùng toàn bộ bề ngang (cụm nút Đánh / Kỹ năng / Dash / Bình máu bám mép phải thật);
  bảng UI và hộp thoại vẫn vẽ trong khung 960 ở giữa (`T.Wide.run`), hai dải bên được phủ tối.
  Chừa vùng tai thỏ / thanh Home (`env(safe-area-inset-*)`), tự căn lại khi xoay máy.
- **Không còn bôi xanh / menu Sao chép khi giữ lâu** (iOS): tắt chọn chữ, kính lúp, chạm đúp phóng to trên khung game.
- **Thêm vào Màn hình chính = ứng dụng toàn màn hình**: `manifest.webmanifest` (display fullscreen, ngang),
  `apple-mobile-web-app-capable`, icon Slime (`assets/icons/`), Service Worker `sw.js`
  (code: mạng trước; ảnh/âm thanh: lấy từ bộ nhớ đệm + cập nhật ngầm → mở lại nhanh). Chạy bằng file:// không bị ảnh hưởng.
- **Sao lưu / Khôi phục** (màn Title, góc trên-trái): iOS tách dữ liệu Safari và ứng dụng Màn hình chính →
  "Sao lưu" sao chép mã `TENSURA1:…`, "Khôi phục" dán mã ở nơi kia.
- **Đội hình tam giác**: `CompanionAI.formationPoint(p, slot)` — Rimuru ở đỉnh, đồng đội sau-trái / sau-phải theo hướng
  di chuyển (Làng + Ải), Sói Linh Hồn tạm thời xếp hàng sau; không còn đứng chồng một chỗ.
- **Chống Greybox khi model đang tải**: frame chưa tải xong → vẽ frame gần nhất đã có của chính model đó và tải nền
  cả model; ảnh lỗi mạng tự thử lại tối đa 4 lần (1.5s → 12s); màn chờ tải cảnh đợi tối đa 12s (trước 6s).

## Bước 2: map phụ bản sinh ngẫu nhiên và Làng Hub

### Asset mới

| Pack | Thư mục | Được dùng thế nào |
|---|---|---|
| Weapon Pack (27 vũ khí, 24×24) | `assets/packs/weapons_pack/` | `AssetRegistry` đọc `weapons_manifest.json`. Gắn vũ khí theo quy ước trong pack: `grip_anchor_1x`, `equip_offset_1x`, `attack_angles_deg`, vệt chém màu `slash_color`, hỗ trợ `dual_hand`. NPC tự cầm vũ khí riêng theo `owner_id`. Slime có Thủy Nhận bay quanh thân. |
| Standing Portraits (5 nhân vật) | `assets/packs/portraits_lite/` | Dùng file WebP động 2,4 giây (đã có nhịp thở sẵn, nên game không thêm hiệu ứng thở bằng CSS). Liên kết qua trường `portraitId` trong `characters.json`. |
| Ranga v2 | (không chép) | Trùng từng byte với `sprites_master/ranga`. Sprite này cũng được dùng làm Boss **Thủ Lĩnh Nha Lang**, phóng lên khung 48×48 (`fitSize`). |

Các gói chưa có ảnh tileset. Vì vậy mọi tile/prop (`jura_floor_grass_0/1/2`, `jura_wall_hedge_top/front`, `cave_floor_*`, `cave_wall_cliff_*`, `*_prop_*`, `jura_portal_next`, công trình trong làng...) được **vẽ pixel-art bằng code**, đúng ID, trong `js/world/TileArt.js`. Khi có ảnh PNG thật, chỉ cần thêm `"file": "assets/tiles/xxx.png"` cho ID đó trong `data/tilesets.json`. Không phải sửa code.

### Bộ sinh map phụ bản: `js/world/ProceduralDungeonGenerator.js`

- Lưới cơ sở 16×16 px, vẽ phóng 3 lần thành 48 px mỗi ô.
- Map chia thành 4×3 ô lớn, mỗi ô lớn 22×20 tile. Bộ sinh đi ngẫu nhiên qua các ô lớn để tạo **3–4 phòng mỗi tầng**:
  - Phòng Đầu
  - các Phòng Chiến Đấu (hoặc phòng Boss ở tầng cuối)
  - 1 **phòng phụ** chứa Rương Báu
- Các phòng nối nhau bằng hành lang rộng 3 ô. Từ phòng cuối có một **hành lang thoát**, cuối hành lang là **Vùng Sáng Chuyển Tầng** kèm biển nổi "Tầng Tiếp Theo".
- Vòng chơi kiểu Soul Knight: bước vào phòng chiến đấu thì cửa đóng và quái xuất hiện. Hạ hết quái thì cửa mở.
- Cùng seed thì ra cùng map. Seed được lưu lại, nên nút "Tiếp Tục" sinh lại đúng tầng đang chơi.
- **Rừng Jura**:
  - nền cỏ 3 biến thể
  - tường bụi rậm: ô ngay phía trên sàn vẽ mặt đứng `*_front`, phần còn lại vẽ mặt trên `*_top`, kèm bóng đổ 2.5D xuống nền
  - vật thể: thùng gỗ, chum gốm, gốc cây, đá rêu, hoa
- **Hang Veldora**:
  - nền đá 2 biến thể, đá lát cho hành lang, hồ nước (không đi qua được)
  - tường vách đá
  - vật thể: Đá Ma Thạch xanh/tím (tự phát sáng), nhũ đá, cỏ Hipokute (bấm E để hái)
  - Phòng Phong Ấn ở tầng 1 ải 1-1 có `cave_prop_seal_rune` và Veldora
- Vật thể `destructible`: trúng đòn thì đổi sang sprite vỡ, văng mảnh vụn và rơi Vàng, Ma Tố hoặc Cầu Hồi Máu. Vật phẩm rơi tự hút về người chơi khi lại gần.

### Render 4 lớp: `js/world/LayeredRenderer.js`

| Lớp | Nội dung |
|---|---|
| L0 | Nền dựng sẵn vào canvas cache (gồm bóng đổ 2.5D), nước gợn sóng động |
| L1 | Tường (cache), cửa chặn, vật thể thấp, rương, vật phẩm rơi |
| L2 | Nhân vật, quái, đồng hành, cùng các vật thể cao (cây, nhũ đá, công trình) để che khuất đúng; tất cả sắp xếp theo vị trí chân (Y-sort) |
| L3 | Vệt chém, hạt, chữ nổi, chấm dẫn đường, bóng tối + nguồn sáng, biển nổi |

Ngoài 4 lớp còn có mini-map ở góc phải trên.

### Làng Hub: `js/scenes/HubScene.js` + `data/hub.json`

Bản đồ vẽ tay bằng ASCII. Mỗi khu có vòng sáng ở cửa: đứng vào vòng và bấm **E**.

| Khu | Điều kiện mở | Chức năng |
|---|---|---|
| Cổng Phụ Bản | luôn mở | Bảng Chọn Chương & Ải (8 chương; hiện có nội dung ở Chương 1–2) |
| Rigurd / Bảng Nhiệm Vụ | luôn mở | Nhiệm vụ cốt truyện (nhận thưởng theo cờ cốt truyện) và nhiệm vụ săn quái lặp lại (đếm số quái đã hạ) |
| Xưởng Rèn | từ Chương 2 | Xem nguyên liệu, nhận Ma Cương Đao |
| Phòng Pha Chế | từ Chương 2 | Pha 2 Cỏ Hipokute thành 1 Hồi Phục Dược. Vesta xuất hiện từ Chương 4. |
| Khu Đồng Hành | sau khi có cờ `contract_ranga` (thắng ải 1-3) | Xem đồng hành; Ranga đi theo người chơi |
| Cổng Mê Cung | `chapterCleared ≥ 6` | Vào Mê Cung |

Hình thái làng đổi theo cấp Tempest: Làng Goblin (nhà mái rạ) ở cấp 1–2, Thị Trấn Tempest (nhà gỗ mái ngói) từ cấp 3.

### Thanh Debug (thêm ở Bước 2)

- **Rừng Jura**: vào ải 1-2.
- **🎲 Tầng mới**: sinh lại tầng hiện tại bằng seed mới.
- **📖 +Chương**: mở chương kế tiếp. Lần bấm đầu còn cấp luôn Ranga và mở Khu Đồng Hành, tiện để thử các khu đang khoá.

### Điểm móc nối cho Bước 3

- `DungeonRunScene._onPlayerAttackFrame()`: hiện mới có sát thương cơ bản, chí mạng và đẩy lùi.
- `Actor._chase()`: quái đã đuổi theo và vung đòn, nhưng **chưa gây sát thương** cho người chơi.
- `_killMonster()`: chỗ để thêm Thôn Phệ (dữ liệu `monster.absorb` đã có sẵn).
- Đồng hành mới chỉ đi theo, chưa chiến đấu.
- Xưởng Rèn và Pha Chế: chưa có shop thật, chưa nâng cấp được.

## Bước 3: HUD chiến đấu kiểu Soul Knight Prequel và hệ thống cốt truyện

### HUD (`js/ui/CombatHUD.js`)

| Vị trí | Nội dung |
|---|---|
| Trên-trái | Vòng tròn chia đôi: **HP (đỏ, nửa trái)** và **MP (xanh, nửa phải)** ôm quanh icon Rimuru. Ngay dưới là số `HP \| MP`. Bên phải vòng là thanh Lv, dạng, Ma Tố, Vàng, số bình máu, rồi hàng icon Buff (buff tạm có thanh thời gian; kỹ năng nội tại như Đại Hiền Giả, Giáp Cứng hiện cố định). Dưới cùng là dòng 🎯 Mục tiêu. |
| Trên-phải | Minimap có sương mù (fog-of-war): chỉ hiện phòng và lối đi đã khám phá, màu xám. Chấm xanh là Rimuru, biểu tượng vàng nhấp nháy là cổng "Tầng Tiếp Theo". Sát bên phải có nút **[Trang bị]**, **[Túi đồ]** (hiện chấm đỏ `!` khi có đồ mới) và **[⌂ Menu]**. |
| Cạnh dưới | Thanh EXP mảnh trải ngang toàn màn hình, chia 10 vạch, kèm số `EXP x / y`. |
| Dưới-trái | Joystick ảo bán trong suốt, núm vàng cam. Dùng được bằng chuột kéo, cảm ứng, hoặc WASD / phím mũi tên. |
| Dưới-phải | **Nút Đánh**: to nhất, icon là vũ khí đang cầm, **giữ để đánh liên tục**. Tự đổi thành **[!]** khi đứng gần rương, vật phẩm rơi, thảo dược/quặng, NPC, khu chức năng hoặc cổng tầng.<br>**4 ô kỹ năng** xếp vòng cung, có vòng đen đếm ngược hồi chiêu kèm số giây.<br>**⟳ Đổi Dạng / Đổi bộ vũ khí** nằm phía trên cụm nút.<br>**Bình hồi máu** nằm bên trái cụm nút. |

**Cảm ứng:**
- `Input` dùng Pointer Events và theo dõi từng ngón tay riêng, nên kéo joystick và bấm nút cùng lúc được.
- Nút có vùng chạm nới thêm 8 px trên cảm ứng và rung nhẹ khi bấm.
- Canvas đặt `touch-action: none`, viewport khoá zoom.
- Các bảng UI có nút ✕ để đóng.
- Thanh Debug tự thu gọn trên màn hình cảm ứng; chạm "DEBUG" để mở ra.

**Phím tắt:**

| Phím | Tác dụng |
|---|---|
| J / click chuột trên map | Đánh (giữ để đánh liên tục) |
| Space / Shift | Slime Dash |
| R | Hợp Kích |
| E | Thôn Phệ (khi quái ≤ 20% HP) / tương tác |
| E | Tương tác ([!]) |
| K / L / U / I (hoặc 1–4) | Kỹ năng ô 1–4 |
| H | Dùng bình máu |
| Q | Đổi dạng / đổi bộ vũ khí |
| C | Trang bị |
| B / Tab | Túi đồ |
| N | Nhật Ký Cốt Truyện |
| Esc | Về Title / đóng bảng |

### Chiến đấu (`js/systems/CombatSystem.js`)

- Quái **đã gây sát thương**, có thời gian bất tử 0,7 s sau mỗi lần trúng và rung camera. HP về 0 thì về Làng; đồ đạc và EXP được giữ lại.
- Kỹ năng chủ động đọc `mpCost`, `cooldown`, `power` trong `skills.json`. Mỗi kỹ năng có cách thi triển riêng (bảng `SKILL_BEHAVIOURS`):
  - Thủy Nhận, Tơ Thép, Tơ Dính, Lửa: bắn đạn.
  - Hơi Độc, Tê Liệt: phun hình nón.
  - Sóng Siêu Âm, Hắc Lôi: đánh theo vùng.
  - Ảnh Di: lướt.
  - Bạo Thực Giả (Thôn Phệ): nuốt quái còn dưới 35% HP. Có tỉ lệ cướp kỹ năng theo `monster.absorb`, Đại Hiền Giả cộng thêm 10%.
- MP tự hồi 2 điểm/giây. Bình máu hồi 50 HP ngay, sau đó hồi thêm trong 4 giây.
- Quái rơi **nguyên liệu nằm trên đất**; bấm [!] để nhặt.
- Hang có thêm Quặng Ma Thạch để khai thác, rừng có thêm Thảo dược để hái.

### Cốt truyện (`js/systems/StoryEngine.js` + `js/ui/DialogueBox.js`)

- **Hộp thoại cạnh dưới** gồm:
  - Khung portrait: nhân vật đã được đặt tên thì hiện Standing Portrait WebP động (cắt nửa thân trên). Chưa đặt tên thì hiện khung màu kèm `?`.
  - Tên người nói, chữ chạy từng ký tự.
  - Nút **[▶ Tiếp tục / Space]** và **[⏭ Bỏ qua]**. Chạm vào bất kỳ đâu trong hộp cũng sang dòng tiếp.
  - Cutscene dùng chế độ `stage`: portrait lớn hai bên.
- **Thông báo Đại Hiền Giả** giữa màn hình, xếp hàng lần lượt (`StoryEngine.announce`). Tự hiện khi học kỹ năng, lên cấp, mở chương, làng lên cấp, Thôn Phệ thất bại, hoặc bị hạ gục. Ví dụ: "《Thông báo》 Đã học được kỹ năng Thủy Nhận!". Kỹ năng này được nhận sau cutscene gặp Veldora.
- **Nhật Ký Cốt Truyện** (nút dưới minimap trong Làng, hoặc phím N):
  - mục tiêu hiện tại kèm gợi ý cách làm (trường `hint` trong `quests.json`)
  - tiến trình các nhiệm vụ cốt truyện
  - danh sách cutscene đã xem, có thể xem lại

### Bảng mới (`js/ui/Panels.js`)

- **Trang bị**: 6 ô cộng thêm ô **vũ khí phụ** (dùng cho nút ⟳), có tổng hợp chỉ số.
- **Túi đồ**: tab Vật phẩm (dùng hoặc trang bị được) và tab Kỹ năng (gắn kỹ năng vào ô 1–4 của HUD).

### Điểm móc nối cho Bước 4

- Đồng hành chiến đấu: `Actor._follow` → thêm AI tấn công, dùng `CombatSystem.damageMonster`.
- Kỹ năng mới: thêm một dòng vào `SKILL_BEHAVIOURS` cộng một entry trong `skills.json`.
- Shop / rèn: `HubScene._zoneAction('forge' | 'alchemy')`.
- Trạng thái lên người chơi (độc, choáng): mở rộng `CombatSystem.damagePlayer`.

## Bước 4: engine chiến đấu, Thôn Phệ, đồng hành AI và game feel

Thử nhanh: bấm Debug **🐺 Đội** (thu phục 7 đồng hành; đội mặc định là Ranga + Benimaru), rồi bấm **⚔ Boss** (vào ải 1-3, Boss Thủ Lĩnh Nha Lang).

### Song dạng: `js/systems/PlayerController.js`

| | Dạng Slime | Dạng Người (mở khi xong ải 2-2, cuối Chương 2) |
|---|---|---|
| Hitbox | nhỏ hơn 40% (`Actor.hitScale` = 0.6) | chuẩn |
| Tốc chạy | +25% | chuẩn |
| Chịu đòn | −15% sát thương vật lý | chuẩn |
| Đánh thường | quái ở gần: **húc thân** (lao tới); quái ở xa: **bắn giọt nước** | **Combo 3 đòn** ×1.0 / ×1.15 / ×1.7, mỗi đòn có vệt chém `fx_slash_arc`; đòn cuối đẩy lùi mạnh và có hitstop |
| Kỹ năng nguyên tố | ×1.0 | ×1.3 |

- **Dash**: phím Space / Shift hoặc nút ⇢. Bất tử (i-frame) 0.25 s, hồi chiêu 1.8 s, hiệu ứng `vfx_slime_dash` (bóng mờ + vệt nước). Dùng được ở cả hai dạng.
- **Auto-aim**: khi bấm đánh hoặc tung kỹ năng, tự xoay về quái gần nhất (đánh thường trong 150 px, kỹ năng trong 170 px).
- **Chuột**: click trái lên map để đánh về phía con trỏ.

### Thôn Phệ kết liễu (`CombatSystem.startDevour`)

- Khi quái hoặc Boss còn **≤ 20% HP**, dưới chân hiện vòng sáng vàng/cyan và nút Đánh đổi thành nút **👄 THÔN PHỆ**. Bấm nút đó hoặc phím **E**.
- Khi kích hoạt: hiệu ứng `vfx_predator` hút mục tiêu về phía Rimuru (mục tiêu thu nhỏ dần), rồi kết liễu ngay. Kết quả:
  - hồi 15% HP/MP
  - +5 điểm Đại Hiền Giả (Boss +30), lưu ở `GameState.sagePoints`
  - **luôn rơi Mảnh Hồn Quái** (`soul_<monsterId>`)
  - học ngay kỹ năng đặc trưng của loài (`monster.absorb.skill`) nếu chưa có
- Bạo Thực Giả không còn chiếm ô trên thanh kỹ năng.

### Game feel

- Bụi chân `fx_footstep_dust` mỗi nhịp chạy (cả đồng hành và quái khi lao).
- Khi trúng đòn: đẩy lùi, chớp trắng 80 ms, số sát thương bay lên (màu vàng khi chí mạng), `fx_hit_spark`, rung camera 2–3 px. Hitstop khi chí mạng, đòn kết combo, Thôn Phệ hoặc Hợp Kích.
- `fx_waypoint_dot`: dọn sạch phòng là đường chấm sáng tự nối ngay tới cửa vừa mở / cổng "Tầng Tiếp Theo". Chấm to và sáng hơn trong 1.6 s đầu.

### AI quái: `js/systems/EnemyAI.js` (trường `ai` trong `monsters.json`)

| Loại | Hành vi |
|---|---|
| `melee` | Áp sát, gồng 0.25 s (hiện dấu **!** đỏ), rồi cắn/chém. |
| `ranged` | Giữ khoảng cách 60–110 px, đi vòng quanh, gồng 0.45 s rồi bắn đạn (né được bằng Dash). |
| `charger` | Hiện vạch đỏ cảnh báo 0.6 s theo hướng người chơi, lao thẳng, sau đó hở 0.5 s. |
| `boss` | Vừa đánh cận chiến, vừa xoay vòng 4 chiêu có **vùng đỏ trên sàn hiện 0.8 s trước khi nổ**: slam, triple, charge, nova. Dưới 50% HP thì ra chiêu nhanh hơn. |

### Đồng hành: `js/systems/CompanionAI.js`

- Mang tối đa **2** đồng hành, chọn ở **Khu Đồng Hành** trong Làng.
- Đi theo đội hình phía sau Rimuru, tự đánh quái gần nhất. Benimaru và Shuna đánh tầm xa.
- Mỗi người cộng một nội tại cho Rimuru (`characters.json → companion.passive`), hiện thành icon buff.
- Nộ tăng khi đánh, khi bị đánh và khi đồng hành ra đòn. Đầy nộ thì nút **⚡ Hợp Kích** sáng lên (phím R): đánh vùng bán kính 84 px quanh Rimuru, sát thương ×3 tổng ATK, tên chiêu và màu theo đồng hành dẫn đầu (Ranga: "Hắc Lôi Bão Tố").
- Đồng hành chưa có HP (bất tử).

### Dữ liệu mới

- `skills.json`: **Hắc Viêm** (`dark_flame`), nhận khi ký khế ước với Benimaru.
- `stages.json`: ải 1-3 cho kỹ năng Hắc Lôi; ải 2-2 mở **Dạng Người** kèm thông báo.
- `equipment.json`: Mảnh Hồn Quái cho từng loài.

### Điểm móc nối cho Bước 5

- Dùng `sagePoints` và Mảnh Hồn Quái để tiến hoá hoặc ghép kỹ năng.
- HP và hồi sinh cho đồng hành.
- Thêm chiêu Boss: thêm một nhánh `pat` trong `EnemyAI._boss`.
- Thay hiệu ứng vẽ bằng code bằng sprite sheet: sửa `draw` trong `VFX.DEFS[name]`.

## Bước 15: 7 bậc phẩm chất chuẩn nguyên tác Tensura

| Bậc | ID | Màu | Dòng chỉ số | Khế Ước | Cường hoá tối đa | Hiệu ứng đặc biệt |
|---|---|---|---|---|---|---|
| Thường | `normal` | xám bạc `#94A3B8` | 1 | 0 | +4 | — |
| Đặc Biệt | `special` | xanh lá `#22C55E` | 1 | 1 | +6 | — |
| Hiếm | `rare` | xanh dương `#38BDF8` | 2 | 1 | +8 | — |
| Độc Nhất | `unique` | tím chàm `#818CF8` | 2 | 2 | +10 | — |
| Truyền Thuyết | `legend` | vàng cam `#F59E0B`, phát sáng | 3 | 2 | +10 | +3% Chí mạng |
| Thần Thoại | `god` | đỏ hồng `#E11D48`, viền vàng kim | 3 | 2–3 (có bộ hiếm) | +10 | +4% Chí mạng · +6% Kỹ năng |
| Khởi Nguyên | `genesis` | bạch kim `#F8FAFC`, viền cầu vồng | 4 | 3 (có bộ hiếm) | +10 | +5% Chí mạng · +8% Kỹ năng · +5% Tốc đánh |

- **Số dòng chỉ số:** mẫu gốc có ít dòng hơn số dòng của bậc thì sinh thêm chỉ số phụ (lưu cố định trên món, `extra`); mẫu gốc có nhiều dòng hơn thì chỉ lấy số dòng của bậc. Cấu hình ở `forge.json → rarities`.
- **Nguồn rơi:**
  - Quái thường và rương chỉ ra Thường → Truyền Thuyết. Boss tối thiểu Độc Nhất.
  - **Thần Thoại:** Boss Chương 6 (25%), Mê Cung tầng 50+ (Thủ Hộ chắc chắn rơi), Boss Đột Kích Bát Tinh (30%).
  - **Khởi Nguyên:** Thủ Hộ Veldora tầng 100 (chắc chắn), Thủ Hộ Zegion (35%).
- **Save cũ (lên v10):**
  - Quy đổi bậc cũ: common → Thường, elite → Đặc Biệt, epic → Độc Nhất (cùng hệ số 1.6), legendary → Truyền Thuyết, mythic → Thần Thoại.
  - Đồ cũ được gắn `keepAll`: giữ đủ mọi dòng chỉ số gốc, không mất món nào và không bị yếu đi. Món đang mặc vẫn mặc.
  - `Gear.norm()` đổi tên bậc cũ ở mọi chỗ, kể cả dữ liệu chưa qua migrate.
- **Giao diện:**
  - Túi đồ: viền ô theo 7 màu (Thần Thoại thêm viền ngoài vàng kim, Khởi Nguyên viền cầu vồng chạy).
  - Bộ lọc theo 7 bậc. Phân giải nhanh tối đa tới Độc Nhất, không bao giờ đụng Truyền Thuyết trở lên.
  - Ô chi tiết món có dòng ★ hiệu ứng đặc biệt và "Cường hoá +x / tối đa +y".
  - Nhãn đồ rơi trên sàn đúng 7 màu; Truyền Thuyết trở lên chữ phát sáng, Thần Thoại có gạch chân vàng kim, Khởi Nguyên đổi màu cầu vồng.
  - Cột sáng trên đồ rơi xuất hiện từ bậc Hiếm trở lên.
- Bảng Định Hướng Tiến Hoá đã bỏ ảnh Anime nền ở khung xem trước theo yêu cầu.

## Bước 14: Thiết kế lại bảng "Định Hướng Tiến Hoá — Đại Hiền Giả"

- **Nền:** vòng tròn ma trận phép thuật và lưới lục giác mờ, xoay rất chậm (vẽ sẵn 1 lần vào canvas phụ).
- **Cột trái (60%) — Sơ Đồ Tiến Hoá:**
  - **Hàng trên:** 3 thẻ Định Hướng Gốc dạng thẻ đứng vát góc 45°, mỗi thẻ có:
    - Huy hiệu vector phát sáng cỡ lớn: Kiếm; Tinh cầu Ma Tố (đung đưa); Ấn ký Bạo Thực (xoay chậm).
    - 2 thanh chỉ số mini: ATK/DEF · MP/Kỹ năng · HP/Hút máu.
    - Icon các loại vũ khí được phép dùng.
    - Thẻ đang chọn có viền neon `#38BDF8`.
  - **Hàng dưới:** 6 lá bài Tiến Hoá Hợp Thành, mỗi nhánh một màu chủ đạo (Hắc Viêm đỏ-đen · Bạo Thực tím · Bạo Phong xanh ngọc · Mê Cung vàng đất · Ảnh Đạo xanh chàm · Chân Ma Vương vàng kim).
    - Lá bài ghép được với định hướng đang chọn thì sáng rực, có tia năng lượng (hạt sáng chạy dọc) nối từ thẻ gốc.
    - Lá bài không ghép được hoặc khoá ở Chương 5 thì phủ kính mờ và có ổ khoá vàng.
- **Cột phải (40%) — Khung Xem Trước:**
  - Rimuru (sprite) cầm vũ khí đại diện của nhánh, có hào quang và hạt Ma Tố đúng màu nhánh. Standing Portrait mờ phía sau.
  - Hộp mô tả: tên, loại nhánh, 1 câu cốt lõi, kỹ năng đặc trưng, huy hiệu vũ khí mở khoá.
  - Nút "Đặt lại".
  - Nút lớn phát sáng **[Kích Hoạt Tiến Hoá]** cố định ở đáy cột; khi chưa đủ điều kiện, lý do hiện ngay trong nút.
- **Cách chọn ở Bước 2:** chọn thẳng lá bài nhánh; nhánh thứ 2 tương ứng được tự suy ra từ cặp ghép, thay cho danh sách nhánh thứ 2 cũ.
- **Hiệu ứng kích hoạt:** 3 vòng sáng Ma Tố xanh → vàng → trắng lan ra, chữ "Tiến Hoá thành công!" và tiếng "Ting!" (`great_sage_ping`). Bảng tự đóng sau 1 giây; trong lúc đó Esc không đóng.
- Thêm 3 icon vector cho loại vũ khí: `staff` (Trượng), `hammer` (Vũ khí nặng), `dagger` (Dao / Nhẫn Đao).

## Bước 13: Định Hướng Tiến Hoá — Đại Hiền Giả · Khoá vũ khí theo chuyên môn · Sửa UI

- **Đổi tên chuẩn nguyên tác.** Giữ nguyên ID trong `data/classes.json` (`swordsman`, `mage`, `devourer`, các track, 6 awakening) nên save cũ vẫn chạy.
  - **3 Định Hướng Gốc:** Kiếm Đạo Nhất Tâm (+ATK +DEF), Ma Tố Thao Túng (+MP, +sát thương kỹ năng), Kẻ Săn Mồi (Predator) (+HP, Thôn Phệ từ 25%, **mới: hút máu 3%**).
  - **6 Nhánh Tiến Hoá Hợp Thành:**
    - Ma Kiếm Sĩ Hắc Viêm.
    - Bạo Thực Giả (Gluttony) — **mới: Thôn Phệ tạo giáp ảo Ma Tố bằng 15% HP trong 6 giây** (mod `devourShield`).
    - Bạo Phong Hiền Giả.
    - Chúa Tể Mê Cung.
    - Ám Ảnh Nhẫn Đạo.
    - Chân Ma Vương (Harvest Festival).
  - Trường `icon` giờ là tên icon vector (`T.HudIcons`), không còn emoji.
- **Khoá loại vũ khí:**
  - Mỗi vũ khí trong `equipment.json` có `weaponType`: `sword`, `staff`, `heavy`, `dagger` hoặc `potion`.
  - Loại vũ khí Rimuru được mặc lấy từ trường `weapons` trong `classes.json`:
    - Kiếm Đạo / Ám Ảnh Nhẫn Đạo: Kiếm + Dao.
    - Ma Tố / Bạo Phong Hiền Giả: Trượng.
    - Kẻ Săn Mồi / Bạo Thực Giả / Chúa Tể Mê Cung: Vũ khí nặng + Kiếm.
    - Ma Kiếm Sĩ Hắc Viêm: Kiếm + Trượng.
    - Chân Ma Vương: mọi loại.
    - Chưa chọn định hướng: mọi loại.
  - Ấn phép riêng của dạng Slime (Thủy Nhận Ma Pháp) luôn dùng được.
  - Món đang mặc từ save cũ được giữ nguyên; chỉ chặn khi mặc mới, đặt làm vũ khí phụ, hoặc đổi sang vũ khí phụ không hợp nhánh.
  - Đồng hành có vai trò riêng (`Gear.COMPANION_ROLES`): Kiếm sĩ, Pháp sư / Hỗ trợ, Đấu sĩ / Đỡ đòn, Sát thủ. Vai trò hiện dưới tên đồng hành ở cột giữa Túi đồ và trong dòng "Đồng hành hợp" của ô chi tiết vũ khí.
  - **Túi đồ:** vũ khí không hợp nhánh có nhãn đỏ **"Không hợp nhánh"** ở đáy ô; nút Mặc / V.khí phụ bị khoá, bấm vào sẽ báo lý do ngắn gọn. Ô chi tiết ghi loại vũ khí, đồng hành hợp và lý do bị khoá.
- **Sửa UI:**
  - Khi có Modal mở, thông báo Đại Hiền Giả nằm **sát mép trên** (1 dòng gọn) và toast nằm ngay dưới, không còn đè nút "Xác nhận (Enter)" hay các nút ở cạnh dưới bảng.
  - Nút ✕ của khung bảng (Tiến Hoá, Nhật Ký, Cổng Phụ Bản…) **bấm được bằng chuột và cảm ứng**, vùng chạm rộng hơn. Trước đây nút này chỉ để trang trí, phải đóng bằng Esc.
  - Bỏ emoji còn sót: thẻ nhánh, nút "Thức tỉnh Chân Ma Vương", nhãn khoá "Chương 5" (dùng ổ khoá vector), biển công trình bị khoá, icon kỹ năng trong Túi, icon thông báo Đại Hiền Giả.
  - Thẻ nhánh tự co cỡ chữ tên và cắt "…" phần mô tả cho vừa thẻ; đã kiểm tra trên màn hình ngang 844×390 với cảm ứng.

## Bước 12: Công trình Làng Tempest bản HD (chibi trực diện)

- `assets/packs/tempest_town/` đã được thay bằng gói `tempest_chibi_buildings_25d` v3.0.0, gồm 8 công trình, mỗi lớp có `_1x` và `_4x`. Gói cũ v2.0.0 được sao lưu ngoài thư mục game.
- `TownBuildings` nạp ảnh **`_4x`** (thiếu thì tự dùng `_1x`) và vẽ ở kích thước `width_1x × WORLD_SCALE`.
  - Khi vẽ công trình: `ctx.save()` → `imageSmoothingEnabled = true` (chất lượng cao) → `ctx.restore()`, nên nhân vật và tile vẫn vẽ pixel sắc nét (`false`).
  - Vẫn vẽ 4 lớp L0–L3, Y-sort theo `roof_split_y_1x`, va chạm theo `collision_box_1x` trong manifest.
- **Vị trí trong `data/hub.json`:** công trình mới nhỏ hơn khoảng 20–25%. Góc đặt (`at`) được tính lại để **điểm cửa** (giữa mép dưới hitbox) trùng đúng vị trí cũ, nên đường đi, vòng sáng cửa và các vùng tương tác giữ nguyên.

## Bước 11: Chỉ giữ giọng Đại Hiền Giả + Hướng dẫn tân thủ tuần tự

- **Giọng nói:** đã gỡ giọng TTS của 14 nhân vật (cả file lẫn manifest). Khi chiến đấu chỉ còn SFX vũ khí và VFX.
  - **Đại Hiền Giả** có 5 câu: `notice_skill`, `notice_evolve`, `notice_magic_sense`, `notice_craft`, `notice_analysis`. Âm sắc giọng hệ thống AI (flanger kim loại + vang), kèm tiếng chuông "Ting!" ở mọi thông báo.
  - **Cổng chờ cho giọng nhân vật:** `Voice.attack/skill/ult/hurt` vẫn giữ nguyên. Chép file thật vào `assets/audio/voices/<id>/` rồi chạy `build_bundles.js` là nhân vật có giọng.
  - `generate_voices.py` mặc định chỉ tạo giọng Đại Hiền Giả. Thêm `--with-characters` nếu muốn tạo lại giọng TTS cho nhân vật.
- **`TutorialDirector`** (`js/systems/TutorialDirector.js`): chỉ bật khi bắt đầu **Game Mới**; save cũ và các nút nhảy Debug không bị ảnh hưởng.
  - Mỗi lúc chỉ có 1 thẻ mục tiêu `[Bước n/6]` nằm giữa bảng tên và minimap, có thanh tiến độ 6 ô. Khi đang mở Túi đồ, thẻ thu gọn xuống dưới cột tab trái.
  - Mục tiêu được chỉ bằng vòng sáng, mũi tên nhún và mũi tên quanh Rimuru; riêng Veldora có thêm chấm sáng dẫn đường.
  - Nút chưa dùng tới bị ẩn hoặc làm mờ. Thao tác tương ứng bị khoá bằng `Input.blocked`, kể cả phím tắt và click chuột. Nút vừa mở khoá hoặc đang cần dùng có quầng sáng xanh.
  - Nút **[Bỏ qua hướng dẫn]** ở góc thẻ.
  - **Bước 1:** màn hình tối dần sáng lên kèm giọng 「魔力感知」, chỉ có Joystick → đi tới vùng sáng.
  - **Bước 2:** mở nút Thôn Phệ (dạng tím) → Hipokute 3/3 và Đá Ma Thạch 2/2 → nhận Thuốc Hồi Phục ×3, giọng 「回復薬の生成に成功」.
  - **Bước 3:** 2 Nhện Thử Nghiệm. Mở nút Đánh, hạ 1 con → mở nút Dash, lướt ra khỏi vòng đỏ (phải thật sự Dash; né hụt thì vòng mới xuất hiện).
  - **Bước 4:** chấm sáng dẫn tới Kết Giới (khoá cho tới bước này) → thoại kết bạn, đặt tên Rimuru Tempest → người chơi tự bấm THÔN PHỆ để đưa Veldora vào Dạ Dày, giọng 「解析が完了」.
    - Cutscene `meet_veldora` không còn tự nuốt Veldora; cách chơi này áp dụng cả khi đã bỏ qua hướng dẫn.
  - **Bước 5:** Dây Chuyền Hiền Giả rơi xuống → nhặt → nút Túi đồ có chấm đỏ nhấp sáng → mở Túi → Mặc → đóng Túi.
  - **Bước 6:** ra khỏi hang (1-1 → 1-3), cutscene tới Làng → nói chuyện với Rigurd → mở toàn bộ nút Làng (Nhật Ký, Thức Tỉnh…). Lưu `storyFlags.tutorialCompleted = true`; lần chơi sau không hiện lại.
  - **Không kẹt khi vào lại hang:** tiến độ thảo dược được giữ để Kết Giới vẫn mở. Rời hang ở bước 1–5 bằng đường khác thì nhảy thẳng sang Bước 6.

## Bước 10: Giao diện HUD "Tempest Azure × Ma Trận Đại Hiền Giả"

- **Không còn emoji trên HUD.** `js/ui/HudIcons.js` là bộ icon vector (SVG `Path2D` trên lưới 24×24, viền tối `#0B1526`, tô chuyển sắc). Mỗi icon được vẽ sẵn vào cache theo cỡ và màu.
  - Có 37 icon: Khiên, Balo, Thanh cuộn, Ngôi sao, Loa / Loa tắt, Bánh răng, Kiếm, `!`, Chuyển dạng, Bình máu, Tinh thể Ma Tố, Vàng, Dash, Sét, Xoáy Thôn Phệ, Ổ khoá, Bỏ qua…
  - Có thêm các icon nguyên tố và loại kỹ năng: nước, lửa, độc, tơ, mắt, gió, bóng tối, Megiddo, vương miện, móng sói, phân thân, chém, bướm, rune, đá quý.
  - `forSkill()` / `forBuff()` chọn icon theo id hoặc nguyên tố. `strip()` bỏ emoji khỏi chữ hiển thị trên HUD (tên khu vực, nhiệm vụ, dải tiêu đề ải).
- **Nút Đánh:** vòng kim loại bạc–vàng kim 4 khía, có bevel, ánh kính và lún `scale(0.92)` khi bấm, giữa là kiếm sáng xanh.
  - Khi có thể tương tác: viền vàng kim phát sáng và dấu `!`, không còn hộp chữ rời bên dưới.
  - Khi có thể Thôn Phệ: vòng tím và icon xoáy.
- **Ô kỹ năng và nút phụ:** khung tròn kim loại xanh chàm `#1E3A5F` ánh lam `#38BDF8`.
  - Ô trống hiện hoa văn mạch ma trận mờ.
  - Khi hồi chiêu có vòng cung sáng quét theo thời gian thực.
  - Phím tắt hiện trong thẻ nhỏ.
- **Joystick:** viền 2 lớp ánh lam và 4 mũi tên hướng. Núm là giọt Slime xanh ngọc 3D có ánh bóng, co giãn nhẹ theo hướng kéo.
- **Góc trên trái:** vòng HP/MP trong khung kim loại bạc–xanh ngọc, có vạch chia 10% và 24 vạch sáng.
  - Bảng tên `Lv · Rimuru` nền kính `#0B1526` viền `#38BDF8`, kèm icon Ma Tố / Vàng / Bình máu.
  - Buff và đồng hành dùng icon vector.
- **Cột phải:** minimap có khung kim loại xanh đêm và chấm la bàn (N vàng). Tên khu vực tự cắt "…" khi quá dài.
  - Nút Trang bị, Túi đồ, Menu, Âm thanh, Nhật Ký, Thức Tỉnh dùng khung vát góc `#0F1E36` viền `#38BDF8`.
- **Thẻ tên NPC và gợi ý tương tác** (`SpriteRenderer.drawLabel`, `HUD.prompt`): thẻ tối `rgba(11,21,38,0.88)` viền mảnh `#38BDF8`, chữ trắng có bóng.
  - Gợi ý tương tác có icon `!` vàng kim bên trái (ổ khoá nếu khu vực đang khoá) và mũi nhọn chỉ xuống nhân vật.
- **Khung đàm thoại** (`DialogueBox`):
  - Nền xanh đêm `rgba(8,16,30,0.94)`, viền đôi `#38BDF8`, vàng kim ở 4 góc vát, dải mạch ma trận ở góc trên phải. Đại Hiền Giả có thêm lưới phân tích.
  - Thẻ tên nhô lên cạnh trên: xanh Slime, vàng kim cho Boss / Ma Vương, xanh lam cho Đại Hiền Giả.
  - Standing Portrait (DOM, chế độ `stand`) đứng trái hoặc phải, nhô khỏi mép trên, căn đầu nên không bị cắt, tan mềm ở đáy, có nhịp thở.
  - Nút "Bỏ qua" gọn ở góc trên phải; "Tiếp tục" có tam giác ▼ nhấp nháy ở góc dưới phải.
- **Hiệu năng:** HUD tốn khoảng 0.6ms mỗi khung hình, game giữ 60fps.

## Bước 9: Âm thanh, nhạc nền và giọng nhân vật

- **Mở khoá autoplay:** `AudioContext` chỉ được tạo ở lần chạm, click hoặc bấm phím đầu tiên, nên trình duyệt không báo lỗi autoplay. Nhạc nền được yêu cầu trước đó sẽ tự phát ngay khi mở khoá.
- **Nhạc nền** (`js/systems/AudioManager.js`, crossfade 0.8s): nếu có `assets/audio/bgm/<id>.(mp3|ogg|wav)` thì phát file đó, không thì phát nhạc tổng hợp bằng Web Audio.
  - **`title`:** La thứ, pad và chuông rải, sáo.
  - **`village`:** Đô trưởng I–vi–IV–V, bass tam giác êm, đàn gảy, sáo vui.
  - **`dungeon`:** Rê thứ, 132 BPM, bass móc, trống 4/4, arp 16 nốt.
  - **`boss`:** Mi thứ, 150 BPM, dây giật, trống trận, kèn.
  - Nhạc tự đổi theo cảnh: Title, Làng, các ải dùng `dungeon`. Khi còn Boss sống (Boss ải, Thủ Hộ Mê Cung, Walpurgis…) hoặc ở Đột Kích Bát Tinh thì chuyển sang `boss`.
- **SFX:** 23 hiệu ứng tổng hợp; file `assets/audio/sfx/<id>.*` cùng tên sẽ được dùng thay. Bước chân, `attack_slash` và `hit_enemy` có cao độ ngẫu nhiên ±6%.
  - Bước chân đổi theo mặt đất: cỏ, đá (đường lát, hang, cẩm thạch), hoặc tiếng nhún nước khi ở dạng Slime.
  - Kỹ năng phát tiếng theo nguyên tố: nước, lửa, sét, độc.
  - `ultimate_cast` phát cùng mọi Ultimate HD.
  - Mỗi thông báo Đại Hiền Giả có tiếng "Ting!".
- **Giọng nói (Bước 9.1 — 15 chất giọng riêng):** `python3 tools/generate_voices.py --force` ghi 73 file vào `assets/audio/voices/<id>/` và `assets/audio/voices_manifest.json`.
  - **Giọng gốc:** ưu tiên `kokoro-onnx` (miễn phí, offline): `jf_alpha`, `jf_gongitsune`, `jf_nezumi`, `jf_tebukuro`, `jm_kumo`. Thêm edge-tts Nanami/Keita cho đủ 7 âm sắc gốc.
  - **Cài kokoro:** `pip install kokoro-onnx "misaki[ja]" soundfile edge-tts`. Model khoảng 350MB tự tải về `~/.cache/tensura_kokoro/` ở lần chạy đầu. Máy không có kokoro thì script tự chuyển sang edge-tts.
  - **Cách đọc:** mỗi câu có kèm cách đọc kana, vì bộ tách âm của Kokoro đọc sai vài chữ Hán (ví dụ 告).
  - **Hậu kỳ ffmpeg cho từng nhân vật:**
    - Đổi formant: `asetrate=SR·k, aresample, atempo=1/k`.
    - Đặt cao độ đích riêng mà không kéo formant theo: `rubberband=pitch=P/k:formant=preserved`.
    - Thêm EQ và không gian (`aecho`), cắt lặng đầu/cuối, chuẩn hoá −15 LUFS.
  - **Kiểm tra an toàn:** nếu bộ lọc làm file gần như im lặng, script báo lỗi và không ghi đè file đang dùng.
  - **Cao độ đo được** (F0 trung vị): Geld ≈59Hz · Veldora ≈70 · Hakurou ≈107 · Ranga ≈106 · Souei ≈119 · Diablo ≈129 · Benimaru ≈140 · Gabiru ≈172 · Shizue ≈213 · Gobta ≈222 · Shion ≈250 · Đại Hiền Giả ≈262 · Rimuru ≈314 · Shuna ≈348 · Milim ≈400. Hakurou và Ranga gần nhau về cao độ nhưng khác âm sắc. Hệ số formant, cao độ và bộ lọc của từng người nằm trong `CAST` của script.
- **`VoiceManager`:**
  - Đánh thường: xác suất 30%, hồi 2.2s mỗi nhân vật.
  - Kỹ năng: hồi 1.8s.
  - Ultimate: luôn phát, ngắt câu cũ của chính nhân vật đó, hạ nhạc nền còn 40% trong 1.5s. Megiddo dùng câu riêng `ult_megiddo`.
  - Bị đánh: xác suất 45%, hồi 3s.
  - Đại Hiền Giả: 「告。スキルを獲得しました。」 khi học kỹ năng, 「告。進化を開始します。」 khi Đặt Tên hoặc tiến hoá.
  - Nhận cả `.mp3`, `.wav`, `.ogg`. Thiếu file hoặc file hỏng thì bỏ qua êm, không dùng giọng máy `speechSynthesis`.
- **`build_bundles.js`:** quét `assets/audio/` thành `js/generated/audio_bundle.js`, nên game chạy được cả khi mở bằng `file://`.
- **Bảng Cài Đặt Âm Thanh:** nút 🔊 trên HUD (dưới nút Menu) mở bảng theme Tempest Azure với 3 thanh trượt Nhạc nền / Hiệu ứng / Giọng nói và nút Tắt tiếng nhanh. Cài đặt lưu trong `localStorage` (`tensura_audio_v1`).
- **Debug:** nút **🗣 Nghe giọng** cho nghe mọi câu thoại của 15 nhân vật, đổi 4 nhạc nền và nghe 23 SFX.

## Bước 8.5: 28 HD Anime Pure VFX

- **Gói:** `assets/packs/tensura_hd_vfx/` gồm `vfx_master_manifest.json` và 28 sheet WebP RGBA. `AssetRegistry._registerHdVfx` đọc gói qua bundle (`getHdVfx(id)`, `hdVfxIds()`). Khi thêm hoặc sửa gói, chạy lại `node tools/build_bundles.js`.
- **Cắt frame:** `js/systems/HDVFX.js` cắt theo lưới 2D: `col = f % sheet_cols`, `row = floor(f / sheet_cols)`, `sx = col·frame_width`, `sy = row·frame_height`.
- **Cách vẽ:** `ctx.save()` → `imageSmoothingEnabled = true` (chỉ cho HD VFX) → `globalCompositeOperation = blend_mode` → `translate(x, y)` → xoay theo `aimAngle` nếu `directional` → vẽ tại `(-anchor_x·w, -anchor_y·h)` → `ctx.restore()`.
  - `anchor_x`/`anchor_y` trong manifest là tỉ lệ 0–1 của khung.
  - Khi đánh sang trái, hiệu ứng được lật ngang thay vì xoay 180° để không bị lộn ngược.
  - Mép mỗi frame được co 0.5px để khi làm mượt không lem sang frame bên cạnh.
- **Kích thước (px canvas):**
  - Vệt chém: 104 / 116 / 128 (đòn kết combo to nhất), vẽ ở lớp `top`.
  - Đại chiêu: 220 / 250 / 276, vẽ ở lớp `ult` (L3 trên cùng, sau cả lớp phủ màu của ải). Ở khoảnh khắc bùng nổ (34% thời lượng) có rung camera 4px và hit-stop 40ms.
- **Ánh xạ:**
  - **Rimuru:** combo dùng `slash_rimuru`. Nếu vũ khí có trường `hdSlash` thì dùng vệt đó. Nhánh Thức Tỉnh đổi tông: Ma Kiếm Sĩ Hắc Viêm → Benimaru, Sát Thủ Ảnh Điệp → Souei, Hiền Giả Nguyên Tố → Shuna, Chân Ma Vương → Diablo (ghi đè bằng `hdSlash` trong `classes.json`).
  - **Đại chiêu Rimuru:** khi đã có Bạo Thực hoặc Beelzebuth, Thôn Phệ dùng `ult_rimuru_beelzebuth` (rung + hit-stop chỉ khi nuốt Boss). Megiddo dùng `ult_rimuru_megiddo`; gói hiện chưa có sheet này nên tạm dùng Ultimate khác của Rimuru.
  - **Đồng hành và đồng minh:** đánh thường dùng `slash_<id>`; đồng hành đánh xa có thêm chớp phát chiêu nhỏ. Hợp Kích dùng `ult_<id>` của từng người: người dẫn đầu to nhất, người sau trễ 0.18s.
  - **Boss** (trường `vfxChar` trong `monsters.json`): Ranga, Benimaru, Geld (Orc Disaster và Thủ Hộ), Gabiru, Milim (thử thách và Đột Kích), Veldora, và Ifrit dùng bộ của Shizue. Đòn thường, `slam`, `triple`, `charge` dùng `slash_<id>`; `nova`, `quake`, `fire_ring` dùng `ult_<id>`.
- **Nạp mượt (60fps):**
  - `SceneManager` chờ `scene.preloadVfx()` song song với việc nạp model trong màn chuyển cảnh. Trước khi vào ải đã có sẵn VFX của Rimuru, cả đội và Boss.
  - Chạy qua http, ảnh đi đường fetch → Blob → `createImageBitmap(resize)`: giải mã và thu nhỏ ngoài luồng vẽ (khung 256 → 128px, 512 → 288px).
  - Chạy bằng `file://`, ảnh đi đường `<img>.decode()` → `createImageBitmap`.
  - Lần đầu sẵn sàng, sheet được vẽ thử 1px để GPU tải texture trước.
  - Bộ nhớ giữ tối đa 10 sheet Ultimate theo LRU; sheet đang dùng cho ải hiện tại được ghim lại. Sheet chưa sẵn sàng thì game dùng hiệu ứng thủ tục cũ, không bao giờ chặn khung hình.
- **Debug:** nút **✨ Test VFX** mở bảng 28 hiệu ứng xếp theo nhân vật. Bấm một hiệu ứng thì game tự về Làng, đặt Rimuru cạnh Hình Nhân Rơm rồi bắn. Nút **▶ Lần lượt** phát cả 28 hiệu ứng, nút **⬇ Nạp hết** nạp trước toàn bộ.

## Bước 8.4: Anime Standing Portrait làm nền Cột 2 màn Túi

Gói `portraits_lite` v2 thay bản Rimuru mới (dáng vươn tay tụ ma lực). `AssetRegistry` đọc thêm `spritesheet_webp` (24 khung @ 10 FPS) để vẽ nhịp thở thẳng lên canvas.

Cột 2 (Khu Nhân Vật) vẽ đúng 4 lớp, cắt trong khung (tương đương `overflow: hidden`):

| Lớp | Nội dung |
|---|---|
| 0 | nền đêm Ma Tố có chấm sao |
| 1 | ảnh Anime nhịp thở: cao 92% khung, căn giữa, dịch lên trên; `opacity 0.75`; mask dọc rõ tới 62% rồi tan hết ở 96%. Vẽ trên canvas nên không bao giờ chặn cú bấm |
| 2 | model Chibi cầm vũ khí động: quầng sáng Ma Tố cyan và vòng sáng sát chân |
| 3 | viền khung, 8 ô trang bị, biển tên, cấp, lực chiến, các nút — luôn trên cùng |

**Ảnh tự đổi theo nhân vật:**
- Rimuru dạng Người dùng `rimuru_tempest`.
- Dạng Slime chưa có ảnh Anime riêng nên ẩn lớp 1. Có thể khai báo `slimePortraitId` trong `characters.json` khi có ảnh.
- Phím Q đổi dạng ngay trong Túi.

**Xem đồng hành:**
- Nút ◀ ▶ trên biển tên, hoặc phím `[` `]`, chuyển sang đồng hành trong đội. Chibi, tên và ảnh Anime đổi theo `portraitId`.
- Đồng hành chưa Đặt Tên thì ẩn ảnh.
- Các ô trang bị và chỉ số vẫn là của Rimuru.

## Bước 8.3: Theme Tempest Azure × Raphael, Thị Trấn Tempest 2.5D, nền 5 chủ đề

### Theme giao diện (bỏ hoàn toàn khung gỗ nâu–vàng cam)

Bộ vẽ dùng chung `T.RpgUI` nằm trong `js/ui/RpgPanels.js`. `Panels.ui.frame` và `row` gọi lại bộ này, nên mọi bảng đều đổi theo: Túi, Cổng Thám Hiểm, Cây Kỹ Năng, Xưởng Rèn, Đồng Hành, Chọn Ải, Nhiệm vụ, Nhật ký, Cổng Mê Cung, và cả hộp thoại cốt truyện.

| Thành phần | Màu |
|---|---|
| Nền cửa sổ | `#0B1526` → `#12233D`, lưới phân tích mờ kiểu Đại Hiền Giả, viền trong `rgba(56,189,248,0.28)` |
| Khung | viền bạc–xanh ngọc `#38BDF8`, góc vát 45°, điểm nhấn Vàng Kim `#FBBF24` ở 4 góc |
| Tab đang chọn / nút chính | Xanh Slime phát sáng `#0284C7`→`#38BDF8`, viền `#7DD3FC`, chữ trắng |
| Tab chưa chọn | `#16263F` |
| Nút mạnh (Phân giải / Đóng X) | Đỏ rượu Ma Vương `#BE123C`, viền `#FB7185` |
| Ô lưới túi đồ | nền `#0E1B30`; viền trong phát sáng theo màu phẩm chất khi được chọn hoặc là món bậc cao |

**Cổng Thám Hiểm:**
- Vòng ma trận Đại Hiền Giả xoay chậm ở nền.
- Mỗi thẻ có sắc riêng:
  - Thám Hiểm Thế Giới: Xanh Ngọc Slime `#38BDF8`, biểu tượng kiếm kèm giọt Slime.
  - Mê Cung Ramiris: Tím `#A855F7`, ánh sao tinh linh.
  - Đột Kích Bát Tinh: viền kép Đỏ Đen `#E11D48` và Vàng Kim `#F59E0B`.
- Dòng trạng thái cuối thẻ cách mép dưới khung 12px, không còn bị cắt.

**Khi mở bất kỳ cửa sổ Modal nào:**
- HUD bị ẩn hoàn toàn.
- Gợi ý nổi đang hiện bị xoá; toast mới dời xuống mép dưới (lớp CSS `#stage.ui-modal`).

### Thị Trấn Tempest (`VILLAGE_HUB`) — gói `assets/packs/tempest_town` (`js/world/TownBuildings.js`)

8 công trình 2.5D, mỗi công trình gồm 4 lớp:
1. `L0_shadow` — vẽ ngay trên mặt đất.
2. `L1_base_wall` — vẽ cùng lớp va chạm. `collision_box_1x` được đưa vào `GridMap.colliders` làm hitbox chữ nhật, chặn đi xuyên tường.
3. `L2_roof_overlay` — Y-Sort theo khoá `y0 + roof_split_y_1x`. Chân nhân vật phía trên đường cắt thì nhân vật vẽ trước và bị mái che; phía dưới thì nhân vật đè lên mặt tiền.
4. `L3_glow_fx` — vẽ trên cùng, cộng sáng, có nhịp thở nhẹ.

| Vị trí | Công trình | Bấm [E] |
|---|---|---|
| Bắc | Dinh Thự Rimuru | Đồng Hành & Đặt Tên |
| cạnh Dinh Thự | Rương Kho Hoàng Gia | mở Túi |
| Trung tâm | Quảng Trường Tượng Slime | hồi đầy HP/MP và lưu game |
| Tây | Xưởng Rèn | Xưởng Rèn |
| Tây | Hình Nhân Rơm | xem Lực chiến |
| Đông | Phòng Pha Chế | Pha Chế |
| Đông | Cổng Thám Hiểm | Con Đường Thám Hiểm |
| Đông | Cổng Mê Cung | Cổng Mê Cung |

Cấu hình ở `data/hub.json`: `zones[].sprite` và `at` tính bằng px 1x.

### Nền L0 vẽ lại (`js/world/GroundArt.js`)

Nền được vẽ từng pixel một lần ra canvas offscreen (`map.groundCache`), mỗi khi vào Làng hoặc sang tầng mới (khoảng 60–150 ms). Mỗi frame chỉ vẽ thêm chi tiết động: sóng nước, bọt khí, than hồng, ánh cyan, chỉ vàng lấp lánh, hạt Ma Tố. Toàn bộ nền giảm độ chói 12% để sprite và VFX nổi bật.

**Làng (`village`):**
- Cỏ Jura loang 4 sắc, cỏ 3 lá, hoa trắng / vàng / xanh (seed cố định nên không nhấp nháy).
- Đá lát so le `#cbd5e1` / `#94a3b8`, vữa tối, rêu bám khe.
- Giao lộ bo tròn (mặt nạ đường được làm mượt).
- Gờ vỉa hè cao 3px: mép sáng, mặt đứng tối, bóng 3px đổ xuống cỏ.
- Sông xanh ngọc (nông ven bờ, sâu ở giữa) có bờ kè đá 2.5D và cầu gỗ.

**Phụ bản (`styleFor(chương, theme)`):**

| Chương | Phong cách | Đặc điểm |
|---|---|---|
| 1 | `cave` (Hang Veldora) | đá chàm, khe nứt ánh cyan, sỏi, vũng nước phát sáng |
| 2 | `ember` (Dwargon / Rừng Rực Cháy) | đất đá nâu, vệt cháy, khe than hồng, ván gỗ hầm mỏ |
| 3 | `swamp` (Đầm Orc) | cỏ đậm, đất ẩm, vũng rêu có bọt khí |
| 4–5 | `steppe` (Thảo nguyên / Falmuth) | cỏ xanh–vàng rạp gió, vết bánh xe, kết giới khắc chìm ở phòng Boss |
| 6, Mê Cung, Đột Kích | `marble` (Walpurgis / Ramiris) | cẩm thạch đen–tím gạch chéo, chỉ vàng kim; Mê Cung đổi sắc mỗi 10 tầng |

- Mọi phong cách phụ bản đều có **Auto-Tile Wall Shadow**: bóng mềm 8px dưới tường phía trên, 4px hai bên, góc trong bo mềm.
- Ải 4-2 và 5-1 đổi bối cảnh sang rừng Jura cho khớp nền thảo nguyên.

## Bước 8.2: Sprite Chương 3–4 và giao diện pixel-RPG mới

### Gói sprite Chương 3–4 (`assets/packs/chapter3_4_characters`, `assets/packs/chapter3_4_monsters`)

| Nhân vật | Trước Đặt Tên (`unnamedModelId`) | Sau Đặt Tên (`modelId`) |
|---|---|---|
| Benimaru · Shuna · Shion · Souei · Hakurou · Kurobe | `*_ogre` | model cũ trong `models_final` |
| Geld | `geld_unnamed` | `geld_armored` (cờ `contract_geld`) |
| Gabiru | `gabiru_unnamed_green` | `gabiru_named_purple` (cờ `gabiruEvolved`, đặt khi qua ải 3-4) |

- **Model mới:** Treyni, Phobio, Tear, Footman (thêm vào `characters.json`).
- **Quái:**

| ID quái trong game | Sprite |
|---|---|
| `orc_soldier` | `orc_soldier` (32px) |
| `high_orc` | `orc_knight` (48px) |
| `orc_disaster_geld` | `orc_disaster` (64px) |
| `megalodon` | `megalodon` (48px) |
| `charybdis` | `charybdis` (64px) |
| `ogre_prince` (Boss 3-1) | `benimaru_ogre`, phóng lên 48px |

- `orc_shaman` chưa có sprite riêng nên tạm dùng sprite Lính Orc.
- **Thay đổi ở `AssetRegistry`:**
  - Hiểu `animation_map` (manifest quái) và khoá `view` cho hướng nhìn.
  - Trạng thái `fly` được đổi thành `walk`.
  - Đường dẫn ảnh ghi từ gốc pack (`geld_armored/1x/...` nằm trong `geld_armored/manifest.json`) không còn bị lặp thư mục.
- **Thay đổi ở `build_bundles.js`:**
  - Bỏ các chuỗi ảnh base64 nhúng trong manifest khỏi bundle (file gốc không bị sửa).
  - Vẫn quét `actualFootY_1x` cho mọi frame 1x.
- **Save v9:** save đã qua ải 3-4 tự có cờ `gabiruEvolved`.

### Màn hình Túi (`js/ui/RpgPanels.js` → `BagPanel`, phím C / B)

Gồm 3 cột, khung gỗ `#a87a4e`, viền tối `#3b2314`:

- **Thanh đỉnh:**
  - Thẻ "Túi" màu cam.
  - 3 ô tài nguyên: Ma Tố, Đá Tinh Luyện, Vàng. (`magicule_stone` đã đổi tên hiển thị thành "Đá Tinh Luyện".)
  - Nút thư mở Nhật Ký Cốt Truyện, và nút X đỏ.
- **Cột trái:** 5 tab — Trang Bị, Nguyên liệu, Tiêu hao, Kho (Dạ Dày: kỹ năng đã Thôn Phệ, gắn vào ô kỹ năng), Thẻ Hồn (Mảnh Hồn Boss, Mảnh Hồn Ma Vương, Lõi Mê Cung). Phím 1–5 đổi tab.
- **Cột giữa** (nền xanh đêm `#06111e` có sao):
  - Rimuru đứng thở `idle`, cầm vũ khí đang trang bị.
  - Ô trang bị bên trái: ô khoá, Dây chuyền, Nhẫn, Giày. Bên phải: Vũ khí phụ, Mũ/Mặt nạ, Áo choàng, Vũ khí.
  - Biển tên "Rimuru Tempest", nhãn Nhánh Thức Tỉnh và danh hiệu.
  - Huy hiệu Cấp và Lực chiến (`Gear.playerPower()`).
  - Nút [Khế Ước] mở popup các bộ Fatebound, [Thông tin] mở Anime Standing Portrait cùng hồ sơ nhân vật, [Thuộc tính] mở popup bảng chỉ số chi tiết.
- **Cột phải:**
  - 7 bộ lọc: Tất cả, Vũ khí, Áo, Mũ, Giày, Dây chuyền, Nhẫn.
  - Lưới 6 cột, cuộn mượt bằng lăn chuột hoặc kéo.
  - Viền theo phẩm chất: Trắng / Xanh lá / Xanh dương / Tím / Cam (đồ rèn bộ Boss) / Đỏ Thần Thoại phát sáng kèm chữ `LV`.
  - Mũi tên xanh lá khi món mạnh hơn đồ đang mặc (`Gear.isUpgrade`).
  - Bấm ô hiện tooltip có nút Mặc / Tháo / Vũ khí phụ / Phân giải.
  - Nút [Lọc] mở popup sắp xếp và lọc phẩm chất tối thiểu. Nút [Phân giải] phân rã nhanh đồ chưa mặc, chưa cường hoá ở bậc Thường / ≤ Tinh Anh / ≤ Sử Thi.
- Trang bị mới lưu cấp món đồ `ilv` (cấp người chơi lúc rơi) để hiện chữ `LV` trên đồ Thần Thoại.

### Màn hình Con Đường Thám Hiểm (`ExplorePanel`, khu Cổng Phụ Bản ở Làng)

- **Thanh đỉnh:** tiêu đề, nút [Đội Đồng Hành] (cờ đỏ, mở Khu Đồng Hành), nút X.
- **3 tab dọc**, mỗi tab có 3 thẻ cổng. Thẻ bị khoá phủ tối, có ổ khoá vàng và dòng điều kiện.

| Tab | Thẻ 1 | Thẻ 2 | Thẻ 3 |
|---|---|---|---|
| Mạo Hiểm | Thám Hiểm Thế Giới → chọn Chương & ải | Mê Cung 100 Tầng (khoá tới khi xong Chương 6) | Đột Kích Bát Tinh (khoá tới **cấp 50**; `endgame.json → raid.unlock`) |
| Khiêu Chiến | Đột Kích Bát Tinh | Thủ Hộ Mê Cung | Tái Chiến Boss |
| Tài Nguyên | Hầm Ma Tố | Săn Mảnh Hồn | Mỏ Đá Tinh Luyện |

- Ải Tài Nguyên chạy trên cảnh mới `RESOURCE_RUN`: 1 tầng, quái mạnh theo cấp, 3 lượt mỗi ngày. Dữ liệu ở `endgame.json → resources`.
- Điều khiển: ←→ chọn thẻ, ↑↓ hoặc 1–3 đổi tab, Enter vào.

## Bước 8: Endgame — Mê Cung 100 Tầng Ramiris, Đột Kích Bát Tinh, Dev Asset Loader

Mở ở Làng sau Chương 6: khu **Cổng Mê Cung Ramiris** → bảng 3 tab (`js/ui/EndgamePanel.js`). Dữ liệu ở `data/endgame.json`, logic ở `js/systems/Endgame.js`, hai cảnh ở `js/scenes/EndgameScenes.js`. Cả hai cảnh **kế thừa `DungeonRunScene`** và chỉ ghi đè các điểm móc: `_resolveStage`, `_beforeNextFloor`, `_dropGear`, `_onWaveStart` / `_onWaveCleared`, `_locationText`, `onPlayerDefeated`.

### Mê Cung 100 Tầng (`LABYRINTH_ENDGAME`)

- Mỗi tầng là một map Soul Knight sinh ngẫu nhiên. Theme và quần thể quái đổi theo dải tầng: 1–25 Hang Động, 26–50 Rừng Hỏa Ngục, 51–75 Mỏ Ma Thạch, 76–100 Thánh Vực Chân Long.
- **Công thức độ khó:** `scale(tầng) = 5 + 0.11 × tầng` (Tầng 1 ×5.1 → Tầng 50 ×10.5 → Tầng 100 ×16).
  - HP quái = HP gốc × scale × hệ số dải tầng.
  - ATK quái = ATK gốc × (1 + (scale − 1) × 0.4).
- **Thủ Hộ Mê Cung** ở mỗi tầng chia hết cho 10:

| Tầng | Thủ Hộ |
|---|---|
| 10 | Kumara |
| **20** | **Geld** |
| 30 | Gozuru |
| **40** | **Gabiru** |
| 50 | Adalman (gọi Kỵ Sĩ Tử Linh) |
| 60 | Mezuru |
| **70** | **Apito** (gọi đàn ong) |
| **80** | **Zegion** |
| 90 | Beretta |
| **100** | **Veldora Tempest** (Boss 64px, 2 giai đoạn) |

- Vượt một tầng: ghi kỷ lục vào Save, nhận Vàng / Ma Tố / EXP, hồi 20% HP/MP.
- Hạ Thủ Hộ: nhận **Lõi Mê Cung**, mở **checkpoint** ở tầng kế tiếp, rồi chọn *Tiếp tục* hoặc *Về Làng*.
- Gục ngã: về Làng, kỷ lục vẫn được giữ.
- Chinh phục tầng 100: danh hiệu *Chúa Tể Mê Cung Ramiris*.
- **Vượt Tầng 50:**
  - Mở nâng cấp **Ultimate Skill**.
  - Trang bị **Thần Thoại (Đỏ)** bắt đầu rơi, luôn mang bộ Khế Ước hiếm **Uy Áp Chân Long**. Tỷ lệ 4% + 0.4%/tầng mỗi món; Thủ Hộ trên tầng 50 chắc chắn rơi 1 món.
  - Từ bước này, Thần Thoại có `weight: 0` trong `forge.json`, và bộ có cờ `rare: true` không còn xuất hiện trong ấn ký ngẫu nhiên ở nơi khác.

### Ultimate Skill (tab 3)

Nâng cấp tốn Ma Tố + Mảnh Hồn Ma Vương + Lõi Mê Cung; chi phí tăng theo cấp. Mỗi Ultimate tối đa cấp 5:

| Ultimate | Hiệu ứng mỗi cấp |
|---|---|
| Raphael | Hồi chiêu −4% |
| Beelzebuth | Ngưỡng Thôn Phệ +2%, hồi thêm +5% |
| Uriel | Giảm 5% sát thương nhận (cấp đầu nhận kỹ năng Uriel) |
| Megiddo Cực Hạn | Megiddo +15% sát thương |

Hiệu ứng đọc qua `Endgame.ultValue(key)`. Nơi dùng: `Prestige.cdMult / executeRatio / devourHeal`, `CombatSystem.damagePlayer` và `SkillsExtra.megiddo`.

### Đột Kích Bát Tinh (`OCTAGRAM_RAID`, Boss Rush)

- Đấu trường gồm 6 vòng, theo thứ tự: Milim → Guy Crimson → Luminous → Leon → Dagruel → Dino. Mỗi Ma Vương có chiêu và giai đoạn 2 riêng; Guy, Luminous và Dino gọi thêm lính.
- Chỉ số: `scale = 3.5 + 0.08 × Lv + 0.5 × vòng`. Giữa các vòng hồi 35% HP/MP.
- **Điểm mỗi vòng** = 1000 + thưởng tốc độ (1500 − 15/giây) + thưởng ít trúng đòn (tối đa 800). Hoàn thành cả 6 vòng +3000.
- **Hạng:** S ≥ 14000, A ≥ 10000, B ≥ 6000, còn lại C.
- **Mảnh Hồn Ma Vương:** +1 mỗi Ma Vương bị hạ. Hoàn thành thì thưởng thêm theo hạng (S +5, A +3, B +2, C +1).
- Bảng xếp hạng top 10 lưu trong Save (`endgame.raid.scores`). Lượt gục ngay vòng 1 không vào bảng xếp hạng.
- Gục ngã: vẫn tính điểm các vòng đã thắng.

### Dev Asset Loader (menu Debug → 📦 Nạp Asset)

Chọn manifest `.json` từ máy để xem trước ngay trong game, thay cho Greybox. Không cần build lại; dữ liệu mất khi tải lại trang.

- **📁 Chọn thư mục pack** (nên dùng): giữ đường dẫn, ảnh khớp đúng với manifest.
- **📄 Chọn file .json (+ ảnh)**: ảnh khớp theo đường dẫn hoặc tên file duy nhất. Ảnh còn thiếu sẽ được tìm trong ô *Thư mục gốc ảnh* (khi chạy qua http).

Các loại manifest đọc được:
- Mọi định dạng model mà AssetRegistry đã hỗ trợ (nhân vật / quái).
- `weapons_manifest.json` (vũ khí).
- `master_manifest.json` có `characters[].animated_webp` (Anime Portrait).
- Tileset: `{ "type": "tileset", "tiles": { "<tileId>": "file.png" } }`. Bản đồ đang mở được vẽ lại ngay.
- VFX: `{ "type": "vfx", "effects": { "<vfxId>": { "frames": [...], "fps": 12, "size": [w,h] } } }`.

Model có ID trùng với quái hoặc nhân vật (vd `zegion`) được **tự gán** vào Greybox `grey_zegion`. Ngoài ra có thể gán tay cho bất kỳ ID nào; quái đang đứng trên màn hình đổi hình ngay. Thẻ xem trước tự chạy lần lượt idle/walk/attack, front/back.

Muốn dùng lâu dài: chép pack vào `assets/packs/` rồi chạy `node tools/build_bundles.js`.

**Nút Debug mới:** 🌀 Mê Cung (Tầng 1) · 🌀 Tầng 20 · 🐉 Tầng 100 · 👑 Đột Kích · 📦 Nạp Asset. Save lên **v8** (`endgame { labyrinth, ultimates, raid }`).

## Bước 7: Cây Kỹ Năng Lai (6 Nhánh Thức Tỉnh) và Chương 3–6

### Cây Kỹ Năng Lai — `data/classes.json` · `js/systems/Prestige.js` · `js/ui/PrestigePanel.js`

Mở bảng bằng phím **P**, nút **🌟 Thức Tỉnh** dưới minimap ở Làng, hoặc nút Debug. Làng tự mở bảng một lần ở mỗi mốc: sau ải 1-0, khi đạt Lv 10, và sau Chương 5.

1. **Nhánh cơ bản** (sau ải 1-0):

| Nhánh | Chỉ số | Cơ chế |
|---|---|---|
| 🗡 Kiếm Sĩ Bão Tố | +4 ATK, +2 DEF | Cận chiến ×1.12 |
| ✨ Pháp Sư Ma Tố | +30 MP, +15% sức mạnh kỹ năng | +1 MP/giây |
| 👄 Kẻ Thôn Phệ | +20 HP | Thôn Phệ từ ≤25% HP, hồi thêm 20% |

2. **Nhánh thứ 2** (Lv 10) — cặp nhánh quyết định Nhánh Thức Tỉnh. Hai nhánh cơ bản ghép theo thứ tự nào cũng được. Xong bước này, kỹ năng đặc trưng được gắn vào thanh kỹ năng:

| Nhánh Thức Tỉnh | Cặp | Đặc tính | Kỹ năng đặc trưng |
|---|---|---|---|
| 🖤 Ma Kiếm Sĩ Hắc Viêm | Kiếm Sĩ + Pháp Sư | Đòn cận chiến 35% thiêu đốt, kỹ năng ×1.15 | Hắc Viêm Trảm (quạt lửa đen) |
| 💀 Bạo Thực Trảm Hồn | Kiếm Sĩ + Thôn Phệ | Hút 5% sát thương cận chiến, Thôn Phệ ≤30% | Trảm Hồn (lướt chém, nuốt luôn mục tiêu đủ yếu) |
| ⚡ Hiền Giả Nguyên Tố | Pháp Sư + Bão Tố | Hồi chiêu −20%, +3 MP/giây | Bão Nguyên Tố (vùng sấm + 3 đợt sét dội) |
| 🏰 Chúa Tể Mê Cung | Thôn Phệ + Triệu Hồi | Đồng hành +30% sát thương | Triệu Hồi Sói Linh Hồn (2 sói, 12 giây) |
| 🦋 Sát Thủ Ảnh Điệp | Kiếm Sĩ + Ẩn Thân | Đòn đầu tiên sau Dash luôn chí mạng | Ảnh Điệp Thuấn Sát (dịch chuyển ra sau lưng, đâm chí mạng) |
| 👑 Chân Ma Vương | Mọi nhánh + Ma Vương | Raphael: hồi chiêu −30% · Beelzebuth: Thôn Phệ ≤35%, hồi 30% | Thần Chi Nộ (Megiddo) |

- Nhánh **Ma Vương** cần cờ `trueDemonLord` (ải 5-3). Ai đã Thức Tỉnh nhánh khác có thể bấm **Tiến hoá Chân Ma Vương** (miễn phí, giữ nguyên nhánh cơ bản).
- **Đặt Lại** tốn 500 Vàng. Kỹ năng đặc trưng chỉ bị gỡ nếu nó đến từ Thức Tỉnh; Megiddo nhận ở ải 5-2 thì được giữ.
- Các hệ số cơ chế (`mods`) đọc qua `Prestige.mult/add/executeRatio/devourHeal/cdMult`. Nơi dùng: `CombatSystem.meleeHit` (meleeMult, lifesteal, igniteChance, dashCrit), `castSkill` (skillMult, cdMult), `isExecutable`, `_finishDevour`, hồi MP, và `CompanionAI._dmg` (companionAtkMult). Kỹ năng **Bạo Thực**, **Beelzebuth** (mỗi kỹ năng +5% ngưỡng Thôn Phệ, +10% hồi) và **Raphael** (hồi chiêu −15%) cộng dồn với cây kỹ năng.
- Save v7: `prestige { base, second, awakening, sigGranted }`, `title`. `classBranch` cũ được chuyển sang nhánh cơ bản (`sage` → `mage`).

### Chương 3–6 (`data/stages.json`, cùng cấu trúc với Bước 6)

| Ải | Nội dung | Cơ chế mới |
|---|---|---|
| 3-1 Đụng Độ Đại Quỷ | Boss Benimaru → cờ `metOgres`, mở Đặt Tên 6 Đại Quỷ | — |
| 3-2 Liên Minh Đầm Lầy | Phòng thủ 3 đợt Orc cùng Gabiru & Treyni | `allies`: đồng minh tự đánh. Họ gục thì rút lui, ải không thất bại. `requiresFlags: [contract_benimaru]` |
| 3-3 Tiền Tuyến Orc | 2 tầng | — |
| 3-4 Orc Disaster Geld | Boss 2 giai đoạn. Thôn Phệ Geld → **Bạo Thực**; mở Đặt Tên Geld | Chiêu `feast` **Hút Xác**: hồi máu từ xác quái trong 110px và nuốt lính đứng sát. Hãy hạ Orc ở xa hắn |
| 4-1 Thử Thách Của Milim | Sống sót 60 giây → cảnh tặng mật ong | `survive`, Boss `invulnerable` |
| 4-2 Bạo Phong Charybdis | Boss 64px với 4 vệ tinh Megalodon → **Hắc Lôi** + công thức **Full Potion** | `satellites`: khi còn vệ tinh, kỹ năng bị **phản ngược** và cận chiến chỉ gây 10%. AI `orbit` |
| 5-1 Phục Kích Hinata | Nhận **Phân Thân** → đánh lạc hướng → chạy tới cổng | `escape`: cổng chỉ mở sau khi dùng Phân Thân. Quái đổi mục tiêu sang phân thân |
| 5-2 Phản Công Falmuth | 3 đợt quân, nhận **Megiddo** (chùm tia trúng mọi kẻ địch trong 300px) | `grantOnEnter` luôn gắn kỹ năng vào thanh kỹ năng |
| 5-3 Đại Pháp Sư Razen | Boss 2 giai đoạn → Chân Ma Vương: Raphael, Beelzebuth, Diablo, Veldora | `onClear.companions` (nhiều đồng hành) |
| 6-1 Công Thành Clayman | 2 tầng, quân rối | — |
| 6-2 Dạ Tiệc Walpurgis | Clayman Thức Tỉnh 2 giai đoạn → danh hiệu **Bát Tinh Ma Vương**, mở Mê Cung Endgame | `onClear.title` (hiện ở thanh địa điểm trong Làng) |

Kèm theo: quái mới trong `monsters.json` (Orc, Falmuth, rối Clayman, 7 Boss), nhân vật Gabiru/Treyni/Geld/Hinata/Razen/Clayman/Ramiris, khế ước Geld, 8 cutscene, 8 nhiệm vụ cốt truyện và vật phẩm `full_potion`. Bình máu tự dùng Full Potion khi HP < 35% hoặc khi hết bình thường. Quái chưa có sprite sẽ hiện greybox riêng cho từng loài (`grey_<id>`).

**Nút Debug mới:** 3-4 Geld · 4-1 Milim · 4-2 Charybdis · 5-1 Hinata · 5-2 Megiddo · 6-2 Clayman · 🌟 Thức Tỉnh · Lv+10. Dùng thêm **+Chương** để mở khoá nhanh.

## Bước 6: nội dung Chương 1 & Chương 2

Chuỗi mở khoá liên hoàn: Mở game mới → cutscene Chuyển Sinh → **1-0** → 1-1 → 1-2 → 1-3 (ra khỏi hang, mở Làng Hub) → 1-4 (mở Chương 2) → 2-1 → 2-2 → 2-3 (mở Chương 3).

### Chương 1 — Hang Động Phong Ấn & Làng Goblin (Lv 1–10)

| Ải | Nội dung | Mục tiêu (hiện trên HUD) | Mở khoá khi xong |
|---|---|---|---|
| 1-0 Tỉnh Giấc Trong Hang | Ải hướng dẫn. Đại Hiền Giả bật **Cảm Thụ Ma Lực**. | Thôn Phệ 3 Hipokute + 2 Đá Ma Thạch. Veldora nằm trong **Kết Giới Vô Hạn**, khoá cho tới khi tập Thôn Phệ xong. Cutscene đặt tên Rimuru Tempest và nuốt Veldora vào Dạ Dày. | 1-1 |
| 1-1 Lối Đi Hang Sâu | Rắn Độc Đen, Nhện Đen | Học Hơi Thở Độc, Tơ Thép (tuỳ chọn) | 1-2 |
| 1-2 Hầm Mỏ Ma Tinh Thạch | Rết Khổng Lồ. Tầng 2 có **hồ nước ngầm** trong phòng Rương Báu. | Điều tra hồ → học **Thủy Nhận**. Mở rương → nhận trang bị Khế Ước đầu tiên. | 1-3 |
| 1-3 Cửa Hang Phong Ấn | Boss **Armorsaurus Vương** với 2 chiêu có vùng đỏ cảnh báo: Húc Thẳng và Đập Đất | Hạ Boss; Thôn Phệ → **Giáp Thép** (−10% sát thương, +4 DEF). Cutscene gặp Rigurd. | **Làng Hub**, 1-4 |
| 1-4 Huyết Chiến Làng Goblin | **Phòng thủ** trong đấu trường: 3 đợt sói (đợt cuối có Thủ Lĩnh Nha Lang). Có dân Goblin đứng trong làng. | Đẩy lùi các đợt, hạ Boss. Cutscene Ngày Đặt Tên. | Đặt Tên **Ranga & Gobta** (Khu Đồng Hành), Rigurd · **Chương 2** |

### Chương 2 — Vương Quốc Người Lùn & Ngọn Lửa Định Mệnh (Lv 11–20)

| Ải | Nội dung | Mở khoá khi xong |
|---|---|---|
| 2-1 Hầm Mỏ Dwargon | Dơi Ma Tố và quái hầm mỏ. Cutscene chiêu mộ Kaijin, 3 anh em Garm · Mildo · Dold, Vesta (vua Gazel xuất hiện). | **Xưởng Rèn**, **Phòng Pha Chế**, NPC thợ rèn trong Làng |
| 2-2 Bìa Rừng Rực Cháy | Phòng thủ trước 3 đợt Kiến Khổng Lồ, **bảo vệ Shizue** (HP 420; khoảng 60% số kiến nhắm vào cô; Shizue gục = **thất bại ải**). Rừng có lớp màu cam và tàn lửa bay. | 2-3 |
| 2-3 Ngọn Lửa Mất Kiểm Soát | Tinh Linh Lửa nhỏ, rồi Boss **Ifrit** 2 giai đoạn. Giai đoạn 1: Vòng Lửa (vành khuyên đỏ; đứng sát Boss hoặc ra thật xa để né), Hoả Cầu, Mưa Lửa. Từ ≤50% HP: **Phân Thân Hỏa Ngục** (3 phân thân gọi vòng lửa dưới chân) và ra chiêu nhanh ×1.35. | Cutscene Tâm Nguyện Của Shizu → **Nhân Dạng `rimuru_human`**, **Mặt Nạ Kháng Ma** (Thần Thoại, Khế Ước Hộ Thuẫn cố định), **Hắc Viêm**, Chương 3 |

### Cơ chế mới (`DungeonRunScene` + `stages.json`)

- **`objectives`**: mục tiêu của ải, hiện trên HUD với dấu ✔/○.
  - Các loại: `devour_prop`, `flag`, `skill`, `chest`, `boss`, `waves`, `protect`, `clear`.
  - `optional: true`: mục tiêu phụ, không chặn cổng thoát. Các mục tiêu bắt buộc chặn cổng ở tầng cuối.
  - Tiến độ được giữ qua các tầng của cùng một ải.
- **`mode: "defense"`**: đấu trường 27×17 (`ProceduralDungeonGenerator._arena`). Quái đến theo `waves`; điểm xuất hiện có vòng cam báo trước 0.9 s.
- **`protect`**: đồng minh có HP; quái có thể nhắm vào đồng minh (`EnemyAI` dùng `aiTarget`, gây sát thương qua `scene.damageAlly`).
- **Boss theo dữ liệu**: `monsters.json → patterns / patternNames / phase2` (thêm hai chiêu `quake` và `fire_ring`). Mỗi lần ra chiêu, tên chiêu hiện nổi trên đầu Boss.
- **`monsterScale`** cho từng ải: hệ số máu, sát thương và EXP của quái.
- **`intro`**: thoại nguyên tác khi mở ải.
- Khi xong ải (`onClear`): `grantGear` (nhận trang bị), `grantSkills`, `announce`, `cutscene`.
- Save cũ được chuyển đổi (v6): tiến độ ải cũ ánh xạ sang mã ải mới.

**Debug**: các nút 1-0 Hang · 1-4 Làng · 2-2 Shizue · 2-3 Ifrit · 1-3 Boss. Nút **+Chương** hoàn thành mọi ải của chương hiện tại và bật luôn các cờ cốt truyện tương ứng.

## Bước 5: trang bị, Khế Ước Fatebound, Xưởng Rèn và Đặt Tên

Thử nhanh: bấm Debug **🎁 Đồ & Ma Tố**. Nút này cho:
- 8 món trang bị đủ 5 phẩm chất
- Mảnh Hồn Boss, 5 Đá Ma Tố, 3000 Vàng, 2000 Ma Tố
- mở Chương 2 và đủ điều kiện Đặt Tên dàn Đại Quỷ

Sau đó vào **Làng**:
- Túi đồ: phím B
- Trang bị: phím C
- Xưởng Rèn: ở phía Tây làng
- Khu Đồng Hành & Đặt Tên: ở phía Đông Nam làng

### Trang bị bản thể (`js/systems/Gear.js`)

- Mỗi món là một bản thể riêng, lưu trong `GameState.data.gear`: `{ uid, base, rarity, plus, sigils[], fixed }`.
- **6 ô**: Vũ khí · Áo choàng · Mặt nạ/Mũ · Giày · Nhẫn · Dây chuyền. Có thêm ô **vũ khí phụ** cho nút ⟳.
- **Phẩm chất** (`forge.json → rarities`):

| Phẩm chất | Màu nhãn | Hệ số chỉ số | Số ấn ký Khế Ước |
|---|---|---|---|
| Thường | trắng | ×1.0 | 1 |
| Tinh Anh | xanh lá | ×1.25 | 1 |
| Sử Thi | tím | ×1.6 | 1–2 |
| Truyền Thuyết | cam | ×2.0 | 2 |
| Thần Thoại | đỏ | ×2.6 | 2 |

- **Rơi đồ trên sàn**: quái thường khoảng 12%; Boss 2 món từ Sử Thi trở lên kèm 1 Đá Ma Tố; Rương Báu 1 món từ Tinh Anh trở lên. Trên mỗi món có **nhãn tên nổi theo màu phẩm chất**, món từ Sử Thi trở lên còn có cột sáng. Lại gần và bấm **[!]** để nhặt.
- Trong Túi đồ / Trang bị có nút **Mặc / Tháo / Phân rã**. Phân rã cho Ma Tố theo phẩm chất (+20% mỗi cấp cường hoá); từ Sử Thi trở lên cho thêm Đá Ma Tố. Món quý cần bấm xác nhận 2 lần.
- Save cũ được tự chuyển đổi (v5): đồ cũ thành bản thể và tên ô được đổi (helmet→mask, armor→cloak, amulet→necklace).

### 6 bộ Khế Ước Ma Tố (Fatebound)

Mỗi món mặc vào được tính 1 lần cho mỗi bộ có ấn ký trên món đó. Đủ 2 món thì kích hoạt bậc 2, đủ 3 món thì kích hoạt bậc 3.

| Bộ | 2 món / 3 món | Cài đặt ở |
|---|---|---|
| ⚔ Song Trảm Bão Tố | đòn cận chiến 30% / 60% chém bồi thêm 1 nhát | `CombatSystem.meleeHit` |
| 🖤 Hắc Viêm Cộng Hưởng | kỹ năng AoE 30% / 60% kích nổ thêm 1 lần | `CombatSystem._resonate` |
| 🛡 Hộ Thuẫn Đại Hiền Giả | khiên 15% / 30% máu tối đa, mỗi 6 s / 4 s, tồn tại 3 s | `CombatSystem.update` (HUD vẽ vòng khiên quanh nửa HP) |
| 👄 Bạo Thực Hấp Thụ | hồi 4% / 8% HP và MP khi hạ gục hoặc Thôn Phệ | `CombatSystem.onKill` |
| 🧵 Tơ Thép Xuyên Phá | đạn tầm xa tách 2 / 4 tia phụ tự tìm mục tiêu | `CombatSystem.spawnProjectile` |
| 🐉 Uy Áp Chân Long | +20% / 40% sát thương kỹ năng lên địch bị choáng hoặc thiêu đốt (số sát thương màu cam) | `CombatSystem.damageMonster` |

Túi đồ có tab **Bộ Khế Ước** để xem tổng quan. Bộ đang kích hoạt hiện thành icon buff trên HUD.

### Xưởng Rèn: Kaijin & Kurobe (mở từ Chương 2)

- **Rèn Bộ Boss**: dùng Mảnh Hồn Boss (chỉ có được khi Thôn Phệ Boss) cộng Vàng. Món rèn ra là Truyền Thuyết / Thần Thoại, mang 1 Khế Ước **cố định** và 1 dòng phụ ngẫu nhiên. Có 5 công thức trong `forge.json → recipes`.
- **Cường hoá +1..+10**: mỗi cấp +10% chỉ số. Tốn Vàng và Ma Tố. Tỉ lệ thành công 100% tới +5, sau đó giảm dần từ 80% xuống 40%. Thất bại không bị tụt cấp.
- **Tẩy Luyện**: tốn 1 Đá Ma Tố để đổi ngẫu nhiên các dòng Khế Ước phụ; dòng cố định được giữ. Có thể đổi 100 Ma Tố lấy 1 Đá Ma Tố.

### Đặt Tên (`js/systems/Naming.js`, tab **Đặt Tên** ở Khu Đồng Hành)

- Đặt Tên tốn Ma Tố theo `contracts.json`. Kèm theo đó có **nghi thức tiến hoá**: Ma Tố hội tụ, chớp sáng trắng, tia sáng xoay quanh model mới, và **Anime Standing Portrait có nhịp thở** hiện ra.
- Sau khi đặt tên:
  - đổi model (Sói Nha Lang `direwolf` → `ranga`; Rigurd goblin già → hobgoblin; Gobta)
  - đồng hành ATK ×1.6, đánh nhanh hơn, nội tại ×1.5, Hợp Kích ×1.5
  - nhận kỹ năng theo khế ước (Ranga → Hắc Lôi, Benimaru → Hắc Viêm)
  - Đại Quỷ (Benimaru, Shuna, Shion, Souei, Hakurou) gia nhập đội khi được đặt tên
- Xong ải 1-3 thì Ranga **quy phục nhưng chưa có tên**. Có thêm nhiệm vụ "Cái Tên Cho Nha Lang".

### Điểm móc nối cho Bước 6

- Dùng `sagePoints` để tiến hoá kỹ năng.
- Shop mua bán dùng `price` trong dữ liệu.
- Tiến hoá Làng Tempest bằng tài nguyên.
- Khế Ước cấp cao hơn, ví dụ bộ 4 món: thêm khoá `"4"` vào `tiers` và cập nhật `Gear.activeSets`.

## Điểm móc nối cho Bước 2 (đã làm — xem trên)

Tìm chuỗi `[HOOK BƯỚC 2]` trong code. Các điểm chính:

| Vị trí | Việc cần làm |
|---|---|
| `WorldScene._onPlayerAttackFrame()` | Thay hiệu ứng nháy bằng `CombatSystem` (sát thương, knockback, chết → EXP/Ma Tố/vàng/rơi đồ). Đã có sẵn sự kiện `combat:hit`. |
| `Actor.updateAI()` | AI theo `monster.ai`: `wander_chase`, `ranged`, `boss_pattern` |
| `Animator.onAttackFrame` | Khung gây sát thương của quái và người chơi |
| `GameState.getStats()` | Cộng buff và kỹ năng nội tại. `absorbSkill()` đã phát sự kiện `skill:absorbed` cho Thôn Phệ. |
| `monsters.json → absorb` | Tỉ lệ cướp kỹ năng khi Thôn Phệ |
| `WorldScene._buildWorld()` / `TileMap.generate()` | `DungeonGenerator` phòng + hành lang kiểu Soul Knight, khoá cửa khi combat |
| `WorldScene._talk()` | Shop, Bảng Khế Ước (`contracts.json`), Nâng cấp Làng |
| `HUD.render()` | Hotbar kỹ năng (phím K/L đã map sẵn `skill1`/`skill2`), máu boss |
| `SaveManager.migrate()` | Thêm case khi đổi cấu trúc save |
| `index.html` | Thêm `js/systems/*.js` trước `main.js` |

Từ Console có thể truy cập `window.Tensura`. Ví dụ: `Tensura.GameState.data`, `Tensura.AssetRegistry.list()`.
