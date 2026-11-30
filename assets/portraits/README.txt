ANIME STANDING PORTRAIT (hộp thoại & bảng nhân vật)
====================================================
Đặt file Animated WebP / GIF nền trong suốt vào thư mục này, đúng tên như
trường "portrait" trong data/characters.json, ví dụ:
    rimuru.webp, veldora.webp, shizue.webp, ranga.webp, benimaru.webp ...

- Chỉ hiện cho nhân vật đã ĐẶT TÊN ("named": true, và nếu có "nameFlag"
  thì storyFlags[nameFlag] phải = true).
- Khuyến nghị: cao ~600–900 px, chân nhân vật chạm mép dưới ảnh.
- Game tự thêm nhịp thở (CSS). Nếu ảnh đã có sẵn nhịp thở, đặt
  "portraitBreath": false cho nhân vật đó trong characters.json.
- Thiếu file → tự hiện portrait Greybox, game vẫn chạy.
- Không cần chạy lại build script khi chỉ thêm ảnh portrait.
