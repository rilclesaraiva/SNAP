// Catálogo das ferramentas: tudo que descreve cada página.
import { icon } from "../core/icons.mjs";

const pairs = [
  ["PNG", "JPG", "image/jpeg", ".png,image/png"],
  ["JPG", "PNG", "image/png", ".jpg,.jpeg,image/jpeg"],
  ["WebP", "PNG", "image/png", ".webp,image/webp"],
  ["WebP", "JPG", "image/jpeg", ".webp,image/webp"],
  ["JPG", "WebP", "image/webp", ".jpg,.jpeg,image/jpeg"],
  ["PNG", "WebP", "image/webp", ".png,image/png"],
  ["HEIC", "PNG", "image/png", ".heic,.heif,image/heic,image/heif"],
];

const raw = [
  {
    slug: "word-para-pdf", kind: "wordpdf",
    title: "Word para PDF online grátis: converta DOCX sem enviar o arquivo",
    desc: "Converta documentos do Word (DOCX, DOC) em PDF no seu navegador, mantendo as páginas como estão. Grátis, sem cadastro e sem enviar o arquivo.",
    why: "Currículo, carta e documento de trabalho costumam pedir PDF para não mudar de aparência quando o outro lado abre. Converter aqui resolve sem instalar programa.",
  },
  {
    slug: "juntar-pdf", kind: "pdfmerge",
    title: "Juntar PDF online grátis, sem enviar seus arquivos",
    desc: "Una vários PDFs em um só no seu navegador. Escolha a ordem, baixe e pronto. Grátis, sem cadastro e sem limite de uso.",
    why: "Juntar PDFs ajuda a mandar um documento só em vez de vários anexos, como contrato, comprovantes e documentos pessoais.",
  },
  {
    slug: "dividir-pdf", kind: "pdfsplit",
    title: "Dividir PDF online grátis: extraia páginas sem enviar o arquivo",
    desc: "Separe um PDF em páginas ou extraia só as que você precisa. Tudo no navegador, grátis e sem cadastro.",
    why: "Dividir um PDF ajuda a mandar só as páginas certas, sem expor o resto do documento.",
  },
  {
    slug: "organizar-pdf", kind: "pdforg",
    title: "Organizar PDF online grátis: gire, apague e reordene páginas",
    desc: "Gire páginas, tire as que não precisa e mude a ordem do seu PDF. Tudo no navegador, grátis e sem cadastro.",
    why: "Organizar um PDF resolve o scan de cabeça para baixo, a página sobrando e a ordem trocada, sem precisar refazer o documento.",
  },
  {
    slug: "editar-pdf", kind: "pdfedit",
    title: "Editar PDF online grátis: escreva, assine, destaque e tarje",
    desc: "Escreva texto, ponha assinatura e imagem, destaque e esconda trechos do seu PDF. Tudo no navegador, grátis e sem cadastro.",
    why: "Editar um PDF resolve o formulário para preencher, o contrato para assinar e o dado que não pode ir junto, sem imprimir nem instalar programa.",
  },
  {
    slug: "imagem-para-pdf", kind: "imgpdf",
    title: "Imagem para PDF online grátis: JPG, PNG e WebP em um PDF",
    desc: "Transforme fotos e imagens em um PDF, uma por página, no navegador. Escolha A4 ou o tamanho da imagem. Grátis e sem cadastro.",
    why: "Muito formulário e documento pede um PDF só, e nem sempre você tem o arquivo pronto: dá para montar um a partir de fotos tiradas com o celular.",
  },
  {
    slug: "pdf-para-jpg", kind: "pdfjpg",
    title: "PDF para JPG online grátis: cada página vira uma imagem",
    desc: "Converta as páginas de um PDF em imagens JPG no navegador. Escolha a qualidade e baixe uma por uma ou todas. Sem enviar o arquivo.",
    why: "Imagem abre em qualquer lugar e é fácil de mandar por mensagem. Converter o PDF em JPG ajuda quando o site ou o app não aceita PDF.",
  },
  {
    slug: "heic-para-jpg", kind: "conv", src: "HEIC", dst: "JPG", target: "image/jpeg",
    accept: ".heic,.heif,image/heic,image/heif",
    title: "Converter HEIC para JPG grátis, sem enviar a foto",
    desc: "Converta fotos HEIC do iPhone em JPG direto no navegador. Grátis, sem cadastro e sem enviar o arquivo para nenhum servidor.",
    why: "O iPhone salva fotos em HEIC, formato que muitos programas, sites e celulares Android não abrem. O JPG abre em qualquer lugar.",
  },
  {
    slug: "comprimir-imagem", kind: "compress",
    title: "Comprimir imagem online: reduza o tamanho de fotos sem perder qualidade",
    desc: "Reduza o peso de JPG, PNG e WebP no seu navegador. Escolha a qualidade, veja quanto economizou e baixe. Sem enviar arquivos.",
    why: "Fotos pesadas travam formulários, e-mails e sites. Comprimir reduz o tamanho do arquivo mantendo boa aparência.",
  },
  {
    slug: "redimensionar-imagem", kind: "imgresize",
    title: "Redimensionar imagem online grátis: diminuir, aumentar ou reduzir para KB",
    desc: "Mude a largura e a altura de fotos em pixels ou porcentagem, ou reduza a foto até um limite em KB, como 100 KB. JPG, PNG e WebP, no navegador e sem enviar arquivos.",
    why: "Cada site pede um tamanho de foto. Redimensionar ajusta as dimensões e o peso sem instalar programa, e a nitidez ajuda quando a foto precisa crescer.",
  },
  {
    slug: "reduzir-foto-para-kb", kind: "imgresize", preset: "kb", entry: true, name: "Reduzir foto para KB",
    title: "Reduzir foto para 50 KB, 100 KB ou 200 KB online grátis",
    desc: "Diminua o tamanho de uma foto até o limite que o formulário pede, como 50 KB, 100 KB ou 200 KB. No navegador, grátis e sem enviar a foto.",
    why: "Sites de concurso, emprego e cadastro costumam limitar o tamanho da foto. Aqui você diz o limite e o site ajusta a qualidade e as dimensões para caber.",
  },
  {
    slug: "gerador-qr-code", kind: "qr",
    title: "Gerador de QR Code grátis (JPG, PNG e SVG)",
    desc: "Crie QR Codes para links, textos, Wi-Fi e contatos. Baixe em JPG, PNG ou SVG, sem cadastro e sem marca d'água.",
    why: "Um QR Code leva a pessoa direto a um link, a um texto ou a uma rede Wi-Fi com uma câmera de celular.",
  },
  ...pairs.map(([s, d, t, a]) => ({
    slug: `${s.toLowerCase()}-para-${d.toLowerCase()}`, kind: "conv", src: s, dst: d, target: t, accept: a,
    title: `Converter ${s} para ${d} online grátis`,
    desc: `Converta ${s} em ${d} no navegador. Rápido, grátis e sem enviar seus arquivos para nenhum servidor.`,
    why: `Converter ${s} para ${d} ajuda quando um site, programa ou aparelho não aceita o formato original.`,
  })),
];

export const catOf = (t) => (t.kind === "qr" ? "qr" : /pdf/.test(t.kind) ? "pdf" : "img");
export const iconOf = (t) => (/pdf/.test(t.kind) ? "pdf" : t.kind === "qr" ? "qr" : t.kind === "imgresize" ? "resize" : t.kind === "compress" ? "compress" : t.src === "HEIC" ? "photo" : "convert");
export const tile = (name, cat, cls = "tile") => `<span class="${cls}" data-cat="${cat}">${icon(name)}</span>`;

export const nameOf = (t) =>
  t.name ? t.name : t.kind === "imgresize" ? "Redimensionar imagem" : t.kind === "wordpdf" ? "Word para PDF" : t.kind === "imgpdf" ? "Imagem para PDF" : t.kind === "pdfjpg" ? "PDF para JPG" : t.kind === "pdfmerge" ? "Juntar PDF" : t.kind === "pdfsplit" ? "Dividir PDF" : t.kind === "pdforg" ? "Organizar PDF" : t.kind === "pdfedit" ? "Editar PDF" : t.kind === "conv" ? `${t.src} para ${t.dst}` : t.kind === "compress" ? "Comprimir imagem" : "Gerador de QR Code";

export const blurb = (t) =>
  t.kind === "imgresize" ? "Dimensões ou peso da foto" : t.kind === "wordpdf" ? "Documento do Word vira PDF" : t.kind === "imgpdf" ? "Monte um PDF com suas imagens" : t.kind === "pdfjpg" ? "Cada página vira um JPG" : t.kind === "pdfmerge" ? "Una vários PDFs em um só" : t.kind === "pdfsplit" ? "Separe ou extraia páginas" : t.kind === "pdforg" ? "Gire, apague e reordene páginas" : t.kind === "pdfedit" ? "Texto, assinatura, destaque e tarja" : t.kind === "conv" ? `Converta ${t.src} em ${t.dst}` : t.kind === "compress" ? "Reduza o tamanho de fotos" : "Crie QR Codes em JPG, PNG ou SVG";

export const toolCards = (list) =>
  `<div class="tools">${list
    .filter((x) => !x.entry)
    .map((x) => `<a href="/${x.slug}/">${tile(iconOf(x), catOf(x))}<b>${nameOf(x)}</b><span>${blurb(x)}</span></a>`)
    .join("")}</div>`;

export const others = (cur) =>
  `<section><h2>Outras ferramentas</h2>${toolCards(tools.filter((x) => x.slug !== cur && !x.entry).slice(0, 8))}</section>`;

export const tools = raw.map((t) => ({
  ...t, cat: catOf(t), icon: iconOf(t),
  crumb: t.kind === "qr" ? "QR Code" : catOf(t) === "pdf" ? `<a href="/#pdf">PDF</a> › ${nameOf(t)}` : `<a href="/#imagem">Imagem</a> › ${nameOf(t)}`,
}));
