// Páginas institucionais: início, sobre, contato e privacidade.
import { NAME, CONTACT_EMAIL, TAGLINE, SLOGAN, SUPPORT_URL, REPO_URL } from "../../core/config.mjs";
import { icon } from "../../core/icons.mjs";
import { layout, AD, privBadge } from "../../core/layout.mjs";
import { tools, toolCards, tile } from "../../data/tools.mjs";

export function render() {
  const imgTools = tools.filter((t) => t.cat === "img");
  const qr = tools.find((t) => t.kind === "qr");
  const quick = ["heic-para-jpg", "comprimir-imagem", "gerador-qr-code"].map((sl) => {
    const t = tools.find((x) => x.slug === sl);
    return `<a href="/${t.slug}/">${t.kind === "qr" ? "QR Code" : t.kind === "compress" ? "Comprimir imagem" : `${t.src} para ${t.dst}`}</a>`;
  }).join("");
  const hero = `<section class="hero"><div class="wrap hero-in"><div class="hero-txt"><span class="badge">Grátis · sem cadastro · no seu navegador</span>
<h1>${TAGLINE}</h1><p class="slogan">${SLOGAN}.</p>
<form class="search" id="searchf" role="search"><label class="sr" for="q">Buscar ferramenta</label>${icon("search")}<input id="q" type="search" placeholder="O que você precisa resolver? Ex.: HEIC para JPG" autocomplete="off"><button class="btn" type="submit">Buscar</button></form>
<p class="quick"><span>Mais usadas:</span>${quick}</p></div>
<div class="hero-art"><img src="/favicon.svg" alt="Castor do ${NAME}" width="240" height="240"><p class="privc">${icon("lock")} Seus arquivos não saem do aparelho</p></div></div></section><div class="haz" aria-hidden="true"></div>`;
  const home = layout({
    path: "/",
    title: "Converta em um estalo: ferramentas grátis de imagem e QR Code",
    desc: "Converta HEIC para JPG, comprima imagens e crie QR Codes grátis. Tudo no navegador, sem cadastro e sem enviar arquivos.",
    hero,
    body: `<p id="nosearch" class="nosearch" hidden>Nenhuma ferramenta com esse nome ainda. Veja as opções abaixo ou <a href="/contato/">sugira uma</a>.</p>
${AD(1)}
<section id="imagem" data-sec><h2 class="sec" data-cat="img">Ferramentas de imagem <small>convertem e comprimem no navegador</small></h2>${toolCards(imgTools)}</section>
<section data-sec class="duo"><a class="big-card" href="/${qr.slug}/" data-k="Gerador de QR Code link texto JPG PNG SVG">${tile("qr", "qr", "tile big")}<span><b>Gerador de QR Code</b><span>Link ou texto para JPG, PNG ou SVG, sempre com fundo branco.</span></span></a>
<div class="big-card soon" data-k="Calculadoras rescisão férias 13º salário PDF juntar dividir comprimir editar">${tile("pdf", "pdf", "tile big")}<span><b>PDF e calculadoras <em>Em breve</em></b><span>Juntar, dividir, comprimir e editar PDF, e contas de rescisão, férias e 13º salário.</span></span></div></section>
<section class="values"><div>${icon("gift")}<b>Grátis de verdade</b><span>Sem limite de usos, sem cadastro e sem cobrança por mês.</span></div><div>${icon("lock")}<b>Privado por padrão</b><span>O arquivo é processado no seu navegador e não vai para o nosso servidor.</span></div><div>${icon("bolt")}<b>Sem espera</b><span>Baixe na hora, sem contagem regressiva.</span></div></section>
${AD(2)}
<section class="prose"><h2>Por que o processamento local?</h2><p>A maioria dos conversores online envia o seu arquivo para um servidor. Aqui o trabalho é feito pelo próprio navegador. Fotos, documentos e dados pessoais não saem do seu aparelho, e a conversão costuma ser mais rápida.</p></section>
<script>window.addEventListener("DOMContentLoaded",function(){initSearch();});</script>`,
  });

  const sobre = layout({
    path: "/sobre/", title: "Sobre", desc: `Sobre o ${NAME}.`,
    body: `<div class="narrow"><h1>Sobre o ${NAME}</h1><p class="tag">${TAGLINE}.</p><div class="prose"><p>É um lugar para quem trabalha encontrar o que precisa para facilitar a rotina, sem complicação e sem pose. Por enquanto são ferramentas de conversão de imagem e QR Code; PDF e calculadoras vêm a seguir.</p><p>Tudo funciona no navegador, rápido como um estalar de dedos, de graça e sem cadastro: nenhum arquivo seu é enviado para os nossos servidores. ${SLOGAN}.</p><p>O site é mantido com anúncios. Se encontrar um erro ou tiver uma sugestão de ferramenta, fale pela página de <a href="/contato/">contato</a>.</p></div>
<div class="trio"><div class="card"><b>Grátis de verdade</b><span>Sem limite de usos nem cadastro. O site é mantido com anúncios.</span></div><div class="card"><b>Privado por padrão</b><span>Os arquivos ficam no seu aparelho. Nada é enviado ao nosso servidor.</span></div><div class="card"><b>Feito às claras</b><span>O código é aberto (GPL-3.0) e o uso de IA no desenvolvimento está dito no <a href="${REPO_URL}" rel="noopener">GitHub</a>.</span></div></div>
<a class="support-card" href="${SUPPORT_URL}" rel="noopener">${icon("heart")}<span><b>Apoie o projeto</b><span>O ${NAME} é gratuito. Um café ajuda a manter o site no ar e a criar mais ferramentas.</span></span></a></div>`,
  });

  const contato = layout({
    path: "/contato/", title: "Contato", desc: `Fale com o ${NAME}.`,
    body: `<div class="narrow"><h1>Contato</h1><div class="prose"><p>Sugestões, erros e parcerias: escreva para <b>${CONTACT_EMAIL}</b>.</p></div></div>`,
  });

  const privacidade = layout({
    path: "/privacidade/", title: "Política de privacidade", desc: `Política de privacidade do ${NAME}.`,
    body: `<div class="narrow"><h1>Política de privacidade</h1><div class="prose">
<p><b>Seus arquivos.</b> As conversões, compressões e gerações de QR Code acontecem no seu navegador. Os arquivos e textos que você usa nas ferramentas não são enviados nem armazenados por nós.</p>
<p><b>Dados de navegação.</b> Podemos usar ferramentas de estatística para saber quais páginas são mais visitadas. Elas podem registrar dados como página acessada, tipo de navegador e país aproximado.</p>
<p><b>Anúncios e cookies.</b> Exibimos anúncios de terceiros. Esses parceiros, incluindo o Google, podem usar cookies para mostrar anúncios com base nas suas visitas a este e a outros sites. Você pode gerenciar a personalização de anúncios do Google em <a href="https://adssettings.google.com">adssettings.google.com</a>. Também pode limitar cookies nas configurações do seu navegador.</p>
<p><b>Bibliotecas externas.</b> Algumas ferramentas carregam uma biblioteca de código de um CDN público (jsDelivr) na primeira vez que são usadas. Seus arquivos não são enviados a esse CDN.</p>
<p><b>Seus direitos (LGPD).</b> Para dúvidas ou pedidos sobre dados pessoais, use a página de <a href="/contato/">contato</a>.</p>
<p>Última atualização: 17/12/2026.</p></div></div>`,
  });

  return [
    { path: "index.html", html: home },
    { path: "sobre/index.html", html: sobre },
    { path: "contato/index.html", html: contato },
    { path: "privacidade/index.html", html: privacidade },
  ];
}
