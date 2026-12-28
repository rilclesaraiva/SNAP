# Changelog

## [Unreleased]

### Editar PDF: zoom e mãozinha (28/12/2026, prévia SVG aprovada)
- Barra acima da folha: − e + (50% a 300%), número do zoom (toque volta a 100%), Ajustar (largura da tela) e Mover (mãozinha). Também dá zoom com Ctrl + roda do mouse e com dois dedos no celular (pinça não testada em aparelho real).
- Mãozinha ligada: arrastar move a página. Desligada (padrão): arrastar mexe no que foi posto. O que já foi posto acompanha o zoom e o PDF final não muda de tamanho.
- A página é redesenhada na nitidez do zoom (limite de 4096 px no lado maior).

### Editar PDF: trocar texto e cores na tarja (28/12/2026, prévia SVG aprovada; pedido de uma colega do mantenedor)
- Nova aba "Trocar texto": toque num texto do PDF e digite o novo. O trecho antigo é apagado de verdade (a página vira imagem, como no Tarjar de verdade, e o texto restante continua selecionável) e o novo entra no mesmo lugar e tamanho, em Helvetica (negrito se o original for). Só vale para PDF com texto de verdade e texto na horizontal.
- "Localizar e trocar em todas as páginas": conta as ocorrências, destaca na página, troca todas ou só a primeira. Acha texto que está dentro de um mesmo trecho da linha.
- Cobrir e Tarjar de verdade ganham seletor de cor: Automática (pega o fundo da página ao redor, padrão), Branco, Preto, 8 cores prontas, campo hexadecimal e "Pegar da página" (conta-gotas). O aviso de que o Cobrir mantém o texto no arquivo continua.
- Abas do Editar PDF em duas linhas no celular; a pílula que desliza passou a funcionar nelas (faltava a classe `slide`).

### Reformulação do visual e da navegação (19/12/2026, prévia SVG aprovada)
- Cabeçalho com menu no celular (PDF e Imagem em listas, QR Code, Calculadoras "Em breve", Sobre/Contato/Privacidade, apoio e GitHub). O botão "Apoie o projeto" saiu do topo: fica no menu, no rodapé e num cartão que aparece depois do download ("Agora não" some com ele nesta visita).
- Início: faixa curta com o lema, "Mais usadas" (4 cartões), filtro Tudo/PDF/Imagem/QR Code e lista por grupo, uma linha por ferramenta, com frase de uso real. O trio de benefícios virou o bloco "Feito por uma pessoa, aberto pra todo mundo".
- Converter imagem passa a ser uma ferramenta só (`/converter-imagem/`): escolhe as fotos, o formato final (JPG, PNG ou WebP) e toca em Converter. HEIC para WebP passa por PNG. As páginas "X para Y" continuam como portas de entrada (`entry`), abrindo no formato certo, sem cartão na home.
- Ícone próprio por ferramenta (organizar, editar, Word, imagem para PDF, PDF para JPG, converter, redimensionar, comprimir, QR).
- Botão grande "Escolher …" em todas as ferramentas de arquivo; a área tracejada continua aceitando arrastar no computador.
- Abas Juntar / Dividir / Girar e apagar no topo das páginas do Organizar PDF (a mesma ferramenta, em três portas).
- "Continue daqui": sugestões que combinam com o que a pessoa acabou de fazer, no lugar da lista genérica "Outras ferramentas".
- Movimento (inspirado no BoomListener): variáveis únicas de mola (`--mola`, `--rapido`, `--cor`, `--entra`), botão que amassa ao apertar, marcador que desliza nas abas (`data-slide`), entrada suave de itens e painéis, menu com mola. Tudo desliga com `prefers-reduced-motion`. A batida do coração ficou de fora (o toque leva ao Buy Me a Coffee e não daria para ver).

### Changed
- Site indexável nas pesquisas (pedido do mantenedor, 18/12/2026): sai sem `noindex`, com `robots.txt` aberto, `sitemap.xml` e canonical no endereço do Cloudflare. Quando houver domínio próprio, a variável `SITE_URL` passa a valer.

### Changed
- Anúncios desligados por enquanto (`ADS_ON = false` em `config.mjs`): a Adsterra mostrou anúncio adulto sugestivo e de cassino mesmo com anúncios adultos desligados. Sem anúncio, sem aviso de cookies; a privacidade diz que hoje não há anúncios. Para religar: `ADS_ON = true`, depois que a Adsterra bloquear essas categorias.

### Added
- Redimensionar imagem (prévia aprovada em 19/12/2026): uma ferramenta só com quatro abas (Pixels, %, Pré-ajustes e Tamanho KB), no navegador (`features/resize`). `/reduzir-foto-para-kb/` continua como porta de entrada que abre a aba KB, sem cartão próprio na home. KB: busca a maior qualidade JPG que cabe no limite e, se preciso, diminui as dimensões. Redimensionar: pixels, % ou pré-ajuste, proporção travada e nitidez opcional.
- Anúncios (Adsterra, Banner Nativo; prévia aprovada em 19/12/2026): um espaço por página de ferramenta, logo abaixo da ferramenta. Início, Sobre, Contato e Privacidade ficam sem anúncio. Aviso de cookies no rodapé ("Entendi", guardado só no navegador) e política de privacidade atualizada.
- Word para PDF (DOCX, DOC, ODT, RTF): roda o LibreOffice em WebAssembly no navegador, sem servidor, com miniatura da primeira página e contagem de páginas para conferir. O conversor (cerca de 75 MB) é baixado só quando a pessoa escolhe um arquivo e fica no cache do navegador. `scripts/lo-pack.mjs` baixa o pacote do npm no CI (versão e SHA-256 fixos), comprime e corta em pedaços de até 20 MiB (limite do Cloudflare é 25 MiB por arquivo). Cabeçalhos COOP/COEP só nessa página e nos arquivos dela. Política de privacidade, Sobre, README e licença (MPL-2.0) atualizados.
- Word para PDF em dois passos (prévia aprovada em 18/12/2026): primeiro baixar o conversor (aviso, botão e barra com MB), depois converter; quem já baixou pula o passo 1. Download mais rápido: pedaços de 8 MiB baixados 6 ao mesmo tempo e descompressão em paralelo (o tamanho do conversor não mudou). Os arquivos passam a ficar em `/lo/2.7.2/`.
- Domínio próprio snapfacil.com.br: canonical, sitemap e robots usam o domínio novo; `www` redireciona para o domínio sem www. O endereço antigo do workers.dev continua abrindo o site, sem redirecionamento.
- Tags de verificação do Google Search Console (três contas Google) no `<head>` de todas as páginas.
- Editar PDF (prévia aprovada pelo mantenedor em 18/12/2026): escrever texto (tamanho, cor, negrito), pôr imagem, desenhar assinatura, destacar (3 cores), Cobrir e Tarjar de verdade, mover e redimensionar o que foi posto, Desfazer. Cobrir só esconde (o texto continua no arquivo, com aviso na tela e depois de criar); Tarjar de verdade troca a página por imagem com o trecho em preto e recria uma camada de texto invisível só com o que sobrou, então o dado some do arquivo e o resto continua selecionável. As duas opções trazem "Recomendável para…". Não troca o texto original do PDF.
- Organizar PDF: miniaturas das páginas, girar, tirar (com opção de voltar), mudar a ordem e criar um PDF novo; o original não é alterado. Primeira etapa do Editar PDF.
- Juntar e Dividir viraram a mesma ferramenta do Organizar, numa tela só (aprovada em prévia SVG pelo mantenedor, 18/12/2026): vários PDFs, páginas em grade, toque para selecionar, botões de girar/tirar/mover nas selecionadas e quatro formas de salvar (um PDF só, só as selecionadas, um por página, por intervalos). As páginas /juntar-pdf/ e /dividir-pdf/ continuam como portas de entrada, já no modo certo. O código antigo de Juntar e Dividir foi removido.

### Changed
- Bibliotecas (HEIC, QR Code, pdf-lib, pdf.js) agora são hospedadas no próprio site em `/lib/`, em versões fixas e com licenças, sem depender do jsDelivr. Política de privacidade e README atualizados.
- Dividir PDF abre direto na aba Páginas, com Selecionar páginas marcado (a aba Intervalo vem depois).
- Dividir PDF: na aba Páginas, "Selecionar páginas" agora vem marcado por padrão.
- Dividir PDF refeito: mostra as miniaturas das páginas; aba Intervalo (vários intervalos, com opção de unir em um PDF) e aba Páginas (todas, uma por arquivo, ou só as que você tocar, com opção de unir).
- Logo: o S da palavra SNAP foi redesenhado em formas retas e cantos arredondados, no mesmo estilo de N, A e P. O ícone quadrado deixou de aparecer no início e fica só como favicon e ícone de app.
- Início: busca e "Mais usadas" removidas (poucas ferramentas, o menu e os cartões já bastam).
- Castor removido do site: o ícone (favicon), o logo do topo e do rodapé e o início passam a usar a palavra SNAP.
- Novo visual aprovado pelo mantenedor (sem castor): tema claro e escuro que segue o sistema, sem branco puro; topo escuro com busca e faixa de obra; cartões por categoria com ícone; cabeçalho com "Apoie o projeto"; rodapé em colunas; páginas de ferramenta com ícone e trilha; Sobre com cartões. A busca da página inicial filtra as ferramentas.
- QR Code: fundo branco em todos os formatos (o SVG saía transparente e parecia vazio), JPG como download principal e SVG quadrado, com largura e altura definidas (convertido, saía alongado).
- Identidade: tagline "O parceiro de quem faz acontecer" e lema "Menos complicação, mais solução" na home, no rodapé e em Sobre.

### Added
- Imagem para PDF (JPG, PNG e WebP, página A4 ou do tamanho da imagem, ordem ajustável) e PDF para JPG (uma imagem por página, três qualidades). O PDF para JPG usa pdf.js 3.11.174 (Apache-2.0) do jsDelivr, carregado só na hora de usar.
- Ferramentas de PDF no navegador: Juntar PDF (com ordem ajustável) e Dividir PDF (extrair páginas, como 1-3, 5, ou separar cada página), com a biblioteca pdf-lib 1.17.1 (MIT) carregada do jsDelivr só na hora de usar. Seção PDF na home e no menu; política de privacidade atualizada.
- Site instalável: manifesto (nome SNAP), ícones PNG de app (incluindo o recortável do Android) e ícone da tela inicial do iPhone. "Adicionar à tela" passa a mostrar SNAP com o ícone novo. Sem service worker: não há uso offline.
- Estrutura inicial do projeto: `CLAUDE.md`, CI, licença GPL-3.0 e README.
- Site com nome SNAP.
- Ferramentas de imagem que rodam no navegador: HEIC para JPG, comprimir imagem, gerador de QR Code e conversões PNG, JPG, WebP e HEIC para PNG.
- Páginas Sobre, Contato e Privacidade, e espaços reservados para anúncios.
- CI: build, testes e publicação no Cloudflare a cada push na main.
### Changed
### Fixed
- Firefox no celular: baixar PDF deixava aberta uma página com o endereço `/__dl/…`; agora o download sai por um quadro oculto, sem abrir página nem aba.
- Baixar PDF no celular ainda abria uma página de visualização: agora o PDF é entregue como anexo por um service worker só de downloads (`sw.js`), sem cache e sem uso offline.
- Resultados com nome de arquivo longo estouravam a largura do cartão no celular (Dividir PDF e outras).
- Baixar um PDF no celular abria uma página de visualização em vez de baixar; agora o PDF é entregue como arquivo para download.
- Imagem para PDF aparecia na seção de imagem; agora está em PDF, na ordem juntar, dividir, imagem para PDF, PDF para JPG.
- Páginas de PDF: sem vão vazio no cartão quando ainda não há arquivos (listas e linhas de botões vazias não ocupam espaço).
- QR Code: o preview deixava um vão enorme acima e abaixo do código (o SVG mantinha a altura de 512 px ou mais). Agora ele fica quadrado, com 240 px no máximo.
