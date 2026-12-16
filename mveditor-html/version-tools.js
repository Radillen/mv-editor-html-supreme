(function(root){
'use strict';
const array=value=>Array.isArray(value)?value:Array.isArray(value?.source)?value.source:[];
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
// Document.refreshItem calls getGrupo(parentItemId) on the MV server. Some versions
// cannot be checked through that path even though Version.refreshItem works.
const versionMissing=error=>/No row with the given identifier exists:\s*\[mv\.editor\.core\.entity\.EditorVersaoDocumento#\d+\]|(?:vers[aã]o|EditorVersaoDocumento).*?(?:n[aã]o existe|n[aã]o encontrad|not found)/i.test(error?.message||'');
async function readVersion(client,version){return client.refresh(reference(version));}
function layoutNodes(version){const items=version?.items??version?.children;if(!Array.isArray(items)&&!Array.isArray(items?.source))throw Error('O MV não retornou a lista de layouts da versão. Nenhuma exclusão foi enviada.');const nodes=array(items);if(nodes.some(item=>item?.itemType!=='LAY'))throw Error('A versão contém um item inesperado. Nenhuma exclusão foi enviada.');return nodes;}
function layoutType(layout){return String(layout?.layoutType?.data||layout?.layoutType||'').toUpperCase();}
function sameLayout(actual,planned,versionId,documentId){return Number(actual?.id)===Number(planned.id)&&Number(actual?.parentItemId)===versionId&&Number(actual?.documentId)===documentId&&actual?.itemType==='LAY'&&layoutType(actual)===layoutType(planned)&&actual?.content===planned.content;}
async function orderedLayouts(client,version,documentId){
 const nodes=layoutNodes(version),ids=new Set(),layouts=[];
 for(const node of nodes){const id=Number(node.id);if(!Number.isSafeInteger(id)||id<=0||ids.has(id))throw Error('A versão retornou códigos de layout inválidos ou repetidos. Nenhuma exclusão foi enviada.');ids.add(id);const layout=await client.layout(id);if(Number(layout?.id)!==id||Number(layout.parentItemId)!==Number(version.id)||Number(layout.documentId)!==documentId||layout.itemType!=='LAY')throw Error('O layout '+id+' não pertence à versão de teste selecionada. Nenhuma exclusão foi enviada.');if(!['RELATORIO','TELA'].includes(layoutType(layout)))throw Error('O layout '+id+' tem tipo não previsto ('+layoutType(layout)+'). Nenhuma exclusão foi enviada.');layouts.push(layout);}
 return layouts.sort((a,b)=>(layoutType(a)==='RELATORIO'?0:1)-(layoutType(b)==='RELATORIO'?0:1)||Number(a.id)-Number(b.id));
}
async function deleteVersion(client,approved){
 reference(approved?.version);if(!canDelete(approved.version))throw Error('Somente versões em teste podem ser excluídas.');
 const documentId=Number(approved.documentId);if(!Number.isSafeInteger(documentId)||documentId<=0||Number(approved.version.parentItemId||approved.version.document?.id)!==documentId)throw Error('O vínculo da versão com o documento está inconsistente.');
 let fresh;
 try{fresh=await deletionPlan(client,approved.version);}catch(error){if(versionMissing(error))return approved.version;throw error;}
 if(Number(fresh.documentId)!==Number(approved.documentId))throw Error('O vínculo da versão mudou.');
 const layouts=await orderedLayouts(client,fresh.version,documentId);
 for(const planned of layouts){
  const current=await deletionPlan(client,fresh.version);if(current.documentId!==documentId)throw Error('O vínculo da versão mudou durante a exclusão.');
  if(!layoutNodes(current.version).some(item=>Number(item.id)===Number(planned.id)))continue;
  const layout=await client.layout(Number(planned.id));if(!sameLayout(layout,planned,Number(fresh.version.id),documentId))throw Error('O layout '+planned.id+' mudou após a confirmação. A exclusão foi interrompida; atualize a árvore antes de repetir.');
  let layoutError=null;try{await client.call('itemResource','deleteItem',[layout]);}catch(error){layoutError=error;}
  let checked;try{checked=await deletionPlan(client,fresh.version);}catch(error){throw operationError('Não foi possível conferir a exclusão do '+(layoutType(planned)==='RELATORIO'?'relatório':'tela')+' '+planned.id+'. Atualize a árvore antes de repetir',fresh.version.id,Error((layoutError?layoutError.message+' • ':'')+error.message));}
  if(layoutNodes(checked.version).some(item=>Number(item.id)===Number(planned.id)))throw operationError('O '+(layoutType(planned)==='RELATORIO'?'relatório':'tela')+' '+planned.id+' continua na versão; as próximas exclusões não foram enviadas',fresh.version.id,layoutError||Error('O MV não confirmou a remoção do layout.'));
 }
 fresh=await deletionPlan(client,fresh.version);
 if(layoutNodes(fresh.version).length)throw Error('Ainda há layouts na versão. A exclusão da versão não foi enviada.');
 let deletionError=null;
 try{await client.call('itemResource','deleteItem',[reference(fresh.version)]);}catch(error){deletionError=error;}
 let after;
 try{after=await readVersion(client,fresh.version);}catch(error){if(versionMissing(error))return fresh.version;throw operationError('Resultado da exclusão indefinido: a versão não pôde ser conferida. Atualize a árvore antes de repetir',fresh.version.id,Error((deletionError?deletionError.message+' • ':'')+error.message));}
 if(after?.id===fresh.version.id){if(deletionError)throw operationError('O MV recusou a exclusão e a versão continua no documento',fresh.version.id,deletionError);throw Error('A versão ainda foi retornada pelo MV após o pedido de exclusão. Atualize a árvore antes de repetir.');}
 if(after!=null)throw Error('Resultado da exclusão indefinido: o MV retornou uma versão diferente ao conferir a exclusão. Atualize a árvore antes de repetir.');
 return fresh.version;
}
async function duplicate(client,item){const fresh=await client.refresh(item);if(!isVersion(fresh)||status(fresh)!=='PUBLICADA')throw Error('Selecione a versão publicada para gerar uma nova versão de teste.');await client.call('versionResource','duplicateVersion',[fresh]);return fresh;}
root.MVVersionTools={isVersion,status,canDelete,canCreate,reference,deletionPlan,deleteVersion,duplicate};if(typeof module!=='undefined')module.exports=root.MVVersionTools;
})(globalThis);
