// Juntar e dividir PDF. Lógica do navegador em client.js (biblioteca pdf-lib carregada na hora de usar).
import { privBadge } from "../../core/layout.mjs";
import { toolPage } from "../../core/page.mjs";
import { others } from "../../data/tools.mjs";

// Juntar, dividir e organizar são a mesma ferramenta (tela única); cada página só muda o texto e o modo inicial de salvar.
const orgWidget = (dropTitle, dropHint) => `<div class="card"><div id="drop" class="drop" tabindex="0" role="button"><strong>${dropTitle}</strong><small>${dropHint}</small></div>
<input id="file" type="file" accept="application/pdf,.pdf" multiple hidden>
<div id="opts" hidden><div id="chips" class="chips"></div>
<div class="row"><button id="selall" type="button" class="btn sec sm">Selecionar todas</button><button id="rotall" type="button" class="btn sec sm">↻ Girar todas</button><button id="reset" type="button" class="btn sec sm">Restaurar</button></div>
<div id="grid" class="thumbs org" aria-label="Páginas dos PDFs"></div>
<div id="bar" class="selbar" hidden><span id="barn"></span><button id="rot" type="button" class="btn sm">↻ Girar</button><button id="del" type="button" class="btn sm">✕ Tirar</button><button id="left" type="button" class="btn sm" aria-label="Mover para antes">‹</button><button id="right" type="button" class="btn sm" aria-label="Mover para depois">›</button><button id="clearsel" type="button" class="btn sm">Limpar</button></div>
<p class="note">Toque numa página para selecionar. Os botões agem nas selecionadas. Nada muda no seu arquivo original.</p>
<fieldset class="savemode"><legend>Como salvar</legend>
<label><input type="radio" name="sm" value="one"> Um PDF só</label>
<label><input type="radio" name="sm" value="sel"> Só as selecionadas</label>
<label><input type="radio" name="sm" value="each"> Um PDF por página</label>
<label><input type="radio" name="sm" value="range"> Por intervalos</label></fieldset>
<div id="pane-range" hidden><div id="ranges"></div><div class="row"><button id="addr" type="button" class="btn sec sm">+ Adicionar intervalo</button></div></div>
<p id="count" class="note" role="status"></p>
<div class="row"><button id="go" class="btn">Criar PDF</button></div></div>
<p id="msg" class="note" role="status"></p><div id="res" class="list"></div><div class="row"><button id="all" class="btn sec" hidden>Baixar todos</button></div></div>${privBadge}`;

const NOPASS = ["Dá para usar com PDF com senha?", "Ainda não. Tire a senha antes e tente de novo."];
const NOSERVER = ["Meus PDFs são enviados para algum servidor?", "Não. Tudo acontece no seu navegador e os arquivos não saem do seu aparelho."];

const merge = () => ({
  widget: orgWidget("Escolha ou arraste os PDFs", "Dois ou mais arquivos. Depois você ajusta a ordem das páginas"),
  steps: `<ol><li>Escolha os PDFs que quer juntar. Use “Adicionar PDF” para pôr mais.</li><li>Se precisar, selecione páginas e mude a ordem, gire ou tire alguma.</li><li>Deixe “Um PDF só” marcado, toque em Criar PDF e baixe.</li></ol>`,
  faqs: [NOSERVER, ["Tem limite de arquivos ou de páginas?", "Não colocamos limite. O que pesa é a memória do seu aparelho: PDFs muito grandes podem ficar lentos em celulares mais simples."], NOPASS],
  init: 'initPdfOrganize("one");',
});

const split = () => ({
  widget: orgWidget("Escolha ou arraste o PDF", "As páginas aparecem para você escolher"),
  steps: `<ol><li>Escolha o PDF. As páginas aparecem em miniatura.</li><li>Escolha como salvar: um PDF por página, só as páginas selecionadas ou por intervalos (de uma página até outra).</li><li>Toque em Criar PDF e baixe. Se gerar vários, use Baixar todos.</li></ol>`,
  faqs: [NOSERVER, ["Posso mudar a ordem das páginas?", "Sim. Selecione as páginas e use ‹ e › para mover. Quem escolhe “Só as selecionadas” ou “Um PDF só” recebe nessa ordem."], ["Por que o navegador pede para baixar vários arquivos?", "Quando a divisão gera vários PDFs, alguns navegadores pedem permissão para baixar mais de um arquivo de uma vez. Use Baixar todos ou escolha “Um PDF só”."]],
  init: 'initPdfOrganize("each");',
});

const organize = () => ({
  widget: orgWidget("Escolha ou arraste os PDFs", "Um ou mais arquivos"),
  steps: `<ol><li>Escolha os PDFs. As páginas aparecem em miniatura, uma ao lado da outra.</li><li>Toque nas páginas que quer mexer e use os botões: girar, tirar ou mover.</li><li>Escolha como salvar, toque em Criar PDF e baixe. O original não é alterado.</li></ol>`,
  faqs: [["O PDF original é alterado?", "Não. O SNAP cria um arquivo novo, com as páginas na ordem e na posição que você escolheu."], NOSERVER, NOPASS],
  init: 'initPdfOrganize("one");',
});

const DOTS = (cols, f) => `<span class="dots" data-for="${f}">${cols.map(([c, n], i) => `<button type="button" class="dotb${i ? "" : " on"}" data-c="${c}" style="background:${c}" aria-label="${n}"></button>`).join("")}</span>`;
const edit = () => ({
  widget: `<div class="card"><div id="drop" class="drop" tabindex="0" role="button"><strong>Escolha ou arraste o PDF</strong><small>Um arquivo por vez</small></div>
<input id="file" type="file" accept="application/pdf,.pdf" hidden>
<div id="ed" hidden><div id="info" class="note"></div>
<div class="pnav"><button id="prev" type="button" class="btn sec sm" aria-label="Página anterior">‹</button><b id="pno"></b><button id="next" type="button" class="btn sec sm" aria-label="Próxima página">›</button></div>
<div class="zbar"><button id="zout" type="button" class="btn sec sm" aria-label="Diminuir o zoom">−</button><button id="zval" type="button" class="btn sec sm" aria-label="Voltar a 100%">100%</button><button id="zin" type="button" class="btn sec sm" aria-label="Aumentar o zoom">+</button><button id="zfit" type="button" class="btn sec sm">Ajustar</button><button id="hand" type="button" class="btn sec sm" aria-pressed="false"><svg class="ic" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 13V5.5a1.5 1.5 0 0 1 3 0V12M11 11V3.5a1.5 1.5 0 0 1 3 0V12M14 11.5V5.5a1.5 1.5 0 0 1 3 0V13M17 8.5a1.5 1.5 0 0 1 3 0V15a6 6 0 0 1-6 6h-2a6 6 0 0 1-4.7-2.3L4 14.5a1.6 1.6 0 0 1 2.4-2.1L8 14"/></svg> Mover</button></div>
<div id="sheet" class="sheet"><div id="pgw" class="pgw"><canvas id="cv"></canvas><div id="ov" class="ov"></div></div></div>
<div id="selbar" class="selbar" hidden><span>Selecionado</span><button id="smaller" type="button" class="btn sm">− Menor</button><button id="bigger" type="button" class="btn sm">+ Maior</button><button id="remove" type="button" class="btn sm">✕ Tirar</button></div>
<div class="tools2 slide" role="tablist" data-slide><button type="button" role="tab" data-t="swap" aria-selected="true">Trocar texto</button><button type="button" role="tab" data-t="text" aria-selected="false">Texto</button><button type="button" role="tab" data-t="image" aria-selected="false">Imagem</button><button type="button" role="tab" data-t="sign" aria-selected="false">Assinar</button><button type="button" role="tab" data-t="hl" aria-selected="false">Destacar</button><button type="button" role="tab" data-t="redact" aria-selected="false">Tarjar</button></div>
<div class="pane" data-p="swap"><p class="note">Toque no texto da página que quer trocar. O que dá para trocar fica com borda tracejada.</p>
<div id="swedit" hidden><p class="note">Estava: <b id="swold"></b></p><input id="swnew" type="text" maxlength="200" autocomplete="off" aria-label="Novo texto"><div class="row"><button id="swok" type="button" class="btn">Trocar</button><button id="swcancel" type="button" class="btn sec">Cancelar</button></div></div>
<details id="fr" class="fr"><summary>Localizar e trocar em todas as páginas</summary>
<label>Localizar<input id="fnd" type="text" maxlength="200" autocomplete="off"></label><label>Trocar por<input id="rep" type="text" maxlength="200" autocomplete="off"></label>
<p id="fcount" class="note" role="status"></p><div class="row"><button id="fall" type="button" class="btn" disabled>Trocar todas</button><button id="fone" type="button" class="btn sec" disabled>Trocar só a primeira</button></div></details>
<p class="note">O texto antigo sai do arquivo e o fundo fica na cor da página. A letra nova usa fonte padrão (Helvetica) e a página trocada fica um pouco maior e menos nítida, mas o texto continua selecionável. Só funciona em PDF com texto de verdade; em foto ou escaneado, use Cobrir.</p></div>
<div class="pane" data-p="text" hidden><input id="txt" type="text" maxlength="200" placeholder="Escreva aqui e toque na página" autocomplete="off">
<div class="row"><span>Cor ${DOTS([["#1E1A16", "Preto"], ["#185FA5", "Azul"], ["#C62828", "Vermelho"]], "text")}</span><button id="bold" type="button" class="btn sec sm" aria-pressed="false">N</button></div></div>
<div class="pane" data-p="image" hidden><div class="row"><button id="addimg" type="button" class="btn sec">Escolher imagem</button></div><input id="imgfile" type="file" accept="image/png,image/jpeg,image/webp" hidden><p class="note">A imagem entra no meio da página. Arraste para o lugar e use Maior ou Menor.</p></div>
<div class="pane" data-p="sign" hidden><canvas id="pad" class="pad" width="600" height="240" aria-label="Área para desenhar a assinatura"></canvas><div class="row"><button id="padclear" type="button" class="btn sec sm">Limpar</button><button id="padok" type="button" class="btn sm">Usar assinatura</button></div><p class="note">Desenhe com o dedo ou o mouse. Ela entra na página como imagem, para você arrastar.</p></div>
<div class="pane" data-p="hl" hidden><div class="row"><span>Cor ${DOTS([["#FFE600", "Amarelo"], ["#5CE65C", "Verde"], ["#FF8FD0", "Rosa"]], "hl")}</span></div><p class="note">Arraste sobre o trecho que quer destacar.</p></div>
<div class="pane" data-p="redact" hidden><p class="note">Arraste sobre o que quer esconder e escolha como:</p>
<label class="opt"><input type="radio" name="rm" value="cover"> <span><b>Cobrir</b><br>Só cobre. O texto original continua no arquivo e pode ser copiado.<br><em>Recomendável para: esconder algo sem importância, como um rabisco, uma anotação ou um enfeite. O PDF continua leve e com o texto original.</em></span></label>
<div class="boxc"><b>Cor</b><div class="row"><button type="button" class="btn sm" data-b="auto" aria-pressed="true">Automática</button><button type="button" class="btn sm sec" data-b="#FFFFFF" aria-pressed="false">Branco</button><button type="button" class="btn sm sec" data-b="#121212" aria-pressed="false">Preto</button></div>
<p class="note">Automática pega a cor do fundo da página, ao redor do trecho.</p>
<div class="row">${DOTS([["#FFFFFF", "Branco"], ["#121212", "Preto"], ["#9E9E9E", "Cinza"], ["#FFE600", "Amarelo"], ["#5CE65C", "Verde"], ["#FF8FD0", "Rosa"], ["#E2634D", "Vermelho"], ["#3B82F6", "Azul"]], "box")}</div>
<div class="row"><label>Outra cor (hexadecimal) <input id="bhex" type="text" maxlength="7" placeholder="#FFFFFF" autocomplete="off" spellcheck="false"></label><span id="bsw" class="swatch" aria-hidden="true"></span><button id="bpick" type="button" class="btn sec sm" aria-pressed="false">Pegar da página</button></div></div>
<label class="opt"><input type="radio" name="rm" value="redact" checked> <span><b>Tarjar de verdade</b><br>Apaga o dado do arquivo. O resto continua selecionável. A página fica um pouco maior e com menos nitidez.<br><em>Recomendável para: dados que não podem vazar, como CPF, endereço e número de conta.</em></span></label></div>
<p id="warn" class="note err" hidden>Você usou Cobrir: o texto que está embaixo continua dentro do arquivo e pode ser copiado. Para dado que não pode vazar, use Tarjar de verdade.</p>
<div class="row"><button id="undo" type="button" class="btn sec">↩ Desfazer</button><button id="go" class="btn">Criar PDF</button></div></div>
<p id="msg" class="note" role="status"></p><div id="res" class="list"></div></div>${privBadge}`,
  steps: `<ol><li>Escolha o PDF e vá até a página que quer mexer.</li><li>Escolha a ferramenta: troque um texto que já está no PDF, escreva um texto, ponha uma imagem ou assinatura, destaque um trecho ou esconda um dado. Arraste o que pôs para o lugar certo.</li><li>Toque em Criar PDF e baixe. O original não é alterado.</li></ol>`,
  faqs: [
    ["Dá para mudar o texto que já está no PDF?", "Dá, na aba Trocar texto: toque no texto da página, digite o novo e pronto. Para o mesmo texto em várias linhas ou páginas, use Localizar e trocar. O texto antigo sai do arquivo e a letra nova usa fonte padrão (Helvetica). Só funciona em PDF com texto de verdade, que dá para selecionar; em PDF escaneado ou foto, use Cobrir."],
    ["Dá para escolher a cor do Cobrir e do Tarjar?", "Dá. A cor Automática pega o fundo da página ao redor do trecho, então o corretivo não aparece. Também tem branco, preto, outras cores prontas, um campo para digitar o código hexadecimal e o botão Pegar da página, que copia a cor de qualquer ponto do documento."],
    ["Qual a diferença entre Cobrir e Tarjar de verdade?", "Cobrir só põe uma tarja por cima: o texto de baixo continua no arquivo e pode ser copiado. Tarjar de verdade apaga o dado: a página vira imagem com o trecho preto e o resto do texto continua selecionável, mas fica um pouco maior e menos nítida."],
    ["Dá para dar zoom na página?", "Dá. Use − e + (de 50% a 300%), Ajustar para voltar à largura da tela, Ctrl + roda do mouse no computador ou dois dedos no celular. Com a mãozinha (Mover) ligada, arrastar move a página; desligada, arrastar mexe no que você pôs."],
    ["Quais letras posso usar no texto?", "Letras, números e acentos do português. Emojis e alfabetos como o grego ou o árabe ainda não funcionam."],
    ["Meus arquivos são enviados para algum servidor?", "Não. Tudo acontece no seu navegador e o arquivo não sai do seu aparelho."],
    ["Dá para editar PDF com senha?", "Ainda não. Tire a senha antes e tente de novo."],
  ],
  init: "initPdfEdit();",
});

const imgpdf = () => {
  const widget = `<div class="card"><div id="drop" class="drop" tabindex="0" role="button"><strong>Escolha ou arraste as imagens</strong><small>JPG, PNG ou WebP. Várias de uma vez, cada uma vira uma página</small></div>
<input id="file" type="file" accept="image/jpeg,image/png,image/webp" multiple hidden>
<div id="list" class="list"></div>
<div class="row"><label>Tamanho da página <select id="psize"><option value="a4">A4 (a imagem cabe na folha)</option><option value="fit">Igual à imagem</option></select></label></div>
<div class="row"><button id="go" class="btn" hidden>Criar PDF</button><button id="clear" class="btn sec" hidden>Limpar lista</button></div><p id="msg" class="note" role="status"></p><div id="res" class="list"></div></div>${privBadge}`;
  const steps = `<ol><li>Escolha as imagens, na ordem que quiser ou ajuste depois com as setas.</li><li>Escolha entre página A4 ou do tamanho da imagem.</li><li>Toque em Criar PDF e baixe o arquivo.</li></ol>`;
  const faqs = [
    ["As fotos do celular saem na posição certa?", "Sim. A rotação da foto é respeitada antes de colocar no PDF."],
    ["Dá para usar fotos HEIC do iPhone?", "Ainda não aqui. Converta antes em HEIC para JPG, aqui mesmo no SNAP, e depois monte o PDF."],
    ["Meus arquivos são enviados para algum servidor?", "Não. O PDF é montado no seu navegador."],
  ];
  return { widget, steps, faqs, init: "initImgPdf();" };
};

const pdfjpg = () => {
  const widget = `<div class="card"><div id="drop" class="drop" tabindex="0" role="button"><strong>Escolha ou arraste um PDF</strong><small>Cada página vira uma imagem JPG</small></div>
<input id="file" type="file" accept="application/pdf,.pdf" hidden>
<div id="opts" hidden><div id="info" class="note"></div>
<div class="row"><label>Qualidade <select id="scale"><option value="1.5">Normal</option><option value="2" selected>Alta</option><option value="3">Máxima (arquivos maiores)</option></select></label></div>
<div class="row"><button id="go" class="btn">Converter para JPG</button></div></div>
<p id="msg" class="note" role="status"></p><div id="res" class="list"></div><div class="row"><button id="all" class="btn sec" hidden>Baixar todas</button></div></div>${privBadge}`;
  const steps = `<ol><li>Escolha o PDF.</li><li>Escolha a qualidade. Alta serve para a maioria dos usos.</li><li>Baixe cada página ou todas de uma vez.</li></ol>`;
  const faqs = [
    ["Qual qualidade devo escolher?", "Alta serve para ler na tela e enviar por mensagem. Use Máxima se precisar imprimir ou dar zoom."],
    ["Meus arquivos são enviados para algum servidor?", "Não. O PDF é lido e convertido no seu navegador."],
    ["Dá para converter PDF com senha?", "Ainda não. Tire a senha e tente de novo."],
  ];
  return { widget, steps, faqs, init: "initPdfJpg();" };
};

export function render(t) {
  const p = { pdfmerge: merge, pdfsplit: split, pdforg: organize, pdfedit: edit, imgpdf, pdfjpg }[t.kind]();
  return toolPage(t, { ...p, others: others(t.slug) });
}
