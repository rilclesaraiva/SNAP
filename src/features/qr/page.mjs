// Gerador de QR Code (JPG, PNG e SVG). Lógica do navegador em client.js.
import { privBadge } from "../../core/layout.mjs";
import { toolPage } from "../../core/page.mjs";
import { others } from "../../data/tools.mjs";

export function render(t) {
  const widget = `<div class="card"><label for="qrtext"><b>Texto ou link</b></label><textarea id="qrtext" placeholder="https://seusite.com.br"></textarea>
<div class="row"><label>Correção de erro <select id="qrecl"><option value="M">Média</option><option value="L">Baixa</option><option value="Q">Alta</option><option value="H">Máxima</option></select></label>
<label>Tamanho da imagem <select id="qrsize"><option>512</option><option>1024</option><option>2048</option></select> px</label></div>
<div id="qrout"></div><div class="row"><button id="qrdljpg" class="btn">Baixar JPG</button><button id="qrdl" class="btn sec">Baixar PNG</button><button id="qrdlsvg" class="btn sec">Baixar SVG</button></div></div>${privBadge}`;
  const steps = `<ol><li>Digite ou cole o link ou texto.</li><li>O QR Code aparece na hora.</li><li>Baixe em JPG (o padrão, com fundo branco), em PNG ou em SVG, que serve para impressão em qualquer tamanho.</li></ol>`;
  const faqs = [
    ["O QR Code expira?", "Não. Ele só guarda o texto que você digitou e não depende do nosso site."],
    ["Tem marca d'água ou limite?", "Não. É gratuito e sem limite de uso."],
    ["Qual correção de erro devo usar?", "Média serve para a maioria. Use Alta ou Máxima se o código for impresso em lugar sujeito a riscos."],
  ];
  return toolPage(t, { widget, steps, faqs, init: "initQR();", others: others(t.slug) });
}
