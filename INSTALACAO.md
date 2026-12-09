# Instalação do MV Editor HTML Supreme

Este cliente precisa de uma instalação **autorizada e compatível do MV Editor**. Ele não funciona sozinho nem em GitHub Pages. Faça primeiro a implantação em homologação e use os caminhos, usuários e parâmetros da instituição destinatária.

## Compatibilidade

A referência testada para os complementos é **MV Editor 2020.006.09, Java 7 e Tomcat 7.0.65**. O SHA-256 esperado do `liberty-developer-core-1.0-SNAPSHOT.jar` original é:

```text
947355f069a3d7a42f1cf20e994448d4e61a9d7e4b57704263fd652c8d79d708
```

Outras versões exigem avaliação. Os instaladores dos complementos recusam outro hash; não retire a verificação nem copie JARs de outro servidor para forçá-la. O HTML usa os serviços AMF do MV já instalado.

## 1. Conferir o pacote e preparar backup

Baixe **Code → Download ZIP** ou o código da Release e extraia em uma pasta de manutenção. Antes de alterar qualquer arquivo, na raiz extraída execute:

```bash
sha256sum -c SHA256SUMS
node verificar-assinatura.cjs  # opcional; requer Node.js 18+
```

Compare o fingerprint da chave pública com um valor recebido diretamente do autor. Uma configuração personalizada deixará de coincidir com o manifesto assinado, por isso guarde uma cópia original conferida. Leia `LICENCA.txt`, `AUTORIA.txt` e `TERCEIROS.md` antes de redistribuir.

Faça backup da pasta HTML anterior, do descritor do contexto e dos arquivos do MV que os complementos possam alterar. Guarde também os caminhos de backup informados pelos instaladores.

## 2. Identificar o servidor e publicar o HTML

Identifique a instância Tomcat que atende ao MV original e o seu `catalina.base`:

```bash
ps -eo pid,args | grep '[o]rg.apache.catalina.startup.Bootstrap'
```

Localize o diretório `forms` do MV, o JAR em `forms/WEB-INF/lib/` e confira seu hash. Ajuste os caminhos de exemplo:

```bash
MV_FORMS=/CAMINHO/DO/MV/forms
MV_TOMCAT=/CAMINHO/DA/INSTANCIA/TOMCAT
MV_HTML=/CAMINHO/PARA/mveditor-html
MV_PACOTE=/CAMINHO/DO/PACOTE/EXTRAIDO
sha256sum "$MV_FORMS/WEB-INF/lib/liberty-developer-core-1.0-SNAPSHOT.jar"
```

Copie **`mveditor-html/` inteira**, incluindo `vendor/` e `WEB-INF/`, para `$MV_HTML`. O `index.html` deve ficar diretamente nessa pasta. Publique o cliente em um contexto separado, sem substituir o aplicativo original.

No modelo `tomcat/mveditor-html.xml`, altere `docBase` para o caminho absoluto de `$MV_HTML`. Copie o descritor como `mveditor-html.xml` para a pasta de contextos da instância correta, normalmente `conf/Catalina/localhost/`. O usuário do Tomcat precisa de acesso de leitura aos diretórios. Se a instalação já usa outro modo de deploy, siga o procedimento local e evite publicar a mesma pasta duas vezes.

Em `mveditor-html/config.js`, ajuste `originalBase` apenas se o contexto original não for `/mveditor/`:

```javascript
originalBase: '/mveditor/'
```

O HTML e o MV original precisam ser acessíveis pela **mesma origem**: protocolo, host e porta. Outro IP ou domínio pode ser usado, mas o proxy deve encaminhar os dois contextos e suas subrotas. Não copie códigos particulares de atendimento, paciente, usuário, cabeçalho ou rodapé de outra instalação. Cada pessoa entra com sua própria conta MV autorizada.

Se o ambiente usa CAS, `original-login/mveditor-html-auth.html` é uma página opcional de retorno para a aplicação original. Ajuste o link de retorno ao contexto implantado; não substitua o `index.html` original nem desative seus filtros de autenticação. Um primeiro deploy pode exigir o reload da instância; a atualização posterior de HTML/JS/CSS normalmente não exige reinício.

## 3. Complementos opcionais do backend

Os complementos de paginação e exclusão alteram arquivos do aplicativo original. Use apenas se necessários, em ambiente compatível e com uma janela de manutenção. Se já estiverem instalados, confira a instalação existente antes de reaplicar.

**Preparar paginação localmente:** a distribuição não inclui a classe adaptada `JasperParser` do MV. Gere-a a partir do JAR original da instalação autorizada, sem publicar as classes geradas:

```bash
MV_LIB=/CAMINHO/DO/MV/forms/WEB-INF/lib
MV_JAVA=/CAMINHO/DO/JAVA/bin/java
MV_PACOTE="$PWD"
"$MV_JAVA" -cp "$MV_LIB/*" groovy.ui.GroovyMain ferramentas/CompilarPaginacao.groovy "$MV_LIB" "$MV_PACOTE"
(cd complementos/paginas && sha256sum -c payload.sha256)
```

Use o Java compatível com a instalação. A compilação não instala nem modifica o servidor; se a pasta gerada `classes/` já existir, use outra cópia extraída para repetir. Antes de qualquer alteração, rode os instaladores **sem `--apply`** para conferir compatibilidade:

```bash
bash "$MV_PACOTE/complementos/paginas/instalar.sh" "$MV_FORMS" "$MV_TOMCAT"
bash "$MV_PACOTE/complementos/exclusao/instalar.sh" "$MV_FORMS" "$MV_TOMCAT"
```

Se alguma conferência recusar o ambiente, pare e avalie a compatibilidade. Com ambas aprovadas, pare **somente a instância correta** pelo procedimento local. Depois aplique os complementos e guarde os caminhos de backup exibidos:

```bash
bash "$MV_PACOTE/complementos/exclusao/instalar.sh" "$MV_FORMS" "$MV_TOMCAT" --apply
bash "$MV_PACOTE/complementos/paginas/instalar.sh" "$MV_FORMS" "$MV_TOMCAT" --apply
```

Inicie a mesma instância e confira logs e operações reais. Para paginação, consulte o marcador `/mveditor/mveditor-page-breaks-version.txt`: a resposta esperada é `PRINT_PAGES_EXPLICIT_V1`. O marcador sozinho não comprova que a impressão está correta.

## 4. Testar e atualizar

Abra `http://SERVIDOR:PORTA/mveditor-html/` pela URL publicada, nunca como arquivo local. Use **Ctrl+F5** após atualizar. Em homologação, confirme login, repositórios, criação e releitura de campos/regras, seleção em ComboBox, Teste, relatório e PDF. Valide permissões de usuários diferentes e faça exclusões somente em documentos descartáveis. A importação de PDF/DOCX é aproximada; arquivos escaneados exigem OCR externo, e a impressão final precisa de conferência no MV.

Para atualizar somente o cliente, faça backup de `$MV_HTML`, copie a nova pasta `mveditor-html/` preservando o `config.js` particular e recarregue a página. Não reinstale complementos Java apenas para atualizar o HTML.

## Reverter

Restaure a pasta HTML e o descritor do contexto a partir do backup. Para retirar complementos, pare a instância correta e use **os caminhos exatos** de backup informados na instalação:

```bash
bash /PASTA/DO/PACOTE/complementos/paginas/instalar.sh /FORMS/ORIGINAL /INSTANCIA/TOMCAT --rollback /BACKUP/DE/PAGINAS
bash /PASTA/DO/PACOTE/complementos/exclusao/instalar.sh /FORMS/ORIGINAL /INSTANCIA/TOMCAT --rollback /BACKUP/DE/EXCLUSAO
```

Inicie a instância e confirme o retorno do serviço. A reversão de arquivos não desfaz documentos ou registros já gravados no banco.
