// Configuração do site. SITE_URL só é definido quando houver domínio próprio:
// enquanto estiver vazio, o site sai com noindex e sem canonical/sitemap.
export const NAME = "SNAP";
export const SITE = (process.env.SITE_URL || "").replace(/\/$/, "");
export const CONTACT_EMAIL = "saraivarilcle@gmail.com";
export const YEAR = new Date().getFullYear();
export const TAGLINE = "O parceiro de quem faz acontecer";
export const SLOGAN = "Menos complicação, mais solução";
export const SUPPORT_URL = "https://buymeacoffee.com/saraivarilcle";
export const REPO_URL = "https://github.com/rilclesaraiva/SNAP";
