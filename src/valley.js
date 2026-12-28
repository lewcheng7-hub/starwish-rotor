// The landscape, little shops and characters share a 1-pixel drawing grid.
// Bake terrain once per layout. Only redraw the moving layer during production.
const Valley=(()=>{
 const width=400, height=280, stride=54;
 const well={x:width/2,y:height/2};
 const plot=i=>[151+i%3*60,i<3?102:184+(Math.floor(i/3)-1)*stride];
 const depth=n=>height+Math.max(0,Math.ceil(n/3)-3)*stride;
 const board=(w,h)=>Object.assign(document.createElement('canvas'),{width:w,height:h});
 let g,seed=17;
 const rnd=n=>Math.floor(n*((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296));
 const box=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(Math.round(x),Math.round(y),w,h)};
 const dot=(x,y,c)=>box(x,y,1,1,c);
 function oval(x,y,w,h,c){
  for(let i=-h;i<=h;i++){
   let d=Math.round(w*Math.sqrt(1-i*i/((h+.25)**2)));
   box(x-d,y+i,d*2+1,1,c)
  }
 }
 function line(x,y,X,Y,c,t=1){
  let n=Math.max(1,Math.abs(X-x),Math.abs(Y-y));
  for(let i=0;i<=n;i++)box(x+(X-x)*i/n,y+(Y-y)*i/n,t,t,c)
 }
 const ink='#493442',wood='#824833',cedar='#b76539',pine='#25614d',sun='#ffdb80',white='#fff4ca',gold='#f6ab34';
 function panel(x,y,w,h,c,edge=ink){
  box(x,y,w,h,edge);box(x+1,y+1,w-2,h-2,c)
 }
 function post(x,y,h=10){
  panel(x-2,y-h,5,h,wood);box(x-1,y-h+1,2,h-3,'#db8a4a');box(x-1,y-h+1,3,2,sun);dot(x,y-h+4,ink)
 }
 function fence(x,y,n){
  for(let k of [4,8]){box(x,y-k,n*11,3,wood);box(x,y-k,n*11,1,'#f1b661')}
  for(let j=0;j<=n;j++)post(x+j*11,y,11)
 }
 function rock(x,y,s=4){
  oval(x,y,s+1,2,'#608747');oval(x,y-2,s,Math.ceil(s*.7),'#485369');
  oval(x-1,y-3,s-1,Math.ceil(s*.52),'#88899a');box(x-s+2,y-3-Math.floor(s*.43),s,2,'#daced0')
 }
 function flower(x,y,c){
  box(x,y,1,3,'#408047');dot(x-1,y+1,'#59903a');box(x-1,y-1,3,1,c);box(x,y-2,1,3,c);dot(x,y-1,'#ffaf35')
 }
 const leaves=[
  ['#255744','#34824d','#64a73b','#9acf42','#d9eb65'],
  ['#225451','#277358','#389953','#70bd44','#b4de56'],
  ['#235449','#467e41','#91ac35','#cec33b','#ffdf65'],
  ['#753e40','#ad5634','#db7936','#ffa646','#ffda67']
 ];
 function bunch(x,y,s,p){
  oval(x,y,s,s-1,p[0]);oval(x,y-1,s-1,s-2,p[1]);oval(x-1,y-3,s-2,s-3,p[2]);
  for(let i=0;i<s*2;i++){
   let u=rnd((s-2)*2)-s+2,v=rnd(s-2)-s+1;
   if(u*u+v*v>s*s-2)continue;
   box(x+u,y+v,rnd(3)+1,2,p[v<-s*.6?3:2]);if(rnd(3)===0)box(x+u,y+v,2,1,p[4])
  }
 }
 function tree(x,y,v=0,s=1){
  let p=leaves[v],h=s?23:15;
  oval(x,y,13,3,'#548837');oval(x,y-1,8,2,'#38663b');
  box(x-3,y-h,7,h+1,ink);box(x-2,y-h,5,h,wood);box(x-2,y-11,2,8,'#b3753b');
  line(x-1,y-6,x-6,y-1,wood,2);line(x+1,y-5,x+5,y-1,ink,2);
  bunch(x-5,y-h+4,7+s*2,p);bunch(x+6,y-h+4,7+s*2,p);bunch(x,y-h+3,7+s*2,p);
  bunch(x-1,y-h-5,8+s*2,p);
  if(!rnd(4))for(let i=0;i<5;i++){let a=x-8+rnd(16),b=y-h-4+rnd(13);box(a,b,3,3,'#a13b35');box(a,b,2,2,'#ff6746');dot(a,b,white)}
 }
 function fir(x,y,h=36){
  oval(x,y,10,3,'#4d813d');panel(x-2,y-15,5,15,wood);
  for(let j=2;j>=0;j--){
   const top=y-h+j*7;
   for(let i=0;i<=12+j*2;i++){
    const a=Math.floor(i*.64);
    box(x-a,top+i,2*a+1,2,'#204e48');if(i>1)box(x-a,top+i,a+1,1,i%4?'#3b9056':'#68b459');
    if(i>4)box(x+1,top+i,a-1,1,'#26755b')
   }
  }
 }
 function cloud(x,y){
  for(let [a,b,r] of [[-21,0,6],[-11,-3,9],[0,-7,12],[13,-3,8],[22,0,5]]){
   oval(x+a,y+b,r,Math.floor(r*.69),'#c3eeef');oval(x+a-1,y+b-2,r-1,Math.floor(r*.56),'#fffbe0')
  }box(x-31,y+2,64,2,'#fffbe0')
 }
 function hills(){
  for(let y=0;y<67;y++)box(0,y,width,1,['#69c9ec','#83d9f3','#a9e7f5','#c4f2ef','#fcf4c8'][Math.min(4,y>>3)]);
  oval(247,19,14,14,'#fff6bc');oval(247,19,11,11,'#fffde4');
  cloud(30,20);cloud(181,27);cloud(347,16);box(227,19,16,1,white);
  for(let [x,y,w] of [[-8,12,88],[81,9,77],[118,22,65],[161,15,74],[293,12,88],[386,8,99]]){
   for(let i=0;i<w;i++){
    let a=Math.round(i*.71),k=i<12?'#f2f7dd':'#83c6cb';
    box(x-i,y+a,1,Math.max(0,66-y-a),k);box(x+i,y+a,1,Math.max(0,66-y-a),i<12?'#b9e1ea':'#66a7bc')
   }
   for(let i=0;i<7;i++){let u=rnd(25)-12;line(x+u,y+Math.abs(u)*.72+2,x+u*1.8,y+14+rnd(5),u>0?'#b9e1ea':'#f2f7dd',2)}
  }
  for(let i=0;i<3;i++)for(let x=-10;x<420;x+=3){
   let y=Math.round(40+i*10+Math.sin(x*.044+i)*5+Math.sin(x*.077)*3)+rnd(4);
   let p=['#529aa1','#358a78','#23765d'][i];
   box(x,y,4,68-y,p);line(x,y+2,x+1,y-rnd(8),p,2)
  }
  for(let i=0;i<3;i++){let x=205+i*9,y=12+(i%2)*4;line(x-3,y-1,x,y+1,'#427891');line(x,y+1,x+3,y-1,'#427891')}
 }
 // Water flows down from the cliff, bends under the bridge, and widens by the dock.
 function stream(y){
  let x=30+Math.max(0,Math.min(1,(y-127)/86))*39+Math.sin(y/17)*6;
  let a=15+Math.max(0,Math.min(12,(y-161)*.23))+Math.sin(y*.16)*1.6;
  return [Math.round(x-a),Math.round(x+a)]
 }
 function ground(H){
  box(0,65,width,H,'#97ce4c');
  for(let i=0;i<H;i++)oval(rnd(400),65+rnd(H),6+rnd(17),2+rnd(7),['#a7d852','#8cc64d','#b1db55'][rnd(3)]);
  for(let i=0;i<H*11;i++){
   let x=rnd(400),y=66+rnd(H-66);
   box(x,y,1+rnd(3),1,['#75b342','#c9e960','#85bc40'][rnd(3)]);
   if(!rnd(5)){box(x+1,y-1,1,2,'#69ab44');dot(x+2,y-2,'#78bc47');dot(x-1,y-1,'#e3f279')}
  }
  for(let y=70;y<H;y++){
   const [a,b]=stream(y);
   for(let [off,c] of [[-4,'#78af42'],[-2,'#5c8c40'],[0,'#91583e'],[1,'#d58d4b'],[3,'#f7ca6f'],[4,'#e2fad0'],[5,'#55ddd1'],[7,'#28bec8'],[10,'#29acd1']])box(a+off,y,b-a-2*off,1,c);
   if(!rnd(2))box(a+6+rnd(b-a-15),y,rnd(5)+1,1,'#63e6e2');
   if(y>90&&!rnd(5)){let x=(rnd(2)?a-2:b+1);box(x,y,2,3,pine);box(x-2,y+1,1,2,'#4b9b39')}
  }
  for(let j=0;j<15;j++){
   let y=187+rnd(H-187),[a,b]=stream(y),x=a+8+rnd(b-a-18);
   oval(x,y,3,1,'#157d88');oval(x,y-1,3,1,'#94d649');dot(x+2,y-1,'#29adc8');if(!rnd(3))flower(x,y-3,'#ff99a7')
  }
 }
 function cliff(x,y,w,h){
  for(let i=0;i<w;){
   let a=6+rnd(10),d=Math.round(Math.sin((x+i)/6)*2);
   box(x+i,y+d,a,h+2,'#65404a');box(x+i,y+d,a-1,h,'#995349');box(x+i,y+d,a-3,h-3,'#c57950');
   box(x+i+1,y+d,2,h-6,'#e39b5b');
   for(let j=0;j<3;j++)box(x+i+rnd(a-3),y+4+rnd(h-6),3,2,'#9f5c43');
   i+=a
  }
  for(let i=0;i<w;i+=4){
   let yy=y+rnd(4);
   oval(x+i,yy,5,4,'#416542');oval(x+i,yy-2,5,4,'#75b23a');oval(x+i,yy-4,5,3,'#b2d94b');
   if(!rnd(3))box(x+i,yy,2,rnd(7)+3,'#59873b')
  }
 }
 function lane(x,y,w,h){
  for(let i=0;i<h;i++){
   let a=rnd(3),b=rnd(3);
   box(x+a,y+i,w-a-b,1,'#dfaa56');box(x+a+1,y+i,w-a-b-2,1,'#f6cc7a')
  }
  for(let k=0;k<w*h/21;k++)box(x+rnd(w-3),y+rnd(h),1+rnd(3),1,rnd(2)?'#e8ae5b':'#ffe495')
 }
 function bridge(){
  for(let i=0;i<16;i++){let x=20+i*5,y=160-Math.round(Math.sin(i*.21)*4);
   panel(x,y,6,20,cedar);box(x+1,y+1,4,15,'#e5954b');box(x+1,y+1,1,14,'#ffca69');dot(x+3,y+2,wood);dot(x+3,y+14,wood)
  }
  for(let y of [161,179]){for(let i=0;i<=5;i++){let a=y-Math.round(Math.sin(i*.63)*4);if(i<5){line(20+16*i,a-6,36+16*i,y-6-Math.sin((i+1)*.63)*4,wood,3);line(20+16*i,a-6,36+16*i,y-6-Math.sin((i+1)*.63)*4,sun)}post(20+16*i,a,10)}}
  for(let j=0;j<6;j++)panel(78,202+j*4,33,5,j%2?'#cd7d40':'#e4944a');
  for(let x of [79,105])for(let y of [206,228])post(x,y,7)
 }
 function cave(){
  cliff(308,54,94,39);
  for(let i=0;i<3;i++){
   oval(352,84,24-i*3,23-i*3,['#6b4145','#a36350','#3c3041'][i])
  }
  box(334,80,37,16,'#352b38');box(339,82,26,13,'#201f32');
  for(let x of [331,368]){panel(x,69,6,28,cedar);box(x+1,70,2,25,'#e79b4d');for(let y of [76,89])panel(x-1,y,8,4,'#687585')}
  panel(328,66,49,7,wood);box(329,67,47,2,'#fbac55');box(329,69,46,1,'#cc7335');
  line(346,61,358,71,sun,2);line(358,61,346,71,sun,2);
  for(let i=0;i<6;i++)box(345-i,92+i*4,15+i*2,2,wood);
  for(let k of [-1,1]){line(352+4*k,91,352+12*k,115,'#554558',3);line(352+4*k,91,352+12*k,115,'#c4b6a6')}
  for(let x of [331,370]){panel(x,78,5,8,ink);box(x+1,80,3,4,gold);box(x+2,81,1,2,white)}
  for(let i=0;i<8;i++)rock(309+rnd(18),90+rnd(11),3+rnd(5));
  for(let i=0;i<5;i++){let x=367+rnd(15),y=107+rnd(5);rock(x,y,5);line(x,y-3,x+rnd(5)-2,y-8-rnd(4),'#245680',4);box(x+1,y-9,2,6,'#48def7');dot(x+1,y-9,white)}
 }
 function farm(){
  fence(50,100,6);
  for(let j=0;j<4;j++){
   let y=109+j*11;
   panel(48,y-6,65,11,'#ad6338','#874731');box(49,y-5,63,2,'#e5944b');
   for(let i=0;i<7;i++){
    let x=54+i*9;
    oval(x,y+1,4,1,wood);
    if(j<2){
     for(let k=-1;k<=1;k++){let b=y-6-rnd(4);line(x,y,x+k*3,b,'#b27a23');box(x+k*3,b,2,5,gold);box(x+k*3,b,1,3,'#fff599')}
    }else{
     line(x-3,y-4,x,y,pine,2);line(x+3,y-4,x,y,pine,2);box(x-1,y-6,3,5,'#80c940');box(x-2,y-3,5,4,j===2?'#cf4032':'#ff8134');box(x-1,y-3,2,2,sun)
    }
   }
  }
  fence(48,149,2);fence(92,149,2);
  // Round plaster windmill.
  oval(90,87,24,5,'#72903e');
  for(let i=0;i<35;i++){let w=10+Math.floor(i/7);box(90-w,54+i,w*2,1,ink);box(91-w,54+i,w*2-2,1,'#de985c');box(92-w,54+i,w+3,1,'#ffe9ae')}
  panel(84,74,11,15,wood);box(86,75,3,13,cedar);dot(92,82,sun);
  for(let j=0;j<17;j++){let w=j+1;box(90-w,39+j,w*2,3,ink);box(91-w,39+j,w*2-2,1,j%5?'#ce4930':'#913737');box(91-w,39+j,w,1,'#f77637')}
  box(89,34,2,8,wood);box(91,34,7,4,'#f95834')
 }
 function blades(t){
  for(let i=0;i<4;i++){
   let a=t*.55+.45+Math.PI*i/2,dx=Math.cos(a),dy=Math.sin(a);
   for(let j=0;j<6;j++)line(90+dx*7-dy*j,59+dy*7+dx*j,90+dx*26-dy*j,59+dy*26+dx*j,j===0||j===5?wood:'#fff3bf',2);
   line(90,59,90+dx*27,59+dy*27,wood,2);
   for(let k=9;k<27;k+=6)line(90+dx*k,59+dy*k,90+dx*k-dy*5,59+dy*k+dx*5,'#db8f48')
  }
  oval(90,59,4,4,ink);oval(90,59,3,3,cedar);box(89,57,2,2,sun)
 }
 function plotBase(x,y,filled){
  oval(x,y+13,24,6,'#85ab3f');
  if(filled){lane(x-24,y-8,48,26);lane(x-5,y+15,11,11);return}
  for(let i=0;i<31;i++){
   let a=i<3?3-i:i>27?i-27:0;
   box(x-22+a,y-14+i,45-a*2,1,i>28?'#897441':i===0?'#d9db69':'#b5cd52')
  }
  for(let i=0;i<19;i++)box(x+rnd(39)-20,y-12+rnd(26),2,1,i%2?'#dbe468':'#97b342');
  for(let d of [-1,1])for(let j of [-1,1]){
   let X=x+22*d,Y=y+14*j;
   box(X-(d===1?6:0),Y-2,7,3,wood);box(X-(d===1?6:0),Y-2,7,1,sun);post(X,Y+2,7)
  }
 }
 // A public square occupies the path between rows, outside the building inventory.
 function square(){
  lane(119,136,184,15);
  for(let [r,h,c] of [[37,14,'#c48a51'],[35,13,'#ffdfa1'],[32,11,'#e6ac6f'],[30,10,'#f7c986']])oval(well.x,well.y+7,r,h,c);
  for(let i=0;i<16;i++){
   const a=Math.PI*i/8;
   box(well.x+Math.cos(a)*33-1,well.y+6+Math.sin(a)*12,3,2,'#bb8058')
  }
  for(let [x,y] of [[133,132],[159,156],[284,132],[281,157]]){
   bunch(x,y-3,6,leaves[0]);bunch(x+7,y-1,5,leaves[1]);
   for(let k=0;k<5;k++)flower(x-4+k*3,y-1-k%2*3,[white,'#ff6e65',sun][k%3])
  }
  for(let x of [167,233]){
   post(x,151,16);panel(x-3,131,7,9,'#ce6738');box(x-2,132,5,6,sun);
   box(x-1,133,3,4,white);panel(x-4,129,9,3,wood);box(x-1,127,3,2,ink);
   box(x-3,147,7,3,wood)
  }
 }
 function wishingWell(t){
  const {x,y}=well;
  oval(x,y+16,22,4,'#a16b48');oval(x,y+14,19,4,'#76514a');
  // Stone drum with offset courses and a luminous pool.
  oval(x,y+12,15,5,ink);box(x-15,y+6,31,7,ink);
  for(let j=0;j<2;j++)for(let i=-2;i<=2;i++){
   let a=x+i*6-3,b=y+11-j*4-Math.abs(i);
   box(a+1,b,5,4,i>0?'#837796':'#aea0ad');box(a+1,b,5,1,'#f6d6bc')
  }
  for(let [offset,w,h,c] of [[7,17,5,ink],[6,16,5,'#a98988'],[5,16,5,'#ffe2aa'],[5,13,4,'#4d436c'],[6,12,3,'#277ac0'],[6,10,2,'#35deeb']])oval(x,y+offset,w,h,c);
  box(x-6+Math.sin(4*t)*3,y+6,7,1,'#f1ffff');box(x+3+Math.cos(3*t)*3,y+7,4,1,'#acffff');
  for(let d of [-1,1]){
   let a=x+14*d;
   panel(a-2,y-8,5,17,cedar);box(a-1,y-7,2,14,sun);
   for(let j of [-4,5])panel(a-3,y+j,7,3,gold);
   line(a,y-1,a-d*6,y-7,wood,2)
  }
  panel(x-18,y-5,37,3,wood);box(x-5,y-5,11,2,'#c88440');
  for(let a=0;a<4;a++)box(x-4+2*a,y-5,1,3,sun);
  box(x+8,y-3,1,7,wood);panel(x+5,y+1,7,5,'#c57239');box(x+6,y+2,5,1,sun);
  // Jewel-toned tiled canopy and curled golden eaves.
  for(let j=0;j<11;j++){
   const w=3+Math.floor(j*1.58),h=y-17+j;
   box(x-w,h,2*w+1,2,'#352948');
   for(let k=-w+2;k<w-1;k++)dot(x+k,h,['#5544a1','#7962d0','#a396fb','#6154bc'][(Math.floor((k+30)/4)+j)%4]);
   box(x-w+1,h,2,1,sun);box(x+w-2,h,2,1,gold)
  }
  panel(x-20,y-8,41,4,'#df7936');box(x-19,y-7,39,1,sun);
  for(let d of [-1,1]){
   box(x+d*19-1,y-10,3,4,ink);box(x+d*19,y-10,1,3,sun);
   line(x,y-17,x+9*d,y-8,'#fff0a9');
   panel(x+18*d-1,y-4,3,6,gold);dot(x+18*d,y+2,ink)
  }
  for(let i=-5;i<=5;i++){
   const r=5-Math.abs(i);
   box(x-r,y-10+i,2*r+1,1,'#633969');
   if(r)box(x-r+1,y-10+i,2*r-1,1,r===1?white:gold);
   if(r>2)box(x-r+2,y-10+i,2*r-3,1,i<0?'#d9ffff':'#51ecee')
  }
  const a=y+1+Math.round(Math.sin(t*3));
  oval(x,a,4,4,'#45ecff77');box(x-3,a,7,1,white);box(x,a-4,1,9,white);box(x-1,a-1,3,3,'#ffffdf');
  for(let i=0;i<6;i++){
   const u=x+(i%2?1:-1)*(22+(i%3)*3),v=y-14+((i*9+Math.floor(t*5))%27);
   box(u-1,v,3,1,sun);box(u,v-1,1,3,white);dot(u,v,'#fff')
  }
 }
 function landscape(n){
  seed=58;
  const H=depth(n),bg=board(width,H);g=bg.getContext('2d');
  hills();ground(H);cliff(0,54,308,19);
  for(let x=-8;x<424;x+=11+rnd(9)){
   let y=68+rnd(9);
   if(x<11||x>44){if(rnd(2))fir(x,y,22+rnd(13));else tree(x,y,rnd(3),0)}
  }
  for(let i=0;i<74;i++){
   let x=112+rnd(209),y=71+rnd(15);if(i<42)bunch(x,y,5+rnd(4),leaves[rnd(2)]);else flower(x,y+1,rnd(2)?white:'#ff7755')
  }
  for(let i=0;i<5;i++)tree(161+25*i,78+(i%2)*5,i%3);
  lane(0,161,125,13);lane(115,81,13,H-92);lane(295,84,14,H-98);
  lane(302,133,104,11);lane(299,213,101,11);lane(344,80,17,60);
  for(let i=1;i<Math.ceil(n/3);i++)lane(119,plot(i*3)[1]+22,184,10);
  square();
  for(let i=0;i<Math.ceil(n/3)*3;i++){
   const [x,y]=plot(i);
   if(i>=n){bunch(x-5,y+7,9,leaves[0]);bunch(x+9,y+6,7,leaves[1]);rock(x,y+12,5)}
  }
  for(let j=0;j<3;j++){fence(133+60*j,81,3);fence(136+60*j,H-7,3)}
  cave();farm();bridge();
  for(let i=0;i<100;i++){
   let y=90+rnd(H-90),x=rnd(2)?308+rnd(88):rnd(118);
   let [a,b]=stream(y);if((x<a||x>b)&&!(x>=46&&x<=116&&y<152))flower(x,y,[white,'#ffa035','#ff6476'][rnd(3)])
  }
  for(let i=0;i<50;i++){
   let x=126+rnd(170),y=rnd(2)?H-13+rnd(12):76+rnd(5);flower(x,y,[white,'#ff8443','#f56371'][rnd(3)])
  }
  for(let x of [2,397]){
   for(let y=90;y<H+16;y+=18){
    if(y>145&&y<201)continue;
    if(rnd(2))fir(x+rnd(8)-4,y,36+rnd(17));else tree(x,y,rnd(3))
   }
  }
  for(let y=171;y<H+15;y+=19)for(let x=321;x<395;x+=16+rnd(7)){
   if(y<213&&x<359||y>=213&&y<240&&x<367)continue;
   if(rnd(3))fir(x,y,32+rnd(19));else tree(x,y,rnd(3))
  }
  tree(364,187,0);tree(383,200,1);tree(314,162,1,0);
  for(let j=0;j<3;j++){
   let x=319+j*7;
   line(x,189,x+10,186,ink,6);line(x,190,x+10,187,wood,4);oval(x+2,191,3,3,ink);oval(x+2,191,2,2,'#f7ba71');dot(x+2,191,wood)
  }
  fence(313,205,3);
  for(let y=215;y<H+15;y+=19)tree(14+rnd(16),y,rnd(3));
  tree(108,266,0,0);tree(122,H+11,1);tree(303,H+9,0);tree(55,H+16,1);
  for(let x=0;x<410;x+=9)if((x<42||x>95)&&rnd(3))bunch(x,H+3,6+rnd(6),leaves[rnd(2)]);
  return bg
 }
 // Shop sprites. Index families are stable across the older save format.
 const sprites=[];
 function sprite(c){
  if(sprites[c])return sprites[c];
  const tile=board(54,48);g=tile.getContext('2d');
  let k=Math.floor(c/3),r=c%3;
  let trim=['#ed9756','#dbeafa','#ffdb41'][r];
  if(k===3){
   // Rolled deed with a ribbon and wax seal.
   panel(12,9,29,31,'#ffd47d');box(15,10,24,27,'#ffefb5');
   for(let y of [6,35]){panel(9,y,36,7,trim);box(11,y+1,32,2,white);panel(10,y,6,7,wood)}
   line(18,25,24,18,pine,2);line(24,18,29,24,pine,2);line(28,23,32,19,'#73ae47',2);line(32,19,36,24,'#73ae47',2);
   box(18,28,17,1,cedar);box(18,30,9,1,cedar);
   line(37,34,33,44,'#b23738',4);line(38,34,42,43,'#d44a36',4);oval(38,33,7,7,wood);oval(38,33,6,6,trim);oval(38,33,4,4,'#bc3b35');box(36,32,4,2,white);
   return sprites[c]=tile
  }
  const dark=['#1c5270','#953743','#393554'][k],mid=['#268abb','#e65539','#565582'][k],light=['#55e1eb','#ff9161','#908ab5'][k];
  const w=17+r*2,top=12-3*r;
  oval(27,42,w+4,4,'#39251d55');
  panel(27-w,22,w*2+1,21,wood);box(29-w,26,w*2-3,13,'#51323a');
  for(let x of [28-w,24+w]){panel(x,21,4,20,cedar);box(x+1,24,1,16,sun)}
  panel(26-w,39,w*2+3,5,cedar);box(28-w,40,w*2,1,sun);
  if(k===2){
   panel(34,top-4,8,21,'#a04f41');panel(33,top-5,10,4,'#de8652');
   for(let y=top;y<20;y+=4)box(35,y,4,1,'#eda36a')
  }
  for(let y=top;y<=23;y++){
   let a=w-5+Math.floor(8*(y-top)/(23-top));box(27-a,y,2*a+1,2,ink);
   for(let x=1;x<2*a;x++){
    let b=Math.floor((x-1)*7/(2*a-1));
    let col=k===1&&b%2?['#eb9c64','#ffdb9c',white]:[dark,mid,light];
    dot(27-a+x,y,col[(y-top)%5===0?0:(y-top)%5===1||x%9===0?2:1])
   }
  }
  panel(31-w,top-2,2*w-7,4,trim);box(33-w,top-1,2*w-11,1,white);
  for(let j=0;j<7;j++){
   let a=Math.round(24+(j-3)*(w+3)/3.5);
   panel(a,23,7,5,k===1&&j%2?white:mid);box(a+1,24,5,1,k===1&&j%2?'#ffda7c':light)
  }
  if(k===2){
   panel(28,27,13,14,'#a45e51');panel(30,29,9,10,'#672938');oval(34,35,3,3,'#ff612b');box(33,31,2,6,gold);box(34,34,2,3,white);
   box(13,37,12,4,'#acadb9');box(16,34,6,4,'#7881a1');line(12,31,17,35,'#9799b2',2);panel(13,30,13,4,'#c9cddb')
  }else{
   panel(10,34,35,7,cedar);box(11,35,33,1,sun);
   for(let i=0;i<5;i++)box(14+6*i,37,1,3,wood);
   if(k===0){
    for(let j=0;j<3;j++){let x=16+j*9;oval(x,32,4,2,'#86e4ef');box(x-4,30,2,5,'#44abc9');box(x-1,33,4,1,white);dot(x+2,31,ink)}
   }else for(let j=0;j<3;j++)for(let i=0;i<3;i++){
    let x=15+j*9+i*3,y=i===1?30:33;oval(x,y,2,2,['#ff5138','#9fdb32','#ffbd22'][j]);dot(x-1,y-1,white)
   }
  }
  // Small rooftop trade signs and extra goods distinguish the tiers.
  const y=top+5;
  panel(19,y-4,17,10,wood);box(20,y-3,15,1,trim);
  if(k===0){oval(28,y+1,4,2,'#81e3ff');line(23,y+1,21,y-1,white,2);box(21,y+1,2,2,white);dot(30,y,ink)}
  if(k===1){box(24,y-1,7,5,gold);box(23,y-1,9,1,sun);box(26,y-3,3,2,'#98df53')}
  if(k===2){line(24,y+3,29,y-2,sun,2);line(27,y-2,31,y+1,'#dfeafa',3)}
  if(r){panel(3,33,8,10,cedar);box(4,35,6,1,trim);box(4,40,6,1,trim);panel(43,30,6,9,trim);box(45,32,2,4,white)}
  if(r===2){for(let x of [6,46]){box(x,6,1,13,wood);box(x-2,6,6,4,gold);box(x-1,6,2,2,white)}}
  return sprites[c]=tile
 }
 function icon(c){
  return '<img class="shopIcon" alt="" draggable="false" src="'+sprite(c).toDataURL()+'">'
 }
 // Head, body and hands move independently. Each worker has its own action cycle.
 function person(x,y,job,bend,step){
  let coat=['#358ad2','#eb8339','#bd403a','#2b9d81'][job],hat=['#f0ad34','#ef9443','#cc4536','#499aac'][job];
  let a=x+bend,b=y-11+bend;
  oval(x,y,7,2,'#34322f65');
  for(let i of [-1,1]){panel(x+i*3-2,y-5,5,6-(step===i?2:0),'#494576');box(x+i*3-1,y-1-(step===i?2:0),4,2,ink)}
  panel(x-5,b-1,11,y-b-2,coat);box(x-2,b+1,3,4,'#fff0b6');
  panel(a-6,b-10,13,11,wood);box(a-3,b-8,9,8,'#ffbd80');box(a-2,b-6,8,4,'#ffda97');
  box(a-4,b-10,10,2,ink);box(a-6,b-6,3,3,'#f39166');box(a-4,b-8,2,4,wood);
  box(a,b-6,1,3,ink);box(a+4,b-6,1,3,ink);box(a-2,b-3,2,1,'#fd8160');
  panel(a-5,b-15,11,7,hat);box(a-3,b-15,6,2,hat);box(a-4,b-13,4,2,sun);
  box(a-6,b-10,13,2,ink);box(a-5,b-10,11,1,job===2?'#ff9866':'#974131');
  if(job===1){panel(a+1,b-13,5,5,white);dot(a+3,b-11,gold)}
  else{let w=job===0?9:7;box(a-w,b-9,2*w+2,2,ink);box(a-w+1,b-10,2*w,2,hat);box(a-w+2,b-10,w,1,sun)}
  box(x-5,b,4,3,coat);box(x-5,b+3,3,3,'#ffba76')
 }
 function worker(x,y,job,t){
  let p=t%1, swing=p<.46?p/.46:p<.64?1-(p-.46)/.18:0;
  let a=-.15-swing*1.87,bend=p>.55&&p<.82?2:0;
  person(x,y,job,bend,p<.25?-1:0);
  let u=x+6+bend,v=y-8+bend;
  line(x+2,y-10+bend,u,v,ink,4);line(x+2,y-10+bend,u,v,'#fcb177',3);
  let X=u+Math.cos(a)*11,Y=v+Math.sin(a)*11;
  line(u,v,X,Y,ink,3);line(u,v,X,Y,'#f1aa58',2);
  for(let i=-5;i<=5;i++){
   let d=job===1?-i*i/10:0;
   box(X-Math.sin(a)*i+Math.cos(a)*d,Y+Math.cos(a)*i+Math.sin(a)*d,job===1?2:4,2,ink);
   box(X-Math.sin(a)*i+Math.cos(a)*d,Y+Math.cos(a)*i+Math.sin(a)*d,job===1?1:3,1,'#cad5dd')
  }
  if(p>.63)for(let i=0;i<5;i++){
   let f=(p-.63)*2.7;box(x+19+(i-2)*6*f,y-6-Math.sin(f*Math.PI)*(6+i*2)+f*4,2,2,job===1?(i%2?white:'#5df5ff'):sun)
  }
 }
 function farmer(t){
  let x=Math.round(76+Math.sin(t*.78)*15),p=t%1,b=p<.45?2:0;
  // Replant a row after harvest, then grow it back as the farmer passes.
  for(let j=0;j<7;j++){
   let a=54+j*9,age=(t+6-j*.4)%9;
   box(a-3,136,8,7,'#ad6338');oval(a,142,3,1,wood);
   if(age<1){box(a,140,2,1,sun);continue}
   const h=age<3?2:age<5?4:5;
   line(a,141,a-h*.6,141-h,'#356d38',2);line(a,141,a+h*.6,141-h,'#539339',2);
   box(a-1,141-h,2,h,'#99d842');
   if(age>=5){oval(a,140,2,2,'#f37823');box(a-1,138,2,1,sun)}
  }
  person(x,138,0,b,Math.sin(t*9)>0?1:-1);
  if(Math.sin(t*.78)<-.45){
   line(x+4,129+b,x+13,131+b*3,'#744427',3);box(x+4,129+b,3,3,'#ffbd78');
   box(x+11,131+b*3,5,3,'#485369');box(x+11,133+b*3,5,1,'#ced5cb');
   if(b)box(x+14,137,2,1,sun);return
  }
  panel(x+3,128+b,10,8,'#548b9c');box(x+4,129+b,8,2,'#95e4e1');line(x+12,131+b,x+17,128+2*b,'#397f98',3);box(x+4,129+b,3,3,'#ffc284');
  if(b)for(let i=0;i<5;i++)box(x+17+i%3*2,134+(i*3+Math.floor(p*17))%8,1,2,i%2?'#42d8ff':white)
 }
 function angler(t){
  g.save();g.translate(86,217);g.scale(-1,1);
  let p=t%6,catching=p>4.5,up=catching?Math.sin((p-4.5)*Math.PI/1.5):0;
  person(0,0,3,0,0);
  let X=23-up*13,Y=-26-up*9,F=28-up*10,B=10+Math.sin(t*5)*1.2-up*29;
  line(6,-7,X,Y,ink,2);line(6,-7,X,Y,sun);line(X,Y,F,B,white);box(5,-9,3,3,'#ffb475');
  if(up>.1){oval(F,B,2,4,'#286c9c');box(F-1,B-3,2,6,'#a9f4f6');dot(F,B-2,ink);line(F-2,B+5,F+2,B+5,'#257fa4',2)}
  else{box(F-2,B,4,2,'#f84b34');box(F-1,B-1,2,1,white)}
  g.restore();
  let r=2+Math.floor(t*6)%9;
  for(let i of [-1,1])box(58+i*r-2,229+(r%2),4,1,'#c5fff6')
 }
 function water(t,H){
  for(let y=58;y<85;y++){
   let w=y>80?11:9,x=28+Math.round(Math.sin(y/7));
   box(x-w,y,2*w,1,'#ccffff');box(x-w+2,y,2*w-4,1,'#5cddf2');box(x-2,y,6,1,'#28b6d9');
   if(y%9===Math.floor(t*23)%9)box(x-6,y,3,3,white)
  }
  for(let i=0;i<8;i++)oval(17+i*3,84+Math.round(Math.sin(t*5+i)),3,2,'#e8fff2');
  for(let j=0;j<H/4;j++){
   let y=90+(j*29+Math.floor(t*6))%(H-90),[a,b]=stream(y);
   if(y>149&&y<182)continue;
   let x=a+6+(j*73)%(b-a-15);
   if(y>197&&y<227&&x>74)continue;
   box(x,y,3+j%4,1,j%4?'#84f3ef':'#edffe4')
  }
 }
 function duck(x,y,baby=false){
  oval(x,y+1,baby?4:6,1,'#188caf');oval(x,y-1,baby?3:5,2,baby?gold:white);
  box(x+1,y-6,4,5,baby?sun:white);dot(x+3,y-5,ink);box(x+5,y-4,2,2,'#f18926');box(x-3,y-1,4,1,baby?'#e78817':'#ebbe77')
 }
 let bg,layer,layout='',canvas,still=matchMedia('(prefers-reduced-motion: reduce)').matches,clock=0,last=0;
 function draw(){
  g=canvas.getContext('2d');g.drawImage(layer,0,0);
  const t=clock/1000;
  wishingWell(t);
  water(t,canvas.height);blades(t);farmer(t*.92);worker(350,118,1,t*.87+.15);worker(344,186,2,t*.72+.05);angler(t);
  duck(66+8*Math.sin(t*.75),251+Math.sin(t*3));duck(51+7*Math.sin(t*.75-.2),257+Math.sin(t*3),true);
  for(let [i,c] of mill().slots.entries()){
   if(c<6)continue;
   const [x,y]=plot(i);
   for(let k=0;k<3;k++){
    let s=(t*.55+k/3)%1;
    oval(x+10+Math.sin(s*6)*2,y-17-c%3*3-s*13,1+Math.floor(s*3),2,'rgba(255,248,224,'+(.8-s*.77)+')')
   }
   box(x+6,y+10,2,2+Math.floor(1+Math.sin(t*13)),white)
  }
  for(let i=0;i<11;i++){
   let x=22+i*34+Math.sin(t*.9+i)*9,y=75+(i*37)%190+Math.sin(t*2+i)*4;
   if(x>123&&x<298&&y>94&&y<250)continue;
   box(x,y,1,2,ink);let d=Math.sin(t*11+i)>0?2:1;for(let a of [-1,1])box(x+a*d,y-1,d,2,i%2?'#ff8c63':white)
  }
 }
 function mount(el,slots){
  canvas=el;canvas.width=width;canvas.height=depth(slots.length);
  if(!bg||layout.split(',').length!==slots.length)bg=landscape(slots.length);
  if(layout!==slots.join(',')){
   layout=slots.join(',');layer=board(width,canvas.height);
   for(const c of slots)if(c>=0)sprite(c);
   g=layer.getContext('2d');g.drawImage(bg,0,0);seed=3;
   slots.forEach((c,i)=>{
    const [x,y]=plot(i);seed=482+i;plotBase(x,y,c>=0);
    if(c>=0)g.drawImage(sprites[c],x-27,y-26)
   })
  }
  last=0;draw()
 }
 function frame(t,on){
  if(!on||still||!canvas?.isConnected){last=0;return}
  if(last&&t-last<65)return;
  clock+=last?Math.min(120,t-last):0;last=t;draw()
 }
 return {plot,well,width,height,depth,icon,mount,frame,moving:()=>!still,toggle:()=>{still=!still;last=0}}
})();
