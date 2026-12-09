/* Copyright (c) 2026 Rodrigo Amorim Dillemburg. Interface HTML e melhorias. Veja LICENCA.txt e TERCEIROS.md. */
(function(root){
'use strict';
const array=v=>Array.isArray(v)?v:Array.isArray(v?.source)?v.source:[];
const isVersion=v=>/^VER/.test(v?.itemType||'')||(v?.$amfType||'').endsWith('.Version');
const status=v=>[true,'true',1,'1'].includes(v?.published)?'PUBLICADA':String(v?.type?.data||v?.type||'').toUpperCase();
const canDelete=v=>isVersion(v)&&status(v)==='TESTE';
const canCreate=v=>/^(R_|G_|T_|A_)/.test(v?.itemType||'')&&v.itemType!=='G_VER_CAM';
function reference(item){
 if(!isVersion(item)||(item?.$amfType||'').endsWith('.Document'))throw Error('Selecione somente a versão, não o documento.');
 const id=Number(item.id);if(!Number.isSafeInteger(id)||id<=0)throw Error('O MV não informou um código válido para a versão. Selecione-a novamente.');
 const ref={id,itemType:item.itemType||'VER_DOC'};
 for(const key of ['parentItemId','name','type','published','versionNumber','active','key','iconName'])if(item[key]!=null)ref[key]=item[key];
 return root.MVAMF.type(ref,'mv.editor.core.data.Version');
}
function operationError(stage,id,error){const result=Error(stage+' (versão '+id+'). '+error.message);result.code=error.code;return result;}
async function deletionPlan(client,item){
 const ref=reference(item);let version;
 try{version=await client.refresh(ref);}catch(error){throw operationError('Não foi possível reler a versão no MV; nenhuma exclusão foi enviada',ref.id,error);}
 if(Number(version?.id)!==ref.id||!canDelete(version))throw Error('Somente versões em teste podem ser excluídas. Ativo não significa Publicado.');
 const documentId=Number(version.parentItemId||version.document?.id);
 if(Number(version.parentItemId)&&Number(version.document?.id)&&Number(version.parentItemId)!==Number(version.document.id))throw Error('O vínculo da versão com o documento está inconsistente.');
 if(!Number.isSafeInteger(documentId)||documentId<=0)throw Error('O MV não informou o documento da versão.');
 return {version,documentId};
}
async function versionList(client,documentId){
 const document=await client.refresh(root.MVAMF.type({id:documentId,itemType:'DOC'},'mv.editor.core.data.Document'));
 const children=document?.items??document?.children;
 if(Number(document?.id)!==documentId||!(document?.itemType==='DOC'||(document?.$amfType||'').endsWith('.Document'))||!Array.isArray(children)&&!Array.isArray(children?.source))throw Error('O MV não confirmou a lista de versões do documento.');
 return array(children);
}
const containsVersion=(items,id)=>items.some(n=>Number(n.instance?.id??n.id)===Number(id));
async function deleteVersion(client,approved){
 reference(approved?.version);if(!canDelete(approved.version))throw Error('Somente versões em teste podem ser excluídas.');
 const documentId=Number(approved.documentId);if(!Number.isSafeInteger(documentId)||documentId<=0||Number(approved.version.parentItemId||approved.version.document?.id)!==documentId)throw Error('O vínculo da versão com o documento está inconsistente.');
 let before;
 try{before=await versionList(client,Number(approved.documentId));}catch(error){throw operationError('Não foi possível conferir o documento; nenhuma exclusão foi enviada',approved.version.id,error);}
 if(!containsVersion(before,approved.version.id))return approved.version;
 const fresh=await deletionPlan(client,approved.version);
 if(Number(fresh.documentId)!==Number(approved.documentId))throw Error('O vínculo da versão mudou.');
 let deletionError=null;
 try{await client.call('itemResource','deleteItem',[reference(fresh.version)]);}catch(error){deletionError=error;}
 let after;
 try{after=await versionList(client,fresh.documentId);}catch(error){throw operationError('Resultado da exclusão indefinido: não foi possível conferir a lista atualizada. Atualize a árvore antes de repetir',fresh.version.id,Error((deletionError?deletionError.message+' • ':'')+error.message));}
 // The operation can commit and then fail while building its response. Verify absence even after a fault.
 if(!containsVersion(after,fresh.version.id))return fresh.version;
 if(deletionError)throw operationError('O MV recusou a exclusão e a versão continua no documento',fresh.version.id,deletionError);
 throw Error('A versão ainda foi retornada pelo MV após o pedido de exclusão. Atualize a árvore antes de repetir.');
}
async function duplicate(client,item){const fresh=await client.refresh(item);if(!isVersion(fresh)||status(fresh)!=='PUBLICADA')throw Error('Selecione a versão publicada para gerar uma nova versão de teste.');await client.call('versionResource','duplicateVersion',[fresh]);return fresh;}
root.MVVersionTools={isVersion,status,canDelete,canCreate,reference,deletionPlan,deleteVersion,duplicate};if(typeof module!=='undefined')module.exports=root.MVVersionTools;
})(globalThis);
