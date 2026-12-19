// Ícones do site (traço simples, desenho próprio). O sprite entra uma vez no layout.
const P = {
  photo: '<rect x="3" y="6" width="18" height="14" rx="2"/><circle cx="12" cy="13" r="3.5"/><path d="M8 6l1.5-2h5L16 6"/>',
  convert: '<path d="M4 8h13M13 4l4 4-4 4M20 16H7M11 12l-4 4 4 4"/>',
  resize: '<path d="M4 9V4h5M20 15v5h-5M4 4l6 6M20 20l-6-6"/>',
  compress: '<path d="M4 4l6 6M10 5v5H5M20 4l-6 6M14 5v5h5M4 20l6-6M10 19v-5H5M20 20l-6-6M14 19v-5h5"/>',
  qr: '<rect x="4" y="4" width="6" height="6"/><rect x="14" y="4" width="6" height="6"/><rect x="4" y="14" width="6" height="6"/><path d="M14 14h2v2h-2zM18 14h2v6h-6v-2"/>',
  calc: '<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M8 7h8M8 12h2M12 12h2M16 12h0M8 16h2M12 16h2M16 16h0"/>',
  pdf: '<path d="M6 3h8l5 5v13H6zM14 3v5h5M9 14h6M9 17h4"/>',
  lock: '<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 018 0v3"/>',
  search: '<circle cx="11" cy="11" r="6"/><path d="M20 20l-4.5-4.5"/>',
  heart: '<path d="M12 20s-7-4.4-7-10a4 4 0 017-2.6A4 4 0 0119 10c0 5.6-7 10-7 10z"/>',
  gift: '<rect x="4" y="9" width="16" height="11" rx="1"/><path d="M12 9v11M3 9h18M12 9c-2-4-6-3-5 0M12 9c2-4 6-3 5 0"/>',
  home: '<path d="M4 11l8-7 8 7v9H4zM10 20v-6h4v6"/>',
  org: '<rect x="4" y="3" width="11" height="14" rx="2"/><path d="M8 20h10a2 2 0 002-2V8"/>',
  edit: '<path d="M4 20l1-4L16 5l3 3L8 19zM14 7l3 3"/>',
  word: '<path d="M6 3h8l4 4v14H6zM14 3v4h4"/><path d="M8.5 11l1.5 6 2-4.5 2 4.5 1.5-6"/>',
  imgpdf: '<rect x="3" y="5" width="12" height="12" rx="2"/><path d="M3 14l4-4 4 4M17 12h4m-2-2l2 2-2 2"/>',
  pdfjpg: '<path d="M4 3h8l3 3v7H4z"/><rect x="10" y="12" width="10" height="9" rx="2"/><path d="M10 19l3-3 3 3 2-2 2 2"/>',
  menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
  close: '<path d="M6 6l12 12M18 6L6 18"/>',
  chev: '<path d="M9 6l6 6-6 6"/>',
  chevd: '<path d="M6 9l6 6 6-6"/>',
  code: '<path d="M8 8l-4 4 4 4M16 8l4 4-4 4M13.5 6l-3 12"/>',
  upload: '<path d="M12 16V5m-4 4l4-4 4 4M5 19h14"/>',
  download: '<path d="M12 4v11m-4-4l4 4 4-4M5 19h14"/>',
  check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  bolt: '<path d="M13 3L5 13h6l-1 8 8-10h-6z"/>',
};
export const sprite = `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>${Object.entries(P)
  .map(([k, v]) => `<symbol id="i-${k}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${v}</symbol>`)
  .join("")}</defs></svg>`;
export const icon = (n, cls = "i") => `<svg class="${cls}" aria-hidden="true"><use href="#i-${n}"/></svg>`;

// Marca: a própria palavra SNAP, desenhada em caminhos (sem depender de fonte). Cada letra tem 24 x 28.
const L = {
  S: '<path d="M24 3H8A5 5 0 0 0 3 8V9A5 5 0 0 0 8 14H16A5 5 0 0 1 21 19V20A5 5 0 0 1 16 25H0" fill="none" stroke="currentColor" stroke-width="6"/>',
  N: '<path d="M0 28V0H7L17 18V0H24V28H17L7 10V28Z"/>',
  A: '<path fill-rule="evenodd" d="M0 28L9 0H15L24 28H17L15.3 22H8.7L7 28ZM10.4 16H13.6L12 10Z"/>',
  P: '<path fill-rule="evenodd" d="M0 0H15A9 9 0 0 1 15 18H7V28H0ZM7 6V12H15A3 3 0 0 0 15 6Z"/>',
};
export const wordmark = (cls = "wm") => `<svg class="${cls}" viewBox="0 -2 114 32" role="img" aria-label="SNAP" fill="currentColor">${["S", "N", "A", "P"].map((c, i) => `<g transform="translate(${i * 30} 0)">${L[c]}</g>`).join("")}</svg>`;
// Ícone quadrado (favicon): SN em cima, AP embaixo, âmbar sobre carvão.
export const markSvg = () => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" role="img" aria-label="SNAP"><rect width="64" height="64" rx="14" fill="#1E1A16"/><g fill="#FFB703">${["S", "N", "A", "P"].map((c, i) => `<g transform="translate(${9.6 + (i % 2) * 24.4} ${6.2 + Math.floor(i / 2) * 27.8}) scale(.85)">${L[c].replaceAll("currentColor", "#FFB703")}</g>`).join("")}</g></svg>`;
// Ícone de app em tela cheia (sem cantos arredondados; o sistema recorta). `s` = tamanho das letras (1 = como o favicon).
export const appSvg = (s = 0.85) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" fill="#1E1A16"/><g transform="translate(32 32) scale(${s}) translate(-32 -32)" fill="#FFB703">${["S", "N", "A", "P"].map((c, i) => `<g transform="translate(${9.6 + (i % 2) * 24.4} ${6.2 + Math.floor(i / 2) * 27.8}) scale(.85)">${L[c].replaceAll("currentColor", "#FFB703")}</g>`).join("")}</g></svg>`;
