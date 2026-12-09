/* Copyright (c) 2026 Rodrigo Amorim Dillemburg. Interface HTML e melhorias. Veja LICENCA.txt e TERCEIROS.md. */
/* Native deletion of a rule belonging to a test version. */
(function(root){
'use strict';
const isRule=item=>Number.isSafeInteger(Number(item?.id))&&Number(item.id)>0&&(item.itemType==='REG'||String(item.$amfType||'').endsWith('.Rule'));
function list(value){if(Array.isArray(value))return value;if(Array.isArray(value?.source))return value.source;throw Error('O MV não confirmou as regras da versão.');}
const has=(rows,id)=>rows.some(row=>Number(row.data??row.id)===Number(id));
async function plan(client,item,layoutId){
 if(!isRule(item)||!Number.isSafeInteger(Number(layoutId))||Number(layoutId)<=0)throw Error('Selecione a regra dentro de uma Tela ou Relatório.');
 const layout=await client.layout(Number(layoutId));
 if(Number(layout?.id)!==Number(layoutId)||!(Number(layout.parentItemId)>0))throw Error('O MV não confirmou o layout da regra.');
 const version=await client.refresh(root.MVAMF.type({id:Number(layout.parentItemId),itemType:'VER_DOC'},'mv.editor.core.data.Version'));
 if(Number(version?.id)!==Number(layout.parentItemId)||!root.MVVersionTools.canDelete(version))throw Error('A exclusão de regras está disponível somente em versões de teste.');
 if(!has(list(await client.call('ruleResource','listVersionRule',[Number(version.id)])),item.id))throw Error('A regra não pertence à versão conferida. Atualize a árvore.');
 const rule=await client.refresh(root.MVAMF.type({id:Number(item.id),itemType:item.itemType||'REG',parentItemId:Number(item.parentItemId)||Number(layout.id)},item.$amfType||'mv.editor.core.data.Rule'));
 if(!isRule(rule)||Number(rule.id)!==Number(item.id))throw Error('O MV não confirmou a regra selecionada.');
 return {rule,layoutId:Number(layout.id),versionId:Number(version.id)};
}
async function execute(client,approved){
 const fresh=await plan(client,approved.rule,approved.layoutId);
 if(fresh.versionId!==approved.versionId)throw Error('A versão da regra mudou. Selecione-a novamente.');
 await client.call('itemResource','deleteItem',[fresh.rule]);
 try{if(has(list(await client.call('ruleResource','listVersionRule',[fresh.versionId])),fresh.rule.id))throw Error('A regra ainda foi retornada pelo MV.');}
 catch(error){throw Error('Exclusão enviada, mas a ausência da regra não foi confirmada. Atualize a árvore antes de repetir. '+error.message);}
 return fresh.rule;
}
root.MVRuleDelete={isRule,plan,execute};if(typeof module!=='undefined')module.exports=root.MVRuleDelete;
})(globalThis);
