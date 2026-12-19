// Páginas institucionais: início, sobre, contato e privacidade.
import { ADS_ON, NAME, CONTACT_EMAIL, TAGLINE, SLOGAN, SUPPORT_URL, REPO_URL } from "../../core/config.mjs";
import { icon } from "../../core/icons.mjs";
import { layout, AD, privBadge } from "../../core/layout.mjs";
import { tools, toolCards, toolRows, tile } from "../../data/tools.mjs";

export function render() {
  const byKind = (...k) => k.map((x) => tools.find((t) => t.kind === x && !t.entry));
  const pdfTools = byKind("pdforg", "pdfedit", "wordpdf", "imgpdf", "pdfjpg");
  const imgTools = byKind("conv", "imgresize", "compress");
  const popular = byKind("pdforg", "wordpdf", "imgresize", "pdfedit");
  const qr = tools.find((t) => t.kind === "qr");
  const hero = `<section class="hero"><div class="wrap hero-in"><div class="hero-txt"><span class="badge">${TAGLINE}</span>
<h1>Menos complicação,<br><em>mais solução.</em></h1>
<p class="hero-sub">Junte PDF, reduza foto, converta Word. No celular ou no computador, sem cadastro.</p>
<p class="hero-chips">Grátis · Sem cadastro · Fica no seu aparelho</p></div></div></section><div class="haz" aria-hidden="true"></div>`;
  const home = layout({
    path: "/",
    title: "Converta em um estalo: ferramentas grátis de PDF, imagem e QR Code",
    desc: "Junte PDF, converta Word para PDF, reduza foto para KB, converta HEIC para JPG e crie QR Codes grátis. Tudo no navegador, sem cadastro e sem enviar arquivos.",
    hero,
    body: `${AD(1)}
<section class="pop"><h2 class="sec2">Mais usadas</h2>${toolCards(popular)}</section>
<section class="all"><h2 class="sec2">Todas as ferramentas</h2>
<div class="chips slide" id="filter" data-slide><button type="button" class="chip on" data-f="all">Tudo</button><button type="button" class="chip" data-f="pdf">PDF</button><button type="button" class="chip" data-f="img">Imagem</button><button type="button" class="chip" data-f="qr">QR Code</button></div>
<div id="pdf" data-grp="pdf"><h3 class="grp" data-cat="pdf">PDF</h3>${toolRows(pdfTools)}</div>
<div id="imagem" data-grp="img"><h3 class="grp" data-cat="img">Imagem</h3>${toolRows(imgTools)}</div>
<div data-grp="qr"><h3 class="grp" data-cat="qr">QR Code</h3>${toolRows([qr])}</div>
<div class="soonrow" data-grp="soon"><span class="tile" data-cat="calc">${icon("calc")}</span><span class="rl"><b>Calculadoras: rescisão, férias e 13º</b><span>Em breve</span></span></div></section>
<section class="about"><b>Feito por uma pessoa, aberto pra todo mundo</b><p>Seu arquivo não sai do aparelho. Sem limite, sem cadastro, sem espera. O código está no GitHub pra qualquer um conferir.</p><a class="btn sec sm" href="${REPO_URL}" rel="noopener">${icon("code")} Ver o código</a></section>
${AD(2)}`,
  });

  const sobre = layout({
    path: "/sobre/", title: "Sobre", desc: `Sobre o ${NAME}.`,
    body: `<div class="narrow"><h1>Sobre o ${NAME}</h1><p class="tag">${TAGLINE}.</p><div class="prose"><p>É um lugar para quem trabalha encontrar o que precisa para facilitar a rotina, sem complicação e sem pose. Por enquanto são ferramentas de PDF (Word para PDF, juntar, dividir, organizar, editar, imagem para PDF e PDF para JPG), conversão de imagem e QR Code; mais PDF e calculadoras vêm a seguir.</p><p>Tudo funciona no navegador, rápido como um estalar de dedos, de graça e sem cadastro: nenhum arquivo seu é enviado para os nossos servidores. ${SLOGAN}.</p><p>O site é mantido com anúncios. Se encontrar um erro ou tiver uma sugestão de ferramenta, fale pela página de <a href="/contato/">contato</a>.</p></div>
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
<p><b>Seus arquivos.</b> As conversões (inclusive de Word para PDF), compressões, redimensionamentos de imagem, junções, divisões, reorganizações e edições de PDF e gerações de QR Code acontecem no seu navegador. Os arquivos e textos que você usa nas ferramentas não são enviados nem armazenados por nós.</p>
<p><b>Dados de navegação.</b> Podemos usar ferramentas de estatística para saber quais páginas são mais visitadas. Elas podem registrar dados como página acessada, tipo de navegador e país aproximado.</p>
${ADS_ON ? `<p><b>Anúncios e cookies.</b> Nas páginas das ferramentas exibimos anúncios de terceiros, pela rede Adsterra. Ela pode usar cookies e identificadores para mostrar anúncios com base nas suas visitas a este e a outros sites. Início, Sobre, Contato e Privacidade não têm anúncio. Você pode limitar cookies nas configurações do seu navegador. O aviso de cookies guarda, só no seu navegador, a informação de que você tocou em "Entendi".</p>` : `<p><b>Anúncios e cookies.</b> Hoje o site não exibe anúncios. Se isso mudar, esta política será atualizada antes e avisaremos na página.</p>`}
<p><b>Bibliotecas externas.</b> As ferramentas usam bibliotecas de código abertas (pdf-lib, pdf.js, heic2any, qrcode-generator e o LibreOffice em WebAssembly). Elas ficam hospedadas no próprio SNAP e só são carregadas quando você usa a ferramenta; não usamos CDN de terceiros para isso. O conversor do Word para PDF tem cerca de 75 MB e fica guardado no cache do navegador (só ele, nunca os seus documentos); limpar os dados do site apaga essa cópia.</p>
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
