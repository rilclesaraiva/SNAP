# SNAP 🦫

Ferramentas simples de conversão, grátis e sem cadastro, que funcionam no seu navegador. Fácil como um estalar de dedos.

## Funcionalidades

- HEIC para JPG e para PNG
- PNG, JPG e WebP: conversões entre eles
- Comprimir imagem (JPG, PNG e WebP), com qualidade e tamanho ajustáveis
- Gerador de QR Code em PNG e SVG
- Em breve: ferramentas de PDF (juntar, dividir, comprimir e editar)

## Privacidade e permissões

As conversões acontecem no navegador. Os arquivos que você escolhe nas ferramentas não são enviados para o nosso servidor. Duas ferramentas carregam uma biblioteca de código de um CDN público (jsDelivr) na primeira vez que são usadas: HEIC e QR Code. O site é mantido com anúncios de terceiros, que podem usar cookies.

## 🤖 Feito com IA ("vibe coding")

Por transparência: **o SNAP é desenvolvido com uso intenso de IA.**
A maior parte do código é escrita pelo [Claude](https://claude.ai) (Anthropic) sob a
direção do mantenedor humano, um jeito de trabalhar chamado *vibe coding*.
Cuidamos para que isso não vire "lixo de IA":

- **O mantenedor decide, a IA executa.** Toda funcionalidade nasce de uma
  necessidade real, e cada versão é testada pelo mantenedor antes da rodada seguinte.
- **Regras escritas que a IA precisa seguir.** O [`CLAUDE.md`](CLAUDE.md) define a
  arquitetura, os limites e o processo, e é atualizado a cada decisão.
- **Testes e builds automáticos.** Toda mudança passa pelo GitHub Actions,
  e teste falhando significa nenhuma versão publicada.
- **Nada é publicado sem aprovação.** Nenhuma versão sai sem a aprovação
  explícita do mantenedor.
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
