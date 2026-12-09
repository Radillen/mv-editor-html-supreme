/* Copyright (c) 2026 Rodrigo Amorim Dillemburg. Interface HTML e melhorias. Veja LICENCA.txt e TERCEIROS.md. */
/* Serialize committed property edits; retain pending values on failure. */
(function(root){
'use strict';
function create({save,onState=()=>{}}){
 let pending=false,running=null;
 function edited(){pending=true;onState('pending');}
 function flush(){
  if(running)return running;
  if(!pending)return Promise.resolve(true);
  running=Promise.resolve().then(async()=>{
   while(pending){pending=false;onState('saving');let ok;try{ok=await save();}catch(error){pending=true;onState('error',error);return false;}if(ok===false){pending=true;onState('error');return false;}}
   onState('saved');return true;
  }).finally(()=>{running=null;});
  return running;
 }
 function discard(){if(running)throw Error('Aguarde o salvamento antes de descartar.');pending=false;onState('ready');}
 return {edited,flush,discard,get pending(){return pending;},get running(){return !!running;}};
}
root.MVPropertyAutosave={create};if(typeof module!=='undefined')module.exports=root.MVPropertyAutosave;
})(globalThis);
