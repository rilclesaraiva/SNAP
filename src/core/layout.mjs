// Layout comum a todas as páginas. Sem regra de negócio.
import { NAME, SITE, YEAR, SLOGAN } from "./config.mjs";

export const AD = (n) => `<div class="ad-slot" data-slot="${n}"><!-- ANÚNCIO ${n} --></div>`;

export const privBadge = `<p class="priv">🔒 Seus arquivos não saem do seu aparelho. A conversão acontece aqui no navegador.</p>`;

export const faq = (items) =>
  `<section class="faq"><h2>Perguntas frequentes</h2>${items
    .map(([q, a]) => `<details><summary>${q}</summary><p>${a}</p></details>`)
    .join("")}</section>`;

export function layout({ path, title, desc, body, ld }) {
  const noindex = SITE ? "" : '<meta name="robots" content="noindex,nofollow">';
  const canonical = SITE ? `<link rel="canonical" href="${SITE + path}">` : "";
  return `<!doctype html>
<html lang="pt-BR"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${title} | ${NAME}</title>
<meta name="description" content="${desc}">
${noindex}${canonical}
<meta property="og:title" content="${title}"><meta property="og:description" content="${desc}"><meta property="og:type" content="website">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="stylesheet" href="/style.css">
${ld ? `<script type="application/ld+json">${JSON.stringify(ld)}</script>` : ""}
<!-- ADS-HEAD: script da rede de anúncios entra aqui -->
</head><body>
<header class="top"><div class="wrap"><a class="logo" href="/"><img src="/favicon.svg" alt="" width="32" height="32">${NAME}</a><nav><a href="/#ferramentas">Ferramentas</a><a href="/sobre/">Sobre</a></nav></div></header>
<main class="wrap">
${body}
</main>
<footer class="wrap"><a href="/privacidade/">Privacidade</a><a href="/sobre/">Sobre</a><a href="/contato/">Contato</a><p>© ${YEAR} ${NAME}: ${SLOGAN}. Seus arquivos são processados no seu aparelho.</p></footer>
<script src="/app.js"></script>
</body></html>`;
}
