// Entrada: monta o site estático em dist/ (ou no diretório passado a build()).
import { mkdirSync, writeFileSync, readFileSync, copyFileSync, rmSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { SITE, NAME, TAGLINE } from "./core/config.mjs";
import { tools, toolRows } from "./data/tools.mjs";
import { setNav } from "./core/layout.mjs";
import { render as renderConvert } from "./features/convert/page.mjs";
import { render as renderResize } from "./features/resize/page.mjs";
import { render as renderCompress } from "./features/compress/page.mjs";
import { render as renderQr } from "./features/qr/page.mjs";
import { render as renderPdf } from "./features/pdf/page.mjs";
import { render as renderWord } from "./features/word/page.mjs";
import { render as renderPages } from "./features/pages/page.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const read = (p) => readFileSync(join(here, p), "utf8");
const renderers = { conv: renderConvert, compress: renderCompress, imgresize: renderResize, qr: renderQr, pdfmerge: renderPdf, pdfsplit: renderPdf, pdforg: renderPdf, pdfedit: renderPdf, wordpdf: renderWord, imgpdf: renderPdf, pdfjpg: renderPdf };

export function build(out = "dist") {
  // Menu do celular: listas de ferramentas (sem as portas de entrada), na ordem da página inicial.
  const pick = (...k) => k.map((x) => tools.find((t) => t.kind === x && !t.entry));
  setNav({ pdf: toolRows(pick("pdforg", "pdfedit", "wordpdf", "imgpdf", "pdfjpg")), img: toolRows(pick("conv", "imgresize", "compress")) });
  rmSync(out, { recursive: true, force: true });
  const written = [];
  const write = (p, content) => {
    const f = join(out, p);
    mkdirSync(dirname(f), { recursive: true });
    writeFileSync(f, content);
    written.push(p);
  };

  write("style.css", read("core/style.css"));
  write("favicon.svg", read("core/icon.svg"));

  // Bibliotecas de terceiros hospedadas aqui (versões fixas, sem CDN).
  for (const [dir, to] of [["vendor", "lib"], ["vendor/licenses", "lib/licenses"], ["vendor/lo", "lib/lo"]]) {
    mkdirSync(join(out, to), { recursive: true });
    for (const f of readdirSync(join(here, dir), { withFileTypes: true }).filter((d) => d.isFile() && !/\.md$/i.test(d.name) || dir.endsWith("licenses") && d.isFile())) {
      copyFileSync(join(here, dir, f.name), join(out, to, f.name)); written.push(to + "/" + f.name);
    }
  }
  // Service worker só de downloads (sem cache, sem offline).
  write("sw.js", read("core/sw.js"));
  // App instalável (adicionar à tela / APK via PWA): manifesto e ícones PNG. Sem uso offline (o service worker só entrega downloads).
  write("manifest.webmanifest", JSON.stringify({
    name: NAME, short_name: NAME, description: TAGLINE, lang: "pt-BR", start_url: "/", scope: "/", display: "standalone",
    background_color: "#1E1A16", theme_color: "#1E1A16",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  }, null, 2));
  for (const f of ["icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"]) {
    const dest = join(out, f);
    mkdirSync(dirname(dest), { recursive: true });
    copyFileSync(join(here, "core/app", f), dest);
    written.push(f);
  }

  // app.js: auxiliares do core + o client.js de cada feature, num único escopo.
  const clients = ["core/client.js", "features/convert/client.js", "features/compress/client.js", "features/resize/client.js", "features/qr/client.js", "features/pdf/client.js", "features/word/client.js"];
  write("app.js", `(function () {\n${clients.map(read).join("\n")}\n})();\n`);

  for (const t of tools) write(`${t.slug}/index.html`, renderers[t.kind](t));
  for (const p of renderPages()) write(p.path, p.html);

  // Cabeçalhos de segurança (arquivo _headers dos assets do Cloudflare).
  // Word para PDF roda o LibreOffice em WebAssembly com threads: precisa de isolamento de origem (COOP/COEP) só nessa página e nos arquivos dela.
  const iso = "  Cross-Origin-Opener-Policy: same-origin\n  Cross-Origin-Embedder-Policy: require-corp\n";
  write("_headers", "/*\n  X-Content-Type-Options: nosniff\n  Referrer-Policy: strict-origin-when-cross-origin\n"
    + "/word-para-pdf/*\n" + iso + "/lib/lo/*\n" + iso + "  Cache-Control: public, max-age=31536000, immutable\n"
    + "/lo/*\n" + iso + "  Cache-Control: public, max-age=31536000, immutable\n");

  if (SITE) {
    write("robots.txt", `User-agent: *\nAllow: /\nSitemap: ${SITE}/sitemap.xml\n`);
    const urls = ["/", ...tools.map((t) => `/${t.slug}/`), "/sobre/", "/contato/", "/privacidade/"];
    write("sitemap.xml", `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls.map((u) => `<url><loc>${SITE}${u}</loc></url>`).join("")}</urlset>`);
  } else {
    write("robots.txt", "User-agent: *\nDisallow: /\n");
  }
  write("ads.txt", "# Após a aprovação do AdSense, cole aqui a linha google.com, pub-XXXXXXXXXXXXXXXX, DIRECT, f08c47fec0942fa0\n");
  return written;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const files = build(process.env.OUT_DIR || "dist");
  console.log(`ok: ${files.length} arquivos`);
}
