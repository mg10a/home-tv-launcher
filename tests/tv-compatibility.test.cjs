const {test}=require('node:test');
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const fs=require('node:fs');
test('Older Android, Classic, first screen, themes, remote, resize and fallback',async()=>{
 const browser=await chromium.launch({executablePath:process.env.HALO_CHROMIUM,args:['--no-sandbox']});
 try{
 const p=await browser.newPage({viewport:{width:780,height:360},serviceWorkers:'block',reducedMotion:'reduce'});
 await p.route('**/*',route=>{
   const u=new URL(route.request().url()),f=u.pathname.slice(1);
   return u.origin==='https://halo.test'&&/^[\w.-]+\.(js|css|html)$/.test(f)&&fs.existsSync(f)?
    route.fulfill({path:f}):route.abort();
 });
 await p.routeWebSocket(/.*/,ws=>ws.close());
 await p.addInitScript(()=>{
  window.legacy=[];
  window.AndroidLauncher={tvPage(open,recent){if(open)legacy.push(recent)}};
  const q=new URLSearchParams(location.search);
  localStorage.setItem('halo-appearance-v1',JSON.stringify({theme:+q.get('theme'),balanced:q.has('balanced'),
    classic:q.has('classic'),favourites:['Yoto','Disney+','NOW','Netflix']}));
  window.connectPort=()=>{
   const pair=new MessageChannel();
   window.bridge=pair.port1;
   window.records=[];
   bridge.onmessage=e=>{
    const d=JSON.parse(e.data);
    records.push(d);
    if(d.cmd==='page'){
     const card={key:'token',title:'Example',service:'Disney+',hint:'Check profile'};
     bridge.postMessage(JSON.stringify({request:d.request,filter:d.filter,viewer:'Viewer',personal:false,
       shelves:[{kind:d.filter,count:1,page:0,items:[card]}]}));
     bridge.postMessage(JSON.stringify({request:d.request,key:'token',title:'Series title',status:'Series'}));
    }
   };
   dispatchEvent(new MessageEvent('message',{data:'hello:first',ports:[pair.port2]}));
  };
 });
 const goto=async query=>{await p.goto('https://halo.test/index.html?'+query);await p.evaluate(()=>haloNativeReady(false))};
 await goto('classic');
 assert.equal(await p.evaluate(()=>haloAcceptTv('hello')),false);
 assert.equal(await p.locator('#homeScreenNav button').count(),3);
 await goto('old');
 await p.locator('#homeScreenNav [data-home-screen=tv]').click();
 assert.deepEqual(await p.evaluate(()=>legacy),[false]);
 for(let theme=0;theme<6;theme++)for(const balanced of [false,true]){
  await goto('theme='+theme+(balanced?'&balanced':''));
  await p.evaluate(()=>{haloAcceptTv('hello');connectPort()});
  await p.locator('.tvCard').waitFor({timeout:3000});
  assert.deepEqual(await p.evaluate(()=>['base','panel','accent'].map(k=>document.body.style.getPropertyValue('--hh-'+k))),
   require('../halo-home.js').scheme(theme,balanced).slice(1));
  assert.equal(await p.locator('.tvTools button[aria-pressed=true]').textContent(),'All');
  assert.equal(await p.locator('.tvTools button:visible').count(),7);
  assert.equal(await p.locator('.tvLogos button').first().getAttribute('data-provider'),'Yoto');
  assert.equal(await p.locator('.tvCard strong').textContent(),'Series title');
  assert.equal(await p.locator('.tvCard small').first().textContent(),'Disney+ · Series');
  assert.equal(await p.evaluate(()=>legacy.length),0);
 }
 await p.locator('.tvLogos button').first().focus();
 await p.keyboard.press('ArrowRight');
 assert.equal(await p.evaluate(()=>document.activeElement.dataset.provider),'Disney+');
 await p.locator('.tvCard').focus();
 await p.keyboard.press('Enter');
 await p.waitForFunction(()=>records.filter(r=>r.cmd==='play').length===1);
 await p.evaluate(()=>bridge.postMessage(JSON.stringify({refresh:true,viewerChanged:true})));
 await p.waitForFunction(()=>records.filter(r=>r.cmd==='page').length===2);
 await p.setViewportSize({width:360,height:800});
 await p.waitForFunction(()=>records.at(-1).cols===2);
 await p.setViewportSize({width:1280,height:800});
 await p.waitForFunction(()=>records.at(-1).rows===3);
 await p.getByRole('button',{name:'Native TV',exact:true}).click({timeout:3000});
 await p.waitForFunction(()=>records.at(-1).cmd==='native');
 await p.locator('#homeScreenNav [data-home-screen=home]').click();
 assert.equal(await p.evaluate(()=>document.querySelector('.overview-layout').getAnimations().length),0);
 await p.locator('#homeScreenNav [data-home-screen=tv]').click();
 assert.equal(await p.evaluate(()=>legacy.length),0);
 console.log('Compatibility, 12 palettes, reduced motion, D-pad and resizing verified');
 }finally{await browser.close()}
});
