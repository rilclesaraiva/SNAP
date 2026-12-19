// Auxiliares de navegador compartilhados pelas ferramentas (concatenados em app.js).
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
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
// Depois de baixar, aparece o pedido de apoio (uma vez por visita; "Agora não" some com ele).
function thanks() {
  const el = document.getElementById("thanks");
  if (!el) return;
  try { if (sessionStorage.getItem("snap-thanks") === "no") return; } catch (e) {}
  el.hidden = false;
}
async function download(blob, name) {
  thanks();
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
    el,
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

// Menu do celular: abre e fecha com mola; Esc e toque num link fecham.
(function () {
  const btn = document.getElementById("menubtn"), menu = document.getElementById("menu");
  if (!btn || !menu) return;
  const set = (open) => {
    btn.setAttribute("aria-expanded", open ? "true" : "false");
    btn.setAttribute("aria-label", open ? "Fechar menu" : "Abrir menu");
    btn.classList.toggle("open", open);
    if (open) { menu.hidden = false; requestAnimationFrame(() => menu.classList.add("on")); }
    else { menu.classList.remove("on"); setTimeout(() => { if (!menu.classList.contains("on")) menu.hidden = true; }, 260); }
  };
  btn.addEventListener("click", () => set(btn.getAttribute("aria-expanded") !== "true"));
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") set(false); });
  menu.addEventListener("click", (e) => { if (e.target.closest("a")) set(false); });
})();

// "Agora não" do pedido de apoio.
(function () {
  const no = document.getElementById("thanksno");
  if (no) no.addEventListener("click", () => { document.getElementById("thanks").hidden = true; try { sessionStorage.setItem("snap-thanks", "no"); } catch (e) {} });
})();

// Abas com marcador que desliza: uma pílula acompanha o item ativo (.on ou aria-selected). Vale para qualquer
// contêiner com data-slide; observa a mudança de classe, então as ferramentas não precisam saber dela.
(function () {
  const active = (box) => box.querySelector(".on, [aria-selected=true]");
  $$("[data-slide]").forEach((box) => {
    const pill = document.createElement("i"); pill.className = "pill"; pill.setAttribute("aria-hidden", "true");
    box.prepend(pill);
    const place = (instant) => {
      const a = active(box);
      if (!a) { pill.style.opacity = 0; return; }
      if (instant) pill.style.transition = "none";
      pill.style.opacity = 1;
      pill.style.width = a.offsetWidth + "px"; pill.style.height = a.offsetHeight + "px";
      pill.style.transform = "translate(" + a.offsetLeft + "px," + a.offsetTop + "px)";
      if (instant) { void pill.offsetWidth; pill.style.transition = ""; }
    };
    new MutationObserver(() => place(false)).observe(box, { subtree: true, attributes: true, attributeFilter: ["class", "aria-selected"] });
    window.addEventListener("resize", () => place(true));
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => place(true));
    place(true);
  });
})();

// Filtro da lista de ferramentas na página inicial (Tudo, PDF, Imagem, QR Code).
(function () {
  const box = document.getElementById("filter");
  if (!box) return;
  box.addEventListener("click", (e) => {
    const b = e.target.closest("[data-f]"); if (!b) return;
    $$(".chip", box).forEach((c) => c.classList.toggle("on", c === b));
    $$("[data-grp]").forEach((g) => { g.hidden = b.dataset.f !== "all" && g.dataset.grp !== b.dataset.f; });
  });
})();
