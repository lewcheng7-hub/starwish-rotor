// The model's heads have separate storage. Custom portraits never replace the wish cards.
const PixelHeads=(()=>{
 const defaultCrops={a:[91,75,150],h4:[88,73,89],h1:[67,51,39],h2:[87,64,75],h3:[108,86,193],h12:[97,62,107],h13:[91,85,172]};
 const cache=new Map(),key=id=>'model-head:'+id;
 const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
 const make=(n)=>Object.assign(document.createElement('canvas'),{width:n,height:n});
 async function image(url){
  const img=new Image();img.src=url;await img.decode();return img
 }
 function sourceFrame(img,id){
  const [x,y,s]=defaultCrops[id]||[90,90,180],w=img.naturalWidth,h=img.naturalHeight;
  return {x:x*w/180,y:y*h/180,s:s*Math.max(w,h)/180}
 }
 function detect(img,signal){
  return new Promise(resolve=>{
   const source=document.getElementById('head-detector').textContent;
   const url=URL.createObjectURL(new Blob([source],{type:'text/javascript'}));
   const worker=new Worker(url);
   const done=(value)=>{
    worker.terminate();URL.revokeObjectURL(url);clearTimeout(timer);
    signal?.removeEventListener('abort',abort);resolve(value)
   };
   const abort=()=>done([]),timer=setTimeout(abort,9000);
   signal?.addEventListener('abort',abort,{once:true});
   worker.onerror=abort;
   const size=320,pad=12,scale=(size-2*pad)/Math.max(img.naturalWidth,img.naturalHeight);
   const w=img.naturalWidth*scale,h=img.naturalHeight*scale,dx=(size-w)/2,dy=(size-h)/2;
   const ctx=make(size).getContext('2d');ctx.imageSmoothingQuality='high';
   ctx.drawImage(img,dx,dy,w,h);
   const pixels=ctx.getImageData(0,0,size,size).data;
   worker.onmessage=e=>done(e.data.map(f=>{
    const eyes=(f.points[1]+f.points[3])/2,span=Math.max(f.w*1.68,f.h*1.5);
    return {x:(f.x-dx)/scale,y:(.72*(f.y-f.h*.12)+.28*eyes-dy)/scale,s:span/scale,score:f.score}
   }).sort((a,b)=>b.score**6*Math.sqrt(b.s)-a.score**6*Math.sqrt(a.s)));
   worker.postMessage({pixels,size},[pixels.buffer])
  })
 }
 // Scale to a small grid, enhance local contrast, then quantize in a warm/cool palette.
 // The alpha mask follows hair, temples and chin, with a one-cell contour.
 // Fit two continuous boundaries to gradients near the expected hair and jaw.
 // A smoothness penalty keeps glasses, eyes and mouths inside the silhouette.
 function trim(cells,n){
  for(const dir of [-1,1]){
   const half=n/2,at=(r,j)=>cells[j*n+(dir===1?half+r:half-1-r)];
   const trace=[],dist=(a,b)=>Math.hypot(...a.c.map((v,k)=>v-b.c[k]));
   let prev=null;
   for(let j=0;j<n;j++){
    const v=(j+.5)/half-1;
    const width=v<-.32?.66:v<.2?.581:.56-.12*v;
    const target=width*Math.sqrt(Math.max(.015,1-Math.pow(Math.abs(v/.95),v<0?3.2:4)))*half;
    const line=[],steps=[];
    for(let r=0;r<half-1;r++){
     const inner=at(r,j),outer=at(r+1,j),diff=dist(inner,outer);
     const delta=(r+.55-target)/Math.max(1,n*.061);
     let score=delta*delta*1.55-Math.min(5,diff*.048);
     if(!inner.inside)score+=18;
     if(v>-.28&&inner.c[2]>inner.c[0]+9)score+=2.4;
     if(v<-.28&&inner.l>154&&outer.l>160)score+=1.5;
     if(prev){
      let best=Infinity;
      for(let b=Math.max(0,r-4);b<=Math.min(r+4,half-2);b++){
       const cost=prev[b]+(Math.abs(v)>.78?.32:.95)*Math.pow(Math.abs(r-b),1.6);
       if(cost<best){steps[r]=b;best=cost}
      }
      score+=best
     }
     line[r]=score
    }
    prev=line;trace.push(steps)
   }
   let edge=prev.indexOf(Math.min(...prev));
   for(let j=n-1;j>=0;j--){
    for(let r=edge+1;r<half;r++)at(r,j).inside=false;
    edge=trace[j][edge]
   }
  }
 }
 function pixel(img,frame,n=56,mask='face'){
  const area=make(n*4),g=area.getContext('2d',{willReadFrequently:true});
  const {x,y,s}=frame,r=area.width/s;
  g.imageSmoothingQuality='high';g.drawImage(img,(s/2-x)*r,(s/2-y)*r,img.naturalWidth*r,img.naturalHeight*r);
  const data=g.getImageData(0,0,n*4,n*4).data;
  const cells=[],shades=new Float32Array(n*n);
  let sum=0,total=0,sum2=0;
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){
   let c=[0,0,0],alpha=0;
   for(let a=0;a<4;a++)for(let b=0;b<4;b++){
    const p=((j*4+a)*n*4+i*4+b)*4;
    for(let k=0;k<3;k++)c[k]+=data[p+k]*data[p+3];
    alpha+=data[p+3]
   }
   if(alpha)c=c.map(v=>v/alpha);
   const l=c[0]*.299+c[1]*.587+c[2]*.114;
   const u=(i+.5)/n*2-1,v=(j+.5)/n*2-1;
   const width=mask==='dog'?.93:.729-.084*v;
   const edge=mask==='square'?Math.max(Math.abs(u),Math.abs(v)):Math.pow(Math.abs(u/width),mask==='dog'?2.35:2.65)+Math.pow(Math.abs(v/.945),2.36);
   const inside=alpha>1150&&edge<(mask==='square'?.97:1);
   cells.push({c,l,inside});shades[j*n+i]=l;
   if(inside){sum+=l;total++;sum2+=l*l}
  }
  if(mask==='face')trim(cells,n);
  const mean=sum/Math.max(1,total),gain=clamp(59/Math.sqrt(Math.max(1,sum2/Math.max(1,total)-mean*mean)),1,2.1);
  const out=make(n+4),ctx=out.getContext('2d'),inks=[];
  for(let i=0;i<cells.length;i++){
   const {l,c,inside}=cells[i];if(!inside)continue;
   const contrast=l-((shades[i-1]??l)+(shades[i+1]??l)+(shades[i-n]??l)+(shades[i+n]??l))*.25;
   const light=clamp((l-mean)*gain+mean*.57+60+contrast*1.22,9,249);
   const q=Math.round(light/18)*18;
   const channels=c.map((v,k)=>clamp(Math.round((q+(v-l)*1.19)/12)*12+[9,3,14][k]+(k===2?-light*.09:0),k===2?24:12,255));
   inks.push({x:2+i%n,y:2+Math.floor(i/n),col:'rgb('+channels.join(',')+')'})
  }
  for(const [d,fill] of [[2,'#fff1bb'],[1,'#302337'],[0,null]]){
   for(const p of inks){ctx.fillStyle=fill||p.col;ctx.fillRect(p.x-d,p.y-d,d*2+1,d*2+1)}
  }
  out.dataset.filled=inks.length;return out
 }
 async function get(id){
  await picturesReady;
  const custom=photos.get(key(id)),src=custom||photos.get(id);
  const hit=cache.get(id);if(hit?.src===src)return hit.promise;
  const promise=(async()=>{
   const img=await image(src);
   if(custom){const c=make(img.width);c.getContext('2d').drawImage(img,0,0);return c}
   const preset=src===gift.images[id];
   let frame=sourceFrame(img,preset?id:null);
   if(!preset)try{frame=(await detect(img))[0]||frame}catch{}
   return pixel(img,frame,56,id==='h13'?'dog':'face')
  })();
  cache.set(id,{src,promise});return promise
 }
 function edit(id,apply,openFile=false){
  const label=name(id);
  show('像素头像工坊',`<div class="headEditor">
    <div class="headInput">
     <div id="headDrop"><canvas width="360" height="360" aria-label="拖动照片调整位置"></canvas></div>
     <input id="headFile" hidden type="file" accept="image/png,image/jpeg,image/webp,image/bmp,image/avif">
     <div class="editLine">${button('importHead','选择照片','woodBtn green')}${button('alignHead','重新定位','woodBtn straw')}</div>
     <label>缩放<input id="headZoom" type="range" min="0" max="1000" value="300"></label>
    </div>
    <div class="headOutput">
     <b>${label} · 头部预览</b><div id="pixelPreview"></div>
     <div class="editLine">
      <label>像素格数 ${toggle('pixelSize',[[24,'24 × 24'],[32,'32 × 32'],[40,'40 × 40'],[56,'56 × 56'],[72,'72 × 72']],56)}</label>
      <label>轮廓 ${toggle('maskKind',[['face','人像'],['dog','宽脸 / 宠物'],['square','方形']],id==='h13'?'dog':'face')}</label>
     </div>
     <div id="people"></div>
     <p id="faceInfo" role="status">正在载入卡面…</p>
     <small>拖动图片、滚轮缩放。只在本机保存像素头像，原抽卡照片保持不变。</small>
    </div></div>`,
    button('clearHead','恢复卡面头像','muted')+button('downloadHead','导出 PNG','muted')+mainButton('applyHead','保存并换头'),'headDialog');
  const zone=$('#headDrop'),input=$('#headFile'),c=zone.querySelector('canvas'),g=c.getContext('2d'),info=$('#faceInfo'),zoom=$('#headZoom');
  const mode=$('#maskKind'),quality=$('#pixelSize'),people=$('#people'),view=$('#pixelPreview');
  let alive=true,img,frame,preferred,limits,art,drag,task,job=0,editing=0,busy=false;
  const applyButton=$('[data-op=applyHead]'),download=$('[data-op=downloadHead]');
  const paint=()=>{
   if(!img)return;
   const w=c.width,h=c.height,s=w/frame.s;
   frame.x=clamp(frame.x,0,img.width);frame.y=clamp(frame.y,0,img.height);
   g.fillStyle='#283c48';g.fillRect(0,0,w,h);g.imageSmoothingQuality='high';
   g.drawImage(img,w/2-frame.x*s,h/2-frame.y*s,img.width*s,img.height*s);
   g.save();g.beginPath();g.rect(0,0,w,h);
   if(mode.value==='square')g.rect(6,6,348,348);
   else {const rx=mode.value==='dog'?166:111;g.moveTo(180+rx,180);g.ellipse(180,180,rx,169,0,0,Math.PI*2)}
   g.fillStyle='#0b1d2c88';g.fill('evenodd');g.strokeStyle='#fff2b4';g.setLineDash([7,5]);g.lineWidth=2;g.stroke();g.restore();
   art=pixel(img,frame,+quality.value,mode.value);view.replaceChildren(art);
   applyButton.disabled=download.disabled=Number(art.dataset.filled)===0
  };
  function snap(f){
   frame={...f};frame.s=clamp(frame.s,limits.min,limits.max);
   zoom.value=Math.round(1000*Math.log(limits.max/frame.s)/Math.log(limits.max/limits.min));paint()
  }
  function choose(f){editing++;preferred=f;snap(f)}
  async function load(src,preset){
   const t=++job;drag=null;task?.abort();task=new AbortController();
   people.replaceChildren();info.textContent='正在本机识别人脸…';applyButton.disabled=download.disabled=true;
   try{
    const fresh=await image(src);if(!alive||t!==job)return;
    img=fresh;const side=Math.max(img.width,img.height);
    limits={min:Math.min(20,side/8),max:side*1.45};
    preferred=sourceFrame(img,preset?id:null);
    if(!preset)mode.value='face';
    snap(preferred);const stamp=editing;
    let list=[];try{list=await detect(img,task.signal)}catch{}
    if(!alive||t!==job)return;
    if(list.length&&!preset&&stamp===editing){preferred=list[0];snap(preferred)}
    info.textContent=list.length?'识别到 '+list.length+' 张人脸。'+(list.length>1?'点小图切换人物。':'可手动微调取景。'):'未识别到清晰人脸，可手动拖动取景。';
    if(preset)info.textContent='已使用这张卡的预设取景。'+(list.length>1?'也可点小图切换人物。':'');
    if(list.length>1)list.forEach((f,i)=>{
     const item=document.createElement('button');item.type='button';item.title='人物 '+(i+1);
     const mini=make(56);mini.getContext('2d').drawImage(img,f.x-f.s/2,f.y-f.s/2,f.s,f.s,0,0,56,56);
     item.append(mini);item.onclick=()=>choose(f);people.append(item)
    })
   }catch{if(alive&&t===job){info.textContent='无法解码照片，请换一张图片。';paint()}}
  }
  async function pick(file){
   if(!file||busy)return;
   if(file.size>40*1024*1024||!/^image\/(png|jpeg|webp|bmp|avif)$/i.test(file.type))return tip('请选取 40 MB 以内的 JPG、PNG 或 WebP 图片。');
   const url=URL.createObjectURL(file);try{await load(url,false)}finally{URL.revokeObjectURL(url)}
  }
  activePicCleanup=()=>{alive=false;task?.abort()};
  input.onchange=()=>{pick(input.files[0]);input.value=''};
  $('[data-op=importHead]').onclick=()=>input.click();
  $('[data-op=alignHead]').onclick=()=>{if(preferred)choose(preferred)};
  zone.ondragover=e=>e.preventDefault();zone.ondrop=e=>{e.preventDefault();pick(e.dataTransfer.files[0])};
  c.onpointerdown=e=>{if(!img)return;editing++;drag={x:e.clientX,y:e.clientY,f:{...frame}};c.setPointerCapture(e.pointerId)};
  c.onpointermove=e=>{if(!drag)return;const r=frame.s/c.clientWidth;frame.x=drag.f.x-(e.clientX-drag.x)*r;frame.y=drag.f.y-(e.clientY-drag.y)*r;paint()};
  c.onpointerup=c.onlostpointercapture=c.onpointercancel=()=>drag=null;
  zoom.oninput=()=>{if(!img)return;editing++;frame.s=limits.max*(limits.min/limits.max)**(+zoom.value/1000);paint()};
  c.onwheel=e=>{e.preventDefault();zoom.value=+zoom.value-18*Math.sign(e.deltaY);zoom.oninput()};
  quality.onchange=mode.onchange=paint;
  download.onclick=()=>{
   if(!art)return;
   const link=document.createElement('a');link.href=art.toDataURL();link.download=state.names[id]+'-像素头像.png';modal.append(link);link.click();link.remove()
  };
  async function commit(reset){
   if(busy||(!art&&!reset))return;busy=true;
   try{
    const blob=reset?null:await new Promise(ok=>art.toBlob(ok,'image/png'));
    if(!alive||!reset&&!blob)return;
    await persistPicture(key(id),blob);
    if(alive){closeModal();await apply(id);tip(reset?'已恢复默认头像':'已换上像素头像')}
   }catch{tip('保存失败，请检查本机存储空间。')}finally{busy=false}
  }
  $('[data-op=clearHead]').onclick=()=>commit(true);applyButton.onclick=()=>commit(false);
  applyButton.disabled=download.disabled=true;
  load(photos.get(id),photos.get(id)===gift.images[id]);
  if(openFile)input.click()
 }
 return {get,edit}
})();
