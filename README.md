# SNAP

Ferramentas simples de conversão, grátis e sem cadastro, que funcionam no seu navegador. Fácil como um estalar de dedos.

## Funcionalidades

- HEIC para JPG e para PNG
- PNG, JPG e WebP: conversões entre eles
- Comprimir imagem (JPG, PNG e WebP), com qualidade e tamanho ajustáveis
- Redimensionar imagem: em pixels, porcentagem, pré-ajustes ou tamanho em KB (diz o limite, como 100 KB, e o site ajusta qualidade e dimensões até caber), com nitidez opcional
- Gerador de QR Code em JPG, PNG e SVG, sempre com fundo branco
- Word para PDF (DOCX, DOC, ODT e RTF) com o LibreOffice em WebAssembly, no navegador; o conversor (cerca de 75 MB) é baixado na primeira vez e fica no cache do navegador
- PDF: Organizar (juntar, dividir, girar, tirar e reordenar páginas, numa tela só), Imagem para PDF e PDF para JPG
- Editar PDF: trocar o texto que já está no PDF (tocando nele ou com Localizar e trocar), escrever texto, pôr imagem e assinatura, destacar e esconder trechos (Cobrir ou Tarjar de verdade, com escolha de cor); a troca só funciona em PDF com texto de verdade

## Privacidade e permissões

As conversões acontecem no navegador. Os arquivos que você escolhe nas ferramentas não são enviados para o nosso servidor. As bibliotecas de código usadas (pdf-lib, pdf.js, heic2any, qrcode-generator e o LibreOffice WASM) ficam hospedadas no próprio site, em versões fixas e sem alteração (`src/vendor/`; os dois arquivos grandes do LibreOffice vêm do npm no CI, por `scripts/lo-pack.mjs`, com SHA-256 conferido). O site é mantido com anúncios de terceiros (rede Adsterra, só nas páginas das ferramentas), que podem usar cookies.

## 🤖 Feito com IA ("vibe coding")

Por transparência: **o SNAP é desenvolvido com uso intenso de IA.**
A maior parte do código é escrita pelo [Claude](https://claude.ai) (Anthropic) sob a
direção do mantenedor humano, um jeito de trabalhar chamado *vibe coding*.
Cuidamos para que isso não vire "lixo de IA":

- **O mantenedor decide, a IA executa.** Toda funcionalidade nasce de uma
  necessidade real, e o mantenedor confere o resultado no site antes da rodada seguinte.
- **Regras escritas que a IA precisa seguir.** O [`CLAUDE.md`](CLAUDE.md) define a
  arquitetura, os limites e o processo, e é atualizado a cada decisão.
- **Testes e builds automáticos.** Toda mudança passa pelo GitHub Actions,
  e teste falhando significa que o site não é publicado.
- **Changelog honesto.** O [`CHANGELOG.md`](CHANGELOG.md) diz o que mudou,
  inclusive o que ainda está quebrado.

Se código feito com ajuda de IA é uma preocupação para você, agora você sabe e pode
ler cada linha. Encontrou algo descuidado? [Abra uma issue](../../issues).

## Desenvolvimento

Requer Node.js 22 ou mais novo, sem dependências para instalar.

```bash
npm run build   # gera o site em dist/
npm test        # roda os testes
```

## Licença

[GPL-3.0](LICENSE).

## ☕ Apoie o projeto

O SNAP é gratuito e mantido de forma independente. Se ele foi útil para você, pode
apoiar o desenvolvimento com um café:

[![Buy Me a Coffee](https://img.shields.io/badge/Buy%20Me%20a%20Coffee-apoiar-FFDD00?logo=buymeacoffee&logoColor=black)](https://buymeacoffee.com/saraivarilcle)

**Contato:** [saraivarilcle@gmail.com](mailto:saraivarilcle@gmail.com)
