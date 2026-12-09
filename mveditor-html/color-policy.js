/* Copyright (c) 2026 Rodrigo Amorim Dillemburg. Interface HTML e melhorias. Veja LICENCA.txt e TERCEIROS.md. */
/* Palette offered by the original MV editor. */
(function(root){
'use strict';
const palette=['#ffff00','#00ff00','#0000ff','#ff00ff','#000080','#ff0000','#0000a0','#008080','#008000','#800080','#800000','#808000','#808080','#c0c0c0','#000000','#ffffff'];
function nearest(value){let n=typeof value==='number'?value:Number(String(value||'').replace('#','0x'));if(!Number.isFinite(n)){const parts=String(value||'').match(/\d+/g);n=parts?.length>=3?((+parts[0]<<16)|(+parts[1]<<8)|+parts[2]):0;}n=Math.max(0,Math.min(0xffffff,n));const rgb=[n>>16&255,n>>8&255,n&255];let best=palette[0],distance=Infinity;for(const color of palette){const v=parseInt(color.slice(1),16),c=[v>>16&255,v>>8&255,v&255],d=c.reduce((sum,x,i)=>sum+(x-rgb[i])**2,0);if(d<distance){best=color;distance=d;}}return best;}
root.MVColorPolicy={palette,nearest,number:value=>parseInt(nearest(value).slice(1),16)};
if(typeof module!=='undefined')module.exports=root.MVColorPolicy;
})(globalThis);
