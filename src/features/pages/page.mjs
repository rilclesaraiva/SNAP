// Páginas institucionais: início, sobre, contato e privacidade.
import { NAME, CONTACT_EMAIL, TAGLINE, SLOGAN } from "../../core/config.mjs";
import { layout, AD, privBadge } from "../../core/layout.mjs";
import { tools, toolCards } from "../../data/tools.mjs";

export function render() {
  const home = layout({
    path: "/",
    title: "Converta em um estalo: ferramentas grátis de imagem e QR Code",
    desc: "Converta HEIC para JPG, comprima imagens e crie QR Codes grátis. Tudo no navegador, sem cadastro e sem enviar arquivos.",
    body: `<div style="display:flex;gap:16px;align-items:center;margin-top:24px"><img src="/favicon.svg" alt="Castor do ${NAME}" width="72" height="72"><div><h1 style="margin:0">${TAGLINE}</h1><p class="lead" style="margin:6px 0 0">${SLOGAN}. Ferramentas grátis e sem cadastro, que rodam no seu navegador. Converta em um estalo.</p></div></div>
${privBadge}${AD(1)}<section id="ferramentas"><h2>Ferramentas</h2>${toolCards(tools)}</section>${AD(2)}
<section class="prose"><h2>Por que o processamento local?</h2><p>A maioria dos conversores online envia o seu arquivo para um servidor. Aqui o trabalho é feito pelo próprio navegador. Fotos, documentos e dados pessoais não saem do seu aparelho, e a conversão costuma ser mais rápida.</p></section>`,
  });

  const sobre = layout({
    path: "/sobre/", title: "Sobre", desc: `Sobre o ${NAME}.`,
    body: `<h1>Sobre</h1><div class="prose"><p><strong>${NAME}: ${TAGLINE}.</strong> É um lugar para quem trabalha encontrar o que precisa para facilitar a rotina, sem complicação e sem pose. Por enquanto são ferramentas de conversão de imagem e QR Code; PDF e calculadoras vêm a seguir.</p><p>Tudo funciona no navegador, rápido como um estalar de dedos, de graça e sem cadastro: nenhum arquivo seu é enviado para os nossos servidores. ${SLOGAN}.</p><p>O site é mantido com anúncios. Se encontrar um erro ou tiver uma sugestão de ferramenta, fale pela página de <a href="/contato/">contato</a>.</p></div>`,
  });

  const contato = layout({
    path: "/contato/", title: "Contato", desc: `Fale com o ${NAME}.`,
    body: `<h1>Contato</h1><div class="prose"><p>Sugestões, erros e parcerias: escreva para <b>${CONTACT_EMAIL}</b>.</p></div>`,
  });

  const privacidade = layout({
    path: "/privacidade/", title: "Política de privacidade", desc: `Política de privacidade do ${NAME}.`,
    body: `<h1>Política de privacidade</h1><div class="prose">
<p><b>Seus arquivos.</b> As conversões, compressões e gerações de QR Code acontecem no seu navegador. Os arquivos e textos que você usa nas ferramentas não são enviados nem armazenados por nós.</p>
<p><b>Dados de navegação.</b> Podemos usar ferramentas de estatística para saber quais páginas são mais visitadas. Elas podem registrar dados como página acessada, tipo de navegador e país aproximado.</p>
<p><b>Anúncios e cookies.</b> Exibimos anúncios de terceiros. Esses parceiros, incluindo o Google, podem usar cookies para mostrar anúncios com base nas suas visitas a este e a outros sites. Você pode gerenciar a personalização de anúncios do Google em <a href="https://adssettings.google.com">adssettings.google.com</a>. Também pode limitar cookies nas configurações do seu navegador.</p>
<p><b>Bibliotecas externas.</b> Algumas ferramentas carregam uma biblioteca de código de um CDN público (jsDelivr) na primeira vez que são usadas. Seus arquivos não são enviados a esse CDN.</p>
<p><b>Seus direitos (LGPD).</b> Para dúvidas ou pedidos sobre dados pessoais, use a página de <a href="/contato/">contato</a>.</p>
<p>Última atualização: 17/12/2026.</p></div>`,
  });

  return [
    { path: "index.html", html: home },
    { path: "sobre/index.html", html: sobre },
    { path: "contato/index.html", html: contato },
    { path: "privacidade/index.html", html: privacidade },
  ];
}
