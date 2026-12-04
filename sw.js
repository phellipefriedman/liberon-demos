// Liberon Agenda: guarda as telas do painel para abrir rápido e mostrar um aviso quando estiver sem internet.
// Dados (agenda, clientes) sempre vêm da internet; nada de dado de cliente fica guardado aqui.
const VERSAO = "agenda-v7f";
const BASICO = ["/painel/", "/icones/icone-192.png", "/icones/icone-512.png", "/offline.html"];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(VERSAO).then((c) => c.addAll(BASICO)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== VERSAO).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener("fetch", (e) => {
  const r = e.request;
  const url = new URL(r.url);
  if (r.method !== "GET" || url.origin !== location.origin) return; // Supabase, Asaas e afins: direto na internet
  e.respondWith(
    fetch(r).then((resp) => {
      if (resp.ok && (r.mode === "navigate" || url.pathname.startsWith("/icones/"))) {
        const copia = resp.clone(); caches.open(VERSAO).then((c) => c.put(r, copia));
      }
      return resp;
    }).catch(async () => (await caches.match(r)) || (r.mode === "navigate" ? caches.match("/offline.html") : Response.error()))
  );
});
