// ---- Word para PDF ----
// Roda o LibreOffice (WebAssembly) no navegador. O conversor (~75 MB) só é baixado quando a pessoa escolhe um documento
// e fica guardado no cache do navegador (Cache API). O documento nunca sai do aparelho.
const LO_CACHE = "snap-libreoffice-2.7.2";
const LO_DIR = "/lib/lo/";
async function loPart(name, onBytes) {
  const url = "/lo/" + name;
  let cache = null;
  try { cache = await caches.open(LO_CACHE); const hit = await cache.match(url); if (hit) { const b = new Uint8Array(await hit.arrayBuffer()); onBytes(b.length); return b; } } catch (e) { cache = null; }
  let last;
  for (let t = 0; t < 3; t++) {
    try {
      const r = await fetch(url);
      if (!r.ok) throw new Error("HTTP " + r.status);
      const rd = r.body.getReader(), chunks = []; let got = 0;
      for (;;) { const { done, value } = await rd.read(); if (done) break; chunks.push(value); got += value.length; onBytes(value.length); }
      const out = new Uint8Array(got); let o = 0; for (const c of chunks) { out.set(c, o); o += c.length; }
      if (cache) { try { await cache.put(url, new Response(out)); } catch (e) { /* sem espaço no cache: segue sem guardar */ } }
      return out;
    } catch (e) { last = e; onBytes(-1); }
  }
  throw last;
}
async function loFile(info, type, onBytes) {
  // Baixa os pedaços em ordem, junta e descomprime (gzip) para um Blob (não fica tudo numa memória só).
  let i = 0;
  const src = new ReadableStream({
    async pull(ctl) { if (i >= info.parts.length) { ctl.close(); return; } ctl.enqueue(await loPart(info.parts[i++], onBytes)); },
  });
  const rd = src.pipeThrough(new DecompressionStream("gzip")).getReader(), out = [];
  for (;;) { const { done, value } = await rd.read(); if (done) break; out.push(value); }
  return new Blob(out, { type });
}

window.initWordPdf = function () {
  const drop = $("#drop"), input = $("#file"), list = $("#list"), msg = $("#msg"), all = $("#all"), bar = $("#lobar"), barfill = $("#lofill");
  let conv = null, loading = null, queue = Promise.resolve(), batch = makeBatch();
  function say(t, err) { msg.textContent = t || ""; msg.className = "note" + (err ? " err" : ""); }

  async function ready() {
    if (conv) return conv;
    if (loading) return loading;
    loading = (async () => {
      if (!window.crossOriginIsolated || typeof SharedArrayBuffer === "undefined" || typeof DecompressionStream === "undefined")
        throw new Error("Este navegador não tem os recursos que o conversor precisa. Tente o Chrome, o Edge ou o Firefox atualizados, de preferência no computador.");
      const man = await (await fetch("/lo/manifest.json")).json();
      const total = Object.values(man.files).reduce((s, f) => s + f.gz, 0); let done = 0;
      bar.hidden = false;
      const onBytes = (n) => { if (n < 0) return; done += n; const p = Math.min(100, Math.round(done / total * 100)); barfill.style.width = p + "%"; say("Preparando o conversor: " + p + "% (só na primeira vez, depois fica guardado)"); };
      const wasm = await loFile(man.files["soffice.wasm"], "application/wasm", onBytes);
      const data = await loFile(man.files["soffice.data"], "application/octet-stream", onBytes);
      say("Iniciando o conversor…");
      const urls = [URL.createObjectURL(wasm), URL.createObjectURL(data)];
      const { WorkerBrowserConverter } = await import(LO_DIR + "browser.js");
      const c = new WorkerBrowserConverter({
        sofficeJs: LO_DIR + "soffice.js", sofficeWasm: urls[0], sofficeData: urls[1], sofficeWorkerJs: LO_DIR + "soffice.worker.js",
        browserWorkerJs: LO_DIR + "browser.worker.global.js",
      });
      await c.initialize();
      urls.forEach((u) => URL.revokeObjectURL(u));
      bar.hidden = true; conv = c; return c;
    })();
    try { return await loading; } catch (e) { loading = null; bar.hidden = true; throw e; }
  }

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
        if (!conv) say("O conversor não carregou. Confira a conexão e escolha o arquivo de novo.", true);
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
