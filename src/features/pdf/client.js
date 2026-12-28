// Juntar, dividir e organizar PDF no navegador, com a biblioteca pdf-lib (carregada só quando alguém usa).
const PDFLIB_URL = "/lib/pdf-lib-1.17.1.min.js";
async function pdfLib() {
  if (!window.PDFLib) await loadScript(PDFLIB_URL);
  return window.PDFLib;
}
async function openPdf(file) {
  const { PDFDocument } = await pdfLib();
  const bytes = await file.arrayBuffer();
  try { return await PDFDocument.load(bytes); }
  catch (e) {
    if (/encrypt/i.test(String(e && e.message))) throw new Error("Esse PDF tem senha. Tire a senha e tente de novo.");
    throw new Error("Não consegui abrir este PDF. Ele pode estar danificado.");
  }
}
function pdfRow(name, meta, extra) {
  const el = document.createElement("div"); el.className = "item";
  el.innerHTML = '<div class="pdfi" aria-hidden="true">PDF</div><div class="meta"><b></b><span></span></div><div class="act"></div>';
  $("b", el).textContent = name; $("span", el).textContent = meta;
  if (extra) $(".act", el).append(...extra);
  return el;
}
function smallBtn(label, title, fn) {
  const b = document.createElement("button"); b.className = "btn sec sm"; b.textContent = label; b.title = title; b.setAttribute("aria-label", title); b.onclick = fn; return b;
}
function pdfBlob(bytes) { return new Blob([bytes], { type: "application/pdf" }); }

// ---- Imagem para PDF ----
window.initImgPdf = function () {
  const drop = $("#drop"), input = $("#file"), list = $("#list"), go = $("#go"), clear = $("#clear"), msg = $("#msg"), res = $("#res"), psize = $("#psize");
  let items = [];
  function say(t, err) { msg.textContent = t || ""; msg.className = "note" + (err ? " err" : ""); }
  function draw() {
    list.replaceChildren(...items.map((f, i) => {
      const el = document.createElement("div"); el.className = "item";
      el.innerHTML = '<img alt=""><div class="meta"><b></b><span></span></div><div class="act"></div>';
      $("img", el).src = URL.createObjectURL(f); $("b", el).textContent = f.name; $("span", el).textContent = "Página " + (i + 1) + " · " + fmtSize(f.size);
      $(".act", el).append(
        smallBtn("↑", "Subir", () => { if (i > 0) { [items[i - 1], items[i]] = [items[i], items[i - 1]]; draw(); } }),
        smallBtn("↓", "Descer", () => { if (i < items.length - 1) { [items[i + 1], items[i]] = [items[i], items[i + 1]]; draw(); } }),
        smallBtn("✕", "Tirar da lista", () => { items.splice(i, 1); draw(); }));
      return el;
    }));
    go.hidden = items.length < 1; clear.hidden = items.length === 0; res.replaceChildren(); say("");
  }
  setupDrop(drop, input, (files) => {
    const bad = files.filter((f) => !/^image\/(jpeg|png|webp)$/.test(f.type));
    items.push(...files.filter((f) => !bad.includes(f)));
    draw(); if (bad.length) say("Só entram JPG, PNG e WebP. Ignorei: " + bad.map((f) => f.name).join(", "), true);
  });
  clear.addEventListener("click", () => { items = []; draw(); });
  go.addEventListener("click", async () => {
    go.disabled = true; say("Montando o PDF…");
    try {
      const { PDFDocument } = await pdfLib();
      const out = await PDFDocument.create();
      for (let i = 0; i < items.length; i++) {
        say("Página " + (i + 1) + " de " + items.length + "…");
        const f = items[i], png = f.type === "image/png";
        // Desenhar no canvas aplica a rotação da foto (EXIF); limita o lado maior para o PDF não ficar enorme.
        const blob = await renderToBlob(f, png ? "image/png" : "image/jpeg", 0.92, 2600);
        const bytes = new Uint8Array(await blob.arrayBuffer());
        const img = png ? await out.embedPng(bytes) : await out.embedJpg(bytes);
        const w = img.width, h = img.height;
        if (psize.value === "fit") { out.addPage([w, h]).drawImage(img, { x: 0, y: 0, width: w, height: h }); }
        else {
          const long = 841.89, short = 595.28, m = 24, land = w > h;
          const PW = land ? long : short, PH = land ? short : long;
          const k = Math.min((PW - 2 * m) / w, (PH - 2 * m) / h);
          const dw = w * k, dh = h * k;
          out.addPage([PW, PH]).drawImage(img, { x: (PW - dw) / 2, y: (PH - dh) / 2, width: dw, height: dh });
        }
      }
      const pdf = pdfBlob(await out.save());
      const b = document.createElement("button"); b.className = "btn"; b.textContent = "Baixar"; b.onclick = () => download(pdf, "imagens.pdf");
      res.replaceChildren(pdfRow("imagens.pdf", items.length + " página" + (items.length === 1 ? "" : "s") + " · " + fmtSize(pdf.size), [b]));
      say("Pronto.");
    } catch (e) { say(e.message || "Erro ao criar o PDF.", true); }
    go.disabled = false;
  });
};

// ---- PDF para JPG (pdf.js 3.11.174, última versão em UMD; hospedada em /lib/) ----
const PDFJS_URL = "/lib/pdfjs-3.11.174.min.js";
const PDFJS_WORKER_URL = "/lib/pdfjs-worker-3.11.174.min.js";
async function pdfJs() {
  if (!window.pdfjsLib) {
    await loadScript(PDFJS_URL);
    window.pdfjsLib.GlobalWorkerOptions.workerSrc = PDFJS_WORKER_URL;
  }
  return window.pdfjsLib;
}
window.initPdfJpg = function () {
  const drop = $("#drop"), input = $("#file"), opts = $("#opts"), info = $("#info"), go = $("#go"), msg = $("#msg"), res = $("#res"), all = $("#all"), scaleEl = $("#scale");
  let doc = null, file = null, batch = makeBatch();
  function say(t, err) { msg.textContent = t || ""; msg.className = "note" + (err ? " err" : ""); }
  setupDrop(drop, input, async (files) => {
    const f = files[0]; if (!f) return;
    if (!/\.pdf$/i.test(f.name) && f.type !== "application/pdf") { say("“" + f.name + "” não é um PDF.", true); return; }
    say("Lendo o arquivo…"); res.replaceChildren(); all.hidden = true;
    try {
      const lib = await pdfJs();
      doc = await lib.getDocument({ data: await f.arrayBuffer() }).promise; file = f;
      info.textContent = f.name + " · " + doc.numPages + " página" + (doc.numPages === 1 ? "" : "s") + " · " + fmtSize(f.size);
      opts.hidden = false; say("");
    } catch (e) {
      doc = null; opts.hidden = true;
      say(e && e.name === "PasswordException" ? "Esse PDF tem senha. Tire a senha e tente de novo." : (e && e.message && /conexão/.test(e.message) ? e.message : "Não consegui abrir este PDF. Ele pode estar danificado."), true);
    }
  });
  go.addEventListener("click", async () => {
    if (!doc) return;
    go.disabled = true; res.replaceChildren(); all.hidden = true; batch = makeBatch();
    try {
      const base = baseName(file.name);
      for (let n = 1; n <= doc.numPages; n++) {
        say("Página " + n + " de " + doc.numPages + "…");
        const page = await doc.getPage(n);
        let scale = +scaleEl.value; const v1 = page.getViewport({ scale: 1 });
        while (v1.width * scale * v1.height * scale > 16e6 && scale > 0.5) scale -= 0.25; // limite de ~16 megapixels por página
        const vp = page.getViewport({ scale });
        const c = document.createElement("canvas"); c.width = Math.ceil(vp.width); c.height = Math.ceil(vp.height);
        const ctx = c.getContext("2d"); ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, c.width, c.height);
        await page.render({ canvasContext: ctx, viewport: vp }).promise;
        const blob = await canvasToBlob(c, "image/jpeg", 0.92), name = base + "-pagina-" + n + ".jpg";
        const el = document.createElement("div"); el.className = "item";
        el.innerHTML = '<img alt=""><div class="meta"><b></b><span></span></div><div class="act"></div>';
        $("img", el).src = URL.createObjectURL(blob); $("b", el).textContent = name; $("span", el).textContent = c.width + " × " + c.height + " px · " + fmtSize(blob.size);
        const b = document.createElement("button"); b.className = "btn"; b.textContent = "Baixar"; b.onclick = () => download(blob, name); $(".act", el).append(b);
        res.append(el); batch.add(blob, name);
        page.cleanup();
      }
      all.hidden = doc.numPages < 2; say("Pronto. " + doc.numPages + (doc.numPages === 1 ? " imagem gerada." : " imagens geradas."));
    } catch (e) { say(e.message || "Erro ao converter.", true); }
    go.disabled = false;
  });
  all.addEventListener("click", () => batch.all());
};

// ---- Organizar PDF: juntar, dividir, girar, tirar e reordenar páginas numa tela só ----
// preset: "one" (juntar), "each" (dividir) ou "one" sem pressa (organizar); só muda o modo inicial de salvar.
window.initPdfOrganize = function (preset) {
  const drop = $("#drop"), input = $("#file"), opts = $("#opts"), chips = $("#chips"), grid = $("#grid"), bar = $("#bar"), barn = $("#barn");
  const go = $("#go"), msg = $("#msg"), res = $("#res"), count = $("#count"), all = $("#all"), rangesEl = $("#ranges"), panerange = $("#pane-range");
  const COLORS = ["#378ADD", "#1D9E75", "#D85A30", "#7F77DD", "#BA7517", "#D4537E"];
  let files = [], pages = [], gen = 0, io = null, queue = [], busy = false, ranges = [], batch = null, nColor = 0;
  const mode = () => (document.querySelector('input[name="sm"]:checked') || {}).value || "one";
  $('input[name="sm"][value="' + (preset || "one") + '"]').checked = true;
  function say(t, err) { msg.textContent = t || ""; msg.className = "note" + (err ? " err" : ""); }
  const kept = () => pages.filter((p) => !p.del);
  const chosen = () => pages.filter((p) => p.sel && !p.del);

  async function pump() {
    if (busy) return; busy = true;
    const my = gen;
    while (queue.length && my === gen) {
      const p = queue.shift(), rot = p.rot;
      try {
        const page = await p.f.pdfd.getPage(p.i + 1), r = (page.rotate + rot) % 360, v1 = page.getViewport({ scale: 1, rotation: r });
        const v = page.getViewport({ scale: (170 * Math.min(window.devicePixelRatio || 1, 2)) / Math.max(v1.width, v1.height), rotation: r });
        p.cv.width = Math.round(v.width); p.cv.height = Math.round(v.height);
        const ctx = p.cv.getContext("2d"); ctx.fillStyle = "#F7F5EE"; ctx.fillRect(0, 0, p.cv.width, p.cv.height);
        await page.render({ canvasContext: ctx, viewport: v }).promise;
        p.shown = rot;
      } catch (e) { /* a miniatura falhou; o número continua aparecendo */ }
    }
    busy = false;
  }
  function want(p) { if (p.f.pdfd && p.vis && p.shown !== p.rot && !queue.includes(p)) { queue.push(p); pump(); } }

  function drawRanges() {
    const k = kept().length;
    rangesEl.replaceChildren(...ranges.map((r, idx) => {
      const row = document.createElement("div"); row.className = "rng";
      row.innerHTML = '<label>de <input type="number" min="1" inputmode="numeric"></label><label>até <input type="number" min="1" inputmode="numeric"></label>';
      const [a, b] = row.querySelectorAll("input"); a.value = r.from; b.value = r.to; a.max = b.max = k;
      a.oninput = () => { r.from = +a.value; paint(); }; b.oninput = () => { r.to = +b.value; paint(); };
      const x = smallBtn("✕", "Tirar intervalo", () => { ranges.splice(idx, 1); drawRanges(); paint(); });
      row.append(x); return row;
    }));
  }
  // grupos de saída: [{ name, items:[page...] }] ou { error }
  function plan() {
    const list = kept(), base = files.length === 1 ? baseName(files[0].file.name) : "documento", m = mode();
    if (!list.length) return { error: "Mantenha pelo menos uma página." };
    if (m === "one") return { groups: [{ name: files.length === 1 ? base + "-organizado.pdf" : "documento-unido.pdf", items: list }], info: "O PDF novo terá " + list.length + " página" + (list.length === 1 ? "" : "s") + "." };
    if (m === "sel") {
      const s = chosen(); if (!s.length) return { error: "Toque nas páginas que quer extrair." };
      return { groups: [{ name: base + "-selecionadas.pdf", items: s }], info: "O PDF novo terá " + s.length + " página" + (s.length === 1 ? "" : "s") + " (as selecionadas, na ordem da tela)." };
    }
    if (m === "each") return { groups: list.map((p, k) => ({ name: base + "-pagina-" + (k + 1) + ".pdf", items: [p] })), info: list.length === 1 ? "1 PDF será criado." : list.length + " PDFs serão criados." };
    if (!ranges.length) return { error: "Adicione pelo menos um intervalo." };
    const groups = [];
    for (const r of ranges) {
      if (!(r.from >= 1) || !(r.to >= 1) || r.from > list.length || r.to > list.length) return { error: "O PDF tem " + list.length + " página" + (list.length === 1 ? "" : "s") + " depois dos ajustes. Confira os intervalos." };
      if (r.to < r.from) return { error: "Intervalo invertido: use da menor para a maior página." };
      groups.push({ name: base + (r.from === r.to ? "-pagina-" + r.from : "-paginas-" + r.from + "-" + r.to) + ".pdf", items: list.slice(r.from - 1, r.to) });
    }
    return { groups, info: groups.length === 1 ? "1 PDF será criado." : groups.length + " PDFs serão criados." };
  }
  function paintChips() {
    chips.replaceChildren(...files.map((f) => {
      const c = document.createElement("span"); c.className = "chip";
      c.innerHTML = '<i class="dot"></i><span class="nm"></span><span class="mt"></span>';
      c.firstChild.style.background = f.color; $(".nm", c).textContent = f.file.name; $(".mt", c).textContent = "· " + f.n + " pág";
      c.append(smallBtn("✕", "Tirar o arquivo " + f.file.name, () => removeFile(f)));
      return c;
    }));
    const add = document.createElement("button"); add.type = "button"; add.className = "chip add"; add.textContent = "+ Adicionar PDF"; add.onclick = () => input.click();
    chips.append(add);
  }
  function paint() {
    const list = kept(), s = chosen(), m = mode();
    pages.forEach((p, k) => {
      p.el.classList.toggle("gone", p.del); p.el.classList.toggle("on", p.sel && !p.del);
      p.el.setAttribute("aria-pressed", String(p.sel && !p.del));
      $(".pn", p.el).textContent = (k + 1) + (p.rot ? " · " + p.rot + "°" : "") + (p.del ? " · tirada" : "");
      $(".pick", p.el).textContent = p.del ? "↩" : "✓";
    });
    grid.replaceChildren(...pages.map((p) => p.el));
    bar.hidden = !s.length; barn.textContent = s.length + (s.length === 1 ? " selecionada" : " selecionadas");
    panerange.hidden = m !== "range";
    const pl = plan();
    count.className = "note" + (pl.error ? " err" : ""); count.textContent = pl.error || pl.info;
    go.disabled = !!pl.error; go.textContent = pl.groups && pl.groups.length > 1 ? "Criar PDFs" : "Criar PDF";
    if (m === "range" && ranges.length && list.length) { /* limites dos campos acompanham o total */ rangesEl.querySelectorAll("input").forEach((i) => { i.max = list.length; }); }
  }
  function makeCell(f, i) {
    const p = { f, i, rot: 0, del: false, sel: false, vis: false, shown: -1 };
    const el = document.createElement("div"); el.className = "th pg"; el.tabIndex = 0; el.setAttribute("role", "button");
    el.innerHTML = '<div class="pgbox"><canvas width="120" height="170"></canvas></div><div class="pr"><i class="dot"></i><span class="pn"></span></div><span class="pick" aria-hidden="true"></span>';
    $(".dot", el).style.background = f.color; p.el = el; p.cv = $("canvas", el);
    const tap = () => { if (p.del) p.del = false; else p.sel = !p.sel; paint(); };
    el.onclick = tap; el.onkeydown = (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); tap(); } };
    return p;
  }
  function observe(list) {
    if (!("IntersectionObserver" in window)) { list.forEach((p) => { p.vis = true; want(p); }); return; }
    if (!io) io = new IntersectionObserver((es) => es.forEach((e) => { const p = pages.find((x) => x.el === e.target); if (p && e.isIntersecting) { p.vis = true; io.unobserve(e.target); want(p); } }), { root: grid, rootMargin: "300px" });
    list.forEach((p) => io.observe(p.el));
  }
  function removeFile(f) {
    files = files.filter((x) => x !== f); pages = pages.filter((p) => p.f !== f); queue = queue.filter((p) => p.f !== f);
    if (!files.length) { opts.hidden = true; drop.hidden = false; res.replaceChildren(); all.hidden = true; say(""); return; }
    paintChips(); resetRanges(); paint(); drawRanges();
  }
  function resetRanges() { ranges = [{ from: 1, to: Math.max(1, kept().length) }]; }

  // ---- ações das páginas selecionadas ----
  $("#rot").addEventListener("click", () => { chosen().forEach((p) => { p.rot = (p.rot + 90) % 360; want(p); }); paint(); });
  $("#del").addEventListener("click", () => { chosen().forEach((p) => { p.del = true; p.sel = false; }); resetRanges(); drawRanges(); paint(); });
  $("#left").addEventListener("click", () => { for (let k = 1; k < pages.length; k++) if (pages[k].sel && !pages[k - 1].sel) [pages[k - 1], pages[k]] = [pages[k], pages[k - 1]]; paint(); });
  $("#right").addEventListener("click", () => { for (let k = pages.length - 2; k >= 0; k--) if (pages[k].sel && !pages[k + 1].sel) [pages[k + 1], pages[k]] = [pages[k], pages[k + 1]]; paint(); });
  $("#clearsel").addEventListener("click", () => { pages.forEach((p) => { p.sel = false; }); paint(); });
  $("#selall").addEventListener("click", () => { const on = chosen().length !== kept().length; pages.forEach((p) => { p.sel = on && !p.del; }); paint(); });
  $("#rotall").addEventListener("click", () => { kept().forEach((p) => { p.rot = (p.rot + 90) % 360; want(p); }); paint(); });
  $("#reset").addEventListener("click", () => { pages.sort((a, b) => files.indexOf(a.f) - files.indexOf(b.f) || a.i - b.i); pages.forEach((p) => { p.rot = 0; p.del = false; p.sel = false; want(p); }); resetRanges(); drawRanges(); paint(); });
  document.querySelectorAll('input[name="sm"]').forEach((r) => r.addEventListener("change", () => { drawRanges(); paint(); }));
  $("#addr").addEventListener("click", () => { const k = kept().length; ranges.push({ from: 1, to: k }); drawRanges(); paint(); });

  setupDrop(drop, input, async (picked) => {
    const pdfs = picked.filter((f) => /\.pdf$/i.test(f.name) || f.type === "application/pdf");
    if (!pdfs.length) { if (picked.length) say("Escolha arquivos PDF.", true); return; }
    say("Lendo os arquivos…"); res.replaceChildren(); all.hidden = true; const my = gen; const errs = [];
    for (const file of pdfs) {
      try {
        const d = await openPdf(file); if (my !== gen) return;
        const f = { file, n: d.getPageCount(), color: COLORS[nColor++ % COLORS.length], pdfd: null };
        try { const lib = await pdfJs(); f.pdfd = await lib.getDocument({ data: new Uint8Array(await file.arrayBuffer()) }).promise; } catch (e) { f.pdfd = null; }
        files.push(f);
        const cells = Array.from({ length: f.n }, (_, i) => makeCell(f, i)); pages.push(...cells);
        paintChips(); paint(); observe(cells);
      } catch (e) { errs.push(file.name + ": " + e.message); }
    }
    if (files.length) { drop.hidden = true; opts.hidden = false; resetRanges(); drawRanges(); paint(); }
    const nopreview = files.some((f) => !f.pdfd);
    say(errs.length ? errs.join(" ") : nopreview ? "Não consegui carregar a visualização de algumas páginas, mas dá para organizar normalmente." : "", !!errs.length);
  });

  go.addEventListener("click", async () => {
    const pl = plan(); if (pl.error) return;
    go.disabled = true; res.replaceChildren(); all.hidden = true; batch = makeBatch(); say("Criando…");
    try {
      const { PDFDocument, degrees } = await pdfLib(), srcs = new Map(), out = [];
      for (const g of pl.groups) {
        const doc = await PDFDocument.create();
        for (const p of g.items) {
          if (!srcs.has(p.f)) srcs.set(p.f, await openPdf(p.f.file));
          const [c] = await doc.copyPages(srcs.get(p.f), [p.i]); const pg = doc.addPage(c);
          if (p.rot) pg.setRotation(degrees((pg.getRotation().angle + p.rot) % 360));
        }
        const blob = pdfBlob(await doc.save()); out.push({ name: g.name, blob, n: g.items.length }); batch.add(blob, g.name);
      }
      res.replaceChildren(...out.map((r) => {
        const b = document.createElement("button"); b.className = "btn"; b.textContent = "Baixar"; b.onclick = () => download(r.blob, r.name);
        return pdfRow(r.name, r.n + " página" + (r.n === 1 ? "" : "s") + " · " + fmtSize(r.blob.size), [b]);
      }));
      all.hidden = out.length < 2; say("Pronto. " + (out.length === 1 ? "1 arquivo gerado." : out.length + " arquivos gerados."));
    } catch (e) { say(e.message || "Erro ao criar o PDF.", true); }
    paint();
  });
  all.addEventListener("click", () => batch && batch.all());
};

// ---- Editar PDF: texto, imagem, assinatura, destaque e tarja (cobrir ou tarjar de verdade) ----
// Tudo fica em "pontos" da página como ela aparece (já girada), de cima para baixo; só na hora de criar o PDF vira coordenada do PDF.
window.initPdfEdit = function () {
  const drop = $("#drop"), input = $("#file"), ed = $("#ed"), info = $("#info"), sheet = $("#sheet"), cv = $("#cv"), ov = $("#ov"), pno = $("#pno");
  const txt = $("#txt"), selbar = $("#selbar"), warn = $("#warn"), go = $("#go"), msg = $("#msg"), res = $("#res"), pad = $("#pad");
  let file = null, pdfd = null, n = 0, cur = 0, view = { w: 1, h: 1 }, scale = 1, items = [], hist = [], sel = null, tool = "swap", uid = 0, task = null, rtok = 0;
  let tcolor = "#1E1A16", hcolor = "#FFE600", bold = false, drag = null, typed = false;
  let hand = false, bcolor = "auto", picking = false, runs = {}, swSel = null; const bolds = {};
  const get = (id) => items.find((o) => o.id === id);
  function say(t, err) { msg.textContent = t || ""; msg.className = "note" + (err ? " err" : ""); }
  const rmode = () => (document.querySelector('input[name="rm"]:checked') || {}).value || "redact";

  // ---- cor: pegar do fundo da página ----
  const luma = (h) => (0.299 * parseInt(h.slice(1, 3), 16) + 0.587 * parseInt(h.slice(3, 5), 16) + 0.114 * parseInt(h.slice(5, 7), 16)) / 255;
  const txtOn = (bg) => (bg && bg[0] === "#" && luma(bg) < 0.45 ? "#FFFFFF" : "#1E1A16");
  const toHex = (r, g, b) => "#" + [r, g, b].map((v) => Math.round(v).toString(16).padStart(2, "0")).join("").toUpperCase();
  // cor que mais aparece nas faixas (x, y, largura, altura em pixels do canvas); o fundo da tela (#F7F5EE) vale como branco do papel
  function modeColor(ctx, strips) {
    const W = ctx.canvas.width, H = ctx.canvas.height, bins = new Map();
    for (const st of strips) {
      const sx = Math.max(0, Math.round(st[0])), sy = Math.max(0, Math.round(st[1])), sw = Math.min(W - sx, Math.round(st[2])), sh = Math.min(H - sy, Math.round(st[3]));
      if (sw < 1 || sh < 1) continue;
      const d = ctx.getImageData(sx, sy, sw, sh).data;
      for (let i = 0; i < d.length; i += 4) {
        if (d[i + 3] < 8) continue;
        const k = ((d[i] >> 4) << 8) | ((d[i + 1] >> 4) << 4) | (d[i + 2] >> 4); let b = bins.get(k);
        if (!b) { b = [0, 0, 0, 0]; bins.set(k, b); }
        b[0]++; b[1] += d[i]; b[2] += d[i + 1]; b[3] += d[i + 2];
      }
    }
    let best = null; bins.forEach((b) => { if (!best || b[0] > best[0]) best = b; });
    if (!best) return "#FFFFFF";
    const r = best[1] / best[0], g = best[2] / best[0], b = best[3] / best[0];
    if (Math.abs(r - 247) <= 3 && Math.abs(g - 245) <= 3 && Math.abs(b - 238) <= 3) return "#FFFFFF";
    return toHex(r, g, b);
  }
  // faixas finas logo fora do retângulo (em pontos da página), na escala k do canvas
  const ring = (k, x, y, w, h) => {
    const X0 = x * k, Y0 = y * k, X1 = (x + w) * k, Y1 = (y + h) * k, o = 3, t = 2;
    return [[X0 - o - t, Y0 - o - t, X1 - X0 + 2 * (o + t), t], [X0 - o - t, Y1 + o, X1 - X0 + 2 * (o + t), t], [X0 - o - t, Y0, t, Y1 - Y0], [X1 + o, Y0, t, Y1 - Y0]];
  };
  const sampleBox = (o) => modeColor(cv.getContext("2d"), ring(cv.width / view.w, o.x, o.y, o.w, o.h));
  const boxColor = (o) => (bcolor === "auto" ? sampleBox(o) : bcolor);
  const resolveAuto = () => items.forEach((o) => { if (o.page === cur && (o.type === "cover" || o.type === "redact" || o.type === "swap") && (!o.color || o.color === "auto")) o.color = sampleBox(o); });
  function setBox(c, fromHex) {
    bcolor = c; const o = get(sel);
    if (o && (o.type === "cover" || o.type === "redact")) { snap(); o.color = c === "auto" ? sampleBox(o) : c; }
    if (!fromHex) $("#bhex").value = c === "auto" ? "" : c;
    syncCtl(); drawOv();
  }
  function pickAt(x, y) {
    picking = false; $("#bpick").setAttribute("aria-pressed", "false"); ov.style.cursor = "";
    const k = cv.width / view.w; setBox(modeColor(cv.getContext("2d"), [[x * k - 2, y * k - 2, 5, 5]])); say("Cor pega: " + bcolor + ".");
  }

  // ---- trechos de texto do PDF (para trocar) ----
  async function ensureRuns(k) {
    if (runs[k]) return runs[k];
    const pjs = await pdfd.getPage(k + 1), base = pjs.getViewport({ scale: 1 }), tc = await pjs.getTextContent(), U = (await pdfJs()).Util, raw = [];
    for (const it of tc.items) {
      if (!it.str || !it.str.trim()) continue;
      const t = U.transform(base.transform, it.transform), fs = Math.hypot(t[2], t[3]), w = it.width * base.scale;
      if (!(fs > 2) || !(w > 0) || Math.abs(Math.atan2(t[1], t[0])) > 0.02) continue;
      raw.push({ str: it.str, x: t[4], by: t[5], w, fs, fn: it.fontName });
    }
    const out = [];
    for (const r of raw) {
      const a = out[out.length - 1], gap = a ? r.x - (a.x + a.w) : 0;
      if (a && a.fn === r.fn && Math.abs(a.by - r.by) < 0.2 * a.fs && Math.abs(a.fs - r.fs) < 0.1 * a.fs && gap > -0.15 * a.fs && gap < 0.6 * a.fs) {
        a.str += (gap > 0.12 * a.fs && !/\s$/.test(a.str) && !/^\s/.test(r.str) ? " " : "") + r.str; a.w = r.x + r.w - a.x;
      } else out.push({ ...r });
    }
    out.forEach((r) => { r.str = r.str.trim(); r.page = k; });
    return (runs[k] = out.filter((r) => r.str));
  }
  async function boldOf(k, fn) {
    const key = k + "|" + fn; if (key in bolds) return bolds[key];
    try { const pjs = await pdfd.getPage(k + 1); await pjs.getOperatorList(); const f = pjs.commonObjs.get(fn); bolds[key] = /bold|black|heavy|semibold|demi/i.test((f && f.name) || ""); } catch (e) { bolds[key] = false; }
    return bolds[key];
  }
  const swapped = (r) => items.some((o) => o.type === "swap" && o.page === r.page && Math.abs(o.bx - r.x) < 0.5 && Math.abs(o.by - r.by) < 0.5);
  const runBox = (r) => ({ x: r.x - 1, y: r.by - r.fs * 0.82, w: r.w + 2, h: r.fs * 1.06 });
  function runAt(x, y) {
    let best = null, ba = 1e12;
    for (const r of runs[cur] || []) {
      if (swapped(r)) continue; const b = runBox(r);
      if (x >= b.x - 3 && x <= b.x + b.w + 3 && y >= b.y - 3 && y <= b.y + b.h + 3 && b.w * b.h < ba) { best = r; ba = b.w * b.h; }
    }
    return best;
  }
  const finder = (all) => { const f = $("#fnd").value; return f ? new RegExp(f.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), all ? "gi" : "i") : null; };
  const frOpen = () => $("#fr").open && !!$("#fnd").value;
  function runEls() {
    if (tool !== "swap" || !runs[cur]) return [];
    const re = frOpen() ? finder(true) : null;
    return runs[cur].filter((r) => !swapped(r)).map((r) => {
      const b = runBox(r), el = document.createElement("div"), px = (v) => v * scale + "px";
      el.className = "run" + (re && (re.lastIndex = 0, re.test(r.str)) ? " hit" : "") + (r === swSel ? " pick" : "");
      el.style.left = px(b.x); el.style.top = px(b.y); el.style.width = px(b.w); el.style.height = px(b.h); return el;
    });
  }
  function closeSw() { swSel = null; $("#swedit").hidden = true; }
  function openRun(x, y) {
    const r = runAt(x, y);
    if (!r) { say("Toque em cima de um texto com borda tracejada."); drawOv(); return; }
    say(""); swSel = r; $("#swold").textContent = r.str; $("#swedit").hidden = false; const i = $("#swnew"); i.value = r.str; drawOv(); i.focus(); i.select();
  }
  const swapItem = (r, text, bold) => ({ type: "swap", id: ++uid, page: r.page, ...runBox(r), bx: r.x, by: r.by, size: r.fs, text, old: r.str, fn: r.fn, bold, color: "auto" });
  async function doSwap() {
    const r = swSel; if (!r) return; const v = $("#swnew").value;
    if (v === r.str) { closeSw(); drawOv(); say("O texto ficou igual."); return; }
    const o = swapItem(r, v, await boldOf(r.page, r.fn)); snap(); items.push(o); o.color = sampleBox(o); closeSw(); typed = false; select(o.id); say("Trocado. Toque em Criar PDF quando terminar.");
  }
  let fhits = [];
  async function findAll() {
    const my = ++rtok2; const re = finder(true); fhits = [];
    if (!re) { $("#fcount").textContent = ""; $("#fall").disabled = $("#fone").disabled = true; drawOv(); return; }
    $("#fcount").textContent = "Procurando…";
    for (let k = 0; k < n; k++) await ensureRuns(k);
    if (my !== rtok2) return;
    let total = 0; const pg = new Set();
    for (let k = 0; k < n; k++) for (const r of runs[k]) { if (swapped(r)) continue; re.lastIndex = 0; const m = r.str.match(re); if (m) { fhits.push(r); total += m.length; pg.add(k); } }
    $("#fcount").textContent = total ? total + (total === 1 ? " ocorrência em " : " ocorrências em ") + pg.size + (pg.size === 1 ? " página" : " páginas") : "Não achei esse texto. Só acho texto que está num mesmo trecho da página.";
    $("#fall").disabled = $("#fone").disabled = !total; $("#fall").textContent = total > 1 ? "Trocar todas (" + total + ")" : "Trocar todas"; drawOv();
  }
  let rtok2 = 0, ft = 0;
  async function replaceHits(first) {
    const todo = first ? fhits.slice(0, 1) : fhits.slice(), rp = $("#rep").value; if (!todo.length) return;
    snap(); let c = 0;
    for (const r of todo) {
      const re = finder(!first); re.lastIndex = 0; const nt = r.str.replace(re, () => rp);
      items.push(swapItem(r, nt, await boldOf(r.page, r.fn))); c++;
    }
    resolveAuto(); say("Troquei " + c + (c === 1 ? " trecho." : " trechos.") + " Toque em Criar PDF quando terminar."); await findAll();
  }

  // ---- zoom e página ----
  const pgw = $("#pgw"); let zoom = 1, pageObj = null, ztok = 0, zt = 0;
  function zoomSizes() {
    const cssW = Math.max(120, sheet.clientWidth || 320) * zoom; scale = cssW / view.w;
    cv.style.width = cssW + "px"; cv.style.height = Math.round(view.h * scale) + "px"; pgw.style.width = cssW + "px"; pgw.style.height = cv.style.height;
  }
  async function renderCanvas() {
    if (!pageObj) return; const my = rtok, z = ++ztok;
    const cap = 4096 / Math.max(view.w, view.h), s = Math.min(scale * Math.min(window.devicePixelRatio || 1, 2), cap), v = pageObj.getViewport({ scale: s });
    if (task) { try { task.cancel(); } catch (e) { /* já terminou */ } }
    const tmp = document.createElement("canvas"); tmp.width = Math.round(v.width); tmp.height = Math.round(v.height);
    const ctx = tmp.getContext("2d"); ctx.fillStyle = "#F7F5EE"; ctx.fillRect(0, 0, tmp.width, tmp.height);
    task = pageObj.render({ canvasContext: ctx, viewport: v });
    try { await task.promise; } catch (e) { return; /* cancelado por outra página ou outro zoom */ }
    if (my !== rtok || z !== ztok) return;
    cv.width = tmp.width; cv.height = tmp.height; cv.getContext("2d", { willReadFrequently: true }).drawImage(tmp, 0, 0);
    resolveAuto(); if (tool === "swap") await ensureRuns(cur);
    if (my === rtok && z === ztok) drawOv();
  }
  async function showPage(k) {
    cur = k; const my = ++rtok; pno.textContent = "Página " + (k + 1) + " de " + n;
    const page = await pdfd.getPage(k + 1); if (my !== rtok) return;
    pageObj = page; const base = page.getViewport({ scale: 1 }); view = { w: base.width, h: base.height };
    zoomSizes(); drawOv(); await renderCanvas();
  }
  function zbarSync() {
    $("#zval").textContent = Math.round(zoom * 100) + "%"; $("#zout").disabled = zoom <= 0.5; $("#zin").disabled = zoom >= 3;
    $("#hand").className = "btn sm" + (hand ? "" : " sec"); $("#hand").setAttribute("aria-pressed", String(hand));
  }
  function setZoom(z, ax, ay) {
    z = Math.max(0.5, Math.min(3, Math.round(z * 100) / 100)); if (Math.abs(z - 1) < 0.04) z = 1; if (z === zoom) return;
    if (ax === undefined) { ax = sheet.clientWidth / 2; ay = Math.min(sheet.clientHeight, window.innerHeight) / 2; }
    const ow = pgw.offsetWidth || 1, oh = pgw.offsetHeight || 1, px = (sheet.scrollLeft + ax) / ow, py = (sheet.scrollTop + ay) / oh;
    zoom = z; sheet.classList.toggle("zoomed", z !== 1); zoomSizes(); drawOv();
    sheet.scrollLeft = px * pgw.offsetWidth - ax; sheet.scrollTop = py * pgw.offsetHeight - ay;
    zbarSync(); clearTimeout(zt); zt = setTimeout(renderCanvas, 160);
  }
  const STEPS = [0.5, 0.75, 1, 1.25, 1.5, 2, 2.5, 3];
  $("#zin").addEventListener("click", () => setZoom(STEPS.find((v) => v > zoom + 0.01) || 3));
  $("#zout").addEventListener("click", () => setZoom([...STEPS].reverse().find((v) => v < zoom - 0.01) || 0.5));
  $("#zval").addEventListener("click", () => setZoom(1)); $("#zfit").addEventListener("click", () => { setZoom(1); sheet.scrollLeft = 0; });
  $("#hand").addEventListener("click", () => { hand = !hand; zbarSync(); drawOv(); });
  sheet.addEventListener("wheel", (e) => { if (!e.ctrlKey) return; e.preventDefault(); const r = sheet.getBoundingClientRect(); setZoom(zoom * Math.exp(-e.deltaY * 0.0025), e.clientX - r.left, e.clientY - r.top); }, { passive: false });
  function mk(o) {
    const px = (v) => v * scale + "px"; let el;
    if (o.type === "text") { el = document.createElement("div"); el.className = "it tx"; el.textContent = o.text; el.style.fontSize = px(o.size); el.style.color = o.color; el.style.fontWeight = o.bold ? "700" : "400"; }
    else if (o.type === "img") { el = document.createElement("img"); el.className = "it"; el.src = o.url; el.alt = ""; el.draggable = false; }
    else if (o.type === "swap") {
      const bg = o.color && o.color[0] === "#" ? o.color : "#F7F5EE"; el = document.createElement("div"); el.className = "it sw"; el.style.background = bg;
      const sp = document.createElement("span"); sp.textContent = o.text; sp.style.left = px(o.bx - o.x); sp.style.top = px(o.by - o.size * 0.85 - o.y);
      sp.style.fontSize = px(o.size); sp.style.color = txtOn(bg); sp.style.fontWeight = o.bold ? "700" : "400"; el.append(sp);
    } else { el = document.createElement("div"); el.className = "it " + (o.type === "hl" ? "hl" : "bk"); el.style.background = o.type === "hl" ? o.color : (o.color && o.color[0] === "#" ? o.color : "#121212"); }
    el.dataset.id = o.id; el.style.left = px(o.x); el.style.top = px(o.y);
    if (o.type !== "text") { el.style.width = px(o.w); el.style.height = px(o.h); }
    if (o.type === "swap") el.style.height = px(o.h);
    if (o.id === sel) el.classList.add("sel");
    return el;
  }
  function drawOv() {
    ov.replaceChildren(...items.filter((o) => o.page === cur).map(mk), ...runEls());
    selbar.hidden = sel === null; warn.hidden = !items.some((o) => o.type === "cover");
    ov.style.touchAction = hand || tool === "hl" || tool === "redact" ? "none" : "pan-x pan-y"; ov.style.cursor = picking ? "crosshair" : hand ? "grab" : "";
  }
  function snap() { hist.push(items.map((o) => ({ ...o }))); if (hist.length > 60) hist.shift(); }
  function select(id) {
    sel = id; const o = get(id);
    if (o && o.type === "text") { txt.value = o.text; tcolor = o.color; bold = o.bold; syncCtl(); }
    drawOv();
  }
  function syncCtl() {
    $("#bold").setAttribute("aria-pressed", String(bold)); $("#bold").className = "btn sm " + (bold ? "" : "sec");
    document.querySelectorAll(".dots").forEach((d) => { const c = d.dataset.for === "text" ? tcolor : d.dataset.for === "box" ? bcolor : hcolor; d.querySelectorAll(".dotb").forEach((b) => b.classList.toggle("on", b.dataset.c.toUpperCase() === c.toUpperCase())); });
    document.querySelectorAll("[data-b]").forEach((b) => { const on = b.dataset.b.toUpperCase() === bcolor.toUpperCase(); b.classList.toggle("sec", !on); b.setAttribute("aria-pressed", String(on)); });
    $("#bsw").style.background = bcolor === "auto" ? "var(--soft)" : bcolor;
  }
  function add(o) { snap(); o.id = ++uid; o.page = cur; items.push(o); typed = false; select(o.id); }
  const pt = (e) => { const r = ov.getBoundingClientRect(); return [(e.clientX - r.left) / scale, (e.clientY - r.top) / scale]; };

  const ptrs = new Map(); let pinch = null;
  const pdist = () => { const [a, b] = [...ptrs.values()]; return Math.hypot(a[0] - b[0], a[1] - b[1]) || 1; };
  ov.addEventListener("pointerdown", (e) => {
    ptrs.set(e.pointerId, [e.clientX, e.clientY]);
    if (ptrs.size === 2) { if (drag && drag.box) drag.box.remove(); drag = null; pinch = { d0: pdist(), z0: zoom }; return; }
    const t = e.target.closest("[data-id]"), [x, y] = pt(e);
    if (picking) { pickAt(x, y); return; }
    if (hand) { drag = { mode: "pan", sx: e.clientX, sy: e.clientY, sl: sheet.scrollLeft, st: sheet.scrollTop }; ov.setPointerCapture(e.pointerId); ov.style.cursor = "grabbing"; return; }
    if (t) {
      const o = get(+t.dataset.id); if (sel !== o.id) { typed = false; select(o.id); }
      if (o.type === "swap") return;
      drag = { mode: "move", id: o.id, sx: x, sy: y, ox: o.x, oy: o.y, moved: false }; ov.setPointerCapture(e.pointerId); return;
    }
    if (tool === "hl" || tool === "redact") {
      const box = document.createElement("div"); box.className = "it " + (tool === "hl" ? "hl" : "bk"); box.style.opacity = ".6"; box.style.background = tool === "hl" ? hcolor : bcolor === "auto" ? "#8A8A8A" : bcolor; ov.append(box);
      drag = { mode: "rect", x0: x, y0: y, x1: x, y1: y, box }; ov.setPointerCapture(e.pointerId); return;
    }
    drag = { mode: "tap", x, y };
  });
  ov.addEventListener("pointermove", (e) => {
    if (ptrs.has(e.pointerId)) ptrs.set(e.pointerId, [e.clientX, e.clientY]);
    if (pinch) { if (ptrs.size >= 2) { const r = sheet.getBoundingClientRect(), [a, b] = [...ptrs.values()]; setZoom(pinch.z0 * pdist() / pinch.d0, (a[0] + b[0]) / 2 - r.left, (a[1] + b[1]) / 2 - r.top); } return; }
    if (!drag) return; const [x, y] = pt(e);
    if (drag.mode === "pan") { sheet.scrollLeft = drag.sl - (e.clientX - drag.sx); sheet.scrollTop = drag.st - (e.clientY - drag.sy); return; }
    if (drag.mode === "move") {
      const o = get(drag.id); if (!o) return;
      if (!drag.moved && Math.hypot(x - drag.sx, y - drag.sy) * scale > 4) { drag.moved = true; snap(); }
      if (!drag.moved) return;
      o.x = drag.ox + x - drag.sx; o.y = drag.oy + y - drag.sy;
      const el = ov.querySelector('[data-id="' + o.id + '"]'); if (el) { el.style.left = o.x * scale + "px"; el.style.top = o.y * scale + "px"; }
    } else if (drag.mode === "rect") {
      drag.x1 = Math.max(0, Math.min(view.w, x)); drag.y1 = Math.max(0, Math.min(view.h, y));
      const b = drag.box.style; b.left = Math.min(drag.x0, drag.x1) * scale + "px"; b.top = Math.min(drag.y0, drag.y1) * scale + "px"; b.width = Math.abs(drag.x1 - drag.x0) * scale + "px"; b.height = Math.abs(drag.y1 - drag.y0) * scale + "px";
    }
  });
  const lift = (e) => { ptrs.delete(e.pointerId); if (ptrs.size < 2) pinch = null; };
  ov.addEventListener("pointercancel", (e) => { lift(e); if (drag && drag.box) drag.box.remove(); drag = null; ov.style.cursor = hand ? "grab" : ""; });
  ov.addEventListener("pointerup", (e) => {
    lift(e); const d = drag; drag = null; if (!d) return;
    if (d.mode === "pan") { ov.style.cursor = "grab"; return; }
    if (d.mode === "rect") {
      d.box.remove(); const w = Math.abs(d.x1 - d.x0), h = Math.abs(d.y1 - d.y0);
      if (w * scale < 8 || h * scale < 6) return;
      const g = { x: Math.min(d.x0, d.x1), y: Math.min(d.y0, d.y1), w, h };
      add({ type: tool === "hl" ? "hl" : rmode(), ...g, color: tool === "hl" ? hcolor : boxColor(g) });
    } else if (d.mode === "tap") {
      if (tool === "swap") { sel = null; closeSw(); openRun(d.x, d.y); return; }
      if (sel !== null) { sel = null; txt.value = ""; drawOv(); return; }
      if (tool === "text") {
        const v = txt.value.trim();
        if (!v) { txt.focus(); say("Digite o texto primeiro e depois toque onde ele vai ficar."); return; }
        say(""); add({ type: "text", text: v, x: d.x, y: Math.max(0, d.y - 8), size: 16, color: tcolor, bold });
      }
    }
  });

  txt.addEventListener("input", () => { const o = get(sel); if (o && o.type === "text") { if (!typed) { snap(); typed = true; } o.text = txt.value; drawOv(); } });
  $("#bold").addEventListener("click", () => { bold = !bold; const o = get(sel); if (o && o.type === "text") { snap(); o.bold = bold; drawOv(); } syncCtl(); });
  document.querySelectorAll(".dots").forEach((d) => d.addEventListener("click", (e) => {
    const b = e.target.closest(".dotb"); if (!b) return; const c = b.dataset.c, o = get(sel);
    if (d.dataset.for === "box") { setBox(c.toUpperCase()); return; }
    if (d.dataset.for === "text") { tcolor = c; if (o && o.type === "text") { snap(); o.color = c; } } else { hcolor = c; if (o && o.type === "hl") { snap(); o.color = c; } }
    syncCtl(); drawOv();
  }));
  document.querySelectorAll(".tools2 button").forEach((b) => b.addEventListener("click", async () => {
    tool = b.dataset.t; document.querySelectorAll(".tools2 button").forEach((x) => x.setAttribute("aria-selected", String(x === b)));
    document.querySelectorAll(".pane").forEach((p) => { p.hidden = p.dataset.p !== tool; }); say(""); picking = false; $("#bpick").setAttribute("aria-pressed", "false"); ov.style.cursor = ""; closeSw(); drawOv();
    if (tool === "swap" && pdfd) { await ensureRuns(cur); drawOv(); }
  }));
  // cor do Cobrir e do Tarjar
  document.querySelectorAll("[data-b]").forEach((b) => b.addEventListener("click", () => setBox(b.dataset.b === "auto" ? "auto" : b.dataset.b)));
  $("#bhex").addEventListener("input", () => {
    let v = $("#bhex").value.trim().replace(/^#/, ""); if (/^[0-9a-f]{3}$/i.test(v)) v = v.replace(/./g, "$&$&");
    if (/^[0-9a-f]{6}$/i.test(v)) setBox("#" + v.toUpperCase(), true); else $("#bsw").style.background = "transparent";
  });
  $("#bpick").addEventListener("click", () => {
    picking = !picking; $("#bpick").setAttribute("aria-pressed", String(picking)); ov.style.cursor = picking ? "crosshair" : "";
    say(picking ? "Toque na página no ponto da cor que quer pegar." : "");
  });
  // trocar texto
  $("#swok").addEventListener("click", doSwap); $("#swcancel").addEventListener("click", () => { closeSw(); drawOv(); });
  $("#swnew").addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); doSwap(); } });
  $("#fr").addEventListener("toggle", findAll); $("#fnd").addEventListener("input", () => { clearTimeout(ft); ft = setTimeout(findAll, 250); });
  $("#fall").addEventListener("click", () => replaceHits(false)); $("#fone").addEventListener("click", () => replaceHits(true));
  const scaleSel = (f) => {
    const o = get(sel); if (!o) return; snap();
    if (o.type === "text" || o.type === "swap") o.size = Math.max(6, Math.min(120, o.size * f));
    else { const cx = o.x + o.w / 2, cy = o.y + o.h / 2; o.w *= f; o.h *= f; o.x = cx - o.w / 2; o.y = cy - o.h / 2; }
    drawOv();
  };
  $("#smaller").addEventListener("click", () => scaleSel(0.9)); $("#bigger").addEventListener("click", () => scaleSel(1.1));
  $("#remove").addEventListener("click", () => { snap(); items = items.filter((o) => o.id !== sel); sel = null; txt.value = ""; drawOv(); });
  $("#undo").addEventListener("click", () => { if (!hist.length) { say("Nada para desfazer."); return; } items = hist.pop(); if (!get(sel)) sel = null; say(""); drawOv(); });
  $("#prev").addEventListener("click", () => { if (cur > 0) { sel = null; closeSw(); showPage(cur - 1); } });
  $("#next").addEventListener("click", () => { if (cur < n - 1) { sel = null; closeSw(); showPage(cur + 1); } });
  let rz = 0; window.addEventListener("resize", () => { clearTimeout(rz); rz = setTimeout(() => { if (pdfd && !ed.hidden) showPage(cur); }, 250); });

  // imagem
  $("#addimg").addEventListener("click", () => $("#imgfile").click());
  $("#imgfile").addEventListener("change", async (e) => {
    const f = e.target.files[0]; e.target.value = ""; if (!f) return;
    try {
      const bmp = await createImageBitmap(f), m = Math.min(1, 1600 / Math.max(bmp.width, bmp.height)), c = document.createElement("canvas");
      c.width = Math.max(1, Math.round(bmp.width * m)); c.height = Math.max(1, Math.round(bmp.height * m)); c.getContext("2d").drawImage(bmp, 0, 0, c.width, c.height);
      const jpg = f.type === "image/jpeg", blob = await canvasToBlob(c, jpg ? "image/jpeg" : "image/png", 0.9);
      const w = Math.min(view.w * 0.4, c.width), h = w * c.height / c.width;
      add({ type: "img", mime: jpg ? "jpg" : "png", bytes: new Uint8Array(await blob.arrayBuffer()), url: URL.createObjectURL(blob), x: (view.w - w) / 2, y: (view.h - h) / 2, w, h }); say("");
    } catch (er) { say("Não consegui abrir essa imagem.", true); }
  });
  // assinatura
  const pc = pad.getContext("2d"); let pen = null, inked = false;
  pc.lineWidth = 5; pc.lineCap = "round"; pc.lineJoin = "round"; pc.strokeStyle = "#1E1A16";
  const pp = (e) => { const r = pad.getBoundingClientRect(); return [(e.clientX - r.left) * pad.width / r.width, (e.clientY - r.top) * pad.height / r.height]; };
  pad.addEventListener("pointerdown", (e) => { pen = pp(e); inked = true; pad.setPointerCapture(e.pointerId); pc.beginPath(); pc.moveTo(pen[0], pen[1]); pc.lineTo(pen[0] + 0.1, pen[1]); pc.stroke(); });
  pad.addEventListener("pointermove", (e) => { if (!pen) return; const q = pp(e); pc.beginPath(); pc.moveTo(pen[0], pen[1]); pc.lineTo(q[0], q[1]); pc.stroke(); pen = q; });
  ["pointerup", "pointercancel"].forEach((ev) => pad.addEventListener(ev, () => { pen = null; }));
  $("#padclear").addEventListener("click", () => { pc.clearRect(0, 0, pad.width, pad.height); inked = false; });
  $("#padok").addEventListener("click", async () => {
    if (!inked) { say("Desenhe a assinatura antes.", true); return; }
    const d = pc.getImageData(0, 0, pad.width, pad.height).data; let x0 = pad.width, y0 = pad.height, x1 = -1, y1 = -1;
    for (let y = 0; y < pad.height; y++) for (let x = 0; x < pad.width; x++) if (d[(y * pad.width + x) * 4 + 3] > 8) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    if (x1 < 0) { say("Desenhe a assinatura antes.", true); return; }
    const c = document.createElement("canvas"); c.width = x1 - x0 + 1; c.height = y1 - y0 + 1; c.getContext("2d").drawImage(pad, x0, y0, c.width, c.height, 0, 0, c.width, c.height);
    const blob = await canvasToBlob(c, "image/png"), w = Math.min(view.w * 0.35, 150), h = w * c.height / c.width;
    add({ type: "img", mime: "png", bytes: new Uint8Array(await blob.arrayBuffer()), url: URL.createObjectURL(blob), x: (view.w - w) / 2, y: (view.h - h) / 2, w, h }); say("");
  });

  setupDrop(drop, input, async (files) => {
    const f = files[0]; if (!f) return;
    if (!/\.pdf$/i.test(f.name) && f.type !== "application/pdf") { say("“" + f.name + "” não é um PDF.", true); return; }
    say("Lendo o arquivo…"); res.replaceChildren();
    try {
      const d = await openPdf(f); const lib = await pdfJs();
      pdfd = await lib.getDocument({ data: new Uint8Array(await f.arrayBuffer()) }).promise;
      file = f; n = d.getPageCount(); items = []; hist = []; sel = null; cur = 0; runs = {}; zoom = 1; sheet.classList.remove("zoomed"); zbarSync(); closeSw(); fhits = [];
      info.textContent = f.name + " · " + n + " página" + (n === 1 ? "" : "s") + " · " + fmtSize(f.size);
      drop.hidden = true; ed.hidden = false; say(""); await showPage(0);
    } catch (e) { file = null; pdfd = null; ed.hidden = true; drop.hidden = false; say(e.message || "Não consegui abrir este PDF.", true); }
  });

  syncCtl(); zbarSync();
  // ---- criar o PDF ----
  const hex = (c, rgb) => rgb(parseInt(c.slice(1, 3), 16) / 255, parseInt(c.slice(3, 5), 16) / 255, parseInt(c.slice(5, 7), 16) / 255);
  async function build() {
    const L = await pdfLib(), { PDFDocument, StandardFonts, rgb, degrees } = L, lib = await pdfJs();
    const src = await openPdf(file), out = await PDFDocument.create();
    const fReg = await out.embedFont(StandardFonts.Helvetica), fBold = await out.embedFont(StandardFonts.HelveticaBold);
    const safe = (font, s) => Array.from(s).map((ch) => { try { font.encodeText(ch); return ch; } catch (e) { return "?"; } }).join("");
    for (let k = 0; k < n; k++) {
      const mine = items.filter((o) => o.page === k), reds = mine.filter((o) => o.type === "redact" || o.type === "swap");
      const pjs = await pdfd.getPage(k + 1), base = pjs.getViewport({ scale: 1 });
      let page, map, rot;
      if (!reds.length) {
        const [c] = await out.copyPages(src, [k]); page = out.addPage(c);
        rot = ((pjs.rotate % 360) + 360) % 360; map = (x, y) => base.convertToPdfPoint(x, y);
      } else {
        const s = Math.max(1.5, Math.min(3, 2600 / Math.max(base.width, base.height))), v = pjs.getViewport({ scale: s });
        const c = document.createElement("canvas"); c.width = Math.round(v.width); c.height = Math.round(v.height);
        const ctx = c.getContext("2d"); ctx.fillStyle = "#FFFFFF"; ctx.fillRect(0, 0, c.width, c.height);
        await pjs.render({ canvasContext: ctx, viewport: v }).promise;
        reds.forEach((r) => { r.rc = r.color && r.color[0] === "#" ? r.color : modeColor(ctx, ring(s, r.x, r.y, r.w, r.h)); });
        reds.forEach((r) => { ctx.fillStyle = r.rc; ctx.fillRect(r.x * s, r.y * s, r.w * s, r.h * s); });
        const jb = await canvasToBlob(c, "image/jpeg", 0.85), img = await out.embedJpg(new Uint8Array(await jb.arrayBuffer()));
        page = out.addPage([base.width, base.height]); page.drawImage(img, { x: 0, y: 0, width: base.width, height: base.height });
        rot = 0; map = (x, y) => [x, base.height - y];
        // camada de texto invisível só com o que não foi tarjado, para continuar selecionável
        const tc = await pjs.getTextContent(), U = lib.Util;
        page.pushOperators(L.pushGraphicsState(), L.setTextRenderingMode(L.TextRenderingMode.Invisible));
        for (const it of tc.items) {
          if (!it.str || !it.str.trim()) continue;
          const t = U.transform(base.transform, it.transform), fs = Math.hypot(t[2], t[3]), ang = Math.atan2(t[1], t[0]), W = it.width * base.scale;
          if (!(fs > 0.5) || !(W > 0)) continue;
          const text = safe(fReg, it.str), chars = Array.from(text), tot = fReg.widthOfTextAtSize(text, fs) || 1, co = Math.cos(ang), si = Math.sin(ang);
          // caixa de cada letra no sistema da página (serve para texto em qualquer ângulo); se encosta na tarja, a letra fica de fora
          const hit = (a, b) => {
            const xs = [], ys = [];
            [[a, 0.75], [a, -0.2], [b, 0.75], [b, -0.2]].forEach(([d, up]) => { xs.push(t[4] + d * co + si * fs * up); ys.push(t[5] + d * si - co * fs * up); });
            const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys), area = Math.max(1e-6, (x1 - x0) * (y1 - y0));
            return reds.some((r) => { const ox = Math.min(x1, r.x + r.w + 1) - Math.max(x0, r.x - 1), oy = Math.min(y1, r.y + r.h + 1) - Math.max(y0, r.y - 1); return ox > 0 && oy > 0 && ox * oy > area * 0.3; });
          };
          const segs = []; let run = null, acc = 0;
          chars.forEach((c, i) => {
            const w = fReg.widthOfTextAtSize(c, fs) / tot * W, d0 = acc; acc += w;
            if (hit(d0, acc)) { if (run) { segs.push(run); run = null; } } else { if (!run) run = { a: i, d0 }; run.b = i + 1; run.d1 = acc; }
          });
          if (run) segs.push(run);
          for (const sg of segs) {
            const part = chars.slice(sg.a, sg.b).join(""); if (!part.trim()) continue;
            const have = fReg.widthOfTextAtSize(part, fs) || 1, size = fs * Math.max(0.6, Math.min(1.4, (sg.d1 - sg.d0) / have));
            const [px, py] = map(t[4] + sg.d0 * co, t[5] + sg.d0 * si);
            page.drawText(part, { x: px, y: py, size, font: fReg, rotate: degrees(-ang * 180 / Math.PI) });
          }
        }
        page.pushOperators(L.popGraphicsState());
      }
      for (const o of mine) {
        if (o.type === "redact") continue;
        if (o.type === "swap") {
          if (o.text.trim()) { const f = o.bold ? fBold : fReg, [x, y] = map(o.bx, o.by); page.drawText(safe(f, o.text), { x, y, size: o.size, font: f, color: hex(txtOn(o.rc), rgb) }); }
          continue;
        }
        if (o.type === "text") {
          const f = o.bold ? fBold : fReg, [x, y] = map(o.x, o.y + o.size * 0.85);
          page.drawText(safe(f, o.text), { x, y, size: o.size, font: f, color: hex(o.color, rgb), rotate: degrees(rot) });
        } else if (o.type === "img") {
          const im = o.mime === "jpg" ? await out.embedJpg(o.bytes) : await out.embedPng(o.bytes), [x, y] = map(o.x, o.y + o.h);
          page.drawImage(im, { x, y, width: o.w, height: o.h, rotate: degrees(rot) });
        } else {
          const [x, y] = map(o.x, o.y + o.h);
          page.drawRectangle({ x, y, width: o.w, height: o.h, color: o.type === "hl" ? hex(o.color, rgb) : o.color && o.color[0] === "#" ? hex(o.color, rgb) : rgb(0.07, 0.07, 0.07), opacity: o.type === "hl" ? 0.45 : 1, rotate: degrees(rot) });
        }
      }
    }
    return pdfBlob(await out.save());
  }
  go.addEventListener("click", async () => {
    if (!items.length) { say("Faça alguma alteração antes de criar o PDF.", true); return; }
    go.disabled = true; res.replaceChildren(); say(items.some((o) => o.type === "redact" || o.type === "swap") ? "Criando… trocar ou tarjar de verdade leva alguns segundos." : "Criando…");
    try {
      const blob = await build(), name = baseName(file.name) + "-editado.pdf";
      const b = document.createElement("button"); b.className = "btn"; b.textContent = "Baixar"; b.onclick = () => download(blob, name);
      res.append(pdfRow(name, fmtSize(blob.size), [b]));
      say(items.some((o) => o.type === "cover") ? "Pronto. Atenção: onde você usou Cobrir, o texto original continua no arquivo." : "Pronto.");
    } catch (e) { say(e.message || "Erro ao criar o PDF.", true); }
    go.disabled = false;
  });
};
