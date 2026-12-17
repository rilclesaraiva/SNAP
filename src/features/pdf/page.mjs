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
<div class="row"><label><input type="radio" name="mode" value="range" checked> Extrair páginas</label><label><input type="radio" name="mode" value="each"> Separar cada página</label></div>
<div class="row" id="rangebox"><label for="range">Páginas <input id="range" type="text" inputmode="numeric" placeholder="Ex.: 1-3, 5, 8-10" style="width:210px"></label></div>
<div class="row"><button id="go" class="btn">Dividir</button></div></div>
<p id="msg" class="note" role="status"></p><div id="res" class="list"></div><div class="row"><button id="all" class="btn sec" hidden>Baixar todos</button></div></div>${privBadge}`;
  const steps = `<ol><li>Escolha o PDF.</li><li>Em Extrair páginas, digite as páginas que quer (por exemplo 1-3, 5, 8-10) e baixe um PDF só com elas. Em Separar cada página, você recebe um arquivo por página.</li><li>Baixe o resultado.</li></ol>`;
  const faqs = [
    ["Meus PDFs são enviados para algum servidor?", "Não. A divisão é feita no seu navegador e o arquivo não sai do seu aparelho."],
    ["Posso mudar a ordem das páginas?", "Sim, em Extrair páginas a ordem que você digitar é a ordem do resultado. Por exemplo, 3, 1, 2."],
    ["Por que o navegador pede para baixar vários arquivos?", "Ao separar cada página são gerados vários PDFs. Alguns navegadores pedem permissão para baixar mais de um arquivo de uma vez."],
  ];
  return { widget, steps, faqs, init: "initPdfSplit();" };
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
  const p = { pdfmerge: merge, pdfsplit: split, imgpdf, pdfjpg }[t.kind]();
  return toolPage(t, { ...p, others: others(t.slug) });
}
