// Layout comum a todas as páginas. Sem regra de negócio.
import { ADS_ON, AD_NATIVE_ID, AD_NATIVE_SRC, NAME, SITE, YEAR, TAGLINE, SLOGAN, SUPPORT_URL, REPO_URL, GOOGLE_VERIFICATION } from "./config.mjs";
import { sprite, icon, wordmark } from "./icons.mjs";

export const AD = (n) => `<div class="ad-slot" data-slot="${n}"><!-- ANÚNCIO ${n} --></div>`;

// Banner Nativo da Adsterra: o contêiner tem id fixo, então só pode entrar uma vez por página. Só nas páginas de ferramenta.
export const adNative = () => !ADS_ON ? AD(1) : `<div class="ad-slot" data-slot="1"><script async fetchpriority="high" data-cfasync="false" src="${AD_NATIVE_SRC}"></script><div id="container-${AD_NATIVE_ID}"></div></div>`;

// Menu do celular: o build (entrada) injeta aqui as listas de ferramentas, porque o core não importa data.
let NAV = { pdf: "", img: "" };
export const setNav = (n) => { NAV = n; };
const menu = () => `<div class="menu" id="menu" hidden><div class="mwrap">
<a class="mi" href="/">${icon("home")}<b>Início</b></a>
<details class="mg" open><summary><span class="mi">${icon("org")}<b>PDF</b></span>${icon("chevd", "i cv")}</summary>${NAV.pdf}</details>
<details class="mg"><summary><span class="mi">${icon("convert")}<b>Imagem</b></span>${icon("chevd", "i cv")}</summary>${NAV.img}</details>
<a class="mi" href="/gerador-qr-code/">${icon("qr")}<b>QR Code</b></a>
<div class="mi dim">${icon("calc")}<b>Calculadoras</b><em>Em breve</em></div>
<div class="mlinks"><a href="/sobre/">Sobre</a><a href="/contato/">Contato</a><a href="/privacidade/">Privacidade</a></div>
<a class="msup" href="${SUPPORT_URL}" rel="noopener">${icon("heart")}<span><b>Apoie o projeto</b><span>Um cafezinho ajuda a manter no ar</span></span>${icon("chev", "i go")}</a>
<a class="mgit" href="${REPO_URL}" rel="noopener">${icon("code")} Código aberto no GitHub</a>
</div></div>`;

// Aparece depois de um download: o pedido de apoio vem quando a pessoa já ganhou tempo, não no topo.
export const thanks = `<aside class="thanks" id="thanks" hidden><span class="tile" data-cat="pdf">${icon("heart")}</span><div><b>Te ajudou?</b><p>O SNAP é grátis, sem limite e sem cadastro. Um cafezinho ajuda a manter no ar.</p><div class="row"><a class="btn sm" href="${SUPPORT_URL}" rel="noopener">${icon("heart")} Apoiar com um café</a><button class="linkbtn" id="thanksno" type="button">Agora não</button></div></div></aside>`;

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
</head><body>
${sprite}
<header class="top"><div class="wrap"><a class="logo" href="/">${wordmark()}</a><nav aria-label="Principal"><a href="/#pdf">PDF</a><a href="/#imagem">Imagem</a><a href="/gerador-qr-code/">QR Code</a><a href="/sobre/">Sobre</a></nav><button class="menubtn" id="menubtn" type="button" aria-expanded="false" aria-controls="menu" aria-label="Abrir menu">${icon("menu")}</button></div>${menu()}</header>
${hero || ""}<main class="wrap">
${body}
</main>
<footer class="foot"><div class="wrap foot-in"><div class="foot-brand"><a class="logo" href="/">${wordmark()}</a><p class="foot-tag">${TAGLINE}.</p><p>${SLOGAN}.</p></div><div><b>Ferramentas</b><a href="/#pdf">PDF</a><a href="/#imagem">Imagem</a><a href="/gerador-qr-code/">QR Code</a></div><div><b>Projeto</b><a href="/sobre/">Sobre</a><a href="/contato/">Contato</a><a href="/privacidade/">Privacidade</a></div><div><b>Apoie</b><a href="${SUPPORT_URL}" rel="noopener">Buy Me a Coffee</a><a href="${REPO_URL}" rel="noopener">GitHub</a></div></div><p class="wrap foot-copy">© ${YEAR} ${NAME}. Seus arquivos são processados no seu aparelho.</p></footer>
${ADS_ON ? `<div class="cookie" id="ck" hidden><p>Usamos cookies dos anúncios para manter o site grátis. <a href="/privacidade/">Saiba mais na Privacidade.</a></p><button class="btn" id="ckok" type="button">Entendi</button></div>` : ""}
<script src="/app.js"></script>
</body></html>`;
}
