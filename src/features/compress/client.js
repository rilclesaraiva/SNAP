window.initCompress = function () {
  const drop = $("#drop"), input = $("#file"), list = $("#list"), all = $("#all");
  const qEl = $("#quality"), qVal = $("#qval"), mEl = $("#maxside"), fEl = $("#fmt"); const batch = makeBatch();
  qEl.addEventListener("input", () => (qVal.textContent = qEl.value + "%")); all.addEventListener("click", () => batch.all());
  setupDrop(drop, input, async (files) => {
    for (const f of files) {
      const it = addItem(list, f);
      try {
        const type = fEl.value === "same" ? (MIME[(f.name.split(".").pop() || "").toLowerCase()] || "image/jpeg") : fEl.value;
        const useType = type === "image/png" ? "image/webp" : type;
        let blob = await renderToBlob(f, useType, qEl.value / 100, mEl.value ? +mEl.value : 0);
        if (blob.size >= f.size) blob = f;
        const ext = blob === f ? (f.name.split(".").pop() || "jpg") : EXT[useType];
        const name = baseName(f.name) + "-comprimida." + ext;
        const saved = Math.max(0, Math.round((1 - blob.size / f.size) * 100));
        it.thumb(blob); it.set(fmtSize(f.size) + " → " + fmtSize(blob.size) + " (−" + saved + "%)", "ok");
        it.button("Baixar", () => download(blob, name)); batch.add(blob, name); all.hidden = batch.count() < 2;
      } catch (e) { it.set(e.message || "Erro ao comprimir.", "err"); }
    }
  });
};
