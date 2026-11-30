Thư mục âm thanh — Tempest ARPG (Bước 9)
=========================================
bgm/     title / village / dungeon / boss  (.mp3 | .ogg | .wav) — có file thì thay nhạc tổng hợp Web Audio
sfx/     <id>.(mp3|ogg|wav) — thay hiệu ứng tổng hợp cùng tên. Danh sách id:
         walk_grass walk_stone walk_slime attack_slash attack_heavy hit_enemy hit_crit player_hurt crate_break
         slime_dash predator_suck skill_water skill_fire skill_lightning skill_poison ultimate_cast
         ui_click ui_equip chest_open level_up naming_evolve great_sage_ping
voices/  <nhân vật>/<atk_1|atk_2|skill_1|ult|hurt>.(mp3|ogg|wav) — tạo bằng: python3 tools/generate_voices.py
         Rimuru có thêm ult_megiddo · great_sage: notice_skill, notice_evolve

Sau khi thêm/đổi tên/đổi đuôi file:  node tools/build_bundles.js
(Chép đè file cùng tên cùng đuôi thì không cần build lại. Cùng tên khác đuôi → bản build chọn file sửa gần nhất.)
