/* Copyright (c) 2026 Rodrigo Amorim Dillemburg. Interface HTML e melhorias. Veja LICENCA.txt e TERCEIROS.md. */
/* Delete repository fields only after native MV usage checks. */
(function(root){
'use strict';
function list(value){if(Array.isArray(value))return value;if(Array.isArray(value?.source))return value.source;throw Error('O MV não confirmou a lista de vínculos. A exclusão não foi enviada.');}
function isField(item){return Number.isSafeInteger(Number(item?.id))&&Number(item.id)>0&&!String(item.$amfType||'').endsWith('.Parameter')&&(String(item.$amfType||'').endsWith('.Field')||!!item.displayType);}
function ref(item){return root.MVAMF.type({id:Number(item.id),itemType:item.itemType,parentItemId:Number(item.parentItemId)||0,key:item.key||null},item.$amfType||'mv.editor.core.data.Field');}
async function plan(client,item,parent){
 if(!isField(item))throw Error('Selecione um campo no repositório de Campos.');
 if(!parent||Number(parent.id)!==Number(item.parentItemId))throw Error('Abra a pasta de origem e selecione o campo novamente para conferir a exclusão.');
 const field=await client.refresh(ref(item));
 if(!isField(field)||Number(field.id)!==Number(item.id)||Number(field.parentItemId)!==Number(parent.id))throw Error('O MV não confirmou o campo e sua pasta. A exclusão não foi enviada.');
 const layouts=list(await client.call('fieldResource','getDocumentVersionLayoutComponent',[Number(field.id)]));
 if(layouts.length)throw Error('Este campo está usado em documento(s)/layout(s) e não pode ser excluído:\n'+layouts.map(String).join('\n'));
 const rules=list(await client.call('fieldResource','getRulesComponent',[Number(field.id)]));
 if(rules.length)throw Error('Este campo possui vínculo com regra(s) e não pode ser excluído:\n'+rules.map(String).join('\n'));
 const folder=await client.refresh(parent),children=list(folder?.items??folder?.children);
 if(!children.some(node=>Number(node.id)===Number(field.id)))throw Error('O campo não foi confirmado na pasta de origem. Atualize a árvore.');
 return {field,parent};
}
async function execute(client,approved){
 const fresh=await plan(client,approved.field,approved.parent);
 await client.call('itemResource','deleteItem',[fresh.field]);
 try{const folder=await client.refresh(fresh.parent),children=list(folder?.items??folder?.children);if(children.some(node=>Number(node.id)===Number(fresh.field.id)))throw Error('O campo ainda aparece na pasta.');}
 catch(error){throw Error('Exclusão enviada, mas a ausência do campo não pôde ser confirmada. Atualize a pasta antes de tentar novamente. '+error.message);}
 return fresh.field;
}
root.MVFieldDelete={isField,plan,execute};if(typeof module!=='undefined')module.exports=root.MVFieldDelete;
})(globalThis);
