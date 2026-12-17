# Changelog

## [Unreleased]

### Changed
- Logo: o S da palavra SNAP foi redesenhado em formas retas e cantos arredondados, no mesmo estilo de N, A e P. O ícone quadrado deixou de aparecer no início e fica só como favicon e ícone de app.
- Início: busca e "Mais usadas" removidas (poucas ferramentas, o menu e os cartões já bastam).
- Castor removido do site: o ícone (favicon), o logo do topo e do rodapé e o início passam a usar a palavra SNAP.
- Novo visual aprovado pelo mantenedor (sem castor): tema claro e escuro que segue o sistema, sem branco puro; topo escuro com busca e faixa de obra; cartões por categoria com ícone; cabeçalho com "Apoie o projeto"; rodapé em colunas; páginas de ferramenta com ícone e trilha; Sobre com cartões. A busca da página inicial filtra as ferramentas.
- QR Code: fundo branco em todos os formatos (o SVG saía transparente e parecia vazio), JPG como download principal e SVG quadrado, com largura e altura definidas (convertido, saía alongado).
- Identidade: tagline "O parceiro de quem faz acontecer" e lema "Menos complicação, mais solução" na home, no rodapé e em Sobre.

### Added
- Site instalável: manifesto (nome SNAP), ícones PNG de app (incluindo o recortável do Android) e ícone da tela inicial do iPhone. "Adicionar à tela" passa a mostrar SNAP com o ícone novo. Sem service worker: não há uso offline.
- Estrutura inicial do projeto: `CLAUDE.md`, CI, licença GPL-3.0 e README.
- Site com nome SNAP.
- Ferramentas de imagem que rodam no navegador: HEIC para JPG, comprimir imagem, gerador de QR Code e conversões PNG, JPG, WebP e HEIC para PNG.
- Páginas Sobre, Contato e Privacidade, e espaços reservados para anúncios.
- CI: build, testes e publicação no Cloudflare a cada push na main.
### Changed
### Fixed
- QR Code: o preview deixava um vão enorme acima e abaixo do código (o SVG mantinha a altura de 512 px ou mais). Agora ele fica quadrado, com 240 px no máximo.
