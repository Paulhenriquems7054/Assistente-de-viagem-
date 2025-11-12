// sw.js

const CACHE_NAME = 'gemini-travel-assistant-v1';
const urlsToCache = [
  // Removido o cache de arquivos locais para permitir o hot-reloading no desenvolvimento
  // '/',
  // '/index.html',
  // '/index.tsx',
  'https://cdn.tailwindcss.com',
  'https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap',
  'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css',
  'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js',
];

self.addEventListener('install', (event) => {
  // Perform install steps
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => {
        console.log('Opened cache');
        // Usar addAll com { cache: 'reload' } para garantir que estamos pegando a versão mais recente da rede durante a instalação.
        // E filtrar URLs que não são HTTP/HTTPS pois o addAll pode falhar.
        const fetchableUrls = urlsToCache.filter(url => url.startsWith('http'));
        return cache.addAll(fetchableUrls);
      })
  );
});

self.addEventListener('fetch', (event) => {
  // Ignora o cache para requisições que não são GET
  if (event.request.method !== 'GET') {
    return;
  }
  
  // Estratégia: Network falling back to cache
  event.respondWith(
    fetch(event.request)
      .then((response) => {
        // Resposta válida da rede, vamos cachear e retornar
        if (response && response.status === 200 && urlsToCache.includes(event.request.url)) {
          const responseToCache = response.clone();
          caches.open(CACHE_NAME)
            .then((cache) => {
              cache.put(event.request, responseToCache);
            });
        }
        return response;
      })
      .catch(() => {
        // A rede falhou, tenta pegar do cache
        return caches.match(event.request)
          .then((response) => {
            if (response) {
              return response;
            }
            // Não tem na rede nem no cache, o que pode acontecer para arquivos não cacheados (como o index.tsx agora)
            // A resposta padrão do navegador para falha de rede será usada.
          });
      })
  );
});


self.addEventListener('activate', (event) => {
  const cacheWhitelist = [CACHE_NAME];
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames.map((cacheName) => {
          if (cacheWhitelist.indexOf(cacheName) === -1) {
            return caches.delete(cacheName);
          }
        })
      );
    })
  );
});