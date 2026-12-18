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
  for (const fn of ["initConverter", "initCompress", "initQR", "initPdfMerge", "initPdfSplit", "initPdfOrganize", "initImgPdf", "initPdfJpg"]) assert.ok(code.includes(`window.${fn}`), fn);
});

test("sem domínio configurado o site sai com noindex e robots fechado", () => {
  assert.match(read("robots.txt"), /Disallow: \//);
  assert.match(read("index.html"), /noindex/);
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
  for (const t of tools) assert.ok(c.includes(`href="/${t.slug}/"`), t.slug);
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

test("intervalos de páginas do PDF: lê, mantém a ordem e recusa o que não existe", () => {
  const sandbox = { window: {}, document: {} };
  vm.createContext(sandbox);
  new vm.Script(read("app.js")).runInContext(sandbox);
  const parse = sandbox.window.pdfParseRanges;
  assert.deepEqual([...parse("1-3, 5", 8)], [0, 1, 2, 4]);
  assert.deepEqual([...parse("3,1 2", 3)], [2, 0, 1]);
  assert.throws(() => parse("9", 8), /8 páginas/);
  assert.throws(() => parse("5-2", 8), /invertido/);
  assert.throws(() => parse("a", 8), /Não entendi/);
  assert.throws(() => parse("", 8), /Digite/);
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
  assert.deepEqual(pdf, ["juntar-pdf", "dividir-pdf", "organizar-pdf", "imagem-para-pdf", "pdf-para-jpg"]);
  assert.equal(tools.filter((t) => t.cat === "img").some((t) => /pdf/.test(t.slug)), false);
});

test("as bibliotecas são hospedadas no site, sem CDN de terceiros", () => {
  for (const f of ["heic2any-0.0.4.min.js", "qrcode-generator-1.4.4.js", "pdf-lib-1.17.1.min.js", "pdfjs-3.11.174.min.js", "pdfjs-worker-3.11.174.min.js"]) assert.ok(files.includes("lib/" + f), f);
  assert.doesNotMatch(read("app.js"), /jsdelivr|unpkg|cdnjs/);
  assert.ok(files.includes("lib/licenses/pdfjs-Apache-2.0.txt") && files.includes("lib/licenses/pdf-lib-MIT.md"));
});
