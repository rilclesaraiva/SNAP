window.initQR = function () {
  const txt = $("#qrtext"), out = $("#qrout"), size = $("#qrsize"), ecl = $("#qrecl");
  const btns = [$("#qrdljpg"), $("#qrdl"), $("#qrdlsvg")];
  const MARGIN = 4; // zona de silêncio, em módulos
  let svg = "", timer;
  const show = (on) => btns.forEach((b) => (b.hidden = !on));
  // SVG próprio: fundo branco e largura/altura explícitas (quadrado em qualquer leitor).
  function buildSvg(qr, px) {
    const n = qr.getModuleCount(), w = n + MARGIN * 2; let d = "";
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (qr.isDark(r, c)) d += `M${c + MARGIN} ${r + MARGIN}h1v1h-1z`;
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${w}" width="${px}" height="${px}" shape-rendering="crispEdges"><rect width="${w}" height="${w}" fill="#fff"/><path d="${d}" fill="#000"/></svg>`;
  }
  async function make() {
    const v = txt.value.trim();
    if (!v) { out.innerHTML = ""; show(false); return; }
    if (!window.qrcode) await loadScript("https://cdn.jsdelivr.net/npm/qrcode-generator@1.4.4/qrcode.js");
    const qr = window.qrcode(0, ecl.value); qr.addData(v); qr.make();
    svg = buildSvg(qr, 1024);
    out.innerHTML = svg; show(true);
  }
  [txt, ecl].forEach((e) => e.addEventListener("input", () => { clearTimeout(timer); timer = setTimeout(make, 200); }));
  $("#qrdlsvg").addEventListener("click", () => download(new Blob([svg], { type: "image/svg+xml" }), "qrcode.svg"));
  function raster(type, name) {
    const s = +size.value || 512, img = new Image();
    img.onload = async () => {
      const c = document.createElement("canvas"); c.width = c.height = s;
      const x = c.getContext("2d"); x.imageSmoothingEnabled = false; x.fillStyle = "#fff"; x.fillRect(0, 0, s, s); x.drawImage(img, 0, 0, s, s);
      download(await canvasToBlob(c, type, 0.95), name);
    };
    img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
  }
  $("#qrdljpg").addEventListener("click", () => raster("image/jpeg", "qrcode.jpg"));
  $("#qrdl").addEventListener("click", () => raster("image/png", "qrcode.png"));
  show(false);
};
