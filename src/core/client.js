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
function download(blob, name) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob); a.download = name;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}
function setupDrop(drop, input, onFiles) {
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

// Busca da página inicial: filtra os cartões pelo texto (sem acento) e abre o primeiro ao enviar.
window.initSearch = function () {
  const q = $("#q"); if (!q) return;
  const norm = (s) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  const cards = [...document.querySelectorAll("[data-k]")];
  const secs = [...document.querySelectorAll("[data-sec]")];
  const none = $("#nosearch");
  function run() {
    const t = norm(q.value.trim());
    cards.forEach((c) => { c.hidden = !!t && !norm(c.dataset.k).includes(t); });
    secs.forEach((s) => { s.hidden = !!t && !s.querySelector("[data-k]:not([hidden])"); });
    none.hidden = !t || cards.some((c) => !c.hidden);
  }
  q.addEventListener("input", run);
  $("#searchf").addEventListener("submit", (e) => {
    e.preventDefault(); run();
    const first = q.value.trim() && cards.find((c) => !c.hidden && c.href);
    if (first) location.href = first.href;
  });
};
