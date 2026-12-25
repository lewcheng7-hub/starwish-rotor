'use strict';
// Parse only data selected by the sender. Never load the sender's saved game.
const gift=(()=>{
 const raw=JSON.parse(document.getElementById('block5').textContent);
 const a=WishEngine;
 if(raw.format!==1||!/^[0-9a-f]{32}$/.test(raw.id))throw new Error('卡片数据不完整');
 const tab=Object.prototype.hasOwnProperty.call(a.pool,raw.tab)?raw.tab:'a',names={},images={};
 for(const id of Object.keys(a.roster)){
  const value=raw.names?.[id];
  if(typeof value==='string'&&value.trim().length>0&&value.length<=8)names[id]=value;
 }
 for(const id of [...Object.keys(a.roster),...Object.keys(a.pool).map(k=>'bg-'+k)]){
  const src=raw.images?.[id];
  if(typeof src==='string'&&/^data:image\/(?:png|webp|jpeg);base64,[a-zA-Z0-9+/]+=*$/.test(src))images[id]=src;
 }
 return {id:raw.id,tab,names,images};
})();
