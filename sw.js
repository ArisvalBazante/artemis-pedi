// Service worker da Ártemis: guarda as bibliotecas embutidas e a
// página em cache para PDF, gráfico, estilos e ícones não dependerem
// de CDN nem de internet depois do primeiro carregamento. Chamadas
// de API nunca são cacheadas.
const CACHE = 'artemis-vendor-v49';
const ARQUIVOS = [
  'vendor/tailwind.js',
  'design-artemis.css',
  'design-artemis.js',
  'design-pedi.css',
  'design-pedi.js',
  'conta.css',
  'conta.js',
  'preferencias.js',
  'visualizador-pdf.js',
  'registros.js',
  'ficha-clinica.js',
  'voluntarios.js',
  'vendor/qrcode-generator.js',
  'vendor/webfonts/inter-latin-wght-normal.woff2',
  'vendor/webfonts/marcellus-latin-400-normal.woff2',
  'login-pedi-ilustracao.svg',
  'login-parque.js',
  'marca-parque-pedi.png',
  'marca-parque-pedi-icone.png',
  'vendor/chart.umd.min.js',
  'vendor/jspdf.umd.min.js',
  'vendor/jspdf.plugin.autotable.min.js',
  'vendor/font-awesome.min.css',
  'vendor/webfonts/fa-solid-900.woff2',
  'vendor/webfonts/fa-regular-400.woff2',
  'vendor/webfonts/fa-brands-400.woff2',
  'vendor/webfonts/fa-v4compatibility.woff2',
];
self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(ARQUIVOS))
    .then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((chaves) => Promise.all(
    chaves.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET') return;
  const ehVendor = url.pathname.includes('/vendor/')
    || url.pathname.endsWith('/icone-artemis.svg')
    || url.pathname.endsWith('-pedi.svg') || url.pathname.endsWith('-pedi-claro.svg')
    || url.pathname.endsWith('/login-pedi-ilustracao.svg')
    || url.pathname.endsWith('/marca-parque-pedi.png')
    || url.pathname.endsWith('/marca-parque-pedi-icone.png');
  const ehApp = /\/(conta|preferencias|visualizador-pdf|registros|ficha-clinica|voluntarios|design-artemis|design-pedi|login-parque)\.(css|js)$/.test(url.pathname);
  if (!ehVendor && !ehApp) return;
  if (ehVendor) {
    // Biblioteca embutida não muda sem subir a versão do cache.
    e.respondWith(caches.match(e.request).then((cache) => cache
      || fetch(e.request).then((resp) => {
        const copia = resp.clone();
        caches.open(CACHE).then((c) => c.put(e.request, copia));
        return resp;
      })));
    return;
  }
  // Código do app (design/conta/etc.): rede primeiro, para a primeira
  // pintura já vir com o layout atual; cache só como reserva offline.
  // Antes era cache-first e servia o layout antigo até o SW novo assumir.
  e.respondWith(fetch(e.request).then((resp) => {
    const copia = resp.clone();
    caches.open(CACHE).then((c) => c.put(e.request, copia));
    return resp;
  }).catch(() => caches.match(e.request)));
});
