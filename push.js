// Cầu nối giữa app Flutter (lib/features/portal/push_bridge_web.dart) và Web Push của trình duyệt.
'use strict';

(() => {
  const SCOPE = 'push/';
  const nav = window.navigator;
  const supported = 'serviceWorker' in nav && 'PushManager' in window && 'Notification' in window;
  const apple = /iP(hone|ad|od)/.test(nav.userAgent)
    || (nav.platform === 'MacIntel' && nav.maxTouchPoints > 1); // iPad tự xưng là máy Mac

  const registration = () => nav.serviceWorker.getRegistration(SCOPE);
  const subscription = async () => {
    const reg = supported ? await registration() : null;
    return reg ? reg.pushManager.getSubscription() : null;
  };
  const base64url = (buffer) => btoa(String.fromCharCode(...new Uint8Array(buffer)))
    .replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

  const active = (reg) => reg.active ? reg : new Promise((resolve, reject) => {
    const worker = reg.installing || reg.waiting;
    if (!worker) return reject(new Error('no worker'));
    worker.addEventListener('statechange', () => {
      if (worker.state === 'activated') resolve(reg);
      if (worker.state === 'redundant') reject(new Error('worker failed'));
    });
  });

  window.viaPush = {
    // 'install': iPhone/iPad chỉ cho nhận push khi VIA đã thêm vào màn hình chính.
    state() {
      if (!supported) return apple && !nav.standalone ? 'install' : 'unsupported';
      return Notification.permission; // 'default' | 'granted' | 'denied'
    },

    // Đăng ký đang có, dạng JSON; '' khi chưa có.
    async current() {
      const sub = await subscription();
      return sub ? JSON.stringify(sub.toJSON()) : '';
    },

    // Gọi ngay trong lần bấm của người dùng, nếu không Safari và Firefox không hỏi quyền.
    async subscribe(publicKey) {
      if (await Notification.requestPermission() !== 'granted') return '';
      const reg = await active(await nav.serviceWorker.register('push_sw.js', { scope: SCOPE }));
      const old = await reg.pushManager.getSubscription();
      if (old) {
        const key = old.options && old.options.applicationServerKey;
        if (key && base64url(key) === publicKey) return JSON.stringify(old.toJSON());
        await old.unsubscribe(); // máy chủ đã đổi khoá
      }
      const sub = await reg.pushManager.subscribe({
        userVisibleOnly: true, applicationServerKey: publicKey,
      });
      return JSON.stringify(sub.toJSON());
    },

    // Trả địa chỉ vừa huỷ để báo máy chủ; '' khi không có gì để huỷ.
    async unsubscribe() {
      const sub = await subscription();
      if (!sub) return '';
      const { endpoint } = sub;
      await sub.unsubscribe();
      const reg = await registration();
      if (reg) (await reg.getNotifications()).forEach((n) => n.close());
      return endpoint;
    },
  };

  if (supported) {
    nav.serviceWorker.addEventListener('message', (event) => {
      const m = event.data || {};
      if (m.type === 'via-open' && /^\/[a-z]/.test(m.link || '')) window.location.hash = m.link;
    });
    nav.serviceWorker.startMessages();
  }
})();
