import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import vm from "node:vm";
import { build } from "../src/build.mjs";
import { tools } from "../src/data/tools.mjs";

const out = mkdtempSync(join(tmpdir(), "snap-"));
const files = build(out);
const html = files.filter((f) => f.endsWith(".html"));
const read = (f) => readFileSync(join(out, f), "utf8");

test("gera uma página por ferramenta e as institucionais", () => {
  for (const t of tools) assert.ok(files.includes(`${t.slug}/index.html`), t.slug);
  for (const p of ["index.html", "sobre/index.html", "contato/index.html", "privacidade/index.html"]) assert.ok(files.includes(p), p);
});

test("slugs são únicos", () => {
  assert.equal(new Set(tools.map((t) => t.slug)).size, tools.length);
});

test("toda página tem título, descrição e favicon", () => {
  for (const f of html) {
    const c = read(f);
    assert.match(c, /<title>.+<\/title>/, f);
    assert.match(c, /<meta name="description" content=".+">/, f);
    assert.match(c, /rel="icon"/, f);
  }
});

test("links internos apontam para páginas que existem", () => {
  for (const f of html) {
    for (const m of read(f).matchAll(/href="(\/[^"#?]*)/g)) {
      const target = m[1] === "/" ? "index.html" : m[1].replace(/^\//, "") + (m[1].endsWith("/") ? "index.html" : "");
      assert.ok(existsSync(join(out, target)), `${f} -> ${m[1]}`);
    }
  }
});

test("atributo hidden continua escondendo botões (regressão)", () => {
  assert.match(read("style.css"), /\[hidden\]\{display:none!important\}/);
});

test("app.js é JavaScript válido e expõe as ferramentas e a busca", () => {
  const code = read("app.js");
  new vm.Script(code); // lança erro se houver sintaxe inválida
  for (const fn of ["initConverter", "initCompress", "initQR", "initPdfOrganize", "initPdfEdit", "initWordPdf", "initImgPdf", "initPdfJpg"]) assert.ok(code.includes(`window.${fn}`), fn);
});

test("o site é indexável: robots aberto, sitemap com as ferramentas e canonical", () => {
  assert.match(read("robots.txt"), /Allow: \//);
  assert.doesNotMatch(read("robots.txt"), /Disallow: \//);
  assert.doesNotMatch(read("index.html"), /noindex/);
  assert.match(read("sitemap.xml"), /\/editar-pdf\//);
  assert.match(read("editar-pdf/index.html"), /rel="canonical" href="https:\/\/snapfacil\.com\.br\/editar-pdf\/"/);
});

test("cada página de ferramenta tem os dois espaços de anúncio", () => {
  for (const t of tools) {
    const c = read(`${t.slug}/index.html`);
    assert.ok(c.includes('data-slot="1"') && c.includes('data-slot="2"'), t.slug);
  }
});

test("tema segue o sistema (claro e escuro) e não usa branco puro (decisão do mantenedor)", () => {
  const css = read("style.css");
  assert.match(css, /prefers-color-scheme:dark/);
  assert.doesNotMatch(css, /#fff\b(?!f)/i, "style.css não pode usar #fff");
  assert.doesNotMatch(css, /#ffffff/i);
});

test("a página inicial tem a busca, a marca SNAP (sem castor) e as ferramentas de imagem", () => {
  const c = read("index.html");
  assert.doesNotMatch(c, /id="q"/);
  assert.match(c, /aria-label="SNAP"/);
  assert.doesNotMatch(c, /castor/i);
  assert.doesNotMatch(read("favicon.svg"), /castor/i);
  assert.match(c, /id="imagem"/);
  for (const t of tools.filter((x) => !x.entry)) assert.ok(c.includes(`href="/${t.slug}/"`), t.slug);
  assert.ok(!c.includes('href="/reduzir-foto-para-kb/"'), "entrada não ganha cartão na home");
});

test("manifesto do app: nome SNAP, ícones existem e as páginas apontam para ele", () => {
  const m = JSON.parse(read("manifest.webmanifest"));
  assert.equal(m.name, "SNAP");
  assert.equal(m.display, "standalone");
  for (const i of m.icons) assert.ok(files.includes(i.src.slice(1)), i.src);
  assert.ok(m.icons.some((i) => i.purpose === "maskable"));
  assert.ok(files.includes("apple-touch-icon.png"));
  for (const f of html) assert.match(read(f), /rel="manifest" href="\/manifest\.webmanifest"/, f);
});

test("Editar PDF explica Cobrir e Tarjar de verdade, com o aviso de que cobrir não apaga", () => {
  const h = read("editar-pdf/index.html");
  assert.equal((h.match(/Recomendável para:/g) || []).length, 2);
  assert.match(h, /continua no arquivo e pode ser copiado/);
  assert.match(h, /Tarjar de verdade/);
});

test("Editar PDF tem Trocar texto, Localizar e trocar e o seletor de cor da tarja", () => {
  const h = read("editar-pdf/index.html");
  assert.match(h, /data-t="swap"[^>]*>Trocar texto/);
  assert.match(h, /id="fnd"/); assert.match(h, /id="fall"/);
  assert.match(h, /data-b="auto"/); assert.match(h, /id="bhex"/); assert.match(h, /id="bpick"/);
  assert.match(h, /Pegar da página/);
  assert.match(h, /class="tools2 slide"/);
  assert.doesNotMatch(h, /Ainda não\. Dá para escrever por cima/);
  assert.match(read("app.js"), /type: "swap"/);
});

test("Editar PDF tem zoom e mãozinha para mover a folha", () => {
  const h = read("editar-pdf/index.html");
  for (const id of ["zin", "zout", "zval", "zfit", "hand", "pgw"]) assert.match(h, new RegExp('id="' + id + '"'), id);
  assert.match(h, /Dá para dar zoom na página\?/);
  assert.match(read("app.js"), /ctrlKey/);
});

test("as páginas de PDF carregam a pdf-lib de versão fixa e existem na home", () => {
  assert.match(read("app.js"), /\/lib\/pdf-lib-1\.17\.1\.min\.js/);
  assert.match(read("app.js"), /\/lib\/pdfjs-3\.11\.174\.min\.js/);
  for (const f of ["imagem-para-pdf", "pdf-para-jpg"]) assert.ok(files.includes(f + "/index.html"), f);
  assert.match(read("index.html"), /id="pdf"/);
  assert.match(read("juntar-pdf/index.html"), /<a href="\/#pdf">PDF<\/a> › Juntar PDF/);
  assert.ok(files.includes("juntar-pdf/index.html") && files.includes("dividir-pdf/index.html"));
});

test("ferramentas de PDF ficam na categoria PDF, na ordem certa", () => {
  const pdf = tools.filter((t) => t.cat === "pdf").map((t) => t.slug);
  assert.deepEqual(pdf, ["word-para-pdf", "juntar-pdf", "dividir-pdf", "organizar-pdf", "editar-pdf", "imagem-para-pdf", "pdf-para-jpg"]);
  assert.equal(tools.filter((t) => t.cat === "img").some((t) => /pdf/.test(t.slug)), false);
});

test("as bibliotecas são hospedadas no site, sem CDN de terceiros", () => {
  for (const f of ["heic2any-0.0.4.min.js", "qrcode-generator-1.4.4.js", "pdf-lib-1.17.1.min.js", "pdfjs-3.11.174.min.js", "pdfjs-worker-3.11.174.min.js"]) assert.ok(files.includes("lib/" + f), f);
  assert.doesNotMatch(read("app.js"), /jsdelivr|unpkg|cdnjs/);
  assert.ok(files.includes("lib/licenses/pdfjs-Apache-2.0.txt") && files.includes("lib/licenses/pdf-lib-MIT.md"));
});

test("Word para PDF: isolamento só na página e nos arquivos dela, sem regras que se sobreponham", () => {
  const h = read("_headers");
  const rules = [...h.matchAll(/^(\/\S+)\n((?:  .+\n?)+)/gm)].map((m) => ({ path: m[1], body: m[2] }));
  const iso = rules.filter((r) => /Cross-Origin-Embedder-Policy/.test(r.body)).map((r) => r.path).sort();
  assert.deepEqual(iso, ["/lib/lo/*", "/lo/*", "/word-para-pdf/*"]);
  // Dois padrões casando a mesma URL fariam o Cloudflare repetir o cabeçalho (valor inválido): nenhum pode ser prefixo de outro.
  for (const a of iso) for (const b of iso) if (a !== b) assert.ok(!b.startsWith(a.replace(/\*$/, "")), `${a} cobre ${b}`);
  assert.doesNotMatch(read("index.html"), /Cross-Origin/);
});

test("Word para PDF: página, conversor (versão e bibliotecas) e aviso de memória", () => {
  const page = read("word-para-pdf/index.html");
  assert.match(page, /initWordPdf\(\)/);
  assert.match(page, /Passo 1 de 2/);
  assert.match(page, /Passo 2 de 2/);
  assert.match(page, /75 MB/);
  for (const f of ["browser.js", "browser.worker.global.js", "soffice.js", "soffice.worker.js"]) assert.ok(files.includes(`lib/lo/${f}`), f);
  const code = readFileSync(new URL("../scripts/lo-pack.mjs", import.meta.url), "utf8");
  assert.match(code, /VERSION = "2\.7\.2"/);
  assert.match(code, /PART = 8 \* 1024 \* 1024/); // bem abaixo do limite de 25 MiB por arquivo do Cloudflare
  assert.match(read("app.js"), /LO_VER = "2\.7\.2"/); // a versão do cliente tem de ser a do empacotador
  assert.match(read("privacidade/index.html"), /LibreOffice/);
});

test("anúncios: com o interruptor desligado, nada de anúncio nem de aviso de cookies; ligado, só nas ferramentas", async () => {
  const src = "https://bauval.org/21/43fd20cd07d0b90d1c00012a9ba01bd0";
  const cfg = await import("../src/core/config.mjs");
  for (const f of html) {
    assert.equal(read(f).includes(src), cfg.ADS_ON && !["index.html", "sobre/index.html", "contato/index.html", "privacidade/index.html"].includes(f), f);
    assert.equal(read(f).includes('id="ckok"'), cfg.ADS_ON, f);
  }
  assert.equal(/Adsterra/.test(read("privacidade/index.html")), cfg.ADS_ON);
  assert.match(read("privacidade/index.html"), cfg.ADS_ON ? /pela rede Adsterra/ : /não exibe anúncios/);
});

test("Redimensionar imagem é uma ferramenta só (px, %, pré-ajustes e KB); reduzir-foto-para-kb é só outra entrada", () => {
  const kb = read("reduzir-foto-para-kb/index.html"), rs = read("redimensionar-imagem/index.html");
  for (const c of [kb, rs]) for (const m of ['data-mode="px"', 'data-mode="pct"', 'data-mode="pre"', 'data-mode="kb"', 'data-kb="100"', 'id="sharp"']) assert.ok(c.includes(m), m);
  assert.match(kb, /initResize\("kb"\)/); assert.match(rs, /initResize\("px"\)/);
  assert.match(read("app.js"), /window\.initResize = function/);
  assert.match(read("sitemap.xml"), /reduzir-foto-para-kb/);
  assert.ok(!rs.includes('href="/reduzir-foto-para-kb/"'), "Outras ferramentas não repete a entrada");
});

test("reformulação: cabeçalho com menu e sem botão de apoio no topo; apoio no menu, no rodapé e depois do download", () => {
  const c = read("index.html");
  assert.match(c, /id="menubtn"/);
  assert.match(c, /id="menu"[^>]*hidden/);
  assert.doesNotMatch(c, /class="support"/);
  assert.match(c.match(/<div class="menu"[\s\S]*?<\/header>/)[0], /Apoie o projeto/);
  for (const t of tools) assert.ok(read(`${t.slug}/index.html`).includes('id="thanks"'), t.slug);
  assert.match(read("app.js"), /function thanks\(\)/);
});

test("reformulação: início com Mais usadas, filtro e lista por grupo; Converter imagem é uma só, com portas de entrada", () => {
  const c = read("index.html");
  assert.match(c, /Mais usadas/);
  assert.match(c, /id="filter"/);
  for (const g of ['data-grp="pdf"', 'data-grp="img"', 'data-grp="qr"']) assert.ok(c.includes(g), g);
  assert.ok(c.includes('href="/converter-imagem/"'));
  assert.ok(!c.includes('href="/png-para-jpg/"') && !c.includes('href="/heic-para-jpg/"'), "portas de entrada não ganham cartão");
  const conv = read("converter-imagem/index.html");
  for (const m of ['data-t="image/jpeg"', 'data-t="image/png"', 'data-t="image/webp"', 'id="go"']) assert.ok(conv.includes(m), m);
  assert.match(read("png-para-jpg/index.html"), /class="chip on" data-t="image\/jpeg"/);
  assert.match(read("webp-para-png/index.html"), /class="chip on" data-t="image\/png"/);
  assert.match(read("app.js"), /window\.initConverter = function \(\)/);
});

test("reformulação: cada ferramenta tem ícone próprio e o botão grande de escolher arquivo", () => {
  const icons = new Set(tools.filter((t) => !t.entry).map((t) => t.icon));
  assert.equal(icons.size, tools.filter((t) => !t.entry).length, "ícones repetidos entre ferramentas");
  for (const slug of ["organizar-pdf", "word-para-pdf", "redimensionar-imagem", "converter-imagem"]) assert.match(read(`${slug}/index.html`), /class="btn big"/, slug);
});

test("movimento: molas em variáveis, botão que amassa, aba que desliza, entrada dos itens, respeita reduzir movimento e sem batida de coração", () => {
  const css = read("style.css"), js = read("app.js");
  for (const v of ["--mola", "--rapido", "--cor", "--entra"]) assert.ok(css.includes(v), v);
  assert.match(css, /\.btn:active\{/);
  assert.match(css, /prefers-reduced-motion:reduce/);
  assert.match(css, /@keyframes fadeup/);
  assert.doesNotMatch(css, /heartbeat|@keyframes beat/);
  assert.match(js, /data-slide/);
  assert.match(read("organizar-pdf/index.html"), /data-slide/);
  assert.match(read("redimensionar-imagem/index.html"), /id="modes" data-slide/);
});
