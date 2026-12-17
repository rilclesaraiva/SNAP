window.initQR = function () {
  const txt = $("#qrtext"), out = $("#qrout"), size = $("#qrsize"), ecl = $("#qrecl"), dl = $("#qrdl"), dls = $("#qrdlsvg");
  let lastSvg = "", timer;
  async function make() {
    const v = txt.value.trim();
    if (!v) { out.innerHTML = ""; dl.hidden = dls.hidden = true; return; }
    if (!window.qrcode) await loadScript("https://cdn.jsdelivr.net/npm/qrcode-generator@1.4.4/qrcode.js");
    const qr = window.qrcode(0, ecl.value); qr.addData(v); qr.make();
    lastSvg = qr.createSvgTag({ cellSize: 8, margin: 4, scalable: true });
    out.innerHTML = lastSvg; dl.hidden = dls.hidden = false;
  }
  [txt, ecl].forEach((e) => e.addEventListener("input", () => { clearTimeout(timer); timer = setTimeout(make, 200); }));
  dls.addEventListener("click", () => download(new Blob([lastSvg], { type: "image/svg+xml" }), "qrcode.svg"));
  dl.addEventListener("click", () => {
    const s = +size.value || 512; const img = new Image();
    img.onload = async () => {
      const c = document.createElement("canvas"); c.width = c.height = s;
      const x = c.getContext("2d"); x.imageSmoothingEnabled = false; x.fillStyle = "#fff"; x.fillRect(0, 0, s, s); x.drawImage(img, 0, 0, s, s);
      download(await canvasToBlob(c, "image/png"), "qrcode.png");
    };
    img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(lastSvg.replace("<svg", '<svg xmlns="http://www.w3.org/2000/svg"'));
  });
  dl.hidden = dls.hidden = true;
};
