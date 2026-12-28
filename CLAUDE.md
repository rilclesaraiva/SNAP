# CLAUDE.md

Lido no início de cada sessão. Em conflito entre uma instrução antiga do chat e este
arquivo, vale este arquivo. Decisão nova que mude algo aqui entra neste arquivo no
mesmo commit. Segue o documento de estrutura de 20/11/2026.

## Projeto
SNAP — site de ferramentas de conversão que rodam no navegador (imagem, QR Code e, em
seguida, PDF), grátis e sem cadastro, mantido com anúncios. Marca: a própria palavra SNAP (sem mascote).
- Identidade (17/12/2026): **SNAP, o parceiro de quem faz acontecer.** Lema: "Menos complicação, mais solução".
  Um lugar onde o trabalhador encontra o que precisa para facilitar a rotina (documentos, cálculos de
  salário, contas pessoais, pequenas tarefas). Tom: esperto, desenrolado, versátil, resolve problema;
  sem pose de empresa milionária e sem cara de app burocrático. Textos do site seguem esse tom.
  Marca (17/12/2026): o ícone é a própria palavra SNAP, sem castor nem outro mascote (decisão do mantenedor).
  Lema e tagline ficam em `src/core/config.mjs` (`TAGLINE`, `SLOGAN`).
- Tipo: público · Público-alvo: regional: Brasil (português)
- Nome nos arquivos: `snap`

## Mantenedor
- Nome: rilclesaraiva (usuário do GitHub) · Contato: saraivarilcle@gmail.com
- Apoio: https://buymeacoffee.com/saraivarilcle · Licença: GPL-3.0
- Segredos (token e ID da conta Cloudflare): só nos Secrets do GitHub; onde fica a cópia: a definir com o mantenedor

## Stack
- Stack: Web estática (Node 22 só para gerar o site; sem dependências npm)
- Build: `npm run build` (gera `dist/`) · Testes: `npm test`
- Mapa: core → `src/core` · data → `src/data` · features → `src/features` · entrada → `src/build.mjs`
- Versão: `version` em `package.json`, só para nomear o build do CI. Não há releases: é um site, não um app.
- Publicação: todo push na main com testes verdes é publicado pelo CI no Cloudflare (Workers com assets estáticos, `wrangler.jsonc`, Worker `snap`). Sem os secrets, o CI só testa.
- Ícone: `src/core/icon.svg` (SNAP em âmbar sobre carvão, gerado por `markSvg()` em `src/core/icons.mjs`); o logo do topo e do rodapé é `wordmark()`. Ícones de app (PNG em `src/core/app/`, usados pelo manifesto) saem de `appSvg()` em `icons.mjs`, renderizados no Chrome; regerar se o ícone mudar. Só muda se o mantenedor pedir
- Atualizações: não (site; é sempre a última versão)
- Service worker (`src/core/sw.js`, 17/12/2026): só entrega os PDFs gerados como anexo, para o celular baixar direto em vez de abrir uma página. Sem cache e sem uso offline; não ampliar sem o mantenedor pedir.
- Ajustes/Sobre de app: não se aplica (site). A página Sobre fica em `src/features/pages`.

## Arquitetura
Gerador estático em `src/build.mjs`: monta as páginas a partir de `data/tools.mjs`
(catálogo) e dos módulos de `features/` (uma pasta por tipo de ferramenta: `page.mjs`
gera o HTML, `client.js` roda no navegador). `core/` tem layout, CSS e auxiliares de
navegador; o build junta `core/client.js` e os `client.js` das features num único `app.js`.
Domínio: snapfacil.com.br (padrão em `config.mjs`); `SITE_URL` só se o domínio mudar.

## Regras de estrutura
- Funções semelhantes ficam dentro uma da outra (decisão do mantenedor, 19/12/2026, vale daqui em diante): uma ferramenta só, com
  abas ou modos, em vez de uma página e um cartão para cada variação. Antes de criar uma ferramenta nova, ver se ela cabe dentro
  de uma que já existe. Os endereços de entrada para busca (ex.: `/juntar-pdf/`, `/dividir-pdf/`) podem continuar existindo e abrir
  a mesma ferramenta já no modo certo, mas na home e em "Outras ferramentas" aparece um cartão só por ferramenta.
- Feature não importa outra feature; o compartilhado sobe para core/data.
- Core não importa nada interno; data só importa core.
- Seguir as convenções da stack. Nenhuma dependência nova sem justificar; antes de
  usar uma versão nova, conferir na documentação oficial que ela existe e o que exige.
- Páginas legais (privacidade, sobre, contato) são do próprio site, em
  `src/features/pages`; não há `docs/` nem GitHub Pages.

## Limites do produto (não mudam)
- Custo zero: nenhum serviço pago, nenhum servidor próprio. Só o domínio entra quando
  o mantenedor decidir.
- Nenhum anúncio pornográfico, em nenhuma rede. Qualquer outro tipo de anúncio é permitido.
- As ferramentas processam no navegador: o arquivo da pessoa nunca é enviado a servidor nosso.
- Sem espera obrigatória antes do download e sem limite de uso nem cadastro.

## Fluxo de trabalho
- Todo pedido vira tarefa na lista de tarefas da sessão (a ferramenta de tarefas,
  não a memória), antes de começar: um item por pedido, mesmo pequeno. Um item só é
  marcado como feito quando está feito.
- Antes de dizer que terminou: reler a mensagem original do mantenedor e conferir
  item por item. O que ficar pendente vai para *Contexto atual* (ou vira issue).
- Uma tarefa por vez, mudanças pequenas. Não refatorar fora do escopo.
- Tudo direto na `main`: sem branches e sem PR. Cada push passa no CI e, com os secrets, é publicado.
- Rodar build e testes antes do push. Se a sessão não consegue rodar algo, o CI é a
  única prova, e a IA diz isso em vez de afirmar que testou.
- Só dizer que terminou quando o CI daquele commit passar no GitHub. CI vermelho é
  corrigido antes de qualquer tarefa nova. Quando falha, o CI posta o erro como
  comentário no commit: `gh api repos/rilclesaraiva/SNAP/commits/<sha>/comments`.
- Achados de revisão e hipóteses ainda não provadas vão para `ACHADOS.md`, nunca
  para este arquivo. Não agir sobre eles sem o mantenedor pedir.
- Registrar toda mudança em [Unreleased] no CHANGELOG.md.
- Preferir remover a acumular. Na dúvida, perguntar. Nunca inventar API.
- Bloqueio de segurança do ambiente nunca é contornado: o passo vai para o CI ou
  para o mantenedor.

## Mudança visual (decisão do mantenedor, 17/12/2026, vale sempre)
- Toda mudança de aparência (layout, cores, tipografia, ícones, página nova ou refeita) passa
  antes por uma visão geral em SVG, uma por página, num artefato no chat. O mantenedor avalia
  e ajustamos ali. Só depois da aprovação dele o visual é aplicado no código e publicado.
- Tema (17/12/2026): nunca tela de branco puro (cansa a vista de quem passa o dia na tela).
  O site segue o claro ou escuro do sistema (`prefers-color-scheme`), com fundos suaves nos dois.
- Inspiração em outros sites é só referência (ex.: iLovePDF: ferramentas agrupadas por
  categoria, cartões com ícone). Melhorar e nunca copiar: sem reproduzir marca, ícones,
  textos ou layout idêntico de terceiros.

## Publicação (sem releases)
- O site é publicado a cada push na `main` com CI verde. Não há GitHub Release, tag,
  aumento de versão nem "confirmo release": o fluxo de release do documento de estrutura
  é para apps, e nenhum app será lançado (decisão do mantenedor, 17/12/2026).
- Se o site passar a ter tráfego real, propor prévia e confirmação antes de publicar,
  só com pedido do mantenedor.
- Registrar mudanças em [Unreleased] continua valendo; o CHANGELOG só ganha versões
  numeradas se algum dia houver release.

## Segredos
- Nunca commitar chaves, tokens ou .env.
- Cadastrar secrets no GitHub é sempre tarefa manual do mantenedor:
  `CLOUDFLARE_API_TOKEN` (modelo "Edit Cloudflare Workers") e `CLOUDFLARE_ACCOUNT_ID`.
  Variável opcional `SITE_URL` (Settings > Variables) quando houver domínio.

## Idioma
- README e CHANGELOG: português. Textos do site: português do Brasil.

## Projeto público
- README com a seção de transparência sobre IA (nunca remover) e, no fim, a de apoio e contato.
- Biblioteca ou serviço novo no site → atualizar a política de privacidade no mesmo commit.
- Nenhuma afirmação sem respaldo: o que README e páginas dizem precisa ser verdade no código.

## Decisões mantidas (não propor mudar sem o mantenedor pedir)
- Indexação (18/12/2026, pedido do mantenedor; antes era `noindex` até haver domínio): o site é indexável. Domínio próprio desde 18/12/2026: **snapfacil.com.br** (Registro.br, DNS na Cloudflare, plano Free), padrão de `SITE` em `src/core/config.mjs` (canonical e sitemap). O domínio foi ligado ao Worker `snap` por API (não está no `wrangler.jsonc`). `www.snapfacil.com.br` redireciona (301) para o domínio sem www por uma regra de redirecionamento da zona (registro DNS `www` com proxy). O endereço antigo `snap.saraivarilcle.workers.dev` continua abrindo o site, SEM redirecionamento (escolha do mantenedor, 18/12/2026): redirecionar exigiria um Worker na frente de todas as visitas, e o plano gratuito limita 100 mil por dia. Se o tráfego crescer, reavaliar.
- Bibliotecas de terceiros (18/12/2026): hospedadas no próprio site, sem CDN. Arquivos sem alteração em `src/vendor/` (versões fixas e licenças em `LEIAME.md`), publicados em `/lib/`: heic2any 0.0.4 (MIT), qrcode-generator 1.4.4 (MIT), pdf-lib 1.17.1 (MIT), pdf.js 3.11.174 (Apache-2.0, última versão em UMD). Nova biblioteca → mesmo esquema + política de privacidade.
- Word para PDF (18/12/2026, escolha do mantenedor: no navegador, não em servidor): LibreOffice WASM (`@matbee/libreoffice-converter` 2.7.2, MPL-2.0). Os 4 arquivos pequenos ficam em `src/vendor/lo/` (`/lib/lo/`); os grandes (`soffice.wasm` 147 MB e `soffice.data` 100 MB) não cabem no repositório nem no limite de 25 MiB por arquivo do Cloudflare: `scripts/lo-pack.mjs` (rodado no CI antes do deploy) baixa o pacote do npm, confere o SHA-256, comprime e corta em pedaços de 8 MiB em `/lo/<versão>/` (≈75 MiB no total; a versão no caminho permite cache `immutable`). A página tem dois passos (aprovados em prévia, 18/12/2026): 1) baixar o conversor, por botão, 6 pedaços em paralelo com descompressão simultânea; 2) converter, liberado quando pronto. O navegador guarda no Cache API (`snap-libreoffice-<versão>`) e, na visita seguinte, pula o passo 1. `LO_VER` em `src/features/word/client.js` tem de ser igual a `VERSION` de `scripts/lo-pack.mjs` (um teste confere). Só a página `/word-para-pdf/` e os arquivos dela têm COOP/COEP (`_headers`): as regras não podem se sobrepor, senão o Cloudflare junta o mesmo cabeçalho e ele deixa de valer. O service worker de downloads responde com COEP/CORP por causa disso. Memória: pico perto de 1,6 GB no Chrome; no celular fraco pode travar (aviso na página).

## Decisões recusadas (não propor de novo sem o mantenedor pedir)
- Servidor para converter Word em PDF (17/12/2026): custo. Só depois que os anúncios pagarem.
- GitHub Pages (17/12/2026): o site roda no Cloudflare.
- Fluxo de Release do documento (tag, GitHub Release, "confirmo release") (17/12/2026): é um site, não um app; publica a cada push.
- Comprimir PDF (17/12/2026): no navegador só economiza alguns KB, sem valor. Não propor de novo.
- Anúncios pornográficos (17/12/2026): proibidos pelo mantenedor.

## Contexto atual
- Novo visual no ar (17/12/2026, aprovado pelo mantenedor). Castor removido: o ícone, o logo e o início usam a palavra SNAP
  (o mantenedor dispensou a prévia em SVG para esta troca). Não propor mascote de novo sem ele pedir.
  Editar PDF e as calculadoras aparecem como "Em breve" na home até existirem.
- Reformulação do visual e da navegação (19/12/2026, prévia SVG e prévia animada aprovadas): menu no cabeçalho do celular (`menu()` em `core/layout.mjs`; as listas vêm de `setNav()`, chamado por `build.mjs`, porque o core não importa data); "Apoie o projeto" saiu do topo e aparece no menu, no rodapé e no cartão `#thanks` depois do download (`thanks()` em `core/client.js`; "Agora não" guarda `snap-thanks` no sessionStorage). Início com "Mais usadas", filtro por grupo e `toolRows()`; "Continue daqui" (`others()` em `data/tools.mjs`, mapa `NEXT`) sugere por tipo de ferramenta. Converter imagem é uma ferramenta só (`converter-imagem`); as páginas "X para Y" são `entry`. `bigDrop()` em `core/page.mjs` troca o texto da área de soltar pelo botão grande. Movimento: variáveis `--mola/--rapido/--cor/--entra` em `style.css`, abas com `data-slide` (pílula que desliza, em `core/client.js`), tudo desligado por `prefers-reduced-motion`. Animação de coração NÃO entra (o toque leva ao Buy Me a Coffee). Comprimir imagem continua separada e pode virar aba do Redimensionar se o mantenedor quiser (regra de funções semelhantes).
- Foco: ferramentas de PDF. Feitos em 17/12/2026: juntar, dividir, imagem para PDF e PDF para JPG. Em 18/12/2026: Organizar PDF
  (girar, apagar, reordenar), que agora também é o Juntar e o Dividir: uma ferramenta só (`initPdfOrganize(preset)`), três páginas de entrada. Editar PDF feito em 18/12/2026 (texto, imagem, assinatura, destaque, Cobrir e Tarjar de verdade, `initPdfEdit`). Cobrir sempre com aviso de que o texto original continua no arquivo. Trocar texto feito em 28/12/2026 (prévia aprovada): aba "Trocar texto" (toque no trecho) e "Localizar e trocar", usando `getTextContent()`; apaga o antigo pelo mesmo caminho do Tarjar de verdade (página rasterizada + camada de texto) e desenha o novo em Helvetica; só PDF com texto de verdade e texto horizontal. Cobrir/Tarjar têm seletor de cor (Automática pega o fundo da página, Branco, Preto, paleta, hexadecimal, conta-gotas). Zoom (50% a 300%, botões, Ctrl+roda, pinça) e mãozinha para mover a folha feitos em 28/12/2026 (prévia aprovada). Falta: texto fora do alfabeto latino, trocar texto que atravessa vários trechos, fonte igual à original.
- Word para PDF (18/12/2026): feito no navegador, com o LibreOffice WASM (ver Decisões mantidas). Testado no Chrome: currículos DOCX e um DOC antigo saem com 1 página igual ao Word (A4). O mantenedor aceitou que a ferramenta use servidor, mas a escolha foi o navegador (custo zero); o servidor continua recusado até os anúncios pagarem. Não testado no Firefox nem no celular. Em `/word-para-pdf/` o anúncio da Adsterra não apareceu nessa página (testado em 19/12/2026), compatível com o COEP, causa não isolada (ver `ACHADOS.md`).
- Imagem (19/12/2026, prévia aprovada): `redimensionar-imagem` (`features/resize`), uma ferramenta só com abas Pixels, %, Pré-ajustes e Tamanho KB (`initResize("px"|"kb")`); `reduzir-foto-para-kb` é só porta de entrada (`entry: true` no catálogo, abre a aba KB, sem cartão na home nem em "Outras ferramentas"). Aumentar foto sem perda não existe: só reamostragem + nitidez opcional, e a página avisa acima de 2x. Ideia futura (só se o mantenedor pedir): aumento por IA, com modelo grande baixado no navegador, como a Word para PDF. Descartadas pelo mantenedor (19/12/2026): foto 3x4 e escanear documento (o Android/Drive já fazem).
- Pedido real de uso (colega do mantenedor): comprimir, juntar, editar e Word para PDF;
  reclamação dos sites concorrentes: limite de usos e cobrança de R$ 20 por mês.
- Depois: calculadoras brasileiras (rescisão, férias, 13º), após confirmar as tabelas de 2026.
- Falta o dono do site cadastrar o endereço no Google Search Console e enviar o `sitemap.xml` (tarefa manual do mantenedor).
- Domínio registrado em 18/12/2026 (snapfacil.com.br, renovação anual no Registro.br, cerca de R$ 40). Search Console do domínio novo: tarefa do mantenedor (propriedade "Prefixo do URL" https://snapfacil.com.br, a mesma tag HTML serve, e enviar o sitemap). Anúncios (19/12/2026, prévia aprovada; DESLIGADOS no mesmo dia por pedido do mantenedor: `ADS_ON = false` em `config.mjs`, porque a Adsterra mostrou anúncio adulto sugestivo e de cassino mesmo com adulto desligado; religar só depois que ela bloquear essas categorias, e com ok do mantenedor): Adsterra, Banner Nativo, um espaço por página de ferramenta (`adNative()` em `src/core/layout.mjs`, usado em `core/page.mjs`; código e id em `config.mjs`). O contêiner tem id fixo: só uma vez por página. Início, Sobre, Contato e Privacidade sem anúncio. Aviso de cookies no rodapé (`#ck`). Site cadastrado como publisher, categoria Conversor, anúncios adultos DESLIGADOS (obrigatório). Depois: AdSense com ~20 páginas e conteúdo; outra unidade da Adsterra só com o código novo e id próprio.
- O Worker antigo `converte-local` foi apagado em 17/12/2026, com o ok do mantenedor. Existe também um Worker `busbus` na conta, que não é do SNAP: não mexer sem o mantenedor pedir.
- Não conseguimos conferir as versões mais recentes das actions do CI (acesso a outros
  repositórios bloqueado na sessão): estão as do modelo do documento.
