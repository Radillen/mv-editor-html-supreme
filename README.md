# MV Editor HTML Supreme

Interface HTML/JavaScript complementar para o **MV Editor**, desenvolvida por **Rodrigo Amorim Dillemburg (@Radillen)** com assistência de IA. Permite editar documentos sem depender do Flash no navegador, usando a instalação e os serviços MV já existentes.

## O que faz

- Organiza documentos, versões, telas, relatórios, campos e regras em repositórios.
- Permite montar visualmente as páginas, ajustar tamanho da folha, textos, tabelas, alinhamento, cores, objetos e quebras.
- Importa texto, linhas e molduras de PDF/DOCX como ponto de partida editável.
- Configura campos, listas e ações SQL com parâmetros do MV; permite testar o preenchimento e visualizar dados.
- Gera relatórios a partir da Tela e oferece preparo para PDF e impressão.

Os arquivos importados podem exigir ajustes. PDF escaneado precisa de OCR externo. A interface não substitui o backend MV, não funciona integralmente em GitHub Pages e não inclui dados clínicos, contas, credenciais ou JARs originais do fornecedor.

## Como instalar

Leia **[INSTALACAO.md](INSTALACAO.md)**. O guia contém requisitos, conferência da assinatura, publicação do HTML, configuração, complementos opcionais, testes, atualização e reversão. Instale primeiro em homologação e confirme a impressão final no MV do destinatário.

Para atualizar apenas o cliente de uma instalação existente: faça backup, copie `mveditor-html/` completa preservando o `config.js` particular do servidor e recarregue a página com **Ctrl+F5**. Essa atualização não exige reinstalar os complementos Java.

## Autoria e licença

Projeto independente, sem vínculo oficial com o fornecedor do MV. O uso e a redistribuição das partes próprias seguem `LICENCA.txt`; preserve `AUTORIA.txt` e os avisos dos arquivos. Bibliotecas de terceiros seguem `TERCEIROS.md`. O código do cliente mantém avisos em `mveditor-html/` e `mveditor-html/WEB-INF/autoria/`.

O pacote inclui `SHA256SUMS`, `SHA256SUMS.sig`, a chave pública e `verificar-assinatura.cjs` para conferir a cópia antes de personalizá-la. Alterações legítimas na instalação local mudam os hashes. A chave privada de assinatura não é distribuída.
