// Hình trang trí cho màn chờ của theme Noel, Tết và các ngày lễ; kiểu dáng nằm trong index.html. Dựng bằng script để
// theme khác không tải ảnh thừa. File riêng vì CSP chặn script nội tuyến.
(function () {
  var splash = document.getElementById('splash');
  var center = splash.querySelector('.center');
  var mark = center.querySelector('.mark');
  var images = [];

  function add(parent, tag, className, before) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    parent.insertBefore(node, before || null);
    return node;
  }
  function addImage(parent, path, className) {
    var img = add(parent, 'img', className);
    img.alt = '';
    img.src = window.themeArtPath('assets/assets/themes/' + path) + '.webp';
    images.push(img);
    return img;
  }
  function addSvg(className, markup) {
    var holder = add(splash, 'div', 'art');
    holder.style.inset = '0';
    holder.innerHTML = '<svg class="' + className + '" ' + markup + '</svg>';
  }
  // Mỗi dòng: ảnh, vị trí ngang (%), bề rộng (px), số giây rơi, giây bắt đầu trong lượt rơi.
  function addFalling(items) {
    var layer = add(splash, 'div', 'art', center);
    layer.style.inset = '0';
    items.forEach(function (item) {
      var style = addImage(layer, item[0], 'fall').style;
      style.left = item[1] + '%';
      style.width = item[2] + 'px';
      style.animationDuration = item[3] + 's';
      style.animationDelay = -item[4] + 's';
    });
  }

  function tet() {
    addFalling([
      ['tet/peach_petal', 6, 16, 15, 6],
      ['tet/peach_petal', 14, 20, 12, 2],
      ['tet/apricot_petal', 25, 22, 15, 9],
      ['tet/apricot_petal', 74, 18, 12, 11],
      ['tet/peach_petal', 84, 22, 20, 4],
    ]);
    addImage(add(center, 'div', 'art drum', mark), 'tet/bronze_drum');
    addImage(splash, 'tet/peach_branch', 'art peach');
    addImage(splash, 'tet/apricot_branch', 'art apricot');
    addImage(splash, 'tet/swallows', 'art swallows');
  }

  // Theme ngày lễ, như HolidaySplash: theme nào cũng có đủ các ảnh này.
  function holiday(name) {
    addFalling([
      [name + '/petal_a', 6, 22, 15, 6],
      [name + '/petal_a', 14, 27, 12, 2],
      [name + '/petal_b', 25, 30, 15, 9],
      [name + '/petal_b', 74, 24, 12, 11],
      [name + '/petal_a', 84, 30, 20, 4],
    ]);
    addImage(splash, name + '/spray', 'art spray');
    addImage(splash, name + '/standing', 'art standing');
    addImage(add(center, 'div', 'art wreath', mark), name + '/wreath');
  }

  // Vòng hoa và lời chào giữa màn, như HolidaySplash của theme đã có tranh trên nền.
  function wreathOnly(name) {
    // Theme của hai ngày lễ có hai bộ tranh, mỗi bộ một thư mục.
    var edition = chosen.edition;
    addImage(add(center, 'div', 'art wreath', mark), (edition ? name + '/' + edition : name) + '/wreath');
    var words = add(splash, 'div', 'art words');
    [
      ['title', 'E-Portal'],
      ['greeting', { world: 'Chào mừng Ngày Quốc tế Phụ nữ 8-3',
        vietnam: 'Chào mừng Ngày Phụ nữ Việt Nam 20-10',
        hung: 'Nhớ ơn các Vua Hùng',
        unity: 'Mừng non sông thống nhất!',
        labour: 'Mừng ngày của người lao động!',
        national: 'Chào mừng Quốc khánh 2-9',
        moon: 'Chào mừng Tết Trung thu 15-8' }[edition || name]],
      ['wait', 'Đang mở trang của bạn…'],
    ].forEach(function (line) {
      add(words, 'p', line[0]).textContent = line[1];
    });
    if (name === 'reunification') add(splash, 'div', 'art rail');
    if (edition === 'unity') addImage(splash, name + '/unity/train', 'art train');
  }

  function noel() {
    addSvg('snowbank', 'viewBox="0 0 1280 120" preserveAspectRatio="none">' +
      '<path d="M0 60 Q320 0 660 46 T1280 40 V120 H0Z"/><path d="M0 92 Q400 40 800 84 T1280 78 V120 H0Z"/>');
    garland();
    [['left', 190, 150, 'snowflake', 74], ['left', 270, 86, 'gold', 56],
      ['right', 280, 96, 'dots', 60], ['right', 200, 176, 'snowflake', 70]].forEach(function (b) {
      var bauble = add(splash, 'div', 'art bauble');
      bauble.style[b[0]] = b[1] + 'px';
      bauble.style.animationDelay = -b[1] % 4 + 's';
      add(bauble, 'span').style.height = b[2] + 'px';
      var style = addImage(bauble, 'noel/ornament_ball_' + b[3]).style;
      style.width = b[4] + 'px';
      style.left = -b[4] / 2 + 'px';
      style.top = b[2] + 'px';
    });
    wreath();
    addFalling([
      ['noel/snowflake', 8, 18, 12, 2],
      ['noel/snowflake', 20, 26, 15, 9],
      ['noel/snowflake', 33, 14, 12, 5],
      ['noel/snowflake', 62, 16, 15, 1],
      ['noel/snowflake', 74, 28, 20, 7],
      ['noel/snowflake', 86, 16, 12, 10],
      ['noel/snowflake', 94, 20, 15, 3],
    ]);
  }

  function garland() {
    var swag = 150;
    var count = Math.ceil(window.innerWidth / swag);
    var cord = 'M0 6';
    var bulbs = '';
    for (var i = 0; i < count; i++) {
      cord += ' Q' + (i + 0.5) * swag + ' 46 ' + (i + 1) * swag + ' 6';
      [0.14, 0.38, 0.62, 0.86].forEach(function (t, k) {
        bulbs += '<circle r="3.4" cx="' + (i + t) * swag + '" cy="' + (10 + 80 * t * (1 - t)) +
          '" style="animation-delay:-' + ((i * 4 + k) % 6) / 2 + 's"/>';
      });
    }
    addSvg('garland', 'width="' + count * swag + '" height="60"><path d="' + cord + '"/>' + bulbs);
  }

  // Hai lớp cành so le quanh vòng, như _HangingWreath trong noel_splash.dart.
  function wreath() {
    var hanging = add(center, 'div', 'art', mark);
    add(hanging, 'div', 'ribbon');
    var leaves = add(hanging, 'div', 'leaves');
    var perLayer = 13;
    [{ spread: 1.07, shift: 14, tilt: -16 }, { spread: 0.95, shift: 0, tilt: -8 }].forEach(function (layer) {
      for (var i = 0; i < perLayer; i++) {
        var degrees = (360 * i) / perLayer + layer.shift;
        var angle = (degrees * Math.PI) / 180;
        var style = addImage(leaves, 'noel/holly_delany').style;
        style.left = 'calc(var(--ring) * ' + (Math.sin(angle) * layer.spread).toFixed(4) + ')';
        style.top = 'calc(var(--ring) * ' + (-Math.cos(angle) * layer.spread).toFixed(4) + ')';
        style.transform = 'translate(-50%, -50%) rotate(' + (degrees + 90 + layer.tilt) + 'deg)' +
          (i % 2 ? ' scaleX(-1)' : '');
      }
    });
    addImage(hanging, 'noel/bow_red', 'bow');
  }

  var chosen = document.documentElement.dataset;
  var scene = { holiday: holiday, wreath: wreathOnly }[chosen.scene] ||
    { tet: tet, noel: noel }[chosen.theme];
  if (!scene) return;
  scene(chosen.theme);

  function show() {
    splash.classList.add('ready');
  }
  // Ảnh lỗi thì vẫn hiện phần còn lại.
  var loading = images.map(function (img) {
    return img.decode();
  });
  Promise.all(loading).then(show, show);
})();
