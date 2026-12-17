window.initConverter = function (cfg) {
  const drop = $("#drop"), input = $("#file"), list = $("#list"), all = $("#all");
  const batch = makeBatch(); const qEl = $("#quality"), qVal = $("#qval");
  if (qEl) qEl.addEventListener("input", () => (qVal.textContent = qEl.value + "%"));
  all.addEventListener("click", () => batch.all());
  setupDrop(drop, input, async (files) => {
    for (const f of files) {
      const it = addItem(list, f);
      try {
        const isHeic = /heic|heif/i.test(f.type) || /\.(heic|heif)$/i.test(f.name);
        const q = qEl ? qEl.value / 100 : 0.92; let blob;
        if (isHeic) {
          if (!window.heic2any) await loadScript("https://cdn.jsdelivr.net/npm/heic2any@0.0.4/dist/heic2any.min.js");
          it.set("Convertendo HEIC…");
          const out = await window.heic2any({ blob: f, toType: cfg.target, quality: q });
          blob = Array.isArray(out) ? out[0] : out;
        } else { blob = await renderToBlob(f, cfg.target, q); }
        const name = baseName(f.name) + "." + EXT[cfg.target];
        it.thumb(blob); it.set(fmtSize(f.size) + " → " + fmtSize(blob.size) + "  ✓ pronto", "ok");
        it.button("Baixar", () => download(blob, name)); batch.add(blob, name); all.hidden = batch.count() < 2;
      } catch (e) { it.set(e.message || "Erro na conversão.", "err"); }
    }
  });
};
