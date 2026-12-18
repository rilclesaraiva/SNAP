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
  const p = { pdfmerge: merge, pdfsplit: split, pdforg: organize, imgpdf, pdfjpg }[t.kind]();
  return toolPage(t, { ...p, others: others(t.slug) });
}
