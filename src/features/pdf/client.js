// Juntar e dividir PDF no navegador, com a biblioteca pdf-lib (carregada só quando alguém usa).
const PDFLIB_URL = "https://cdn.jsdelivr.net/npm/pdf-lib@1.17.1/dist/pdf-lib.min.js";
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
  const range = $("#range"), rangebox = $("#rangebox");
  let doc = null, file = null, batch = makeBatch();
  function say(t, err) { msg.textContent = t || ""; msg.className = "note" + (err ? " err" : ""); }
  const mode = () => document.querySelector('input[name="mode"]:checked').value;
  document.querySelectorAll('input[name="mode"]').forEach((r) => r.addEventListener("change", () => { rangebox.hidden = mode() !== "range"; }));
  setupDrop(drop, input, async (files) => {
    const f = files[0]; if (!f) return;
    if (!/\.pdf$/i.test(f.name) && f.type !== "application/pdf") { say("“" + f.name + "” não é um PDF.", true); return; }
    say("Lendo o arquivo…"); res.replaceChildren(); all.hidden = true;
    try {
      doc = await openPdf(f); file = f;
      const n = doc.getPageCount();
      info.textContent = f.name + " · " + n + " página" + (n === 1 ? "" : "s") + " · " + fmtSize(f.size);
      opts.hidden = false; say("");
    } catch (e) { doc = null; opts.hidden = true; say(e.message, true); }
  });
  async function extract(indices) {
    const { PDFDocument } = await pdfLib();
    const out = await PDFDocument.create();
    (await out.copyPages(doc, indices)).forEach((p) => out.addPage(p));
    return pdfBlob(await out.save());
  }
  function addResult(name, blob, pages) {
    const b = document.createElement("button"); b.className = "btn"; b.textContent = "Baixar"; b.onclick = () => download(blob, name);
    res.append(pdfRow(name, pages + " página" + (pages === 1 ? "" : "s") + " · " + fmtSize(blob.size), [b]));
  }
  go.addEventListener("click", async () => {
    if (!doc) return;
    go.disabled = true; res.replaceChildren(); all.hidden = true; say("Dividindo…");
    try {
      const n = doc.getPageCount(), base = baseName(file.name);
      if (mode() === "range") {
        const idx = window.pdfParseRanges(range.value, n);
        addResult(base + "-paginas.pdf", await extract(idx), idx.length); say("Pronto.");
      } else {
        const results = []; batch = makeBatch();
        for (let i = 0; i < n; i++) { const name = base + "-pagina-" + (i + 1) + ".pdf"; const blob = await extract([i]); results.push({ name, blob }); }
        results.forEach((r) => { addResult(r.name, r.blob, 1); batch.add(r.blob, r.name); });
        all.hidden = n < 2; say("Pronto. " + n + " arquivos gerados.");
      }
    } catch (e) { say(e.message || "Erro ao dividir.", true); }
    go.disabled = false;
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

// ---- PDF para JPG (pdf.js 3.11.174, última versão em UMD; o worker é buscado e usado por blob) ----
const PDFJS_URL = "https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/pdf.min.js";
const PDFJS_WORKER_URL = "https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/pdf.worker.min.js";
async function pdfJs() {
  if (!window.pdfjsLib) {
    await loadScript(PDFJS_URL);
    const r = await fetch(PDFJS_WORKER_URL);
    if (!r.ok) throw new Error("Falha ao carregar biblioteca. Verifique sua conexão.");
    window.pdfjsLib.GlobalWorkerOptions.workerSrc = URL.createObjectURL(new Blob([await r.text()], { type: "text/javascript" }));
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
