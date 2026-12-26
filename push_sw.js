// Service worker chỉ để nhận Web Push khi VIA đã đóng. Không chặn request, không cache gì.
//
// Đăng ký ở phạm vi "push/" chứ không phải gốc trang: flutter_bootstrap.js gỡ mọi service worker
// ở gốc trang mỗi lần tải.
'use strict';

const HOME = new URL('./', self.location.href).href;

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()));

self.addEventListener('push', (event) => {
  let m = {};
  try {
    m = event.data.json();
  } catch (_) {
    // Vẫn phải hiện gì đó: trình duyệt thu hồi quyền nếu nhận push mà im lặng.
  }
  event.waitUntil(self.registration.showNotification(m.title || 'VIA', {
    body: m.body || '',
    lang: m.lang || 'vi',
    tag: m.tag || 'via', // gửi lại cùng tag thì thay tin cũ
    icon: HOME + 'icons/Icon-192.png',
    data: { link: m.link || '/thong-bao' },
  }));
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const link = (event.notification.data && event.notification.data.link) || '/thong-bao';
  event.waitUntil((async () => {
    const open = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    const mine = open.find((c) => c.url.startsWith(HOME));
    if (mine) {
      mine.postMessage({ type: 'via-open', link });
      return mine.focus();
    }
    return self.clients.openWindow(HOME + '#' + link);
  })());
});
