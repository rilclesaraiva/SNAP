// Entrada: monta o site estático em dist/ (ou no diretório passado a build()).
import { mkdirSync, writeFileSync, readFileSync, copyFileSync, rmSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { SITE } from "./core/config.mjs";
import { tools } from "./data/tools.mjs";
import { render as renderConvert } from "./features/convert/page.mjs";
import { render as renderCompress } from "./features/compress/page.mjs";
import { render as renderQr } from "./features/qr/page.mjs";
import { render as renderPages } from "./features/pages/page.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const read = (p) => readFileSync(join(here, p), "utf8");
const renderers = { conv: renderConvert, compress: renderCompress, qr: renderQr };

export function build(out = "dist") {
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

  // app.js: auxiliares do core + o client.js de cada feature, num único escopo.
  const clients = ["core/client.js", "features/convert/client.js", "features/compress/client.js", "features/qr/client.js"];
  write("app.js", `(function () {\n${clients.map(read).join("\n")}\n})();\n`);

  for (const t of tools) write(`${t.slug}/index.html`, renderers[t.kind](t));
  for (const p of renderPages()) write(p.path, p.html);

  // Cabeçalhos de segurança (arquivo _headers dos assets do Cloudflare).
  write("_headers", "/*\n  X-Content-Type-Options: nosniff\n  Referrer-Policy: strict-origin-when-cross-origin\n");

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
