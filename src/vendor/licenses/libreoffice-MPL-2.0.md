# LibreOffice (WebAssembly) e conversor do npm

O Word para PDF usa o LibreOffice compilado para WebAssembly, empacotado no pacote
`@matbee/libreoffice-converter` 2.7.2 (licença MPL-2.0 no registro do npm).

- LibreOffice: Mozilla Public License 2.0. Código-fonte: https://www.libreoffice.org/download/source-code/
- Pacote usado: https://www.npmjs.com/package/@matbee/libreoffice-converter (código: https://github.com/matbeedotcom/libreoffice-document-converter)
- Texto da licença MPL-2.0: https://www.mozilla.org/MPL/2.0/

Os arquivos pequenos (`browser.js`, `browser.worker.global.js`, `soffice.js`, `soffice.worker.js`) estão em `src/vendor/lo/`, sem alteração.
Os dois grandes (`soffice.wasm` e `soffice.data`) não ficam no repositório: `scripts/lo-pack.mjs` baixa o pacote do npm no CI,
confere o SHA-256 de cada um, comprime e corta em pedaços (`/lo/`). O `soffice.data` traz fontes de código aberto
(Liberation, Carlito, Caladea e DejaVu) usadas no lugar das fontes do Word; cada uma segue a sua própria licença.
