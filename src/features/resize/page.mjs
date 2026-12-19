// Reduzir foto para KB e Redimensionar imagem (prévia aprovada em 19/12/2026). Lógica do navegador em client.js.
import { privBadge } from "../../core/layout.mjs";
import { toolPage } from "../../core/page.mjs";
import { others } from "../../data/tools.mjs";

const drop = `<div id="drop" class="drop" tabindex="0" role="button"><strong>Escolha ou arraste as fotos</strong><small>JPG, PNG ou WebP. Várias de uma vez</small></div>
<input id="file" type="file" accept="image/jpeg,image/png,image/webp" multiple hidden>`;

export function render(t) {
  if (t.kind === "imgkb") {
    const widget = `<div class="card">${drop}
<h2 class="sub">Tamanho máximo</h2>
<div class="chips" id="chips"><button type="button" class="chip" data-kb="50">50 KB</button><button type="button" class="chip" data-kb="100">100 KB</button><button type="button" class="chip" data-kb="200">200 KB</button><button type="button" class="chip" data-kb="500">500 KB</button><button type="button" class="chip" data-kb="1024">1 MB</button>
<input id="kbother" type="number" min="10" step="10" inputmode="numeric" placeholder="Outro valor, em KB"></div>
<p class="note">A saída é sempre JPG, que é o que os formulários costumam aceitar.</p>
<div id="list" class="list"></div><div class="row"><button id="all" class="btn sec" hidden>Baixar todos</button></div></div>${privBadge}`;
    const steps = `<ol><li>Escolha o limite de tamanho, como 100 KB.</li><li>Escolha as fotos. O site baixa a qualidade o mínimo necessário e, se ainda não couber, diminui também as dimensões.</li><li>Baixe a foto pronta. Se nada couber no limite, o site avisa e entrega o menor tamanho possível.</li></ol>`;
    const faqs = [
      ["O site garante o tamanho que eu pedi?", "Quase sempre. Ele ajusta a qualidade e as dimensões até caber. Se a foto não couber nem assim, ele avisa e mostra o menor tamanho que conseguiu."],
      ["Perde qualidade?", "Um pouco, porque reduzir o peso exige isso. O site usa a maior qualidade que ainda cabe no limite que você pediu."],
      ["Minhas fotos são enviadas para algum servidor?", "Não. Tudo acontece no seu navegador, e a foto não sai do seu aparelho."],
    ];
    return toolPage(t, { widget, steps, faqs, init: 'initResize("kb");', others: others(t.slug) });
  }
  const widget = `<div class="card">${drop}
<h2 class="sub">Novo tamanho</h2>
<div class="chips" id="modes"><button type="button" class="chip on" data-mode="px">Em pixels</button><button type="button" class="chip" data-mode="pct">Em %</button><button type="button" class="chip" data-mode="pre">Pré-ajustes</button></div>
<div class="row" id="m-px"><label>Largura (px) <input id="w" type="number" min="1" inputmode="numeric" style="width:110px"></label><label>Altura (px) <input id="h" type="number" min="1" inputmode="numeric" style="width:110px"></label></div>
<div class="row" id="m-pct" hidden><label>Porcentagem <input id="pct" type="number" min="1" max="800" value="50" inputmode="numeric" style="width:100px"> %</label></div>
<div class="row" id="m-pre" hidden><label>Pré-ajuste <select id="pre"><option value="long:1080">Lado maior 1080 px</option><option value="long:1280">Lado maior 1280 px</option><option value="long:1920">Lado maior 1920 px</option><option value="pct:50">Metade (50%)</option><option value="pct:200">Dobro (200%)</option></select></label></div>
<div class="row"><label class="chk"><input id="lock" type="checkbox" checked> Manter a proporção</label><label class="chk"><input id="sharp" type="checkbox"> Realçar nitidez (bom ao aumentar)</label></div>
<p class="note" id="hint">Com a proporção travada, a foto cabe dentro de largura e altura. Se preencher só um, o outro se ajusta.</p>
<div id="list" class="list"></div><div class="row"><button id="all" class="btn sec" hidden>Baixar todos</button></div></div>${privBadge}`;
  const steps = `<ol><li>Escolha as fotos.</li><li>Diga o novo tamanho em pixels, em porcentagem ou por um pré-ajuste.</li><li>Se for aumentar, ligue "Realçar nitidez". Baixe o resultado.</li></ol>`;
  const faqs = [
    ["Dá para aumentar a foto sem perder qualidade?", "Não existe aumento sem perda, porque o site não tem como criar detalhe que a foto não tem. Com a nitidez ligada, até 2x costuma ficar bom. Acima disso a imagem fica macia."],
    ["Muda o formato da foto?", "Não. JPG continua JPG, PNG continua PNG e WebP continua WebP."],
    ["Minhas fotos são enviadas para algum servidor?", "Não. Tudo acontece no seu navegador, e a foto não sai do seu aparelho."],
  ];
  return toolPage(t, { widget, steps, faqs, init: 'initResize("dim");', others: others(t.slug) });
}
