// Liberon Agenda: guarda as telas do painel para abrir rápido e mostrar um aviso quando estiver sem internet.
// Dados (agenda, clientes) sempre vêm da internet; nada de dado de cliente fica guardado aqui.
const VERSAO = "agenda-v8b";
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

// ---------- avisos de reserva ----------
self.addEventListener("push", (e) => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch (_) { d = { titulo: "Liberon Agenda", corpo: e.data ? e.data.text() : "" }; }
  const titulo = d.titulo || "Liberon Agenda";
  e.waitUntil((async () => {
    const abertos = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    abertos.forEach((c) => c.postMessage({ tipo: "push", titulo, corpo: d.corpo || "" }));
    await self.registration.showNotification(titulo, {
      body: d.corpo || "", icon: "/icones/icone-192.png", badge: "/icones/icone-192.png",
      tag: d.tag || undefined, renotify: true, vibrate: [120, 60, 120], data: { url: d.url || "/painel/" },
    });
  })());
});
self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  const url = new URL((e.notification.data && e.notification.data.url) || "/painel/", self.location.origin).href;
  e.waitUntil((async () => {
    const abertos = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    for (const c of abertos) { if (c.url.includes("/painel")) { await c.focus(); return c.navigate(url); } }
    return self.clients.openWindow(url);
  })());
});
