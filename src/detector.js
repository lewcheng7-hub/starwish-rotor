// Dedicated worker for the embedded YuNet 2023mar weights. BGR input, NCHW.
const graph=@@YUNET@@;
for(const op of graph)if(op[0]==='Conv'){
 const bytes=Uint8Array.from(atob(op[5]),c=>c.charCodeAt(0));
 op[5]=new Float32Array(bytes.buffer)
}
function conv(a,w,m,k,t,first){
 const n=w*w,channels=a.length/n;
 const d=first?w/2:w,L=d*d,b=new Float32Array(m*L);
 for(let f=0;f<m;f++){
  const start=f*L;b.fill(t[t.length-m+f],start,start+L);
  if(k===1){
   for(let c=0;c<channels;c++){
    const v=t[f*channels+c],s=c*n;
    for(let j=0;j<n;j++)b[start+j]+=v*a[s+j]
   }
  }else if(first){
   for(let c=0;c<3;c++)for(let y=0;y<d;y++)for(let x=0;x<d;x++){
    let sum=0;
    for(let v=y?0:1;v<3;v++)for(let u=x?0:1;u<3;u++)
     sum+=t[27*f+9*c+v*3+u]*a[c*n+(2*y+v-1)*w+2*x+u-1];
    b[start+y*d+x]+=sum
   }
  }else{
   // Depthwise 3x3 with one pixel of implicit zero padding.
   for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){
    const v=t[f*9+(dy+1)*3+dx+1],r=dy*w+dx;
    for(let y=Math.max(0,-dy);y<Math.min(w,w-dy);y++){
     const stop=start+y*w+Math.min(w,w-dx);
     for(let j=start+y*w+Math.max(0,-dx);j<stop;j++)b[j]+=a[j+r]*v
    }
   }
  }
 }
 return [b,d]
}
function infer(pixels,size){
 const n=size*size,input=new Float32Array(3*n);
 for(let j=0;j<n;j++)for(let c=0;c<3;c++)input[c*n+j]=pixels[j*4+2-c];
 const maps={input:[input,size]};
 for(const [type,src,id,m,k,t] of graph){
  const [a,w]=maps[src];
  if(type==='Conv'){maps[id]=conv(a,w,m,k,t,src==='input');continue}
  if(type==='Relu'){
   for(let i=0;i<a.length;i++)if(a[i]<0)a[i]=0;
   maps[id]=[a,w]
  }else if(type==='MaxPool'){
   const b=new Float32Array(a.length/4);
   for(let i=0;i<b.length;i++){
    let j=Math.floor(i/(w/2))*2*w+(i%(w/2))*2;
    b[i]=Math.max(a[j],a[j+1],a[j+w],a[j+w+1])
   }
   maps[id]=[b,w/2]
  }else if(type==='Resize'){
   const b=new Float32Array(a.length*4);
   for(let i=0;i<b.length;i++)b[i]=a[Math.floor(i/(4*w))*w+((i%(2*w))>>1)];
   maps[id]=[b,2*w]
  }else if(type==='Add'){
   const b=maps[m][0];
   for(let i=0;i<b.length;i++)b[i]+=a[i];
   maps[id]=[b,w]
  }
 }
 return maps
}
function detect(pixels,size){
 const maps=infer(pixels,size),all=[];
 const sigmoid=x=>1/(1+Math.exp(-x));
 for(let r=0;r<3;r++){
  const [cls,d]=maps[258+2*r],obj=maps[270+2*r][0],box=maps[264+2*r][0],kp=maps[276+2*r][0];
  const stride=size/d,N=d*d;
  for(let j=0;j<N;j++){
   const score=Math.sqrt(sigmoid(cls[j])*sigmoid(obj[j]));
   if(score<.61)continue;
   const u=j%d,v=Math.floor(j/d),x=(u+box[j])*stride,y=(v+box[N+j])*stride;
   const w=Math.exp(box[2*N+j])*stride,h=Math.exp(box[3*N+j])*stride;
   const points=Array.from({length:10},(_,i)=>((i%2?v:u)+kp[i*N+j])*stride);
   if(x>=0&&y>=0&&x<size&&y<size&&h>9)all.push({x,y,w,h,points,score})
  }
 }
 const faces=[];
 for(let a of all.sort((a,b)=>b.score-a.score)){
  const overlap=faces.some(b=>{
   const w=Math.min(a.w,b.w,(a.w+b.w)/2-Math.abs(a.x-b.x)),h=Math.min(a.h,b.h,(a.h+b.h)/2-Math.abs(a.y-b.y));
   return w>0&&h>0&&w*h>.32*Math.min(a.w*a.h,b.w*b.h)
  });
  if(!overlap)faces.push(a);
  if(faces.length===12)break
 }
 return faces.sort((a,b)=>b.score*b.h-a.score*a.h)
}
onmessage=({data})=>postMessage(detect(data.pixels,data.size));
