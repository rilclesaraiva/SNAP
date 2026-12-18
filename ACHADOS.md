# Achados e hipóteses (não agir sem o mantenedor pedir)

## Word para PDF (18/12/2026)
- **Anúncios na página `/word-para-pdf/`:** ela usa COEP `require-corp` (necessário para o LibreOffice com threads). Scripts e iframes de anúncios de terceiros costumam não mandar o cabeçalho que o COEP exige, então provavelmente não carregam nessa página. Hipótese não testada (ainda não há rede de anúncios). Opções futuras: COEP `credentialless` (Chrome e Firefox; Safari não), ou deixar essa página sem anúncio de terceiros.
- **Memória no celular:** o pico medido no Chrome do computador foi de ~1,6 GB (o navegador inteiro) contra ~0,8 GB parado. Em celular com pouca memória a aba pode ser fechada. Não testado no aparelho do mantenedor.
- **Fontes embutidas no `soffice.data`** (Liberation, Carlito, Caladea, DejaVu): conferir a licença de cada uma e, se preciso, juntar os textos em `src/vendor/licenses/`.
- **Fidelidade:** só 3 documentos testados (2 currículos DOCX, 1 DOC antigo), todos com 1 página igual ao Word. Documentos com fonte sem equivalente (por exemplo fontes decorativas) podem quebrar a página de outro jeito. Seria bom reunir mais DOCX reais (com tabela, imagem, cabeçalho e rodapé) para comparar.
- **Cache de 75 MB:** se o navegador limpar o Cache API, o conversor é baixado de novo. Não há botão para apagar a cópia.
