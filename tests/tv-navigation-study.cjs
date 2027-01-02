const {chromium}=require('playwright');
const assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.HALO_CHROMIUM});
 try{
 for(const [width,height] of [[780,360],[890,412],[1280,800],[960,540]]){
 const p=await browser.newPage({viewport:{width,height},hasTouch:true,serviceWorkers:'block'});
 await p.route('**/*',r=>{
 const u=new URL(r.request().url()),f=u.pathname.slice(1);
 return u.origin==='https://halo.test'&&/^[\w.-]+\.(js|css|html)$/.test(f)&&require('fs').existsSync(f)?r.fulfill({path:f}):r.abort()});
 await p.routeWebSocket(/.*/,ws=>ws.close());
 await p.goto('https://halo.test/index.html');
 const result=await p.evaluate(async()=>{
 let calls=0;
 window.AndroidLauncher={tvPage(show){if(show)calls++}};
 haloNativeReady(false);
 navigateHome('launcher',false,true);
 const nav=document.querySelector('#homeScreenNav'),buttons=[...nav.children];
 const state=()=>buttons.filter(b=>b.getAttribute('aria-pressed')==='true').map(b=>b.dataset.homeScreen).join(',');
 function swipe(dx){
 for(const kind of ['touchstart','touchend']){
 const t=new Touch({identifier:1,target:nav,clientX:300+(kind==='touchend'?dx:0),clientY:20});
 nav.dispatchEvent(new TouchEvent(kind,{bubbles:true,touches:kind==='touchstart'?[t]:[],changedTouches:[t]}));
 }}
 const backing=[];
 for(const [dx,dest] of [[-140,'home'],[140,'launcher']]){
 swipe(dx);backing.push(state());haloReturn(dest,null,0);
 }
 const launches=calls;
 window.haloLaunchTv=()=>false;
 const trail=[state()],wrong=[],samples=[];
 for(const [dx,target] of [[-140,'tv'],[-140,'home'],[-140,'family'],[140,'home'],[140,'tv'],[140,'launcher'],[-140,'tv'],[-140,'home']]){
 swipe(dx);trail.push(state());
 const start=performance.now();let n=0;
 do{
 await new Promise(requestAnimationFrame);n++;
 if(state()!==target||document.body.dataset.homeScreen!==target||buttons.some((b,i)=>nav.children[i]!==b||!b.getClientRects().length))wrong.push(state());
 }while(performance.now()-start< (trail.length>7?30:230));
 samples.push(n);
 }
 return {backing,launches,trail,wrong,samples,extra:calls-launches};
 });
 console.log(width,JSON.stringify(result));
 assert.deepEqual(result.backing,['launcher','home']);
 assert.equal(result.launches,2);
 assert.equal(result.extra,0);
 assert.deepEqual(result.trail,['launcher','tv','home','family','home','tv','launcher','tv','home']);
 assert.deepEqual(result.wrong,[]);
 await p.close();
 }
 }finally{await browser.close()}
})();