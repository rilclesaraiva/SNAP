// Converter imagem: uma ferramenta só (HEIC, PNG, JPG e WebP para JPG, PNG ou WebP). As páginas "X para Y" são portas de entrada que abrem a mesma ferramenta já no formato final certo.
import { privBadge } from "../../core/layout.mjs";
import { toolPage } from "../../core/page.mjs";
import { others } from "../../data/tools.mjs";

const FMT = [["image/jpeg", "JPG"], ["image/png", "PNG"], ["image/webp", "WebP"]];

export function render(t) {
  const widget = `<div class="card"><div id="drop" class="drop" tabindex="0" role="button"><strong>Escolha ou arraste as fotos</strong><small>${t.src ? t.src : "HEIC, PNG, JPG ou WebP"}. Várias de uma vez</small></div>
<input id="file" type="file" accept="${t.accept}" multiple hidden>
<div id="list" class="list"></div>
<h2 class="sub">Converter para</h2>
<div class="chips slide" id="fmts" data-slide>${FMT.map(([m, n]) => `<button type="button" class="chip${m === t.target ? " on" : ""}" data-t="${m}">${n}</button>`).join("")}</div>
<div class="row" id="qrow"><label>Qualidade: <b id="qval">92%</b> <input id="quality" type="range" min="40" max="100" value="92"></label></div>
<div class="row"><button id="go" class="btn big" type="button" hidden>Converter</button><button id="all" class="btn sec" type="button" hidden>Baixar todos</button></div></div>${privBadge}`;
  const steps = `<ol><li>Escolha as fotos${t.src ? ` ${t.src}` : ""}, quantas quiser.</li><li>Escolha o formato final: JPG, PNG ou WebP.</li><li>Toque em <b>Converter</b> e depois em <b>Baixar</b>.</li></ol>`;
  const faqs = [
    ["Meus arquivos são enviados para algum servidor?", "Não. A conversão roda no seu navegador, então o arquivo nunca sai do seu aparelho."],
    ["Preciso criar conta ou pagar?", "Não. O uso é gratuito e sem cadastro."],
    ["Posso converter várias fotos de uma vez?", "Sim. Escolha ou arraste várias, converta todas e use o botão Baixar todos."],
    ["Qual formato devo escolher?", "JPG abre em qualquer lugar. PNG guarda fundo transparente. WebP deixa o arquivo menor, mas alguns programas antigos não abrem."],
  ];
  if (!t.src || t.src === "HEIC") faqs.push(["Por que o iPhone usa HEIC?", "O HEIC guarda a mesma foto em arquivo menor que o JPG. Em troca, nem todo programa consegue abri-lo."]);
  return toolPage(t, { widget, steps, faqs, init: "initConverter();", others: others(t.slug) });
}
