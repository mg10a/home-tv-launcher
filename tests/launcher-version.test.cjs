const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {chromium}=require('playwright');

test('Launcher shows the installed package and the independent web revision',async()=>{
 const source=fs.readFileSync('app/src/main/java/uk/homecinema/launcher/MainActivity.java','utf8');
 const script=source.match(/static String footerScript\(\)[\s\S]*?return """([\s\S]*?)"""/)[1];
 assert.match(source,/if\(!isLauncher\(android\.net\.Uri\.parse\(url\)\)\) return;\s*view\.evaluateJavascript\(footerScript\(\),null\)/);
 const version=fs.readFileSync('app/build.gradle','utf8').match(/versionName '([\d.]+)'/)[1];
 const app='Halo v'+version;
 const browser=await chromium.launch({executablePath:process.env.HALO_CHROMIUM,args:['--no-sandbox']});
 try{
  for(const [width,height] of [[360,800],[800,400],[800,1280],[1280,800],[960,540],[1920,1080]]){
   const p=await browser.newPage({viewport:{width,height},hasTouch:width<=800,serviceWorkers:'block'});
   await p.route('**/*',route=>{
    const url=new URL(route.request().url()),file=url.pathname.slice(1);
    return url.origin==='https://halo.test' && /^[\w.-]+\.(js|css|html)$/.test(file) && fs.existsSync(file)
      ?route.fulfill({path:file}):route.abort();
   });
   await p.goto('https://halo.test/index.html');
   const label=p.locator('main.shell > .footer > span:first-child');
   const revision=await label.getAttribute('data-web-version');
   assert.equal(await label.textContent(),'Halo Web v'+revision);
   for(const web of [revision,'4.0']){
    if(web==='4.0')await label.evaluate(el=>{delete el.dataset.webVersion;el.textContent='Home TV · v4.0'});
    for(let i=0;i<2;i++)await p.evaluate(script+'('+JSON.stringify(app)+')');
    assert.equal(await label.textContent(),app+' · Web v'+web);
    const box=await label.boundingBox();
    assert(box && box.width>0 && box.height>0 && box.x>=0 && box.x+box.width<=width+1 && box.y+box.height<=height+1,
      'Footer must fit '+width+'x'+height+' '+JSON.stringify(box));
   }
   await p.close();
  }
 }finally{await browser.close()}
});

test('shared minute, midnight, wake and stationary landscape banner',async()=>{
 const browser=await chromium.launch({executablePath:process.env.HALO_CHROMIUM,args:['--no-sandbox']});
 try{
  const p=await browser.newPage({timezoneId:'Europe/London',serviceWorkers:'block'});
  await p.route('**/*',route=>{
   const url=new URL(route.request().url()),file=url.pathname.slice(1);
   return url.origin==='https://halo.test' && /^[\w.-]+\.(js|css|html)$/.test(file) && fs.existsSync(file)
     ?route.fulfill({path:file}):route.abort();
  });
  await p.clock.install({time:new Date('2026-12-31T23:59:40Z')});
  await p.goto('https://halo.test/index.html');
  await p.clock.fastForward(21000);
  const clocks=()=>p.evaluate(()=>['.hhInfo b','#dashTopTime','.hhInfo>span','#dashTopDate'].map(s=>document.querySelector(s).textContent));
  assert.deepEqual(await clocks(),['00:00','00:00','Friday 1 January','Friday 1 January']);
  await p.clock.setSystemTime(new Date('2027-01-01T08:13:10Z'));
  await p.evaluate(()=>document.dispatchEvent(new Event('visibilitychange')));
  assert.deepEqual((await clocks()).slice(0,2),['08:13','08:13']);
  for(const [width,height] of [[360,800],[800,1280],[695,324],[744,360],[800,400],[1280,800],[960,540],[1920,1080]]){
   await p.setViewportSize({width,height});
   const boxes=await p.evaluate(()=>['launcher','tv','home','family'].map(key=>{
    navigateHome(key,false,true);
    const parent=document.querySelector(key==='launcher'||key==='tv'?'.hhInfo':'.dash-top-info');
    return [...parent.children].map(el=>{
     const r=el.getBoundingClientRect();return [r.x,r.y,r.width,r.height].map(Math.round);
    });
   }));
   console.log(width,JSON.stringify(boxes));
   for(const box of boxes){assert.deepEqual(box,boxes[0]);assert.ok(box.every(r=>r[2]>0&&r[3]>0))}
  }
 }finally{await browser.close()}
});

test('all balanced pairs match native TV and keep readable accents',()=>{
 const {scheme,themes}=require('../halo-home.js');
 const java=fs.readFileSync('app/src/main/java/uk/homecinema/launcher/TvPage.java','utf8');
 const pairs=java.split('BALANCED_PAIRS={')[1].split('};')[0].match(/0xff[0-9a-f]{6}/g);
 const luminance=hex=>hex.slice(1).match(/../g).reduce((sum,c,i)=>{
  const v=parseInt(c,16)/255;
  return sum+[.2126,.7152,.0722][i]*(v<=.04045?v/12.92:((v+.055)/1.055)**2.4);
 },.05);
 assert.equal(pairs.length,12);
 for(let i=0;i<6;i++){
  const [name,base,panel,accent]=scheme(i,true);
  assert.deepEqual(scheme(i,false),themes[i]);
  assert.equal(base,themes[i][1]);
  assert.deepEqual([panel,accent],pairs.slice(2*i,2*i+2).map(c=>'#'+c.slice(4)));
  const ratio=luminance(accent)/luminance(panel);
  assert.ok(ratio>=4.5&&luminance(accent)/luminance(base)>=4.5&&luminance(accent)/luminance('#131313')>=4.5);
  console.log(name,ratio.toFixed(2));
 }
});

test('one local colour switch previews six schemes, cancels, persists and undoes',async()=>{
 const browser=await chromium.launch({executablePath:process.env.HALO_CHROMIUM,args:['--no-sandbox']});
 try{
  const p=await browser.newPage({viewport:{width:695,height:324},serviceWorkers:'block'});
  p.setDefaultTimeout(5000);
  await p.route('**/*',route=>{
   const url=new URL(route.request().url()),file=url.pathname.slice(1);
   return url.origin==='https://halo.test'&&/^[\w.-]+\.(js|css|html)$/.test(file)&&fs.existsSync(file)
     ?route.fulfill({path:file}):route.abort();
  });
  await p.goto('https://halo.test/index.html');
  await p.evaluate(()=>localStorage.setItem('halo-appearance-v1',JSON.stringify({theme:2,pins:['tasks'],favourites:['NOW','Netflix','BBC iPlayer','Prime Video']})));
  await p.reload();
  const open=()=>p.locator('#haloWelcome>button').click();
  const sw=p.getByRole('switch',{name:'Use 60:30:10 colours'});
  const themes=p.locator('#haloAppearance .hhGrid button');
  const foot=p.locator('#haloAppearance .hhFoot button');
  const colours=()=>p.evaluate(()=>['base','panel','accent'].map(k=>document.body.style.getPropertyValue('--hh-'+k)));
  const {scheme}=require('../halo-home.js');
  const original=scheme(2,false).slice(1);
  assert.deepEqual(await colours(),original);
  await open();await sw.press('Space');
  for(let i=0;i<6;i++){
   await themes.nth(i).click();
   assert.deepEqual(await colours(),scheme(i,true).slice(1));
  }
  await foot.first().click();
  assert.deepEqual(await colours(),original);
  await open();await sw.press('Enter');
  await foot.last().click();
  const expected=scheme(2,true).slice(1);
  assert.deepEqual(await colours(),expected);
  assert.equal(await p.evaluate(()=>haloTvOptions().balanced),true);
  await p.locator('#haloSaved button').click();
  assert.deepEqual(await colours(),original);
  await open();await sw.press('Space');await foot.last().click();await p.reload();
  assert.deepEqual(await colours(),expected);
  const saved=await p.evaluate(()=>JSON.parse(localStorage.getItem('halo-appearance-v1')));
  assert.deepEqual(saved.pins,['tasks']);
  assert.deepEqual(saved.favourites,['NOW','Netflix','BBC iPlayer','Prime Video']);
  await open();
  for(const [width,height] of [[695,324],[360,800],[1280,800],[960,540]]){
   await p.setViewportSize({width,height});
   assert.ok(await p.locator('#haloAppearance .hhPane').evaluate(e=>e.scrollWidth<=e.clientWidth+1&&e.scrollHeight<=e.clientHeight+1));
  }
  await sw.press('Space');await foot.last().click();await p.reload();
  assert.deepEqual(await colours(),original);
 }finally{await browser.close()}
});

test('all six balanced themes reach the detached camera and recording recovery stays read-only',async()=>{
 const browser=await chromium.launch({executablePath:process.env.HALO_CHROMIUM,args:['--no-sandbox']});
 try{
  const p=await browser.newPage({viewport:{width:744,height:360},serviceWorkers:'block'});
  p.setDefaultTimeout(5000);
  await p.route('**/*',route=>{
   const url=new URL(route.request().url()),file=url.pathname.slice(1);
   return url.origin==='https://halo.test'&&/^[\w.-]+\.(js|css|html)$/.test(file)&&fs.existsSync(file)
     ?route.fulfill({path:file}):route.abort();
  });
  await p.goto('https://halo.test/index.html');
  for(const theme of [3,0,1,2,4,5]){
   await p.evaluate(theme=>localStorage.setItem('halo-appearance-v1',JSON.stringify({theme,balanced:true})),theme);
   await p.reload();
   for(const tab of ['launcher','tv','home','family']){
    await p.locator('#homeScreenNav [data-home-screen="'+tab+'"]').click();
    assert.equal(await p.locator('body').getAttribute('data-home-screen'),tab);
    assert.equal(await p.locator('#homeScreenNav button[aria-pressed=true]').evaluate(b=>getComputedStyle(b).backgroundColor),
     await p.evaluate(()=>{const n=document.createElement('span');document.body.append(n);n.style.color='var(--hh-accent)';const v=getComputedStyle(n).color;n.remove();return v}));
   }
   const result=await p.evaluate(()=>{
    openEufyOverlay({deferLoad:true});
    const colour=(q,prop='backgroundColor')=>getComputedStyle(document.querySelector(q))[prop];
    const c=[colour('.eufy-dialog'),colour('#eufyClose'),colour('#eufyLiveTab')];
    eufySetMode('recordings',true);
    c.push(colour('#eufyDate'),colour('#eufyRecordTab'));
    closeEufyOverlay();return c;
   });
   const [,base,panel,accent]=require('../halo-home.js').scheme(theme,true);
   const rgb=h=>'rgb('+h.slice(1).match(/../g).map(x=>parseInt(x,16)).join(', ')+')';
   assert.deepEqual(result,[base,panel,accent,panel,accent].map(rgb));
  }
  // A synthetic 32x24 solid colour WebM lets Chromium decode the selected clip.
  // ffmpeg -f lavfi -i color=c=green:s=32x24:r=4:d=1 -c:v libvpx -threads 1 -an sample.webm
  const clip=Buffer.from('GkXfo59ChoEBQveBAULygQRC84EIQoKEd2VibUKHgQJChYECGFOAZwEAAAAAAAJGEU2bdLpNu4tTq4QVSalmU6yBoU27i1OrhBZUrmtTrIHWTbuMU6uEElTDZ1OsggEjTbuMU6uEHFO7a1OsggIw7AEAAAAAAABZAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAVSalmsCrXsYMPQkBNgIxMYXZmNjEuNy4xMDNXQYxMYXZmNjEuNy4xMDNEiYhAj0AAAAAAABZUrmvIrgEAAAAAAAA/14EBc8WIhMDNzjadNHGcgQAitZyDdW5kiIEAhoVWX1ZQOIOBASPjg4QO5rKA4JCwgSC6gRiagQJVsIRVuYEBElTDZ/tzc59jwIBnyJlFo4dFTkNPREVSRIeMTGF2ZjYxLjcuMTAzc3PWY8CLY8WIhMDNzjadNHFnyKFFo4dFTkNPREVSRIeUTGF2YzYxLjE5LjEwMSBsaWJ2cHhnyKFFo4hEVVJBVElPTkSHkzAwOjAwOjAxLjAwMDAwMDAwMAAfQ7Z1QIfngQCjvYEAAIAQAwCdASogABgAAEcIhYWIhYSIAgICdaoD+AP6AghZDL0A/v1u8//itYdZxf+K3//TZPFXjP/piwCjlYEA+gCxAQAFEKwAGAAYWC/0AAhwAKOVgQH0ALEBAAUQrAAYABhYL/QACHAAo5WBAu4AsQEABRCsABgAGFgv9AAIcAAcU7trkbuPs4EAt4r3gQHxggGj8IED','base64');
  await p.route('https://halo.test/api/eufy_viewer/playback/**',route=>
    route.fulfill({body:clip,contentType:'video/webm'}));
  const recovery=await p.evaluate(async()=>{
   openEufyOverlay({mode:'recordings',deferLoad:true});
   const calls=[],camera='camera.doorbell',id='a'.repeat(32);
   haSocket={readyState:1};haVerified=haStatesReady=true;
   haStates={[camera]:{state:'idle',attributes:{viewer_card:true}}};
   eufyWsCommand=async cmd=>{
    if(cmd.type.endsWith('launcher_events'))throw new DOMException('timeout','TimeoutError');
    return {success:false,error:{code:'no_preview'}};
   };
   const reply={complete:true,recordings:[{entity_id:camera,id,start:'2026-01-01T10:00:00Z'}]};
   eufyApi=async(path,options)=>{
    calls.push(options.method||'GET');
    return Response.json(options.method==='POST'?{path:'/api/eufy_viewer/playback/'+id,playback_url:'/api/eufy_viewer/playback/'+id+'?signed=1'}:reply);
   };
   await loadEufyRecordings();
   const count=eufyRecords.length;
   haStoredUrl=()=>location.origin;
   const player=document.getElementById('eufyPlayer');
   player.muted=true;
   const played=new Promise((resolve,reject)=>{
    const timer=setTimeout(()=>reject(Error('No decoded recording')),5000);
    player.addEventListener('playing',()=>{clearTimeout(timer);resolve(player.videoWidth)},{once:true});
   });
   await playEufyRecording(0);
   const width=await played;
   const signed=player.src.endsWith('?signed=1');
   closeEufyPlayer();await eufyReleaseQueue;
   eufyWsCommand=async()=>({success:false,error:{code:'unauthorized',message:'Denied'}});
   await loadEufyRecordings();
   const denied=eufyRecords.length;
   let finish;
   eufyWsCommand=()=>new Promise(resolve=>finish=resolve);
   const pending=loadEufyRecordings();
   closeEufyOverlay();finish({success:true,result:reply});await pending;
   const late=eufyRecords.length;
   const sent=[];
   haSocket.send=message=>sent.push(JSON.parse(message));
   eufyWsCommand=async cmd=>{sent.push(cmd);return {success:true,result:{accepted:true}}};
   openEufyOverlay();
   const jpeg=document.createElement('canvas').toDataURL('image/jpeg').split(',')[1];
   const image=document.getElementById('eufyStill');
   // Register the observer after Halo installs its own onload handler.
   eufyLiveEvent({event:{type:'frame',sequence:0,jpeg}});
   const frame=new Promise((resolve,reject)=>{
    const timer=setTimeout(()=>reject(Error('No decoded JPEG')),5000);
    image.addEventListener('load',()=>{clearTimeout(timer);resolve()},{once:true});
   });
   await frame;closeEufyOverlay();
   return {calls,count,signed,denied,late,width,commands:sent.map(cmd=>cmd.type)};
  });
  assert.deepEqual(recovery,{calls:['GET','POST','DELETE'],count:1,signed:true,denied:0,late:0,width:32,
   commands:['eufy_viewer/watch','eufy_viewer/ack','unsubscribe_events']});
 }finally{await browser.close()}
});

test('HA restores through a transient failure before a slow image finishes loading',async()=>{
 const browser=await chromium.launch({executablePath:process.env.HALO_CHROMIUM,args:['--no-sandbox']});
 let release;
 const held=new Promise(resolve=>{release=resolve});
 try{
  const p=await browser.newPage({viewport:{width:744,height:360},serviceWorkers:'block'});
  p.setDefaultTimeout(8000);
  await p.route('**/*',async route=>{
   const url=new URL(route.request().url()),file=url.pathname.slice(1);
   if(url.origin!=='https://halo.test')return route.abort();
   if(file==='held.png'){await held;return route.abort()}
   if(file==='index.html')return route.fulfill({contentType:'text/html',body:
    fs.readFileSync(file,'utf8').replace('</body>','<img src="./held.png" alt=""></body>')});
   if(/^[\w.-]+\.(js|css)$/.test(file)&&fs.existsSync(file))return route.fulfill({path:file});
   return route.abort();
  });
  await p.addInitScript(()=>{
   const base='https://synthetic.ui.nabu.casa';
   localStorage.setItem('home-tv-ha-base-url',base);
   localStorage.setItem('ha-oauth-session',JSON.stringify({base,refresh:'test'}));
   window.stats={attempts:0,sockets:0,types:[],loaded:false};
   window.addEventListener('load',()=>stats.loaded=true);
   window.fetch=async url=>{
    if(url!==base+'/auth/token')throw Error('external request blocked');
    if(++stats.attempts===1)throw Error('offline');
    return Response.json({access_token:'test'});
   };
   window.WebSocket=class extends EventTarget{
    static OPEN=1;
    constructor(){super();stats.sockets++;this.readyState=1;this.reply({type:'auth_required'})}
    reply(msg){setTimeout(()=>this.onmessage?.({data:JSON.stringify(msg)}),0)}
    send(raw){
     const {id,type}=JSON.parse(raw);stats.types.push(type);
     if(type==='auth')this.reply({type:'auth_ok'});
     if(type==='ping')this.reply({type:'pong',id});
     if(type==='subscribe_events'||type==='get_states')this.reply({id,type:'result',success:true,result:[]});
    }
    close(){this.readyState=3}
   };
  });
  await p.goto('https://halo.test/index.html',{waitUntil:'domcontentloaded'});
  await p.waitForFunction(()=>stats.attempts===1);
  await p.evaluate(()=>{for(let i=0;i<10;i++)window.dispatchEvent(new Event('online'))});
  await p.waitForFunction(()=>haStatesReady);
  const stats=await p.evaluate(()=>window.stats);
  assert.equal(stats.loaded,false);
  assert.equal(stats.attempts,2);assert.equal(stats.sockets,1);
  assert.equal(stats.types.filter(t=>t==='subscribe_events').length,1);
  assert.equal(stats.types.filter(t=>t==='get_states').length,1);
  release();await p.waitForLoadState('load');
  assert.equal(await p.evaluate(()=>window.stats.attempts),2);
 }finally{release();await browser.close()}
});
