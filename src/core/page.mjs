// Página de ferramenta: moldura comum (título, widget, como usar, anúncios, FAQ, outras).
// Recebe o bloco "outras ferramentas" pronto, para o core não depender de data.
import { layout, AD, adNative, faq, thanks } from "./layout.mjs";
import { icon } from "./icons.mjs";

// O botão grande de escolher arquivo: a área tracejada continua aceitando arrastar (computador), mas o toque no celular vai direto ao botão.
const bigDrop = (w) => w.replace(/(<div id="drop"[^>]*>)<strong>Escolha(?: ou arraste)? ([^<]*)<\/strong><small>([^<]*)<\/small>/, (_, open, what, hint) => `${open}<span class="btn big">${icon("upload")} Escolher ${what}</span><small>${hint}. No computador, dá para soltar aqui.</small>`);

// Abas das três portas de entrada do Organizar PDF (a ferramenta é uma só; cada porta abre num modo).
const PDF_TABS = [["/juntar-pdf/", "Juntar"], ["/dividir-pdf/", "Dividir"], ["/organizar-pdf/", "Girar e apagar"]];
const tabs = (t) => (["pdfmerge", "pdfsplit", "pdforg"].includes(t.kind) ? `<div class="chips slide" data-slide aria-label="Modos">${PDF_TABS.map(([h, n]) => `<a class="chip${h === `/${t.slug}/` ? " on" : ""}" href="${h}">${n}</a>`).join("")}</div>` : "");

export function toolPage(t, { widget, steps, faqs, init, others }) {
  const ld = {
    "@context": "https://schema.org",
    "@graph": [
      { "@type": "FAQPage", mainEntity: faqs.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })) },
      { "@type": "WebApplication", name: t.title, applicationCategory: "UtilitiesApplication", operatingSystem: "Any", offers: { "@type": "Offer", price: "0", priceCurrency: "BRL" } },
    ],
  };
  const body = `<div class="narrow"><nav class="crumb" aria-label="Você está em"><a href="/">Início</a> › ${t.crumb}</nav>
<div class="toolhead"><span class="tile big" data-cat="${t.cat}">${icon(t.icon)}</span><h1>${t.title.split(/[:,]/)[0]}</h1></div><p class="lead">${t.use || t.desc}</p>
${tabs(t)}${bigDrop(widget)}
${thanks}
${adNative()}
<section class="prose"><h2>Como usar</h2>${steps}<p>${t.why}</p></section>
${AD(2)}
${faq(faqs)}
${others}</div>
<script>window.addEventListener("DOMContentLoaded",function(){${init}});</script>`;
  return layout({ path: `/${t.slug}/`, title: t.title, desc: t.desc, body, ld });
}
