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
