/* Copyright (c) 2026 Rodrigo Amorim Dillemburg. Interface HTML e melhorias. Veja LICENCA.txt e TERCEIROS.md. */
/* Whole-document deletion is disabled by the project owner's request. */
(function(root){
'use strict';
const message='A exclusão do documento inteiro está bloqueada neste editor. Para excluir uma versão, selecione somente a versão em teste.';
const isDocument=item=>item?.itemType==='DOC'||String(item?.$amfType||'').endsWith('.Document');
async function blocked(){throw Error(message);}
root.MVDocumentDelete={isDocument,message,plan:blocked,execute:blocked};if(typeof module!=='undefined')module.exports=root.MVDocumentDelete;
})(globalThis);
