// 家のこと: 通知を受け取って表示するための仕組み（サービスワーカー）
// サーバーは Firebase Cloud Messaging の「データだけ」の通知を送り、ここで表示する。
const APP_URL = new URL('./', self.location).href;

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));

function payloadOf(e) {
  let p = {};
  try { p = e.data ? e.data.json() : {}; } catch (err) { p = {}; }
  const d = (p && p.data) || {};
  return {
    title: String(d.title || '家のこと').slice(0, 80),
    body: String(d.body || '新しいメッセージがあります').slice(0, 200),
    tag: String(d.tag || 'talk').slice(0, 40)
  };
}

const IS_IOS = /iPhone|iPad|iPod/.test(self.navigator.userAgent) ||
  (/Macintosh/.test(self.navigator.userAgent) && self.navigator.maxTouchPoints > 1);

self.addEventListener('push', e => {
  const n = payloadOf(e);
  e.waitUntil((async () => {
    // アプリを開いて見ているときは出さない（iPhoneは毎回出さないと通知を止められるので必ず出す）
    // テスト通知はアプリを開いていても必ず出す
    if (!IS_IOS && n.tag !== 'test') {
      const list = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
      if (list.some(c => c.visibilityState === 'visible' && c.url.indexOf(APP_URL) === 0)) return;
    }
    await self.registration.showNotification(n.title, {
      body: n.body,
      tag: n.tag,
      renotify: true,
      icon: 'icon-192.png',
      badge: 'badge-96.png',
      data: { url: APP_URL + '?tab=talk' }
    });
  })());
});

self.addEventListener('notificationclick', e => {
  e.notification.close();
  const url = (e.notification.data && e.notification.data.url) || APP_URL;
  e.waitUntil((async () => {
    const list = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    const open = list.find(c => c.url.indexOf(APP_URL) === 0);
    if (open) {
      try { open.postMessage({ type: 'open-tab', tab: 'talk' }); } catch (err) {}
      return open.focus();
    }
    return self.clients.openWindow(url);
  })());
});
