// Chọn màu cho màn chờ HTML trước khi Flutter tải xong, theo cài đặt mà SessionStore
// (lib/core/session_store.dart) giữ cho phiên đang đăng nhập. Chưa đăng nhập: theme đã chọn ở màn
// đăng nhập, chưa chọn thì giao diện của tài khoản gần nhất, máy chưa ai đăng nhập thì theme mặc
// định, đến dịp lễ thì theme của dịp đó (như UserSettings.signedOut).
(function () {
  // Mùa Tết (23 tháng Chạp tới mùng 8) từ năm 2027 tới 2700, mỗi năm hai chữ số hệ 36:
  // số ngày từ 1/1 tới 23 Chạp nhân đôi, cộng 1 nếu tháng Chạp đủ 30 ngày. Chép từ
  // lib/shared/lunar_new_year.dart, test/web_splash_test.dart kiểm tra hai bên khớp nhau.
  var firstTetYear = 2027;
  var tetSeasons =
    '1m10201e0u1w192b1p13231h0w1y1c0r1t17271l0z211e0u1w1b2a1p13241h0w1y1d0q1s15271k0z211g0t1v192b1n11' +
    '241j0w1y1d0r1r15271m0z211g0v1u18291o11241j0y1x1b0p1r16281o13231h0v1x192b1q15261l0z211d0r1t18281n' +
    '12241f0u1w1b2b1q15271j0x1z1d0r1t182a1n11231h0t1v1b0q1q15261k0w1y1d0t1t18291n0z211g0v1v1b2d1r1325' +
    '1j0y1y1d0t1v17291n11211g0v1x1a0p1p14241j0y201d0r1t17271l11231i0x1z1d2d1r15271l10221h0t1u182a1n13' +
    '251j0w1x1b2d1q15271n0z211f0t1t182a1p12241j0x1w1b2d1s15271m101z1e0t1v182a1p13231h0v1x1a0q1s17271l' +
    '0z211d0s1v1a2a1p13241g0v1x1c0q1r16271j0y201f0s1v192b1n11231i0v1x1c0r1t17281n10221h0w1w1a2b1q1224' +
    '1k0z1z1d2f1t15271m12221h0v1x192b1p14241k0z211d0r1s17271m11231g0u1v1a2a1p14261j0x1z1d0q1s17291m11' +
    '231h0t1v1a2c1p14261k0w1y1c0s1s17291n0z211f0u1u1a2c1r13251j0x1x1c0s1u17281n11201f0u1w192b1q13231i' +
    '0x1z1c0r1t17271l0z221f0u1w1b2b1p13251i0x1z1e0r1s16271k0z221h0u1v192b1n12241k0x1z1d0r1r15271m0z22' +
    '1h0v1v192a1p12241j0y1y1b0q1s15271m11211f0t1v172a1p14241j0x1z1b0p1r17271m11221e0s1u192c1r16271j0x' +
    '1z1e0r1t192b1n11231h0u1w1b2d1r15271l0x1z1e0t1t182a1n10221h0w1w1b2d1r13251j0y1z1e0t1v17291n11211h' +
    '0w1y1b2c1q14241j0y211d0s1t17271m11231h0v1x1b2b1p14261j0y201f0r1s17291m11231i0u1v1a2c1p14261l0z21' +
    '1f0t1t182b1q13251j0x1x1b2d1t16281n11201e0t1v182b1p14231h0w1y1b0q1t17271l0z211e0t1v1a2a1p13241h0w' +
    '1y1d0q1s16271k0y201g0t1v192b1n11231i0w1y1d0r1r15271l0y201g0v1v192a1o11231i0x1x1c0q1r14261l10201f' +
    '0t1v';
  // Theme ngày lễ, chép từ Holiday (lib/shared/holidays/holiday.dart) theo thứ tự trong năm: ngày bắt đầu
  // mặc và ngày lễ, dạng tháng * 100 + ngày.
  var holidays = [
    ['women', 301, 308],
    ['reunification', 423, 430],
    ['reunification', 430, 501],
    ['national', 819, 902],
    ['women', 1010, 1020],
    ['teachers', 1110, 1120],
  ];
  // Ngày lễ âm lịch: số ngày mặc trước, ngày sớm nhất có thể, rồi mỗi năm từ 2027 tới 2200 một chữ số hệ
  // 36 là số ngày tính từ ngày sớm nhất đó. test/web_splash_test.dart kiểm tra bảng khớp với app.
  var lunarHolidays = [
    ['hung', 9, 330,
      'h5od2kati7pe4lbuk8rg5nc2lati7pe3mb1k9rg5oc2lash6pe3mc0j8rf4nd2lath6pe3mcuj9rh5pe3lati7q' +
      'g5nc1k8rh6oe3mati8qf5nbuk9rh6pd2lasi8rf4nc0j9sh6od2lati7qf3mc1j9sh5od3latj7qf4mc1k9rg6o'],
    ['moon', 14, 907,
      '8qf5oc1j9rh6pd2lasi8rf4nc0j9sh6pe2lati7qg4mc1j9sh5od3katj7qf4mb1k9sh6nd2lbuj8qf5oc2lash' +
      '6pe3mcuj8rf5od2lash6pf3mbui7qg5od2k9sh6pf4mbtj7qg6nc1k9sh7pe3matj8qg5oc1kash7pd3lbtj8rg'],
  ];
  function lunarSeason(row, year) {
    var shift = parseInt(row[3].charAt(year - firstTetYear), 36);
    function dateCode(daysBefore) {
      var day = new Date(year, Math.floor(row[2] / 100) - 1, (row[2] % 100) + shift - daysBefore);
      return (day.getMonth() + 1) * 100 + day.getDate();
    }
    return [row[0], dateCode(row[1]), dateCode(0)];
  }
  function isHoliday(theme) {
    return holidays.concat(lunarHolidays).some(function (h) { return h[0] === theme; });
  }
  // Theme dịp lễ đi kèm hình nền cùng tên.
  function isFestive(theme) {
    return theme === 'noel' || theme === 'tet' || isHoliday(theme);
  }
  function isTetSeason(now) {
    var year = now.getFullYear();
    var at = (year - firstTetYear) * 2;
    var code = parseInt(tetSeasons.slice(at, at + 2), 36);
    if (at < 0 || isNaN(code)) return false;
    var day = Math.round((Date.UTC(year, now.getMonth(), now.getDate()) - Date.UTC(year, 0, 1)) / 864e5);
    var start = code >> 1;
    return start <= day && day <= start + 14 + (code & 1);
  }
  function seasonTheme() {
    var now = new Date();
    if (isTetSeason(now)) return 'tet';
    var monthDay = (now.getMonth() + 1) * 100 + now.getDate();
    // Tháng 12 và 1/1, như isNoelSeason trong lib/shared/noel_season.dart.
    if (monthDay >= 1201 || monthDay === 101) return 'noel';
    var seasons = lunarHolidays.map(function (h) { return lunarSeason(h, now.getFullYear()); });
    // Hai dịp chồng nhau thì ngày lễ tới trước được chọn.
    var current = holidays.concat(seasons)
      .filter(function (h) { return h[1] <= monthDay && monthDay <= h[2]; })
      .sort(function (a, b) { return a[2] - b[2]; })[0];
    return current ? current[0] : 'modern';
  }
  // Cookie do AccountLooks (lib/features/settings/account_looks.dart) ghi, tài khoản gần nhất đứng đầu.
  function lastAccountLook() {
    var cookie = /(?:^|; )account_looks=([^;]*)/.exec(document.cookie);
    var look = cookie ? cookie[1].split('~')[0].split('.') : [];
    if (look.length !== 4) return null;
    return { visual_theme: look[1], theme_background: look[2], theme_mode: look[3] };
  }
  function signedOutSettings() {
    var last = null;
    try {
      last = lastAccountLook();
    } catch (_) {}
    var chosen = null;
    try {
      chosen = JSON.parse(localStorage.getItem('flutter.login.visual_theme'));
    } catch (_) {}
    if (!chosen && last) return last;
    if (!chosen) chosen = 'season';
    // Theme thường giữ nền của chính nó, chỉ "theo mùa" mới lấy nền của dịp lễ.
    return {
      visual_theme: chosen,
      theme_background: chosen === 'season' ? chosen : null,
      theme_mode: last && last.theme_mode,
    };
  }
  function savedSettings() {
    try {
      // shared_preferences mã hoá JSON một lần nữa bên ngoài chuỗi JSON của SessionStore.
      return JSON.parse(JSON.parse(localStorage.getItem('flutter.session.settings'))) || signedOutSettings();
    } catch (_) {
      return signedOutSettings();
    }
  }

  var root = document.documentElement;
  var settings = savedSettings();
  var mode = settings.theme_mode;
  var systemDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
  if (mode === 'dark' || (mode !== 'light' && systemDark)) root.classList.add('dark');
  var theme = settings.visual_theme === 'season' ? seasonTheme() : settings.visual_theme;
  if (theme) root.dataset.theme = theme;
  // Theme ngày lễ dùng chung một bố cục màn chờ; theme Phụ nữ, Quốc khánh chỉ có
  // vòng hoa và lời chào.
  if (isHoliday(theme)) root.dataset.scene = theme === 'women' || theme === 'national' ? 'wreath' : 'holiday';
  // Màn chờ của theme lễ luôn dùng nền của chính theme đó.
  var background = settings.theme_background === 'season' ? seasonTheme() : settings.theme_background;
  if (isFestive(theme)) background = theme;
  if (background) root.dataset.background = background;
  // Theme Phụ nữ có hai bộ tranh, như HolidayLook.at: từ sau 8/3 tới 20/10 là bộ Việt Nam.
  if (background === 'women') {
    var today = new Date();
    var monthDay = (today.getMonth() + 1) * 100 + today.getDate();
    root.dataset.edition = monthDay > 308 && monthDay <= 1020 ? 'vietnam' : 'world';
  }
})();
