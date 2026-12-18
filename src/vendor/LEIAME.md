# Bibliotecas de terceiros (hospedadas no próprio site)

Copiadas sem alteração dos pacotes do npm, em versões fixas. O build as publica em `/lib/`.
Para atualizar uma delas, troque o arquivo aqui, o nome em `src/build.mjs` e as referências nos `client.js`.

| Arquivo | Pacote | Licença | Uso |
|---|---|---|---|
| `heic2any-0.0.4.min.js` | heic2any 0.0.4 | MIT (`licenses/heic2any-MIT.md`) | HEIC para JPG |
| `qrcode-generator-1.4.4.js` | qrcode-generator 1.4.4 | MIT (licença no cabeçalho do arquivo) | Gerador de QR Code |
| `pdf-lib-1.17.1.min.js` | pdf-lib 1.17.1 | MIT (`licenses/pdf-lib-MIT.md`) | Juntar, dividir e criar PDF |
| `pdfjs-3.11.174.min.js` e `pdfjs-worker-3.11.174.min.js` | pdfjs-dist 3.11.174 | Apache-2.0 (`licenses/pdfjs-Apache-2.0.txt`) | Miniaturas e PDF para JPG |
| `lo/` (`browser.js`, `browser.worker.global.js`, `soffice.js`, `soffice.worker.js`) | @matbee/libreoffice-converter 2.7.2 (LibreOffice WASM) | MPL-2.0 (`licenses/libreoffice-MPL-2.0.md`) | Word para PDF. Publicados em `/lib/lo/`. Os arquivos grandes (`soffice.wasm`, `soffice.data`) vêm do npm no CI por `scripts/lo-pack.mjs` e saem em `/lo/`, comprimidos e em pedaços |
