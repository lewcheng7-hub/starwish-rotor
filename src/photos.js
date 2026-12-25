'use strict';
const bgKey=()=> 'bg-'+state.tab;
const photoIDs=()=>albumIds;
const mediaTarget=()=>E.target(state.tab,group())|| (state.tab==='s'?'h4':'w1');
async function startPhotos(){
 try{
  db=await new Promise((ok,fail)=>{
   const request=indexedDB.open('astral-wish-images'+suffix,1);
   request.onupgradeneeded=()=>request.result.createObjectStore('pictures');
   request.onerror=()=>fail(request.error);request.onsuccess=()=>ok(request.result);
  });
  return await new Promise((ok,fail)=>{
   const tx=db.transaction('pictures'),handle=tx.objectStore('pictures').openCursor();
   handle.onsuccess=()=>{const c=handle.result;if(c){if(c.value instanceof Blob)usePicture(c.key,c.value);c.continue()}};
   tx.oncomplete=()=>ok(true);tx.onabort=()=>fail(tx.error);
  });
 }catch{db=null;return false}
}
async function persistPicture(id,blob){
 if(!db)throw Error('storage unavailable');
 await new Promise((ok,fail)=>{
  const tx=db.transaction('pictures','readwrite'),s=tx.objectStore('pictures');
  if(blob)s.put(blob,id);else s.delete(id);
  tx.oncomplete=()=>ok(true);tx.onabort=()=>fail(tx.error);
 });
 usePicture(id,blob);
}
function photoStudio(id=bgKey()){
 const wide=id.startsWith('bg-'),t=state.tab,focus=mediaTarget();
 let ids=[...new Set([focus,...(t==='w'?['w1','w2',...E.wp]:E.hp),...photoIDs()])];
 const menu=ids.map(x=>[x,(photos.has(x)?'✓ ':'')+name(x)+(E.isHero(x)?' · 角色':' · 武器')]);
 const slot=wide?'背景':'头像';
 show('形象与名字',`<div class="pictabs">${button('portrait:'+bgKey(),E.pool[t].label+' · 背景',wide?'active':'')}${button('portrait:'+(wide?focus:id),'角色头像 / 武器图',!wide?'active':'')}</div>
 ${wide?'<p class="note">替换当前卡池的整幅背景。横图铺满窗口，竖图默认靠右显示。</p>':`<div class="dual"><label>选择要编辑的对象${toggle('subject',menu,id)}</label><label>显示名称 <small>最多 8 个字符</small><input id="rename" type="text" maxlength="8" autocomplete="off" value="${name(id)}"></label></div>`}
 <div class="picturebox ${wide?'wide':'square'}" id="drop">
  <div id="sample">${wide?'<div class="bg-preview"></div>':art(id)}</div>
  <canvas id="crop" width="${wide?960:480}" height="${wide?540:480}" hidden aria-label="拖动照片调整位置"></canvas>
  <span id="dropLabel">选取图片或拖到这里</span>
 </div>
 <div class="pickbar"><input type="file" id="pictureFile" hidden accept="image/png,image/jpeg,image/webp,image/avif,image/bmp">
 ${btn('pick','edit','选择本机照片','outline')}<label>缩放<input id="zoom" type="range" min="50" max="350" value="100" step="1" disabled></label>${button('center','复位','link')}</div>
 <p id="picNote" class="hint">支持 JPG、PNG、WebP 等格式。选好后拖动照片调整位置，只在本机保存裁好的一份。${wide?'':'头像用于抽卡结果和祈愿记录。'}</p>
 ${!db?'<p class="warn">照片存储不可用。请在正常窗口中打开后再试。</p>':''}`,
 button('restorePic',wide?'恢复原画':'恢复默认图和名字','muted')+mainButton('savePic','保存'+slot+(wide?'':'和名字')),'studio');
 if(wide&&photos.has(id))$('.bg-preview').style.backgroundImage='url("'+photos.get(id)+'")';
 if(!wide)$('#subject').onchange=e=>photoStudio(e.target.value);
 const file=$('#pictureFile'),c=$('#crop'),zone=$('#drop'),z=$('#zoom'),note=$('#picNote');
 const ctx=c.getContext('2d',{alpha:false}),W=c.width,H=c.height;
 let img=null,url=null,px=0,py=0,scale=1,start,drag=false,alive=true,busy=false,job=0;
 function release(){if(url){URL.revokeObjectURL(url);url=null}}
 activePicCleanup=()=>{alive=false;release();img=null};
 const paint=(canvas=c)=>{
  if(!img)return;
  const x=canvas.getContext('2d',{alpha:false}),f=canvas.width/W;
  const w=img.naturalWidth*scale*Number(z.value)/100,h=img.naturalHeight*scale*Number(z.value)/100;
  const clamp=(n,lo,hi)=>Math.min(hi,Math.max(lo,n));
  px=clamp(px,w>W?W-w/2:w/2,w>W?w/2:W-w/2);
  py=clamp(py,h>H?H-h/2:h/2,h>H?h/2:H-h/2);
  x.save();x.scale(f,f);x.fillStyle='#142349';x.fillRect(0,0,W,H);
  if(w<W||h<H){
   const b=Math.max(W/img.naturalWidth,H/img.naturalHeight)*1.15;
   const bw=img.naturalWidth*b,bh=img.naturalHeight*b;
   x.filter='blur('+Math.round(22*f)+'px) brightness(62%)';
   x.drawImage(img,(W-bw)/2,(H-bh)/2,bw,bh);x.filter='none';
  }
  x.imageSmoothingQuality='high';x.drawImage(img,px-w/2,py-h/2,w,h);
  x.restore();
 };
 function reset(){
   if(!img)return;
   const r=img.naturalWidth/img.naturalHeight;
   scale=wide&&r<1.38?H/img.naturalHeight:Math.max(W/img.naturalWidth,H/img.naturalHeight);
   px=wide&&r<1.38?Math.min(W*.73,W-img.naturalWidth*scale/2):W/2;py=H/2;
   z.value='100';paint();
 }
 async function load(f){
  if(!f||busy)return;
  if(f.size>40*1024*1024||!( /^image\/(jpeg|png|bmp|avif|webp)$/i.test(f.type)||/\.(png|jpe?g|bmp|avif|webp)$/i.test(f.name)))return tip('请选择 40 MB 以内的 JPG、PNG 或 WebP 图片。');
  const i=++job;let src=URL.createObjectURL(f);
  try{
   const fresh=new Image();fresh.src=src;await fresh.decode();
   if(!alive||i!==job){URL.revokeObjectURL(src);return}
   release();url=src;img=fresh;
   $('#sample').hidden=true;c.hidden=false;z.disabled=false;$('#dropLabel').hidden=true;reset();
   note.textContent='拖动图片调整位置，滑块可以缩放。'+(wide?'文字显示在左边，建议把人物放在右侧。':'圆形头像会裁掉四角，请把脸放在中间。');
  }catch{URL.revokeObjectURL(src);if(alive)tip('无法读取这张照片，请换成 JPG 或 PNG 再试。')}
 }
 file.onchange=()=>{load(file.files[0]);file.value=''};
 zone.onclick=()=>{if(!img)file.click()};
 zone.ondragover=e=>{e.preventDefault();zone.classList.add('over')};
 zone.ondragleave=()=>zone.classList.remove('over');
 zone.ondrop=e=>{e.preventDefault();zone.classList.remove('over');load(e.dataTransfer.files[0])};
 c.onpointerdown=e=>{drag=true;start={x:e.clientX,y:e.clientY,px,py};c.setPointerCapture(e.pointerId)};
 c.onpointermove=e=>{if(!drag)return;const ratio=W/c.getBoundingClientRect().width;px=start.px+(e.clientX-start.x)*ratio;py=start.py+(e.clientY-start.y)*ratio;paint()};
 c.onlostpointercapture=c.onpointercancel=c.onpointerup=()=>drag=false;
 z.oninput=()=>paint();
 $('[data-op="pick"]').onclick=()=>file.click();$('[data-op="center"]').onclick=reset;
 async function commit(restore){
  if(busy)return;
  const value=wide?'':restore?standardName(id):$('#rename').value.trim();
  if(!wide&&!value)return tip('请先填写一个名字。');
  if(wide&&!restore&&!img)return tip('请先选择一张照片。');
  busy=true;
  try{
   let blob=null;
   if(img&&!restore){
    const out=document.createElement('canvas');out.width=wide?1920:640;out.height=wide?1080:640;
    paint(out);blob=await new Promise(ok=>out.toBlob(ok,'image/webp',.94));
    if(!blob)throw Error('encode');
   }
   if(!alive)return;
   if(blob||restore&&photos.has(id))await persistPicture(id,blob);
   if(!wide)state.names[id]=value;
   if(save())tip(restore?'已恢复默认形象':'已保存在本机');
   render();if(alive)closeModal();
  }catch{tip('未能保存图片，请检查本机可用空间或改用小一些的图片。')}
  finally{busy=false}
 }
 $('[data-op="restorePic"]').onclick=()=>commit(true);
 $('[data-op="savePic"]').onclick=()=>commit(false);
}
document.addEventListener('dragover',e=>e.preventDefault());
document.addEventListener('drop',e=>e.preventDefault());
