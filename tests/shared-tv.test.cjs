const {test}=require('node:test');
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const fs=require('node:fs');

test('Shared TV keeps selection, banner, shelves and actions in one document',async()=>{
 const browser=await chromium.launch({executablePath:process.env.HALO_CHROMIUM,args:['--no-sandbox']});
 try{
 for(const [width,height] of [[695,324],[780,360],[890,412],[1280,800],[960,540],[360,800],[1920,1080]]){
  const p=await browser.newPage({viewport:{width,height},hasTouch:true,serviceWorkers:'block'});
  await p.route('**/*',route=>{
   const u=new URL(route.request().url()),f=u.pathname.slice(1);
   return u.origin==='https://halo.test'&&/^[\w.-]+\.(js|css|html)$/.test(f)&&fs.existsSync(f)?
    route.fulfill({path:f}):route.abort();
  });
  await p.routeWebSocket(/.*/,ws=>ws.close());
  p.on('console',m=>{if(m.text().startsWith('COVER'))console.log(m.text())});
  await p.addInitScript(()=>window.HaloSpeech={});
  await p.goto('https://halo.test/index.html');
  const result=await p.evaluate(async()=>{
   const ensure=(ok,msg)=>{if(!ok)throw Error(msg)};
   const $=s=>document.querySelector(s), all=s=>[...document.querySelectorAll(s)];
   const sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms));
   let reads=0,native=0,actions=[],remote=0,launches=[],last,late;
   window.AndroidLauncher={tvPage(open){if(open)native++},openApp(name){launches.push(name)},supportsAudioApps(){return true}};
   haloNativeReady(false);haloVoiceAttach('test');
   function coverage(){
    const mic=$('#haloMic'),r=mic.getBoundingClientRect(),hit=[];
    for(const [x,y] of [[24,24],[9,24],[24,9],[24,39],[39,24]]){
      const b=document.elementsFromPoint(r.left+x,r.top+y).map(el=>el.closest('button,a,[role=button],input,select')).find(el=>el&&el!==mic);
      if(b)hit.push([b.id||b.className||b.tagName,rect(b)]);
    }
    ensure(!hit.length,'Mic collision '+innerWidth+' '+document.body.dataset.homeScreen+' '+JSON.stringify(hit));console.log('COVER '+innerWidth+' '+document.body.dataset.homeScreen+' '+JSON.stringify(hit[0]||[]));
   }
   const b=document.createElement('button');b.id='halo-tv';b.onclick=()=>remote++;document.body.append(b);
   const channel=new MessageChannel();
   channel.port1.onmessage=e=>{
    const m=JSON.parse(e.data);
    if(m.cmd!=='page'){actions.push(m.cmd);return}
    last=m;reads++;
    const shelf=(kind,rows)=>({kind,count:3,page:kind===4?m.recent:m.page,
     items:Array.from({length:m.cols*rows},(_,i)=>({key:kind+'-'+i,title:'<b>Show '+i+'</b>',service:'Prime Video',hint:'Check profile',kids:true}))});
    const data={request:m.request,filter:m.filter,viewer:'Test viewer',personal:true,
     shelves:m.filter?[shelf(m.filter,m.rows)]:[shelf(4,1),shelf(0,m.rows-1)]};
    channel.port1.postMessage(JSON.stringify(data));
    if(late)channel.port1.postMessage(JSON.stringify(late));
    late={request:m.request,key:'0-0',title:'STALE'};
   };
   ensure(haloAcceptTv('test'),'handshake');
   dispatchEvent(new MessageEvent('message',{data:'wrong',ports:[channel.port2]}));
   ensure(!haloSharedTv.enabled(),'unexpected capability');
   dispatchEvent(new MessageEvent('message',{data:'test',ports:[channel.port2]}));
   ensure(haloSharedTv.enabled(),'no capability');
   const nav=$('#homeScreenNav'),buttons=[...nav.children],banner=$('.hhInfo');
   const rect=el=>{const r=el.getBoundingClientRect();return [r.x,r.y,r.width,r.height].map(Math.round)};
   const home=rect(banner);coverage();
   let samples=0,boxes=[];
   async function swipe(dx,target,ms=215){
    for(const kind of ['touchstart','touchend']){
     const t=new Touch({identifier:1,target:nav,clientX:300+(kind==='touchend'?dx:0),clientY:20});
     nav.dispatchEvent(new TouchEvent(kind,{bubbles:true,touches:kind==='touchstart'?[t]:[],changedTouches:[t]}));
    }
    const start=performance.now();
    do{
     await new Promise(requestAnimationFrame);samples++;
     ensure(document.body.dataset.homeScreen===target&&buttons.every((b,i)=>nav.children[i]===b&&b.getAttribute('aria-pressed')===String(b.dataset.homeScreen===target)),'selection '+target+' '+document.body.dataset.homeScreen+' '+all('dialog[open],[role=dialog]').filter(el=>el.getClientRects().length).map(x=>x.id)+' '+buttons.map(b=>b.isConnected+'-'+b.getAttribute('aria-pressed')));
     ensure($('.hhInfo')===banner&&rect(banner).every((n,i)=>Math.abs(home[i]-n)<=1),'banner '+target+' '+home+' '+rect(banner));
    }while(performance.now()-start<ms);
    if(ms>100)coverage();if(target==='tv'&&ms>100){
     const shell=$('main.shell'),grid=$('#sharedTv');
     boxes=[rect(grid),shell.scrollHeight-shell.clientHeight,rect($('.tvCover')),rect($('.tvTools'))];
     ensure(all('.tvCard').length===last.cols*last.rows,'missing shows');
     ensure(!$('.tvCard b')&&!grid.textContent.includes('STALE'),'unsafe display');
     ensure(innerWidth<600||boxes[1]<=2,'scroll '+JSON.stringify(boxes));
     ensure(all('.tvCover').every(c=>rect(c)[3]>=12),'artwork '+JSON.stringify(boxes));
     ensure(all('.tvTools button').every(c=>rect(c)[2]>=25),'controls '+JSON.stringify(all('.tvTools button').map(rect)));
    }
   }
   await swipe(-145,'tv');
   all('.tvLogos button').forEach(el=>el.click());
   ensure(new Set(launches).size===12,'shortcut routing '+launches);
   $('.tvSide button:last-child:not(.tvLogos button)')?.click();
   $('.tvSide>button').click();ensure($('#launchSettings').open,'settings');document.dispatchEvent(new KeyboardEvent('keydown',{key:'BrowserBack',bubbles:true,cancelable:true}));await sleep(30);ensure(!$('#launchSettings').open,'settings dismissal');
   ensure(document.body.dataset.homeScreen==='tv','settings return');
   for(const el of all('.tvTools button').slice(0,3))el.click();
   const manage=all('.tvTools button')[2];
   document.activeElement.blur();
   channel.port1.postMessage(JSON.stringify({refresh:true,viewerChanged:false}));
   await sleep(80);
   ensure(document.activeElement===manage,'editor focus');
   ensure($('#sharedTv')===manage.closest('#sharedTv'),'panel lost');
   $('.tvCard').click();$('.tvCard').dispatchEvent(new Event('contextmenu'));
   for(const el of all('.tvTools button').slice(3)){el.click();await sleep(35)}
   all('.tvTools button')[3].click();await sleep(45);
   $('[aria-label="Next Recent page"]').click();await sleep(40);
   $('[aria-label="Next All shows page"]').click();await sleep(40);
   ensure(last.recent===1&&last.page===1,'independent pagination');
   await swipe(-145,'home');await swipe(-145,'family');await swipe(145,'home');
   await swipe(145,'tv');await swipe(145,'launcher');
   for(let i=0;i<3;i++){
    await swipe(-145,'tv',30);await swipe(-145,'home',30);await swipe(145,'tv',30);await swipe(145,'launcher',30);
   }
   ensure(reads===10,'unnecessary shelf reads '+reads);haloLaunchTv(true);await sleep(50);ensure(last.filter===4,'recent pin');
   haloBack();ensure(document.body.dataset.homeScreen==='launcher','back');
   return {native,remote,actions,samples,boxes};
  });
  console.log(width,result.samples,result.boxes);
  assert.equal(result.native,0);assert.equal(result.remote,1);
  for(const action of ['viewer','add','manage','play','options'])assert.ok(result.actions.includes(action),action);
  await p.close();
 }
 }finally{await browser.close()}
});
