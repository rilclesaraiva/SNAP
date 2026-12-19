// Reduzir foto para KB e Redimensionar imagem. Usa os auxiliares do core (fileToImage, canvasToBlob, setupDrop, addItem...).
(function () {
  const MAXPX = 40e6; // limite de pixels da imagem de saída, para não travar o navegador
  const dims = (img) => ({ w: img.naturalWidth, h: img.naturalHeight });
  // Redesenha em w x h; ao diminuir muito, vai em degraus de metade, que dá resultado melhor.
  function resample(img, w, h) {
    let cur = img, cw = img.naturalWidth, ch = img.naturalHeight;
    while (cw / 2 > w && ch / 2 > h) {
      const nw = Math.max(1, Math.round(cw / 2)), nh = Math.max(1, Math.round(ch / 2));
      const c = document.createElement("canvas"); c.width = nw; c.height = nh;
      const x = c.getContext("2d"); x.imageSmoothingQuality = "high"; x.drawImage(cur, 0, 0, nw, nh);
      cur = c; cw = nw; ch = nh;
    }
    const out = document.createElement("canvas"); out.width = w; out.height = h;
    const ctx = out.getContext("2d"); ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = "high";
    ctx.drawImage(cur, 0, 0, w, h);
    return out;
  }
  function sharpen(canvas, amount) {
    const w = canvas.width, h = canvas.height, ctx = canvas.getContext("2d");
    const src = ctx.getImageData(0, 0, w, h), dst = ctx.createImageData(w, h), s = src.data, d = dst.data;
    const k = amount, c0 = 1 + 4 * k;
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const i = (y * w + x) * 4;
        const up = y > 0 ? i - w * 4 : i, dn = y < h - 1 ? i + w * 4 : i, lf = x > 0 ? i - 4 : i, rt = x < w - 1 ? i + 4 : i;
        for (let c = 0; c < 3; c++) {
          const v = c0 * s[i + c] - k * (s[up + c] + s[dn + c] + s[lf + c] + s[rt + c]);
          d[i + c] = v < 0 ? 0 : v > 255 ? 255 : v;
        }
        d[i + 3] = s[i + 3];
      }
    }
    ctx.putImageData(dst, 0, 0);
  }
  const flat = (canvas) => { // JPG não tem transparência: põe fundo branco
    const c = document.createElement("canvas"); c.width = canvas.width; c.height = canvas.height;
    const x = c.getContext("2d"); x.fillStyle = "#fff"; x.fillRect(0, 0, c.width, c.height); x.drawImage(canvas, 0, 0);
    return c;
  };

  // Acha a maior qualidade JPG que cabe em "limit" bytes (busca binária). Devolve null se nem a menor couber.
  async function fitQuality(canvas, limit) {
    const lo0 = 0.3, hi0 = 0.95;
    let blob = await canvasToBlob(canvas, "image/jpeg", hi0);
    if (blob.size <= limit) return blob;
    let lo = lo0, hi = hi0, best = null;
    const min = await canvasToBlob(canvas, "image/jpeg", lo0);
    if (min.size > limit) return { tooBig: min };
    best = min;
    for (let i = 0; i < 7; i++) {
      const mid = (lo + hi) / 2;
      const b = await canvasToBlob(canvas, "image/jpeg", mid);
      if (b.size <= limit) { best = b; lo = mid; } else hi = mid;
    }
    return best;
  }
  async function toLimit(file, limit) {
    const { img, url } = await fileToImage(file);
    try {
      const { w: w0, h: h0 } = dims(img);
      let scale = 1, last = null;
      for (let step = 0; step < 9; step++) {
        const w = Math.max(60, Math.round(w0 * scale)), h = Math.max(60, Math.round(h0 * scale));
        const cv = flat(resample(img, w, h));
        const r = await fitQuality(cv, limit);
        if (r && !r.tooBig) return { blob: r, w, h, fits: true };
        last = { blob: r.tooBig, w, h, fits: false };
        const ratio = Math.sqrt(limit / r.tooBig.size);
        scale *= Math.min(0.9, Math.max(0.5, ratio * 0.95));
        if (Math.min(w, h) <= 60) break;
      }
      return last;
    } finally { URL.revokeObjectURL(url); }
  }

  function targetSize(mode, w0, h0, ui) {
    let w, h;
    if (mode === "pct" || (mode === "pre" && ui.pre.value.startsWith("pct:"))) {
      const p = mode === "pct" ? +ui.pct.value : +ui.pre.value.split(":")[1];
      if (!(p > 0)) throw new Error("Informe uma porcentagem válida.");
      w = Math.round(w0 * p / 100); h = Math.round(h0 * p / 100);
    } else if (mode === "pre") {
      const side = +ui.pre.value.split(":")[1], k = side / Math.max(w0, h0);
      w = Math.round(w0 * k); h = Math.round(h0 * k);
    } else {
      const W = +ui.w.value || 0, H = +ui.h.value || 0;
      if (!W && !H) throw new Error("Preencha a largura, a altura ou as duas.");
      if (ui.lock.checked) {
        const k = W && H ? Math.min(W / w0, H / h0) : W ? W / w0 : H / h0;
        w = Math.round(w0 * k); h = Math.round(h0 * k);
      } else { w = W || Math.round(w0 * H / h0); h = H || Math.round(h0 * W / w0); }
    }
    w = Math.max(1, w); h = Math.max(1, h);
    if (w * h > MAXPX) throw new Error("Tamanho de saída grande demais para o navegador. Escolha um menor.");
    return { w, h };
  }

  window.initResize = function (mode0) {
    const drop = $("#drop"), input = $("#file"), list = $("#list"), all = $("#all"), batch = makeBatch();
    all.addEventListener("click", () => batch.all());
    const finish = (it, f, blob, name, text, cls) => {
      it.thumb(blob); it.set(text, cls); it.button("Baixar", () => download(blob, name)); batch.add(blob, name); all.hidden = batch.count() < 2;
    };
    if (mode0 === "kb") {
      const other = $("#kbother"); let kb = 100;
      const chips = [...document.querySelectorAll("#chips .chip")];
      const mark = () => chips.forEach((c) => c.classList.toggle("on", !other.value && +c.dataset.kb === kb));
      chips.forEach((c) => c.addEventListener("click", () => { kb = +c.dataset.kb; other.value = ""; mark(); }));
      other.addEventListener("input", () => { if (+other.value > 0) kb = +other.value; mark(); });
      mark();
      setupDrop(drop, input, async (files) => {
        for (const f of files) {
          const it = addItem(list, f), limit = kb * 1024;
          try {
            if (f.size <= limit && f.type === "image/jpeg") { finish(it, f, f, f.name, "Já cabe: " + fmtSize(f.size) + " (limite " + fmtSize(limit) + "). Mantida como está.", "ok"); continue; }
            const r = await toLimit(f, limit), name = baseName(f.name) + "-" + kb + "kb.jpg";
            const txt = fmtSize(f.size) + " → " + fmtSize(r.blob.size) + " · " + r.w + " x " + r.h + " px";
            finish(it, f, r.blob, name, r.fits ? txt + " · cabe em " + fmtSize(limit) : "Não coube em " + fmtSize(limit) + ". Menor possível: " + fmtSize(r.blob.size) + " · " + r.w + " x " + r.h + " px", r.fits ? "ok" : "err");
          } catch (e) { it.set(e.message || "Erro ao reduzir.", "err"); }
        }
      });
      return;
    }
    const ui = { w: $("#w"), h: $("#h"), pct: $("#pct"), pre: $("#pre"), lock: $("#lock"), sharp: $("#sharp") };
    let mode = "px";
    document.querySelectorAll("#modes .chip").forEach((c) => c.addEventListener("click", () => {
      mode = c.dataset.mode;
      document.querySelectorAll("#modes .chip").forEach((x) => x.classList.toggle("on", x === c));
      ["px", "pct", "pre"].forEach((m) => { $("#m-" + m).hidden = m !== mode; });
      $("#hint").hidden = mode !== "px";
    }));
    setupDrop(drop, input, async (files) => {
      for (const f of files) {
        const it = addItem(list, f);
        try {
          const { img, url } = await fileToImage(f);
          const { w: w0, h: h0 } = dims(img);
          const { w, h } = targetSize(mode, w0, h0, ui);
          const cv = resample(img, w, h); URL.revokeObjectURL(url);
          const grow = Math.max(w / w0, h / h0);
          if (ui.sharp.checked) sharpen(cv, grow > 1 ? Math.min(0.6, 0.25 + (grow - 1) * 0.15) : 0.25);
          const type = MIME[(f.name.split(".").pop() || "").toLowerCase()] || (f.type || "image/jpeg");
          const out = type === "image/jpeg" ? flat(cv) : cv;
          const blob = await canvasToBlob(out, type, 0.92), name = baseName(f.name) + "-" + w + "x" + h + "." + EXT[type];
          const aviso = grow > 2 ? " · Aumentar mais de 2x deixa a imagem macia" : "";
          finish(it, f, blob, name, w0 + " x " + h0 + " → " + w + " x " + h + " · " + fmtSize(f.size) + " → " + fmtSize(blob.size) + aviso, "ok");
        } catch (e) { it.set(e.message || "Erro ao redimensionar.", "err"); }
      }
    });
  };
})();
