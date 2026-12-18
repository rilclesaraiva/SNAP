// Juntar e dividir PDF. Lógica do navegador em client.js (biblioteca pdf-lib carregada na hora de usar).
import { privBadge } from "../../core/layout.mjs";
import { toolPage } from "../../core/page.mjs";
import { others } from "../../data/tools.mjs";

const merge = () => {
  const widget = `<div class="card"><div id="drop" class="drop" tabindex="0" role="button"><strong>Escolha ou arraste os PDFs</strong><small>Dois ou mais arquivos. Depois você ajusta a ordem</small></div>
<input id="file" type="file" accept="application/pdf,.pdf" multiple hidden>
<div id="list" class="list"></div>
<div class="row"><button id="go" class="btn" hidden>Juntar PDFs</button><button id="clear" class="btn sec" hidden>Limpar lista</button></div><p id="msg" class="note" role="status"></p><div id="res" class="list"></div></div>${privBadge}`;
  const steps = `<ol><li>Escolha os PDFs que quer juntar.</li><li>Use as setas para colocar na ordem certa e o X para tirar algum.</li><li>Toque em Juntar PDFs e baixe o arquivo final.</li></ol>`;
  const faqs = [
    ["Meus PDFs são enviados para algum servidor?", "Não. A junção é feita no seu navegador e os arquivos não saem do seu aparelho."],
    ["Tem limite de arquivos ou de páginas?", "Não colocamos limite. O que pesa é a memória do seu aparelho: PDFs muito grandes podem ficar lentos em celulares mais simples."],
    ["Dá para juntar PDF com senha?", "Ainda não. Tire a senha antes e tente de novo."],
  ];
  return { widget, steps, faqs, init: "initPdfMerge();" };
};

const split = () => {
  const widget = `<div class="card"><div id="drop" class="drop" tabindex="0" role="button"><strong>Escolha ou arraste um PDF</strong><small>Um arquivo por vez</small></div>
<input id="file" type="file" accept="application/pdf,.pdf" hidden>
<div id="opts" hidden><div id="info" class="note"></div>
<div id="thumbs" class="thumbs" aria-label="Páginas do PDF"></div>
<div class="tabs" role="tablist"><button type="button" role="tab" data-m="pages" aria-selected="true">Páginas</button><button type="button" role="tab" data-m="range" aria-selected="false">Intervalo</button></div>
<div id="pane-range" hidden><div id="ranges"></div>
<div class="row"><button id="addr" type="button" class="btn sec sm">+ Adicionar intervalo</button></div>
<div class="row"><label><input id="merge1" type="checkbox"> Unir todos os intervalos em um único PDF</label></div></div>
<div id="pane-pages"><div class="row"><label><input type="radio" name="pm" value="sel" checked> Selecionar páginas</label></div>
<div class="row"><label><input type="radio" name="pm" value="all"> Extrair todas as páginas (um PDF por página)</label></div>
<div id="selbox"><div class="row"><label for="pages">Páginas <input id="pages" type="text" inputmode="numeric" placeholder="Toque nas páginas ou digite 1-3, 5" style="width:240px"></label><button id="selall" type="button" class="btn sec sm">Todas</button><button id="selnone" type="button" class="btn sec sm">Limpar</button></div>
<div class="row"><label><input id="merge2" type="checkbox"> Unir as páginas selecionadas em um único PDF</label></div></div></div>
<p id="count" class="note" role="status"></p>
<div class="row"><button id="go" class="btn">Dividir PDF</button></div></div>
<p id="msg" class="note" role="status"></p><div id="res" class="list"></div><div class="row"><button id="all" class="btn sec" hidden>Baixar todos</button></div></div>${privBadge}`;
  const steps = `<ol><li>Escolha o PDF. As páginas aparecem para você conferir.</li><li>Em Páginas, toque nas que quer (ou extraia todas, um arquivo por página). Em Intervalo, defina de que página até que página cada arquivo vai ter, e use “Adicionar intervalo” para criar vários.</li><li>Se preferir um arquivo só, marque a opção de unir. Toque em Dividir PDF e baixe.</li></ol>`;
  const faqs = [
    ["Meus PDFs são enviados para algum servidor?", "Não. A divisão é feita no seu navegador e o arquivo não sai do seu aparelho."],
    ["Posso mudar a ordem das páginas?", "Sim. Em Páginas, escolha Selecionar páginas e digite na ordem que quiser, por exemplo 3, 1, 2. Se marcar para unir, o PDF sai nessa ordem."],
    ["Por que o navegador pede para baixar vários arquivos?", "Quando a divisão gera vários PDFs, alguns navegadores pedem permissão para baixar mais de um arquivo de uma vez. Use Baixar todos ou marque a opção de unir em um PDF só."],
  ];
  return { widget, steps, faqs, init: "initPdfSplit();" };
};

const organize = () => {
  const widget = `<div class="card"><div id="drop" class="drop" tabindex="0" role="button"><strong>Escolha ou arraste um PDF</strong><small>Um arquivo por vez</small></div>
<input id="file" type="file" accept="application/pdf,.pdf" hidden>
<div id="opts" hidden><div id="info" class="note"></div>
<div class="row"><button id="rotall" type="button" class="btn sec sm">↻ Girar todas</button><button id="reset" type="button" class="btn sec sm">Restaurar tudo</button></div>
<div id="grid" class="thumbs org" aria-label="Páginas do PDF"></div>
<p class="note">↻ gira a página, ✕ tira, ‹ e › mudam a ordem. Nada é apagado até você criar o PDF.</p>
<p id="count" class="note" role="status"></p>
<div class="row"><button id="go" class="btn">Criar PDF</button></div></div>
<p id="msg" class="note" role="status"></p><div id="res" class="list"></div></div>${privBadge}`;
  const steps = `<ol><li>Escolha o PDF. As páginas aparecem em miniatura.</li><li>Gire, tire ou mude de lugar as páginas que quiser. Dá para desfazer com ↩ ou Restaurar tudo.</li><li>Toque em Criar PDF e baixe o arquivo novo. O original não é alterado.</li></ol>`;
  const faqs = [
    ["O PDF original é alterado?", "Não. O SNAP cria um arquivo novo, com as páginas na ordem e na posição que você escolheu."],
    ["Meus arquivos são enviados para algum servidor?", "Não. Tudo acontece no seu navegador e o arquivo não sai do seu aparelho."],
    ["Dá para organizar PDF com senha?", "Ainda não. Tire a senha e tente de novo."],
  ];
  return { widget, steps, faqs, init: "initPdfOrganize();" };
};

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
