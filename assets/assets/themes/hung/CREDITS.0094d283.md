# Nguồn ảnh theme Giỗ Tổ Hùng Vương

Tranh theo lối sơn mài Việt Nam, do AI tạo (gpt-image qua Figma), đã đưa nền sơn về một màu, tách nền và thu nhỏ. Là hình minh hoạ, không phải ảnh tư liệu.

- Năm bộ tranh bình phong, mỗi năm một bộ: `legends/`, `kings/`, `life/`, `bronze/`, `festival/`. Trong mỗi bộ, `day_1` tới `day_10` là tranh của mười tấm; `slice_*` là lát hẹp, `chip_*` là ô nhỏ cắt từ tranh đó. Tên tranh của bốn bộ sau nằm trong `lib/shared/holidays/looks/hung/hung_screens.dart`; `legends/` gồm:
  - 1 Con Rồng cháu Tiên, 2 Lạc Long Quân diệt Ngư Tinh, 3 Vua Hùng cấy lúa, 4 Trầu cau, 5 Thánh Gióng
  - 6 Bánh chưng, bánh giầy, 7 Quả dưa hấu, 8 Chử Đồng Tử, Tiên Dung, 9 Sơn Tinh, Thủy Tinh, 10 lễ ở cổng Đền Hùng
- `scene_*`: cảnh ở đầu trang; `scene_festival`: đoàn rước kiệu, dùng đúng ngày lễ
- `login`: núi Nghĩa Lĩnh ở nửa trái màn đăng nhập; `ground*`: nền trang; `menu*`: chân thanh menu
- `corner`: lá cọ ở góc trang; `emblem`, `emblem_stamp`: huy hiệu và con tem; `wreath`: vòng ở màn chờ
- `companion`, `treat_1` tới `treat_6`: món ở thẻ lịch hôm nay
- `hand`, `dove`: tay nâng hoa sen, chim ở góc hộp thoại; `ribbon`: dải sau mục đang mở

Dự án tự vẽ bằng mã: `letter_h`, `letter_v`, `frieze_banner` (đường diềm). `rays` cắt từ nền sơn của `scene_study`. `drum`, `drum_dark` là mặt trống đồng của theme Quốc khánh nhuộm màu đồng.

## Nguồn chữ

Mọi câu ca dao, lời trích phải giữ đúng nguyên văn và đủ câu.

- Truyện thời Hùng Vương: chép trong *Lĩnh Nam chích quái*. Truyện vua Hùng dạy dân cấy lúa: lễ hội ở Việt Trì, [VietnamPlus](https://www.vietnamplus.vn/phu-tho-nhieu-hoat-dong-soi-noi-tai-le-hoi-vua-hung-day-dan-cay-lua-post929229.vnp).
- "Dù ai đi ngược về xuôi, Nhớ ngày Giỗ Tổ mùng mười tháng ba": ca dao, [VOH](https://voh.com.vn/song-dep/du-ai-di-nguoc-ve-xuoi-nho-ngay-gio-to-mung-muoi-thang-ba-523560.html).
- "Các Vua Hùng đã có công dựng nước, Bác cháu ta phải cùng nhau giữ lấy nước": lời Chủ tịch Hồ Chí Minh ở Đền Hùng, 19/9/1954, [Nhân Dân](https://nhandan.vn/special/cac-vua-Hung-da-co-cong-dung-nuoc-Bac-chau-ta-phai-cung-nhau-giu-nuoc/index.html).
- `kings/`: Hồ Tinh, chim trĩ trắng, năm mươi con theo mẹ lên núi trong *Lĩnh Nam chích quái* ([Rising Asia](https://www.rajraf.org/article/book-two-historical-legends/1261), [phần yêu quái](https://www.rajraf.org/article/book-threesuppressing-monsters-and-spirits/1262)); [Âu Cơ dạy dân trồng dâu, nuôi tằm](https://nhandan.vn/post-390776.html); [vua Hùng chọn đất](https://www.vietnam.vn/vung-dat-ngan-nam-van-hien); [đàn voi chầu](https://tapchicongthuong.vn/mua-rua-den-va-cau-chuyen-99-con-voi-quay-dau-ve-nui-nghia-linh-119817.htm); [sự tích hát Xoan](https://tienphong.vn/Van-Hoa/559209/Doc-dao-Hat-Xoan-tpp.html); [Thiều Hoa công chúa](https://vietnamtourism.vn/en/index.php/news/items/15352).
- `life/`: [đời sống người Việt cổ](https://luatminhkhue.vn/trinh-bay-doi-song-vat-chat-cua-nguoi-viet-co.aspx), [hiện vật di chỉ Vườn Chuối](https://nhandan.vn/ocop/tim-hieu-doi-song-cu-dan-thoi-vua-hung-qua-nhung-di-vat-o-di-chi-vuon-chuoi-post642800.html).
- `bronze/`: [trống đồng Ngọc Lũ](https://www.vietnamplus.vn/trong-dong-ngoc-lu-bau-vat-ngan-nam-va-bieu-tuong-van-minh-viet-post1147835.amp), [chim Lạc](https://daidoanket.vn/bieu-tuong-chim-lac-tren-trong-dong-dong-son-10260921.html). Lưỡi cày đồng tìm thấy trong trống Cổ Loa, [Wikipedia](https://en.wikipedia.org/wiki/Citadel_of_C%E1%BB%95_Loa); cảnh dùng trâu kéo cày là hình minh hoạ, chưa có nguồn trực tiếp.
- `festival/`: [lễ hội Đền Hùng](https://vietjack.com/van-mau-3/ke-ve-le-hoi-den-hung.jsp), [VnExpress](https://vnexpress.net/cam-nang-du-lich-den-hung-4595429.html), [hội cấy lúa Minh Nông](https://www.vietnamplus.vn/phu-tho-nhieu-hoat-dong-soi-noi-tai-le-hoi-vua-hung-day-dan-cay-lua-post929229.vnp).

Các nguồn không thống nhất về số voi, số bậc đá lên đền và truyện nào thuộc đời vua Hùng nào nên giao diện không ghi hai chi tiết này.
