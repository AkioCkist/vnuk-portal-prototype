// Ẩn màn chờ HTML khi app báo đã có nội dung (lib/core/boot_splash_web.dart), không phải ở khung
// hình đầu của Flutter: lúc đó app còn đang khôi phục phiên và sẽ hiện thêm một màn chờ nữa.
window.addEventListener('via-ready', function () {
  var s = document.getElementById('splash');
  s.style.opacity = '0';
  setTimeout(function () { s.remove(); }, 260);
}, { once: true });
