const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('fs'),{pathToFileURL}=require('url');
(async()=>{
const path='play/星愿手记_轮盘篇.html';
const b=await chromium.launch({channel:'msedge',headless:true});
try{
const ctx=await b.newContext({viewport:{width:1280,height:720},offline:true,reducedMotion:'reduce'});
ctx.setDefaultTimeout(3500);
let errors=[];ctx.on('page',p=>p.on('pageerror',e=>{console.log(e.message,e.stack);errors.push(e.message)}));
const p=await ctx.newPage();
const go=async()=>p.goto(pathToFileURL(path).href);await go();
const op=(x,w=p)=>w.locator('[data-op="'+x+'"]').first();
const st=()=>p.evaluate(()=>({m:mill(),active,connected,phase,earned}));
async function spawn(){const pop=p.waitForEvent('popup');await op('wheel').click();const r=await pop;await op('run',r).waitFor();return r}
const shot=async (w,n)=>{if(process.env.SCREENSHOTS){fs.mkdirSync('test-results',{recursive:true});await w.screenshot({path:'test-results/'+n+'.jpg',fullPage:true})}};
await shot(p,'main');
assert.equal((await st()).active,false);
let r=await spawn();
await r.setViewportSize({width:1100,height:735});await shot(r,'idle');
await op('wheel').click();assert.equal(ctx.pages().length,2);
await r.waitForTimeout(300);assert.equal((await st()).m.money,16000000);
await op('run',r).click();await p.waitForTimeout(1300);await shot(r,'running');
assert((await st()).m.money>16000000);
await op('run',r).click();await p.waitForTimeout(230);const paused=await st();assert(!paused.active);
await p.waitForTimeout(250);assert.equal((await st()).m.money,paused.m.money);
await op('slot:0',r).click({button:'right'});await p.waitForFunction(()=>mill().slots[0]===-1);await op('fit:0',r).click();
await op('run',r).click();await op('pull:10').click();await p.waitForSelector('.reward');
await r.waitForFunction(()=>group().n===10);await op('fuse',r).click();if(await op('allCraft',r).count())await op('allCraft',r).click();else await op('close',r).click();await r.waitForTimeout(180);
await r.close();await p.waitForFunction(()=>!active&&!connected);
let end=await st();assert(end.m.money<2000000);await p.waitForTimeout(640);assert.equal((await st()).m.money,end.m.money);
await op('done').click();r=await spawn();assert.equal((await st()).active,false);assert.equal((await st()).m.money,end.m.money);
await r.close();await p.reload();assert.equal((await st()).m.money,end.m.money);assert.equal((await st()).active,false);
assert.deepEqual(errors,[]);
console.log('two windows, start pause resume, equip, 10-pull, sync, smart merge, closed/reopened, reload all OK')
}finally{await b.close()}
})()
