// Word para PDF: converte no navegador com o LibreOffice (WebAssembly). Lógica em client.js.
import { privBadge } from "../../core/layout.mjs";
import { toolPage } from "../../core/page.mjs";
import { others } from "../../data/tools.mjs";

export function render(t) {
  const widget = `<div class="card">
<div id="step1" class="lostep"><div id="lobox"><b>Passo 1 de 2: baixar o conversor</b>
<p class="note">O SNAP converte no seu aparelho. Para isso baixa o conversor uma vez só (cerca de 75 MB) e guarda no navegador. Depois, converter leva segundos. Melhor no Wi-Fi. Em celular com pouca memória pode travar; no computador é mais seguro.</p>
<button id="lodl" type="button" class="btn">Baixar conversor (75 MB)</button>
<div id="lobar" class="lobar" hidden><i id="lofill"></i></div><p id="lostat" class="note" role="status"></p></div>
<p id="look" class="lready" hidden>✓ Conversor pronto</p></div>
<div id="step2" class="lostep lock"><b>Passo 2 de 2: escolha o documento</b>
<div id="drop" class="drop" tabindex="0" role="button" aria-disabled="true"><strong>Escolha ou arraste o documento do Word</strong><small>DOCX, DOC, ODT ou RTF. Pode escolher vários</small></div>
<input id="file" type="file" accept=".docx,.doc,.odt,.rtf" multiple hidden>
<p id="msg" class="note" role="status"></p><div id="list" class="list"></div><div class="row"><button id="all" class="btn sec" hidden>Baixar todos</button></div></div></div>${privBadge}`;
  const steps = `<ol><li>Na primeira vez, toque em Baixar conversor e espere terminar (uma vez só).</li><li>Escolha o documento do Word. A conversão leva poucos segundos.</li><li>Confira a primeira página e baixe o PDF.</li></ol>`;
  const faqs = [
    ["O PDF fica igual ao documento do Word?", "Em documentos simples, como currículo e carta, sim. Fontes que não existem aqui são trocadas por equivalentes do mesmo tamanho (Arial por Liberation Sans, Calibri por Carlito, Times New Roman por Liberation Serif). Documentos com fontes raras ou layout complexo podem quebrar a página de outro jeito. Confira o PDF antes de enviar."],
    ["Meus arquivos são enviados para algum servidor?", "Não. O documento é convertido no seu navegador e não sai do seu aparelho. O que é baixado é só o conversor."],
    ["Por que baixa 75 MB na primeira vez?", "Porque o conversor é um LibreOffice inteiro rodando dentro da página, sem servidor. Ele fica guardado no navegador e as próximas conversões não baixam de novo. Se limpar os dados do site, baixa de novo."],
    ["Dá para converter um DOC antigo?", "Dá. Além de DOCX, o conversor lê DOC, ODT e RTF."],
    ["Dá para usar no celular?", "Dá em muitos aparelhos, mas o conversor usa bastante memória. Se travar, feche outras abas ou use um computador."],
  ];
  return toolPage(t, { widget, steps, faqs, init: "initWordPdf();", others: others(t.slug) });
}
