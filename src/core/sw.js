// Service worker só para downloads: entrega o arquivo gerado no navegador como "anexo" (Content-Disposition),
// para o navegador baixar direto em vez de abrir uma página de visualização. Não guarda nada em cache e não habilita uso offline.
const files = new Map();
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));
self.addEventListener("message", (e) => {
  const d = e.data;
  if (!d || !d.id || !d.blob) return;
  files.set(d.id, { blob: d.blob, name: String(d.name || "arquivo") });
  while (files.size > 40) files.delete(files.keys().next().value);
  if (e.ports && e.ports[0]) e.ports[0].postMessage("ok");
});
self.addEventListener("fetch", (e) => {
  const u = new URL(e.request.url);
  const m = /^\/__dl\/([\w-]+)\//.exec(u.pathname);
  if (!m || u.origin !== self.location.origin) return;
  const f = files.get(m[1]);
  if (!f) { e.respondWith(new Response("Arquivo expirou. Gere de novo.", { status: 404 })); return; }
  const ascii = f.name.replace(/[^\x20-\x7E]/g, "_").replace(/["\\]/g, "_");
  e.respondWith(new Response(f.blob, { headers: {
    "Content-Type": "application/octet-stream",
    "Content-Length": String(f.blob.size),
    "Content-Disposition": `attachment; filename="${ascii}"; filename*=UTF-8''${encodeURIComponent(f.name)}`,
    "X-Content-Type-Options": "nosniff",
    "Cache-Control": "no-store",
    // Páginas com isolamento de origem (Word para PDF) só aceitam iframe com estes cabeçalhos.
    "Cross-Origin-Embedder-Policy": "require-corp",
    "Cross-Origin-Resource-Policy": "same-origin",
  } }));
});
