// ---- Word para PDF ----
// Roda o LibreOffice (WebAssembly) no navegador. Dois passos: 1) baixar o conversor (~75 MB, uma vez só, fica no Cache API
// do navegador); 2) converter. O documento nunca sai do aparelho.
const LO_VER = "2.7.2"; // igual a VERSION em scripts/lo-pack.mjs (um teste confere)
const LO_CACHE = "snap-libreoffice-" + LO_VER;
const LO_BASE = "/lo/" + LO_VER + "/";
const LO_DIR = "/lib/lo/";
const LO_PAR = 6; // pedaços baixados ao mesmo tempo
async function loPart(name, onBytes) {
  const url = LO_BASE + name;
  let cache = null;
  try { cache = await caches.open(LO_CACHE); const hit = await cache.match(url); if (hit) { const b = new Uint8Array(await hit.arrayBuffer()); onBytes(b.length); return b; } } catch (e) { cache = null; }
  let last;
  for (let t = 0; t < 4; t++) {
    let got = 0;
    try {
      const r = await fetch(url);
      if (!r.ok) throw new Error("HTTP " + r.status);
      const rd = r.body.getReader(), chunks = [];
      for (;;) { const { done, value } = await rd.read(); if (done) break; chunks.push(value); got += value.length; onBytes(value.length); }
      const out = new Uint8Array(got); let o = 0; for (const c of chunks) { out.set(c, o); o += c.length; }
      if (cache) { try { await cache.put(url, new Response(out)); } catch (e) { /* sem espaço no cache: segue sem guardar */ } }
      return out;
    } catch (e) { last = e; onBytes(-got); await new Promise((r) => setTimeout(r, 400 * (t + 1))); }
  }
  throw last;
}
// Baixa todos os pedaços (6 de cada vez) e já descomprime os dois arquivos ao mesmo tempo, na ordem certa.
async function loDownload(man, types, onBytes) {
  const names = Object.values(man.files).flatMap((f) => f.parts), slots = new Map();
  names.forEach((n) => { const s = {}; s.p = new Promise((a, b) => { s.res = a; s.rej = b; }); s.p.catch(() => {}); slots.set(n, s); });
  let next = 0;
  async function worker() { while (next < names.length) { const n = names[next++]; try { slots.get(n).res(await loPart(n, onBytes)); } catch (e) { slots.get(n).rej(e); } } }
  for (let i = 0; i < LO_PAR; i++) worker();
  const blobs = {};
  await Promise.all(Object.entries(man.files).map(async ([key, info]) => {
    let i = 0;
    const src = new ReadableStream({ async pull(ctl) { if (i >= info.parts.length) { ctl.close(); return; } ctl.enqueue(await slots.get(info.parts[i++]).p); } });
    const rd = src.pipeThrough(new DecompressionStream("gzip")).getReader(), out = [];
    for (;;) { const { done, value } = await rd.read(); if (done) break; out.push(value); }
    blobs[key] = new Blob(out, { type: types[key] });
  }));
  return blobs;
}
async function loCached(man) {
  try { const c = await caches.open(LO_CACHE); for (const f of Object.values(man.files)) for (const n of f.parts) if (!(await c.match(LO_BASE + n))) return false; return true; } catch (e) { return false; }
}

window.initWordPdf = function () {
  const drop = $("#drop"), input = $("#file"), list = $("#list"), msg = $("#msg"), all = $("#all");
  const step1 = $("#step1"), step2 = $("#step2"), dl = $("#lodl"), bar = $("#lobar"), fill = $("#lofill"), stat = $("#lostat"), box = $("#lobox"), ok = $("#look");
  let conv = null, loading = null, queue = Promise.resolve(), batch = makeBatch();
  function say(t, err) { msg.textContent = t || ""; msg.className = "note" + (err ? " err" : ""); }
  function lstat(t, err) { stat.textContent = t || ""; stat.className = "note" + (err ? " err" : ""); }
  function lock(on) { step2.classList.toggle("lock", on); drop.setAttribute("aria-disabled", on ? "true" : "false"); drop.tabIndex = on ? -1 : 0; }
  lock(true);

  async function ready() {
    if (conv) return conv;
    if (loading) return loading;
    loading = (async () => {
      if (!window.crossOriginIsolated || typeof SharedArrayBuffer === "undefined" || typeof DecompressionStream === "undefined" || !window.caches)
        throw new Error("Este navegador não tem os recursos que o conversor precisa. Tente o Chrome, o Edge ou o Firefox atualizados, de preferência no computador.");
      const man = await (await fetch(LO_BASE + "manifest.json")).json();
      const total = Object.values(man.files).reduce((s, f) => s + f.gz, 0); let done = 0;
      bar.hidden = false;
      const mb = (n) => Math.round(n / 1048576);
      const onBytes = (n) => { done = Math.max(0, done + n); const p = Math.min(100, Math.round(done / total * 100)); fill.style.width = p + "%"; lstat(p + "% · " + mb(done) + " de " + mb(total) + " MB"); };
      const blobs = await loDownload(man, { "soffice.wasm": "application/wasm", "soffice.data": "application/octet-stream" }, onBytes);
      lstat("Iniciando o conversor…");
      const urls = [URL.createObjectURL(blobs["soffice.wasm"]), URL.createObjectURL(blobs["soffice.data"])];
      const { WorkerBrowserConverter } = await import(LO_DIR + "browser.js");
      const c = new WorkerBrowserConverter({
        sofficeJs: LO_DIR + "soffice.js", sofficeWasm: urls[0], sofficeData: urls[1], sofficeWorkerJs: LO_DIR + "soffice.worker.js",
        browserWorkerJs: LO_DIR + "browser.worker.global.js",
      });
      await c.initialize();
      urls.forEach((u) => URL.revokeObjectURL(u));
      conv = c; return c;
    })();
    try { return await loading; } catch (e) { loading = null; throw e; }
  }

  async function start(auto) {
    dl.hidden = true; dl.disabled = true; lstat(auto ? "Abrindo o conversor guardado…" : "Baixando…");
    try {
      await ready();
      box.hidden = true; ok.hidden = false; lock(false);
    } catch (e) {
      bar.hidden = true; dl.hidden = false; dl.disabled = false; dl.textContent = "Tentar de novo";
      lstat(/não tem os recursos/.test(String(e && e.message)) ? e.message : "Não consegui baixar o conversor. Confira a conexão e tente de novo.", true);
    }
  }
  dl.addEventListener("click", () => start(false));
  // Segunda visita: se o conversor já está guardado no navegador, pula o passo 1.
  (async () => {
    try { const man = await (await fetch(LO_BASE + "manifest.json")).json(); if (await loCached(man)) { start(true); } } catch (e) { /* mostra o passo 1 normal */ }
  })();

  async function firstPage(blob, el) {
    try {
      const lib = await pdfJs();
      const doc = await lib.getDocument({ data: await blob.arrayBuffer() }).promise;
      const page = await doc.getPage(1), v1 = page.getViewport({ scale: 1 }), vp = page.getViewport({ scale: 112 / Math.max(v1.width, v1.height) });
      const c = document.createElement("canvas"); c.width = Math.ceil(vp.width); c.height = Math.ceil(vp.height);
      const ctx = c.getContext("2d"); ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, c.width, c.height);
      await page.render({ canvasContext: ctx, viewport: vp }).promise;
      $(".pdfi", el).replaceWith(Object.assign(document.createElement("img"), { alt: "Primeira página do PDF", src: c.toDataURL("image/jpeg", 0.8) }));
      const n = doc.numPages; doc.destroy();
      return n;
    } catch (e) { return 0; }
  }

  function convertOne(file) {
    const el = document.createElement("div"); el.className = "item";
    el.innerHTML = '<div class="pdfi">PDF</div><div class="meta"><b></b><span>Na fila…</span></div><div class="act"></div>';
    $("b", el).textContent = file.name; list.prepend(el);
    const st = (t, err) => { const s = $("span", el); s.textContent = t; s.className = err ? "err" : ""; };
    queue = queue.then(async () => {
      try {
        st("Aguardando o conversor…");
        const c = await ready();
        st("Convertendo…"); say("");
        const r = await c.convert(new Uint8Array(await file.arrayBuffer()), { outputFormat: "pdf" }, file.name);
        const name = baseName(file.name) + ".pdf", blob = new Blob([r.data], { type: "application/pdf" });
        const pages = await firstPage(blob, el);
        st((pages ? pages + (pages === 1 ? " página" : " páginas") + " · " : "") + fmtSize(blob.size));
        const b = document.createElement("button"); b.className = "btn"; b.textContent = "Baixar PDF"; b.onclick = () => download(blob, name);
        $(".act", el).replaceChildren(b); batch.add(blob, name); all.hidden = batch.count() < 2;
      } catch (e) {
        const m = String((e && e.message) || e);
        st(/password|senha|PASSWORD/i.test(m) ? "Este documento tem senha. Tire a senha no Word e tente de novo."
          : /memory|alloc|abort|OOM|out of/i.test(m) ? "Faltou memória neste aparelho. Feche outras abas e tente de novo, ou use um computador."
          : /não tem os recursos|conexão|HTTP|fetch|network|Failed/i.test(m) ? m
          : "Não consegui converter este arquivo. Ele pode estar danificado.", true);
      }
    });
  }

  setupDrop(drop, input, (files) => {
    const bad = files.filter((f) => !/\.(docx?|odt|rtf)$/i.test(f.name));
    files.filter((f) => !bad.includes(f)).forEach(convertOne);
    say(bad.length ? "Só entram DOCX, DOC, ODT e RTF. Ignorei: " + bad.map((f) => f.name).join(", ") : "", !!bad.length);
  });
  all.addEventListener("click", () => batch.all());
};
