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
