// Layout comum a todas as páginas. Sem regra de negócio.
import { NAME, SITE, YEAR, TAGLINE, SLOGAN, SUPPORT_URL, REPO_URL, GOOGLE_VERIFICATION } from "./config.mjs";
import { sprite, icon, wordmark } from "./icons.mjs";

export const AD = (n) => `<div class="ad-slot" data-slot="${n}"><!-- ANÚNCIO ${n} --></div>`;

export const privBadge = `<p class="priv">${icon("lock")} Seus arquivos não saem do seu aparelho. A conversão acontece aqui no navegador.</p>`;

export const faq = (items) =>
  `<section class="faq"><h2>Perguntas frequentes</h2>${items
    .map(([q, a]) => `<details><summary>${q}</summary><p>${a}</p></details>`)
    .join("")}</section>`;

export function layout({ path, title, desc, body, ld, hero }) {
  const noindex = SITE ? "" : '<meta name="robots" content="noindex,nofollow">';
  const canonical = SITE ? `<link rel="canonical" href="${SITE + path}">` : "";
  return `<!doctype html>
<html lang="pt-BR"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="light dark"><meta name="theme-color" content="#1E1A16">
<title>${title} | ${NAME}</title>
<meta name="description" content="${desc}">
${noindex}${canonical}${GOOGLE_VERIFICATION.map((c) => `<meta name="google-site-verification" content="${c}">`).join("")}
<meta property="og:title" content="${title}"><meta property="og:description" content="${desc}"><meta property="og:type" content="website">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="manifest" href="/manifest.webmanifest">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<meta name="apple-mobile-web-app-title" content="${NAME}">
<link rel="stylesheet" href="/style.css">
${ld ? `<script type="application/ld+json">${JSON.stringify(ld)}</script>` : ""}
<!-- ADS-HEAD: script da rede de anúncios entra aqui -->
</head><body>
${sprite}
<header class="top"><div class="wrap"><a class="logo" href="/">${wordmark()}</a><nav aria-label="Principal"><a href="/#pdf">PDF</a><a href="/#imagem">Imagem</a><a href="/gerador-qr-code/">QR Code</a><a href="/sobre/">Sobre</a></nav><a class="support" href="${SUPPORT_URL}" rel="noopener">${icon("heart")}<span>Apoie o projeto</span></a></div></header>
${hero || ""}<main class="wrap">
${body}
</main>
<footer class="foot"><div class="wrap foot-in"><div class="foot-brand"><a class="logo" href="/">${wordmark()}</a><p class="foot-tag">${TAGLINE}.</p><p>${SLOGAN}.</p></div><div><b>Ferramentas</b><a href="/#pdf">PDF</a><a href="/#imagem">Imagem</a><a href="/gerador-qr-code/">QR Code</a></div><div><b>Projeto</b><a href="/sobre/">Sobre</a><a href="/contato/">Contato</a><a href="/privacidade/">Privacidade</a></div><div><b>Apoie</b><a href="${SUPPORT_URL}" rel="noopener">Buy Me a Coffee</a><a href="${REPO_URL}" rel="noopener">GitHub</a></div></div><p class="wrap foot-copy">© ${YEAR} ${NAME}. Seus arquivos são processados no seu aparelho.</p></footer>
<script src="/app.js"></script>
</body></html>`;
}
