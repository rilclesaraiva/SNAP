// Configuração do site. Domínio próprio desde 18/12/2026: https://snapfacil.com.br (padrão abaixo; a variável
// SITE_URL, se existir, vale mais). O endereço antigo (snap.saraivarilcle.workers.dev) continua abrindo o site,
// mas as páginas declaram o domínio novo como canonical.
export const NAME = "SNAP";
export const SITE = (process.env.SITE_URL || "https://snapfacil.com.br").replace(/\/$/, "");
// Códigos públicos de verificação do Google Search Console (não são segredo; o Google exige a tag no site).
// Um por conta Google que verifica o site; não remover enquanto a conta usar o Search Console.
export const GOOGLE_VERIFICATION = ["3ks94wnrb8XRSgQZ63nTmygbgvo9AFs_g3OXSo30cbk", "7aAJ_P65Tb0QLPdXHFoX215rAf0FBIpOHd9gG-EgG_E", "2gXIsWliBllMR-6LpKAwqKsYVHyvMUqDeba6FxQeZ_0"];
// Rede de anúncios (Adsterra, Banner Nativo, 19/12/2026): um espaço por página de ferramenta, só no Anúncio 1.
// Interruptor dos anúncios (19/12/2026: desligado por pedido do mantenedor, a Adsterra mostrou anúncio adulto sugestivo e de cassino).
// Ligar de novo só depois que a Adsterra bloquear essas categorias no site.
export const ADS_ON = false;
export const AD_NATIVE_ID = "43fd20cd07d0b90d1c00012a9ba01bd0";
export const AD_NATIVE_SRC = `https://bauval.org/21/${AD_NATIVE_ID}`;
export const CONTACT_EMAIL = "saraivarilcle@gmail.com";
export const YEAR = new Date().getFullYear();
export const TAGLINE = "O parceiro de quem faz acontecer";
export const SLOGAN = "Menos complicação, mais solução";
export const SUPPORT_URL = "https://buymeacoffee.com/saraivarilcle";
export const REPO_URL = "https://github.com/rilclesaraiva/SNAP";
