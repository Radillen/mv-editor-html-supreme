/* Rule properties are opened separately so one unavailable MV service does not hide the others. */
(function(root){
'use strict';
const rows=value=>Array.isArray(value)?value:Array.isArray(value?.source)?value.source:value?.field&&value?.operation?[value]:[];
const label=value=>String(value?.label??value?.name??value?.key??value?.data??value?.id??value??'');
const data=value=>String(value?.data??value?.id??value?.key??'');
function fieldCode(value){return String(value&&typeof value==='object'?(value.key??value.metadata??value.data??value.id??''):value??'');}
function fieldLabel(value){const code=fieldCode(value),name=label(value);return code&&name&&name!==code?code+' — '+name:code||name;}
function pick(items,title,describe=label){const select=document.createElement('select');select.setAttribute('aria-label',title);rows(items).forEach((item,index)=>{const option=document.createElement('option');option.value=String(index);option.textContent=describe(item);option.title=option.textContent;select.append(option);});select.onchange=()=>{select.title=select.options[select.selectedIndex]?.textContent||'';};select.title=select.options[0]?.textContent||'';return select;}
function labelled(title,control){const box=document.createElement('label');box.className='ruleInput';const name=document.createElement('span');name.textContent=title;box.append(name,control);return box;}
function open({rule,client,layout,section='conditions',caption,property,onChanged,beforeWrite}){
 const dialog=document.createElement('dialog');dialog.className='nativeFieldDialog';
 const title=document.createElement('h2');title.textContent=(caption||({conditions:'Condições',action:'Ação',fields:'Habilitar os campos',respond:'Responder os campos'})[section])+' • '+(rule.name||rule.id);
 const body=document.createElement('div'),message=document.createElement('p'),close=document.createElement('button');message.setAttribute('role','status');close.textContent='Fechar';close.onclick=()=>dialog.close();dialog.append(title,body,message,close);document.body.append(dialog);dialog.onclose=()=>dialog.remove();dialog.showModal();
 let busy=false;
 async function write(fn){if(busy)return;busy=true;dialog.inert=true;try{if(beforeWrite)await beforeWrite();await fn();const updated=await onChanged?.();if(updated)rule=updated;document.dispatchEvent(new Event('mv-item-properties-saved'));message.textContent='Regra atualizada no MV.';await render();}catch(error){message.textContent=error.message;}finally{busy=false;dialog.inert=false;}}
 function button(text,fn){const b=document.createElement('button');b.textContent=text;b.onclick=()=>write(fn);return b;}
 function localFields(){if(!layout?.content)return [];const doc=new DOMParser().parseFromString(layout.content,'application/xml');const found=new Map();for(const n of doc.querySelectorAll('TEXT,TEXTAREA,DATE,COMBOBOX,CHECKBOX,RADIOBUTTON,IMAGE')){const key=n.getAttribute('key')||n.getAttribute('id');if(key&&!found.has(key))found.set(key,MVAMF.type({data:key,label:n.getAttribute('toolTip')||key},'mv.editor.core.data.DataLabel'));}return [...found.values()];}
 async function conditions(){
  const options=await client.call('ruleResource','getRuleConditionOptions',[rule]);
  const current=rows(rule[property?.name]||rule.conditions);
  const fieldRows=rows(options?.fields).length?rows(options.fields):localFields();
  const operationRows=rows(options?.operationTypes).length?rows(options.operationTypes):[...new Map(current.filter(c=>c.operation).map(c=>[data(c.operation)||label(c.operation),c.operation])).values()];
  const connectorRows=rows(options?.connectors).length?rows(options.connectors):[...new Map(current.filter(c=>c.connector).map(c=>[data(c.connector)||label(c.connector),c.connector])).values()];
  const table=document.createElement('table');table.className='ruleConditions';const head=document.createElement('tr');for(const title of ['Se o valor de','Tipo Operação','Valor inicial','E/OU','Excluir']){const cell=document.createElement('th');cell.textContent=title;head.append(cell);}table.append(head);
  for(const condition of current){const known=fieldRows.find(field=>fieldCode(field)===fieldCode(condition.field)),row=document.createElement('tr');for(const text of [fieldLabel(known||condition.field),label(condition.operation),condition.startValue??'',label(condition.connector)]){const cell=document.createElement('td');cell.textContent=text;row.append(cell);}const remove=document.createElement('td');remove.append(button('Excluir',()=>client.call('ruleResource','deleteCondition',[rule,condition])));row.append(remove);table.append(row);}
  body.append(table);
  if(!fieldRows.length||!operationRows.length){const note=document.createElement('p');note.textContent='O MV não forneceu campos e operações para adicionar condições. A regra existente permanece disponível acima.';body.append(note);return;}
  const field=pick(fieldRows,'Se o valor de',fieldLabel),operation=pick(operationRows,'Tipo Operação'),start=document.createElement('input'),connector=pick(connectorRows,'E/Ou');start.placeholder='Valor inicial';start.setAttribute('aria-label','Valor inicial');connector.disabled=current.length===0;
  const form=document.createElement('div');form.className='ruleConditionInputs';form.append(labelled('Se o valor de',field),labelled('Tipo Operação',operation),labelled('Valor inicial',start),labelled('E/OU',connector),button('Adicionar condição',()=>{const value=MVAMF.type({field:fieldRows[Number(field.value)],operation:operationRows[Number(operation.value)],startValue:start.value,connector:current.length?connectorRows[Number(connector.value)]||null:null},'mv.editor.core.data.RuleCondition');return client.call('ruleResource','saveCondition',[rule,value]);}));body.prepend(form);
 }
 async function selectedFields(){
  if(!property?.name){message.textContent='O MV não informou a propriedade dos campos desta regra.';return;}
  const options=await client.call('ruleResource','getRuleConditionOptions',[rule]);
  const fields=rows(options?.fields);
  const selected=rows(rule[property.name]),selectedIds=new Set(selected.map(data));
  if(!fields.length){message.textContent='O MV não retornou campos disponíveis.';return;}
  const checks=[],table=document.createElement('table');table.className='ruleConditions';const heading=document.createElement('tr');for(const title of ['Selecionado','Metadado','Descrição']){const cell=document.createElement('th');cell.textContent=title;heading.append(cell);}table.append(heading);for(const field of fields){const row=document.createElement('tr'),check=document.createElement('td'),input=document.createElement('input');input.type='checkbox';input.setAttribute('aria-label','Selecionar '+fieldLabel(field));input.checked=selectedIds.has(data(field));check.append(input);row.append(check);for(const text of [fieldCode(field),label(field)]){const cell=document.createElement('td');cell.textContent=text;row.append(cell);}table.append(row);checks.push([field,input]);}body.append(table);
  body.append(button('Salvar campos',async()=>{for(const [field,input] of checks){if(input.checked===selectedIds.has(data(field)))continue;const value=MVAMF.type({...field,selected:input.checked},field.$amfType||'mv.editor.core.data.DataLabel');await client.call('ruleResource','updateSelectedField',[rule,value]);if(input.checked)selectedIds.add(data(field));else selectedIds.delete(data(field));}}));
 }
 function action(){if(!property?.name){message.textContent='O MV não informou a propriedade da ação desta regra.';return;}const value=rule[property.name];if(value!=null&&typeof value!=='string'){message.textContent='O MV não informou uma ação de texto editável para esta regra.';return;}const input=document.createElement('textarea');input.setAttribute('aria-label','Ação da regra');input.value=value??'';body.append(input,button('Salvar ação',async()=>{const previous=rule[property.name];rule[property.name]=input.value;try{await client.saveItem(rule);}catch(error){rule[property.name]=previous;throw error;}}));}
 async function render(){body.replaceChildren();if(section==='conditions')await conditions();else if(section==='fields'||section==='respond')await selectedFields();else action();}
 render().catch(error=>message.textContent=error.message);
}
root.MVRuleEditor={open,fieldLabel};
})(globalThis);
