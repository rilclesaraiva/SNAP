// Compressor de imagem (JPG/PNG/WebP). Lógica do navegador em client.js.
import { privBadge } from "../../core/layout.mjs";
import { toolPage } from "../../core/page.mjs";
import { others } from "../../data/tools.mjs";

export function render(t) {
  const widget = `<div class="card"><div id="drop" class="drop" tabindex="0" role="button"><strong>Escolha ou arraste imagens</strong><small>JPG, PNG ou WebP. Vários de uma vez</small></div>
<input id="file" type="file" accept="image/jpeg,image/png,image/webp" multiple hidden>
<div class="row"><label>Qualidade: <b id="qval">75%</b> <input id="quality" type="range" min="30" max="95" value="75"></label>
<label>Lado máximo (px) <input id="maxside" type="number" min="200" step="100" placeholder="original" style="width:110px"></label>
<label>Formato <select id="fmt"><option value="same">Manter</option><option value="image/jpeg">JPG</option><option value="image/webp">WebP</option></select></label></div>
<div id="list" class="list"></div><div class="row"><button id="all" class="btn sec" hidden>Baixar todos</button></div></div>${privBadge}`;
  const steps = `<ol><li>Escolha as imagens.</li><li>Ajuste a qualidade. Entre 70% e 80% costuma reduzir bastante o peso sem diferença visível.</li><li>Baixe o resultado. Se não houver economia, o arquivo original é mantido.</li></ol>`;
  const faqs = [
    ["Perde qualidade?", "Um pouco, e você escolhe quanto. Com 75% a diferença quase nunca aparece a olho nu."],
    ["E os arquivos PNG?", "PNG não tem ajuste de qualidade, então eles são salvos em WebP, que é bem menor. Escolha JPG se precisar desse formato."],
    ["Meus arquivos ficam salvos no site?", "Não. Tudo é feito no seu navegador."],
  ];
  return toolPage(t, { widget, steps, faqs, init: "initCompress();", others: others(t.slug) });
}
