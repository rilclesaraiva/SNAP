// Auxiliares de navegador compartilhados pelas ferramentas (concatenados em app.js).
const $ = (s, r = document) => r.querySelector(s);
const fmtSize = (n) => n > 1048576 ? (n / 1048576).toFixed(2) + " MB" : Math.max(1, Math.round(n / 1024)) + " KB";
const baseName = (n) => n.replace(/\.[^.]+$/, "");
const MIME = { jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", webp: "image/webp" };
const EXT = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };

function loadScript(src) {
  return new Promise((res, rej) => {
    const s = document.createElement("script");
    s.src = src; s.onload = res;
    s.onerror = () => rej(new Error("Falha ao carregar biblioteca. Verifique sua conexão."));
    document.head.appendChild(s);
  });
}
function fileToImage(file) {
  return new Promise((res, rej) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => res({ img, url });
    img.onerror = () => { URL.revokeObjectURL(url); rej(new Error("Não consegui abrir a imagem.")); };
    img.src = url;
  });
}
function canvasToBlob(canvas, type, q) {
  return new Promise((res, rej) => canvas.toBlob((b) => b ? res(b) : rej(new Error("Formato não suportado neste navegador.")), type, q));
}
async function renderToBlob(file, type, quality, maxSide) {
  const { img, url } = await fileToImage(file);
  let w = img.naturalWidth, h = img.naturalHeight;
  if (maxSide && Math.max(w, h) > maxSide) { const k = maxSide / Math.max(w, h); w = Math.round(w * k); h = Math.round(h * k); }
  const c = document.createElement("canvas"); c.width = w; c.height = h;
  const ctx = c.getContext("2d");
  if (type === "image/jpeg") { ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, w, h); }
  ctx.drawImage(img, 0, 0, w, h);
  URL.revokeObjectURL(url);
  return canvasToBlob(c, type, quality);
}
// PDF: passa pelo service worker (sw.js), que entrega o arquivo como anexo e faz o navegador baixar direto.
// Sem service worker (ou se falhar), cai no download comum.
let dlWorker = null;
function prepDownloads() {
  if (dlWorker || !("serviceWorker" in navigator) || !window.isSecureContext) return;
  dlWorker = navigator.serviceWorker.register("/sw.js").then(() => navigator.serviceWorker.ready).then((r) => r.active).catch(() => null);
}
async function download(blob, name) {
  const a = document.createElement("a");
  let url = null, revoke = false;
  if (blob.type === "application/pdf") {
    try {
      prepDownloads();
      const sw = await Promise.race([dlWorker, new Promise((r) => setTimeout(() => r(null), 3000))]);
      if (sw) {
        const id = Math.random().toString(36).slice(2) + Date.now().toString(36);
        const ok = await new Promise((res) => { const ch = new MessageChannel(); ch.port1.onmessage = () => res(true); setTimeout(() => res(false), 2000); sw.postMessage({ id, blob, name }, [ch.port2]); });
        if (ok) url = "/__dl/" + id + "/" + encodeURIComponent(name);
      }
    } catch (e) { url = null; }
  }
  if (!url) { url = URL.createObjectURL(blob.type === "application/pdf" ? new Blob([blob], { type: "application/octet-stream" }) : blob); revoke = true; }
  if (!revoke) {
    // Pelo service worker: iframe oculto, para o navegador baixar sem navegar a página nem abrir outra aba.
    const f = document.createElement("iframe");
    f.hidden = true; f.src = url; document.body.appendChild(f);
    setTimeout(() => f.remove(), 60000);
    return;
  }
  a.href = url; a.download = name;
  document.body.appendChild(a); a.click(); a.remove();
  if (revoke) setTimeout(() => URL.revokeObjectURL(url), 30000);
}
function setupDrop(drop, input, onFiles) {
  prepDownloads();
  drop.addEventListener("click", () => input.click());
  drop.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); input.click(); } });
  ["dragenter", "dragover"].forEach((ev) => drop.addEventListener(ev, (e) => { e.preventDefault(); drop.classList.add("over"); }));
  ["dragleave", "drop"].forEach((ev) => drop.addEventListener(ev, (e) => { e.preventDefault(); drop.classList.remove("over"); }));
  drop.addEventListener("drop", (e) => onFiles([...e.dataTransfer.files]));
  input.addEventListener("change", () => { onFiles([...input.files]); input.value = ""; });
}
function addItem(list, file) {
  const el = document.createElement("div"); el.className = "item";
  el.innerHTML = '<img alt=""><div class="meta"><b></b><span>Processando…</span></div><div class="act"></div>';
  $("b", el).textContent = file.name; list.prepend(el);
  return {
    set(text, cls) { const s = $("span", el); s.textContent = text; s.className = cls || ""; },
    thumb(blob) { $("img", el).src = URL.createObjectURL(blob); },
    button(label, fn) { const b = document.createElement("button"); b.className = "btn"; b.textContent = label; b.onclick = fn; $(".act", el).replaceChildren(b); },
  };
}
function makeBatch() {
  const results = [];
  return {
    add(blob, name) { results.push({ blob, name }); },
    all() { results.forEach((r, i) => setTimeout(() => download(r.blob, r.name), i * 350)); },
    count() { return results.length; },
  };
}

// Aviso de cookies dos anúncios: aparece até a pessoa tocar em "Entendi" (guardado só neste navegador).
(function () {
  const ck = document.getElementById("ck"), ok = document.getElementById("ckok");
  if (!ck || !ok) return;
  let visto = false;
  try { visto = localStorage.getItem("snap-ck") === "1"; } catch (e) {}
  if (!visto) ck.hidden = false;
  ok.addEventListener("click", () => { ck.hidden = true; try { localStorage.setItem("snap-ck", "1"); } catch (e) {} });
})();
