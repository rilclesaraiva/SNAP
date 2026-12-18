// Configuração do site. Desde 18/12/2026 o site é indexável no endereço do Cloudflare.
// Quando houver domínio próprio: criar a variável SITE_URL (ela vale mais que o padrão abaixo)
// e redirecionar o endereço antigo para o novo.
export const NAME = "SNAP";
export const SITE = (process.env.SITE_URL || "https://snap.saraivarilcle.workers.dev").replace(/\/$/, "");
// Códigos públicos de verificação do Google Search Console (não são segredo; o Google exige a tag no site).
// Um por conta Google que verifica o site; não remover enquanto a conta usar o Search Console.
export const GOOGLE_VERIFICATION = ["3ks94wnrb8XRSgQZ63nTmygbgvo9AFs_g3OXSo30cbk", "7aAJ_P65Tb0QLPdXHFoX215rAf0FBIpOHd9gG-EgG_E"];
export const CONTACT_EMAIL = "saraivarilcle@gmail.com";
export const YEAR = new Date().getFullYear();
export const TAGLINE = "O parceiro de quem faz acontecer";
export const SLOGAN = "Menos complicação, mais solução";
export const SUPPORT_URL = "https://buymeacoffee.com/saraivarilcle";
export const REPO_URL = "https://github.com/rilclesaraiva/SNAP";
