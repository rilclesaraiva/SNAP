// Juntar e dividir PDF no navegador, com a biblioteca pdf-lib (carregada só quando alguém usa).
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
// "1-3, 5, 8-10" -> [0,1,2,4,7,8,9] (índices a partir de 0, na ordem digitada). Lança erro com mensagem para a pessoa.
window.pdfParseRanges = function (text, total) {
  const parts = String(text).split(/[,;\s]+/).filter(Boolean);
  if (!parts.length) throw new Error("Digite as páginas que quer. Exemplo: 1-3, 5.");
  const out = [];
  for (const p of parts) {
    const m = /^(\d+)(?:-(\d+))?$/.exec(p);
    if (!m) throw new Error("Não entendi “" + p + "”. Use números e hífen, como 1-3, 5.");
    const a = +m[1], b = m[2] ? +m[2] : a;
    if (a < 1 || b < 1 || a > total || b > total) throw new Error("O PDF tem " + total + " página" + (total === 1 ? "" : "s") + ". Confira “" + p + "”.");
    if (b < a) throw new Error("Intervalo invertido em “" + p + "”. Use do menor para o maior.");
    for (let i = a; i <= b; i++) out.push(i - 1);
  }
  return out;
};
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

window.initPdfMerge = function () {
  const drop = $("#drop"), input = $("#file"), list = $("#list"), go = $("#go"), clear = $("#clear"), msg = $("#msg"), res = $("#res");
  let items = []; // { file, pages }
  function say(t, err) { msg.textContent = t || ""; msg.className = "note" + (err ? " err" : ""); }
  function draw() {
    list.replaceChildren(...items.map((it, i) => pdfRow(it.file.name, it.pages + " página" + (it.pages === 1 ? "" : "s") + " · " + fmtSize(it.file.size), [
      smallBtn("↑", "Subir", () => { if (i > 0) { [items[i - 1], items[i]] = [items[i], items[i - 1]]; draw(); } }),
      smallBtn("↓", "Descer", () => { if (i < items.length - 1) { [items[i + 1], items[i]] = [items[i], items[i + 1]]; draw(); } }),
      smallBtn("✕", "Tirar da lista", () => { items.splice(i, 1); draw(); }),
    ])));
    go.hidden = items.length < 2; clear.hidden = items.length === 0;
    go.disabled = false; res.replaceChildren();
    say(items.length === 1 ? "Escolha mais um PDF para juntar." : "");
  }
  setupDrop(drop, input, async (files) => {
    say("Lendo os arquivos…");
    for (const f of files) {
      if (!/\.pdf$/i.test(f.name) && f.type !== "application/pdf") { say("“" + f.name + "” não é um PDF.", true); continue; }
      try { const d = await openPdf(f); items.push({ file: f, pages: d.getPageCount() }); }
      catch (e) { say("“" + f.name + "”: " + e.message, true); }
    }
    const err = msg.className.includes("err") ? msg.textContent : "";
    draw(); if (err) say(err, true);
  });
  clear.addEventListener("click", () => { items = []; draw(); });
  go.addEventListener("click", async () => {
    go.disabled = true; say("Juntando…");
    try {
      const { PDFDocument } = await pdfLib();
      const out = await PDFDocument.create();
      for (const it of items) {
        const d = await openPdf(it.file);
        (await out.copyPages(d, d.getPageIndices())).forEach((p) => out.addPage(p));
      }
      const blob = pdfBlob(await out.save());
      const total = out.getPageCount();
      res.replaceChildren(pdfRow("juntado.pdf", total + " páginas · " + fmtSize(blob.size), [(() => { const b = document.createElement("button"); b.className = "btn"; b.textContent = "Baixar"; b.onclick = () => download(blob, "juntado.pdf"); return b; })()]));
      say("Pronto. Seus " + items.length + " arquivos viraram um só.");
    } catch (e) { say(e.message || "Erro ao juntar.", true); }
    go.disabled = false;
  });
};

window.initPdfSplit = function () {
  const drop = $("#drop"), input = $("#file"), opts = $("#opts"), info = $("#info"), go = $("#go"), msg = $("#msg"), res = $("#res"), all = $("#all");
  const thumbs = $("#thumbs"), rangesEl = $("#ranges"), addr = $("#addr"), merge1 = $("#merge1"), merge2 = $("#merge2"), count = $("#count");
  const pagesEl = $("#pages"), selbox = $("#selbox"), selall = $("#selall"), selnone = $("#selnone");
  const panes = { range: $("#pane-range"), pages: $("#pane-pages") }, tabBtns = document.querySelectorAll(".tabs button");
  let file = null, pdfd = null, n = 0, gen = 0, batch = makeBatch(), tab = "pages", ranges = [], sel = [], cells = [], io = null, queue = [], busy = false;
  const pm = () => document.querySelector('input[name="pm"]:checked').value;
  const picking = () => tab === "pages" && pm() === "sel";
  const seq = (a, b) => { const o = []; for (let i = a; i <= b; i++) o.push(i); return o; };
  function say(t, err) { msg.textContent = t || ""; msg.className = "note" + (err ? " err" : ""); }
  function fmtSel(a) {
    const out = [];
    for (let i = 0; i < a.length;) { let j = i; while (j + 1 < a.length && a[j + 1] === a[j] + 1) j++; out.push(j > i ? (a[i] + 1) + "-" + (a[j] + 1) : String(a[i] + 1)); i = j + 1; }
    return out.join(", ");
  }
  function unique(files) {
    const seen = {};
    return files.map((f) => { const k = seen[f.name] = (seen[f.name] || 0) + 1; return k === 1 ? f : { ...f, name: f.name.replace(/\.pdf$/, "-" + k + ".pdf") }; });
  }
  // O que vai ser gerado, conforme a aba e as opções. Devolve { files:[{name, idx}] } ou { error }.
  function plan() {
    const base = baseName(file.name);
    if (tab === "range") {
      for (let i = 0; i < ranges.length; i++) {
        const r = ranges[i];
        if (!(Number.isInteger(r.from) && Number.isInteger(r.to) && r.from >= 1 && r.to <= n && r.from <= r.to)) return { error: "Confira o intervalo " + (i + 1) + ": use páginas de 1 a " + n + ", da menor para a maior." };
      }
      const parts = ranges.map((r) => ({ idx: seq(r.from - 1, r.to - 1), tag: r.from === r.to ? "pagina-" + r.from : "paginas-" + r.from + "-" + r.to }));
      if (merge1.checked && parts.length > 1) return { files: [{ name: base + "-intervalos.pdf", idx: parts.flatMap((p) => p.idx) }] };
      return { files: unique(parts.map((p) => ({ name: base + "-" + p.tag + ".pdf", idx: p.idx }))) };
    }
    if (pm() === "all") return { files: seq(0, n - 1).map((i) => ({ name: base + "-pagina-" + (i + 1) + ".pdf", idx: [i] })) };
    if (!sel.length) return { error: "Toque nas páginas que quer extrair." };
    if (merge2.checked && sel.length > 1) return { files: [{ name: base + "-paginas.pdf", idx: sel.slice() }] };
    return { files: sel.map((i) => ({ name: base + "-pagina-" + (i + 1) + ".pdf", idx: [i] })) };
  }
  function refresh() {
    const p = plan();
    count.className = "note" + (p.error ? " err" : "");
    count.textContent = p.error || (p.files.length === 1 ? "1 PDF será criado." : p.files.length + " PDFs serão criados.");
    go.disabled = !!p.error;
    const used = new Set();
    if (tab === "range") ranges.forEach((r) => { if (Number.isInteger(r.from) && Number.isInteger(r.to)) for (let i = r.from; i <= r.to; i++) used.add(i - 1); });
    else if (pm() === "all") seq(0, n - 1).forEach((i) => used.add(i));
    else sel.forEach((i) => used.add(i));
    cells.forEach((c, i) => { c.classList.toggle("on", used.has(i)); c.setAttribute("aria-pressed", picking() ? String(used.has(i)) : "false"); });
  }
  function drawRanges() {
    rangesEl.replaceChildren(...ranges.map((r, i) => {
      const el = document.createElement("div"); el.className = "rng";
      el.innerHTML = '<b></b><label>de <input type="number" inputmode="numeric" min="1"></label><label>até <input type="number" inputmode="numeric" min="1"></label>';
      $("b", el).textContent = "Intervalo " + (i + 1);
      const [a, b] = el.querySelectorAll("input");
      a.max = b.max = n; a.value = r.from; b.value = r.to;
      a.addEventListener("input", () => { r.from = a.value === "" ? NaN : +a.value; refresh(); });
      b.addEventListener("input", () => { r.to = b.value === "" ? NaN : +b.value; refresh(); });
      if (ranges.length > 1) el.append(smallBtn("✕", "Tirar o intervalo " + (i + 1), () => { ranges.splice(i, 1); drawRanges(); refresh(); }));
      return el;
    }));
  }
  function setTab(t) {
    tab = t;
    tabBtns.forEach((b) => b.setAttribute("aria-selected", String(b.dataset.m === t)));
    panes.range.hidden = t !== "range"; panes.pages.hidden = t !== "pages";
    selbox.hidden = pm() !== "sel"; thumbs.classList.toggle("pick", picking()); refresh();
  }
  tabBtns.forEach((b) => b.addEventListener("click", () => setTab(b.dataset.m)));
  document.querySelectorAll('input[name="pm"]').forEach((r) => r.addEventListener("change", () => setTab(tab)));
  [merge1, merge2].forEach((c) => c.addEventListener("change", refresh));
  addr.addEventListener("click", () => {
    const last = ranges[ranges.length - 1];
    ranges.push({ from: Math.min(n, last && Number.isInteger(last.to) ? last.to + 1 : 1), to: n }); drawRanges(); refresh();
  });
  function syncText() { pagesEl.value = fmtSel(sel); }
  pagesEl.addEventListener("input", () => {
    try { sel = pagesEl.value.trim() ? [...new Set(window.pdfParseRanges(pagesEl.value, n))] : []; refresh(); }
    catch (e) { count.className = "note err"; count.textContent = e.message; go.disabled = true; }
  });
  selall.addEventListener("click", () => { sel = seq(0, n - 1); syncText(); refresh(); });
  selnone.addEventListener("click", () => { sel = []; syncText(); refresh(); });

  // Miniaturas: só desenha as que aparecem na tela (PDFs grandes não travam).
  async function pump() {
    if (busy) return; busy = true;
    const my = gen;
    while (queue.length && my === gen) {
      const cv = queue.shift();
      try {
        const page = await pdfd.getPage(+cv.dataset.p + 1), v1 = page.getViewport({ scale: 1 });
        const v = page.getViewport({ scale: (150 * Math.min(window.devicePixelRatio || 1, 2)) / v1.width });
        cv.width = Math.round(v.width); cv.height = Math.round(v.height);
        const ctx = cv.getContext("2d"); ctx.fillStyle = "#F7F5EE"; ctx.fillRect(0, 0, cv.width, cv.height);
        await page.render({ canvasContext: ctx, viewport: v }).promise;
      } catch (e) { /* miniatura falhou: o número da página continua aparecendo */ }
    }
    busy = false;
  }
  function buildThumbs() {
    if (io) io.disconnect(); queue = []; cells = [];
    thumbs.scrollTop = 0;
    thumbs.replaceChildren(...seq(0, n - 1).map((i) => {
      const c = document.createElement("button"); c.type = "button"; c.className = "th"; c.setAttribute("aria-label", "Página " + (i + 1));
      c.innerHTML = '<canvas width="150" height="212"></canvas><span></span>'; $("span", c).textContent = i + 1;
      c.addEventListener("click", () => {
        if (!picking()) return;
        const k = sel.indexOf(i); if (k >= 0) sel.splice(k, 1); else sel.push(i);
        syncText(); refresh();
      });
      cells.push(c); return c;
    }));
    if (!pdfd || !("IntersectionObserver" in window)) return;
    io = new IntersectionObserver((es) => { es.forEach((e) => { if (e.isIntersecting) { io.unobserve(e.target); queue.push($("canvas", e.target)); } }); pump(); }, { root: thumbs, rootMargin: "300px" });
    cells.forEach((c, i) => { $("canvas", c).dataset.p = i; io.observe(c); });
  }

  setupDrop(drop, input, async (files) => {
    const f = files[0]; if (!f) return;
    if (!/\.pdf$/i.test(f.name) && f.type !== "application/pdf") { say("“" + f.name + "” não é um PDF.", true); return; }
    say("Lendo o arquivo…"); res.replaceChildren(); all.hidden = true; gen++;
    try {
      const d = await openPdf(f); file = f; n = d.getPageCount(); pdfd = null;
      try { const lib = await pdfJs(); pdfd = await lib.getDocument({ data: new Uint8Array(await f.arrayBuffer()) }).promise; } catch (e) { pdfd = null; }
      info.textContent = f.name + " · " + n + " página" + (n === 1 ? "" : "s") + " · " + fmtSize(f.size);
      ranges = [{ from: 1, to: n }]; sel = []; pagesEl.value = ""; merge1.checked = merge2.checked = false;
      document.querySelector('input[name="pm"][value="sel"]').checked = true;
      drawRanges(); buildThumbs(); setTab("pages");
      opts.hidden = false; say(pdfd ? "" : "Não consegui carregar a visualização das páginas, mas dá para dividir normalmente.");
    } catch (e) { file = null; opts.hidden = true; say(e.message, true); }
  });

  go.addEventListener("click", async () => {
    if (!file) return;
    const p = plan(); if (p.error) { say(p.error, true); return; }
    go.disabled = true; res.replaceChildren(); all.hidden = true; batch = makeBatch();
    try {
      const { PDFDocument } = await pdfLib();
      const src = await openPdf(file), out = [];
      for (let k = 0; k < p.files.length; k++) {
        say("Gerando " + (k + 1) + " de " + p.files.length + "…");
        const doc = await PDFDocument.create();
        (await doc.copyPages(src, p.files[k].idx)).forEach((pg) => doc.addPage(pg));
        out.push({ name: p.files[k].name, pages: p.files[k].idx.length, blob: pdfBlob(await doc.save()) });
      }
      out.forEach((r) => {
        const b = document.createElement("button"); b.className = "btn"; b.textContent = "Baixar"; b.onclick = () => download(r.blob, r.name);
        res.append(pdfRow(r.name, r.pages + " página" + (r.pages === 1 ? "" : "s") + " · " + fmtSize(r.blob.size), [b])); batch.add(r.blob, r.name);
      });
      all.hidden = out.length < 2; say("Pronto. " + (out.length === 1 ? "1 arquivo gerado." : out.length + " arquivos gerados."));
    } catch (e) { say(e.message || "Erro ao dividir.", true); }
    refresh();
  });
  all.addEventListener("click", () => batch.all());
};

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

// ---- Organizar PDF: girar, apagar e reordenar páginas ----
window.initPdfOrganize = function () {
  const drop = $("#drop"), input = $("#file"), opts = $("#opts"), info = $("#info"), grid = $("#grid"), go = $("#go"), msg = $("#msg"), res = $("#res"), count = $("#count");
  let file = null, pdfd = null, n = 0, gen = 0, pages = [], io = null, queue = [], busy = false;
  function say(t, err) { msg.textContent = t || ""; msg.className = "note" + (err ? " err" : ""); }
  async function pump() {
    if (busy) return; busy = true;
    const my = gen;
    while (queue.length && my === gen) {
      const p = queue.shift(), rot = p.rot;
      try {
        const page = await pdfd.getPage(p.i + 1), r = (page.rotate + rot) % 360, v1 = page.getViewport({ scale: 1, rotation: r });
        const v = page.getViewport({ scale: (170 * Math.min(window.devicePixelRatio || 1, 2)) / Math.max(v1.width, v1.height), rotation: r });
        p.cv.width = Math.round(v.width); p.cv.height = Math.round(v.height);
        const ctx = p.cv.getContext("2d"); ctx.fillStyle = "#F7F5EE"; ctx.fillRect(0, 0, p.cv.width, p.cv.height);
        await page.render({ canvasContext: ctx, viewport: v }).promise;
        p.shown = rot;
      } catch (e) { /* a miniatura falhou; o número continua aparecendo */ }
    }
    busy = false;
  }
  function want(p) { if (pdfd && p.vis && p.shown !== p.rot && !queue.includes(p)) { queue.push(p); pump(); } }
  function paint() {
    const kept = pages.filter((p) => !p.del).length;
    pages.forEach((p, k) => {
      p.el.classList.toggle("gone", p.del);
      $(".pn", p.el).textContent = (k + 1) + (p.rot ? " · " + p.rot + "°" : "");
      p.btns.left.disabled = k === 0; p.btns.right.disabled = k === pages.length - 1;
      p.btns.del.textContent = p.del ? "↩" : "✕"; p.btns.del.setAttribute("aria-label", p.del ? "Voltar a página" : "Tirar a página");
      p.btns.rot.disabled = p.del;
    });
    grid.replaceChildren(...pages.map((p) => p.el));
    count.className = "note" + (kept ? "" : " err");
    count.textContent = kept ? "O PDF novo terá " + kept + " de " + n + " página" + (n === 1 ? "" : "s") + "." : "Mantenha pelo menos uma página.";
    go.disabled = !kept;
  }
  function make(i) {
    const p = { i, rot: 0, del: false, vis: false, shown: -1 };
    const el = document.createElement("div"); el.className = "th pg";
    el.innerHTML = '<div class="pgbox"><canvas width="120" height="170"></canvas></div><div class="pn"></div><div class="acts"></div>';
    p.el = el; p.cv = $("canvas", el);
    const mk = (t, label, fn) => { const b = smallBtn(t, label, fn); return b; };
    p.btns = {
      left: mk("‹", "Mover para antes", () => { const k = pages.indexOf(p); if (k > 0) { [pages[k - 1], pages[k]] = [pages[k], pages[k - 1]]; paint(); } }),
      rot: mk("↻", "Girar a página", () => { p.rot = (p.rot + 90) % 360; want(p); paint(); }),
      del: mk("✕", "Tirar a página", () => { p.del = !p.del; paint(); }),
      right: mk("›", "Mover para depois", () => { const k = pages.indexOf(p); if (k < pages.length - 1) { [pages[k + 1], pages[k]] = [pages[k], pages[k + 1]]; paint(); } }),
    };
    $(".acts", el).append(p.btns.left, p.btns.rot, p.btns.del, p.btns.right);
    return p;
  }
  function build() {
    if (io) io.disconnect(); queue = [];
    pages = Array.from({ length: n }, (_, i) => make(i));
    paint(); grid.scrollTop = 0;
    if (!pdfd || !("IntersectionObserver" in window)) return;
    io = new IntersectionObserver((es) => es.forEach((e) => { const p = pages.find((x) => x.el === e.target); if (p && e.isIntersecting) { p.vis = true; io.unobserve(e.target); want(p); } }), { root: grid, rootMargin: "300px" });
    pages.forEach((p) => io.observe(p.el));
  }
  $("#rotall").addEventListener("click", () => { pages.forEach((p) => { p.rot = (p.rot + 90) % 360; want(p); }); paint(); });
  $("#reset").addEventListener("click", () => { pages.sort((a, b) => a.i - b.i); pages.forEach((p) => { p.rot = 0; p.del = false; want(p); }); paint(); });

  setupDrop(drop, input, async (files) => {
    const f = files[0]; if (!f) return;
    if (!/\.pdf$/i.test(f.name) && f.type !== "application/pdf") { say("“" + f.name + "” não é um PDF.", true); return; }
    say("Lendo o arquivo…"); res.replaceChildren(); gen++;
    try {
      const d = await openPdf(f); file = f; n = d.getPageCount(); pdfd = null;
      try { const lib = await pdfJs(); pdfd = await lib.getDocument({ data: new Uint8Array(await f.arrayBuffer()) }).promise; } catch (e) { pdfd = null; }
      info.textContent = f.name + " · " + n + " página" + (n === 1 ? "" : "s") + " · " + fmtSize(f.size);
      build(); opts.hidden = false; say(pdfd ? "" : "Não consegui carregar a visualização das páginas, mas dá para organizar normalmente.");
    } catch (e) { file = null; opts.hidden = true; say(e.message, true); }
  });

  go.addEventListener("click", async () => {
    if (!file) return;
    go.disabled = true; res.replaceChildren(); say("Criando o PDF…");
    try {
      const { PDFDocument, degrees } = await pdfLib();
      const src = await openPdf(file), out = await PDFDocument.create(), keep = pages.filter((p) => !p.del);
      const copied = await out.copyPages(src, keep.map((p) => p.i));
      copied.forEach((c, k) => { const pg = out.addPage(c); if (keep[k].rot) pg.setRotation(degrees((pg.getRotation().angle + keep[k].rot) % 360)); });
      const blob = pdfBlob(await out.save()), name = baseName(file.name) + "-organizado.pdf";
      const b = document.createElement("button"); b.className = "btn"; b.textContent = "Baixar"; b.onclick = () => download(blob, name);
      res.append(pdfRow(name, keep.length + " página" + (keep.length === 1 ? "" : "s") + " · " + fmtSize(blob.size), [b]));
      say("Pronto.");
    } catch (e) { say(e.message || "Erro ao criar o PDF.", true); }
    paint();
  });
};
