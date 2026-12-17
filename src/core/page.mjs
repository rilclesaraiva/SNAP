// Página de ferramenta: moldura comum (título, widget, como usar, anúncios, FAQ, outras).
// Recebe o bloco "outras ferramentas" pronto, para o core não depender de data.
import { layout, AD, faq } from "./layout.mjs";

export function toolPage(t, { widget, steps, faqs, init, others }) {
  const ld = {
    "@context": "https://schema.org",
    "@graph": [
      { "@type": "FAQPage", mainEntity: faqs.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })) },
      { "@type": "WebApplication", name: t.title, applicationCategory: "UtilitiesApplication", operatingSystem: "Any", offers: { "@type": "Offer", price: "0", priceCurrency: "BRL" } },
    ],
  };
  const body = `<h1>${t.title.split(":")[0]}</h1><p class="lead">${t.desc}</p>
${widget}
${AD(1)}
<section class="prose"><h2>Como usar</h2>${steps}<p>${t.why}</p></section>
${AD(2)}
${faq(faqs)}
${others}
<script>window.addEventListener("DOMContentLoaded",function(){${init}});</script>`;
  return layout({ path: `/${t.slug}/`, title: t.title, desc: t.desc, body, ld });
}
