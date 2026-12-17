/* Finanças Vanny & Tami — service worker
   Cache só do "casco" do app (página, manifest e ícones).
   Dados do Firebase e qualquer API NUNCA passam por cache:
   requisição de outra origem nem é interceptada. */
const CACHE = 'financas-vt-v1';
const CASCO = [
  './',
  './index.html',
  './manifest.webmanifest',
  './icon-192.png',
  './icon-512.png',
  './icon-maskable-512.png',
  './apple-touch-icon.png'
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE)
      .then(cache => cache.addAll(CASCO))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(chaves => Promise.all(
        chaves.filter(chave => chave !== CACHE).map(chave => caches.delete(chave))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  const pedido = event.request;
  if (pedido.method !== 'GET') return;

  const url = new URL(pedido.url);
  // Firebase, fontes, CDN e qualquer outra origem: direto na rede, sem cache.
  if (url.origin !== self.location.origin) return;

  const ehPagina = pedido.mode === 'navigate'
    || url.pathname.endsWith('/')
    || url.pathname.endsWith('/index.html');

  if (ehPagina) {
    // Network-first: versão nova aparece assim que publicar;
    // o cache só segura a página quando estiver sem internet.
    event.respondWith(
      fetch(pedido)
        .then(resposta => {
          const copia = resposta.clone();
          caches.open(CACHE).then(cache => cache.put('./index.html', copia));
          return resposta;
        })
        .catch(() => caches.match('./index.html'))
    );
    return;
  }

  // Ícones e manifest: cache-first, atualizando por trás.
  event.respondWith(
    caches.match(pedido).then(guardado => {
      const daRede = fetch(pedido)
        .then(resposta => {
          if (resposta.ok) {
            const copia = resposta.clone();
            caches.open(CACHE).then(cache => cache.put(pedido, copia));
          }
          return resposta;
        })
        .catch(() => guardado);
      return guardado || daRede;
    })
  );
});

/* Push (preparado no cliente): quando existir um servidor de envio
   (ex.: Firebase Cloud Messaging com rotina agendada), a mensagem
   chega aqui e vira notificação mesmo com o app fechado.
   Sem servidor configurado, nada disto dispara sozinho. */
self.addEventListener('push', event => {
  let dados = {};
  try { dados = event.data ? event.data.json() : {}; } catch (e) {
    dados = { body: event.data ? event.data.text() : '' };
  }
  const titulo = dados.title || 'Finanças V&T';
  event.waitUntil(self.registration.showNotification(titulo, {
    body: dados.body || 'Você tem contas para conferir.',
    icon: 'icon-192.png',
    badge: 'icon-192.png',
    tag: dados.tag || 'financas-vt',
    data: { url: dados.url || './' }
  }));
});

self.addEventListener('notificationclick', event => {
  event.notification.close();
  const destino = (event.notification.data && event.notification.data.url) || './';
  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then(janelas => {
      for (const janela of janelas) {
        if ('focus' in janela) return janela.focus();
      }
      return clients.openWindow(destino);
    })
  );
});
