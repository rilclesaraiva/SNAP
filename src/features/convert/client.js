window.initConverter = function () {
  const drop = $("#drop"), input = $("#file"), list = $("#list"), all = $("#all"), go = $("#go"), fmts = $("#fmts");
  const batch = makeBatch(); const qEl = $("#quality"), qVal = $("#qval"), qRow = $("#qrow");
  const pending = [];
  const target = () => ($(".chip.on", fmts) || $(".chip", fmts)).dataset.t;
  const showQ = () => { qRow.hidden = target() === "image/png"; };
  const label = () => { go.hidden = !pending.length; go.textContent = pending.length > 1 ? "Converter " + pending.length + " fotos" : "Converter"; };
  qEl.addEventListener("input", () => (qVal.textContent = qEl.value + "%"));
  fmts.addEventListener("click", (e) => { const b = e.target.closest(".chip"); if (!b) return; $$(".chip", fmts).forEach((c) => c.classList.toggle("on", c === b)); showQ(); });
  showQ();
  all.addEventListener("click", () => batch.all());
  setupDrop(drop, input, (files) => {
    for (const f of files) {
      const it = addItem(list, f), isHeic = /heic|heif/i.test(f.type) || /\.(heic|heif)$/i.test(f.name);
      if (!isHeic) it.thumb(f);
      it.set(fmtSize(f.size) + " · pronta para converter");
      pending.push({ f, it, isHeic });
    }
    label();
  });
  go.addEventListener("click", async () => {
    const todo = pending.splice(0), to = target(), q = qEl.value / 100; label(); go.disabled = true;
    for (const { f, it, isHeic } of todo) {
      try {
        let blob; it.set("Convertendo…");
        if (isHeic) {
          if (!window.heic2any) await loadScript("/lib/heic2any-0.0.4.min.js");
          // O heic2any só entrega JPG ou PNG; para WebP passa por PNG e converte em seguida.
          const out = await window.heic2any({ blob: f, toType: to === "image/webp" ? "image/png" : to, quality: q });
          blob = Array.isArray(out) ? out[0] : out;
          if (to === "image/webp") blob = await renderToBlob(blob, to, q);
        } else { blob = await renderToBlob(f, to, q); }
        const name = baseName(f.name) + "." + EXT[to];
        it.thumb(blob); it.set(fmtSize(f.size) + " → " + fmtSize(blob.size) + "  ✓ pronto", "ok");
        it.button("Baixar", () => download(blob, name)); batch.add(blob, name); all.hidden = batch.count() < 2;
      } catch (e) { it.set(e.message || "Erro na conversão.", "err"); }
    }
    go.disabled = false;
  });
};
