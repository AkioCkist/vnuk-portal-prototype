# Nguồn ảnh theme Ngày Nhà giáo Việt Nam

Ảnh do AI tạo (gpt-image-2.5-flare qua Figma), đã tách nền và thu nhỏ. Của dự án:

- `stage_wide.webp`, `stage_narrow.webp`: sân khấu lễ tri ân, sinh viên tặng hoa giảng viên
- `stage_band.webp`: phông nhung của sân khấu
- `stage_corner.webp`: hoa ở góc trang
- `scene_hosts.webp`: hai người dẫn chương trình ở bục phát biểu
- `scene_award.webp`: trao bằng khen
- `scene_music.webp`: đàn hát, kệ hoa chúc mừng
- `scene_flowers.webp`: thi cắm hoa
- `scene_card.webp`: viết thiệp, tặng hoa thầy
- `chalk_flowers.webp`: hoa vẽ phấn
- `mini_*.webp`: thư, khăn lau và phấn, sách, bó hoa nhỏ
- `standing.webp`: khoá luận bìa cứng, laptop, bút máy
- `corner.webp`: bằng khen, huy chương, thiệp tri ân
- `companion.webp`: bình hoa cúc
- `strip.webp`: sinh viên tặng hoa, bằng khen, đàn guitar, sách, lẵng hoa

Hoa, dây cờ (`garland`), máy bay giấy (`flyer`), hình phấn (`chalk`) và mặt bảng do dự án tự vẽ bằng mã. Vẽ lại:

```
python clients/app/tool/holiday_art/teachers.py [tên ảnh]
```

## Thiệp gấp giấy (`card/`)

Tranh cắt giấy do AI tạo (gpt-image qua Figma), đã thu nhỏ; là hình minh hoạ. `cover` là bìa, `back` là tờ sau, `layer_1` tới `layer_3` là các lớp dựng lên từ trong ra ngoài, `shadow_*` là bóng tạo bằng mã từ hình lớp đó.
