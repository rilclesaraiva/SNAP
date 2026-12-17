// Conversor de imagem (HEIC/PNG/JPG/WebP -> alvo). Lógica do navegador em client.js.
import { privBadge } from "../../core/layout.mjs";
import { toolPage } from "../../core/page.mjs";
import { others } from "../../data/tools.mjs";

export function render(t) {
  const widget = `<div class="card"><div id="drop" class="drop" tabindex="0" role="button"><strong>Escolha ou arraste arquivos ${t.src}</strong><small>Você pode enviar vários de uma vez</small></div>
<input id="file" type="file" accept="${t.accept}" multiple hidden>
${t.dst !== "PNG" ? `<div class="row"><label>Qualidade: <b id="qval">92%</b> <input id="quality" type="range" min="40" max="100" value="92"></label></div>` : ""}
<div id="list" class="list"></div><div class="row"><button id="all" class="btn sec" hidden>Baixar todos</button></div></div>${privBadge}`;
  const steps = `<ol><li>Clique na área acima e escolha seus arquivos ${t.src}.</li><li>Espere a conversão, que leva poucos segundos.</li><li>Clique em <b>Baixar</b> para salvar o ${t.dst}.</li></ol>`;
  const faqs = [
    ["Meus arquivos são enviados para algum servidor?", "Não. A conversão roda no seu navegador, então o arquivo nunca sai do seu aparelho."],
    ["Preciso criar conta ou pagar?", "Não. O uso é gratuito e sem cadastro."],
    [`Posso converter vários ${t.src} de uma vez?`, "Sim. Selecione ou arraste vários arquivos e use o botão Baixar todos."],
  ];
  if (t.src === "HEIC") faqs.push(["Por que o iPhone usa HEIC?", "O HEIC guarda a mesma foto em arquivo menor que o JPG. Em troca, nem todo programa consegue abri-lo."]);
  return toolPage(t, { widget, steps, faqs, init: `initConverter({target:"${t.target}"});`, others: others(t.slug) });
}
