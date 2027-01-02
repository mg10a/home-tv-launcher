const test = require('node:test');
const assert = require('node:assert/strict');
const {chromium} = require('playwright');
const fs = require('node:fs');

test('Halo mic, privacy, routing, timeout boundaries and shared connection',async t=>{
 const browser=await chromium.launch({executablePath:process.env.HALO_CHROMIUM,args:['--no-sandbox']});
 t.after(()=>browser.close());
 const p=await browser.newPage({viewport:{width:360,height:800},serviceWorkers:'block',hasTouch:true});
 p.setDefaultTimeout(3500);
 await p.route('**/*',route=>{
   const u=new URL(route.request().url()),file=u.pathname.slice(1);
   return u.origin==='https://halo.test'&&/^[\w.-]+\.(js|css|html)$/.test(file)&&fs.existsSync(file)?
    route.fulfill({path:file}):route.abort();
 });
 await p.routeWebSocket(/.*/,ws=>ws.close());
 await p.addInitScript(()=>{
   window.started=0;window.stopped=0;window.sent=[];
   window.HaloSpeech={listen(){started++},cancel(){stopped++}};
 });
 p.on('console',m=>{if(m.text().startsWith('Other dashboard read'))console.log(m.text())});
 await p.goto('https://halo.test/index.html');
 assert.equal(await p.locator('#haloMic').count(),0);
 await p.evaluate(()=>{
   haloVoiceAttach('synthetic');haloVoiceAttach('synthetic');
   window.haloPrivateDay=offset=>['<b>Private fixture '+offset+'</b>'];
   window.fake=Object.assign(new EventTarget(),{readyState:1,send:m=>{
     const message=JSON.parse(m);
     // Keep every service, subscription and Assist message. Dashboard refresh timers share this transport.
     if(message.type==='config/entity_registry/list'){
       console.log('Other dashboard read',message.type);return;
     }
     sent.push(message);
   }});
   haSocket=fake;haVerified=haStatesReady=true;
 });
 for(const [width,height] of [[360,800],[695,324],[890,412],[1280,800],[1920,1080]]){
   await p.setViewportSize({width,height});
   assert.ok(await p.evaluate(()=>{
     const el=document.querySelector('#haloMic'),r=el.getBoundingClientRect();
     const x=r.x+r.width/2,y=r.y+r.height/2;
     const under=document.elementsFromPoint(x,y).filter(n=>!el.contains(n)&&n.closest('button,input,a,select,[role=button]')).map(n=>n.id||n.tagName);
     console.log('Under mic',under);
     return el.contains(document.elementFromPoint(x,y))&&r.width>=44&&r.bottom<=innerHeight&&r.right<=innerWidth;
   }),width+' bubble visibility');
 }
 const status=()=>p.locator('#hvStatus').textContent();
 const send=async text=>{await p.click('#haloMic');await p.evaluate(()=>haloVoiceResult('synthetic','','unsupported'));await p.fill('#hvInput',text);await p.click('#hvSend')};
 const sent=()=>p.evaluate(()=>sent);
 assert.equal(await p.evaluate(()=>started),0);
 await p.click('#haloMic');
 assert.equal(await p.evaluate(()=>started),1);
 await p.evaluate(()=>haloVoiceResult('bad','ignored','ok'));
 assert.equal(await p.locator('#hvInput').inputValue(),'');
 await p.evaluate(()=>haloVoiceResult('synthetic','My calendar tomorrow','ok'));
 assert.equal((await sent()).length,0);
 assert.equal(await p.locator('dialog[open]').count(),0);
 assert.match(await status(),/Private fixture 1/);
 assert.equal(await p.locator('#hvStatus b').count(),0);
 await p.click('#haloMic');await p.evaluate(()=>haloVoiceResult('synthetic','','unsupported'));await p.click('#hvToday');
 assert.match(await status(),/Private fixture 0/);
 assert.equal((await sent()).length,0);
 const reply=(data)=>p.evaluate(data=>haloVoiceReceive(fake,{id:sent.at(-1).id,...data}),data);
 const pipeline={id:'test',name:'Halo',conversation_engine:'conversation.openai_conversation',tts_engine:'tts.cloud'};
 const list=pipelines=>reply({type:'result',success:true,result:{pipelines}});
 await send('Test question');
 assert.equal((await sent())[0].type,'assist_pipeline/pipeline/list');
 await list([pipeline,pipeline]);
 assert.match(await status(),/Check the Halo/);
 assert.equal((await sent()).length,1);
 await send('Second question');
 await list([pipeline]);
 const run=(await sent()).at(-1);
 assert.deepEqual(run.input,{text:'Second question'});
 assert.equal(run.pipeline,'test');assert.equal(run.end_stage,'tts');
 assert.equal(await p.getAttribute('#haloMic','data-phase'),'working');
 assert.equal(await p.evaluate(()=>haloVoiceReceive(new EventTarget(),{id:sent.at(-1).id,type:'event'})),false);
 await reply({type:'event',event:{type:'intent-end',data:{intent_output:{conversation_id:'session',response:{speech:{plain:{speech:'Synthetic reply'}}}}}}});
 await reply({type:'event',event:{type:'run-end'}});
 assert.equal(await status(),'Synthetic reply');
 await send('Follow up');
 const history=await sent();
 assert.equal(history.length,5);
 assert.equal(history[3].type,'unsubscribe_events');
 assert.equal(history[3].subscription,run.id);
 assert.equal(history.at(-1).conversation_id,'session');
 await p.evaluate(()=>fake.dispatchEvent(new Event('close')));
 assert.match(await status(),/Disconnected/);
 await p.click('#hvClose');
 assert.equal(await reply({type:'event',event:{type:'run-end'}}),false);
 assert.equal((await sent()).length,5);
 await p.click('#haloMic');
 await p.evaluate(()=>haloVoiceBack());
 assert.equal(await p.evaluate(()=>stopped),1);
 assert.equal(await p.locator('#haloTalk').isVisible(),false);
 assert.equal(await p.locator('#hvInput').inputValue(),'');
 const speak=async words=>{
   await p.click('#haloMic');
   assert.equal(await p.getAttribute('#haloMic','data-phase'),'listening');
   assert.equal(await p.isVisible('#haloTalk'),false);
   await p.evaluate(w=>{haloVoiceResult('synthetic',w,'ok');haloVoiceResult('synthetic',w,'ok')},words);
 };
 await speak('Please put the heating on to boost.');
 await list([pipeline]);
 assert.equal((await sent()).at(-1).input.text,'Boost the heating for one hour');
 assert.equal((await sent()).at(-1).end_stage,'intent');
 await reply({type:'event',event:{type:'intent-end',data:{intent_output:{conversation_id:'private',response:{speech:{plain:{speech:'Boost is off'}}}}}}});
 assert.match(await status(),/No fresh boost reading/);
 assert.match(await status(),/Boost is off/);
 assert.match(await p.textContent('#hvTiming'),/Setup .*HA/);
 const count=(await sent()).length;
 await speak('Check heating boost status');
 assert.match(await status(),/can’t confirm/);
 await p.evaluate(()=>{
   const [,boost,,,gateway,report]=salusIndicators;
   haStates[boost]={state:'off'};haStates[gateway]={state:'on'};haStates[report]={state:new Date().toISOString()};
 });
 await speak('Is the boost on?');
 assert.equal(await status(),'Heating boost is off.');
 assert.equal((await sent()).length,count);
 await speak('Put the boost on');
 assert.equal((await sent()).at(-1).input.text,'Boost the heating for one hour');
 assert.equal((await sent()).at(-1).conversation_id,undefined);
 await reply({type:'event',event:{type:'intent-end',data:{intent_output:{response:{speech:{plain:{speech:'Started'}}}}}}});
 assert.match(await status(),/still reports off/);
 await speak('Cancel boost');
 assert.equal((await sent()).at(-1).input.text,'Cancel the heating boost');
 await reply({type:'event',event:{type:'run-end'}});
 const n=(await sent()).length;
 for(const words of ['Do not turn on boost','boost the heating for two hours','show the camera on TV','when did the doorbell ring','resume the TV']){
   await speak(words);assert.equal((await sent()).length,n);
 }
 await speak('When was the heating last on?');
 const h=(await sent()).at(-1);
 assert.equal(h.type,'history/history_during_period');assert.equal(h.entity_ids.length,1);assert.ok(h.no_attributes);
 await reply({type:'result',success:true,result:{[h.entity_ids[0]]:[{s:'on'},{s:'off',lu:Date.now()/1000-300}]}});
 assert.match(await status(),/cycle ended/);
 await speak('When was heating last on');
 await reply({type:'result',success:true,result:{[h.entity_ids[0]]:[{s:'on'},{s:'unknown'},{s:'off',lu:Date.now()/1000-300}]}});
 assert.match(await status(),/couldn’t confirm/);
 await p.evaluate(()=>{
   haStates={'media_player.mock_chromecast_remote':{state:'playing',attributes:{supported_features:1,friendly_name:'Fixture'}},
   'camera.doorbell':{state:'idle',attributes:{viewer_card:true}},'event.doorbell_event':{state:new Date().toISOString(),attributes:{event_type:'ring'}}};
   window.openEufyOverlay=o=>window.shown=o.mode;
 });
 await speak('When did the doorbell ring?');assert.match(await status(),/reported a ring/);
 await speak('Show doorbell recordings');
 assert.equal(await p.evaluate(()=>window.shown),undefined);
 await p.click('#hvConfirm');assert.equal(await p.evaluate(()=>window.shown),'recordings');
 await speak('Pause the TV');
 await p.evaluate(()=>haStates['media_player.mock_chromecast_remote'].state='paused');
 await p.click('#hvConfirm');assert.deepEqual((await sent()).slice(n).map(m=>m.type),[h.type,h.type]);
 await p.evaluate(()=>haStates['media_player.mock_chromecast_remote'].state='playing');
 await speak('Pause the TV');await p.click('#hvConfirm');
 assert.equal((await sent()).at(-1).service,'media_pause');
 assert.deepEqual((await sent()).slice(n).map(m=>m.type),[h.type,h.type,'call_service']);
 await reply({type:'result',success:true});
 await p.evaluate(()=>{
   HaloSpeech.say=(token,words)=>window.spoken=words;
   window.Audio=class {constructor(url){window.audioUrl=url} play(){return Promise.resolve()} pause(){window.paused=true} load(){} removeAttribute(){}};
   window.haStoredUrl=()=> 'https://fixture.ui.nabu.casa';
 });
 await speak('When was heating last on');
 await reply({type:'result',success:true,result:{}});
 assert.match(await p.evaluate(()=>spoken),/couldn’t confirm/);
 await p.evaluate(()=>haloSpoken('synthetic',true));
 await speak('Turn on boost');
 assert.equal((await sent()).at(-1).input.text,'Boost the heating for one hour');
 await reply({type:'event',event:{type:'intent-end',data:{intent_output:{}}}});
 await p.evaluate(()=>{haloVoiceStage('synthetic','play');haloSpoken('synthetic',true)});
 assert.match(await p.textContent('#hvTiming'),/Voice/);
 await speak('Which lights are on?');
 assert.equal((await sent()).at(-1).end_stage,'tts');
 await reply({type:'event',event:{type:'intent-end',data:{intent_output:{response:{speech:{plain:{speech:'Test audio'}}}}}}});
 await reply({type:'event',event:{type:'tts-end',data:{tts_output:{url:'/api/tts_proxy/example.mp3'}}}});
 await reply({type:'event',event:{type:'run-end'}});
 assert.equal(await p.evaluate(()=>audioUrl),'https://fixture.ui.nabu.casa/api/tts_proxy/example.mp3');
 assert.equal(await p.getAttribute('#haloMic','data-phase'),'speaking');
 await p.click('#haloMic');assert.equal(await p.evaluate(()=>window.paused),true);
 await speak('Which lights are off?');
 await reply({type:'event',event:{type:'intent-end',data:{intent_output:{response:{speech:{plain:{speech:'Local fallback'}}}}}}});
 await reply({type:'event',event:{type:'tts-end',data:{tts_output:{url:'https://example.invalid/bad'}}}});
 await reply({type:'event',event:{type:'run-end'}});
 assert.equal(await p.evaluate(()=>spoken),'Local fallback');
 await p.evaluate(()=>{
   haloSpoken('synthetic',true);
   const [,,,,gateway,report]=salusIndicators;
   haStates[gateway]={state:'on'};haStates[report]={state:new Date(Date.now()-3600000).toISOString()};
   haStates[report.replace('sensor.','button.').replace('_last_report','_refresh')]={state:'unknown'};
 });
 const before=(await sent()).length;
 await speak('Put the boost on');
 assert.equal((await sent()).length,before);
 assert.match(await p.textContent('#hvConfirm'),/Refresh thermostat only/);
 await p.click('#hvConfirm');
 const wake=(await sent()).at(-1);
 assert.equal(wake.domain,'button');assert.equal(wake.service,'press');
 assert.match(wake.target.entity_id,/^button\..+_refresh$/);
 await reply({type:'result',success:true});
 assert.match(await status(),/No boost was sent/);
 assert.equal((await sent()).length,before+1);
 await p.evaluate(()=>{haloSpoken('synthetic',true);haStates={};openRoomDetails('Living Room')});
 const fire=p.getByRole('button',{name:'Optimyst fire',exact:true});
 const keys=['power','heat_on','heat_off','flames_up','flames_down'];
 const panel=p.locator('.fire-panel');
 const ir=async()=> (await sent()).filter(m=>m.type==='halo_fire/press');
 const actions=async actions=>{
   await fire.click();
   await p.evaluate(actions=>{
     const m=sent.findLast(x=>x.type==='halo_fire/info');
     fake.dispatchEvent(new MessageEvent('message',{data:JSON.stringify({id:m.id,type:'result',success:true,result:{actions}})}));
   },actions);
 };
 await actions([]);
 assert.equal(await panel.locator('.room-picker-options button:disabled').count(),5);
 await panel.locator('header button').click();
 await actions(keys);
 assert.equal(await panel.locator('.room-picker-options button:enabled').count(),5);
 await panel.getByText('Power toggle',{exact:true}).click();
 await panel.getByText('Cancel',{exact:true}).click();
 assert.equal((await ir()).length,0);
 await panel.getByText('Heat on',{exact:true}).click();
 await p.evaluate(()=>haStatesReady=false);
 await panel.getByText('Confirm Heat on',{exact:true}).click();
 assert.equal((await ir()).length,0);
 await p.evaluate(()=>haStatesReady=true);
 await panel.locator('header button').click();
 await actions(keys);
 await panel.getByText('Flames down',{exact:true}).click();
 await panel.getByText('Confirm Flames down',{exact:true}).click();
 assert.deepEqual((await ir()).map(m=>m.action),['flames_down']);
});

test('Private calendar is display only, honours visibility, and fails closed when stale',()=>{
 const source=fs.readFileSync('family-calendar.js','utf8');
 const vm=require('node:vm');
 const context={window:{},haSocket:{},busy:false,config:{calendars:[{role:'agenda'}]},
   ready:()=>true,errors:new Map(),lastFetch:Date.now(),onDay:()=>true,dayKey:()=>0,
   addDays:(_,days)=>days,eventTime:()=> 'All day',allEvents:()=>[
     {summary:'Visible',calendar:{role:'agenda'}},
     {summary:'Hidden',calendar:{role:'person',calendarVisible:false}},
     {summary:'Excluded',calendar:{role:'other'}}]};
 context.socket=context.haSocket;
 vm.runInNewContext(source.slice(source.indexOf('window.haloPrivateDay='),source.indexOf('function draw(){',source.indexOf('window.haloPrivateDay='))),context);
 assert.deepEqual([...context.window.haloPrivateDay(1)],['All day · Visible']);
 assert.equal(context.window.haloPrivateDay(2),null);
 context.lastFetch-=660000;
 assert.equal(context.window.haloPrivateDay(0),null);
 context.lastFetch=Date.now();context.socket={};
 assert.equal(context.window.haloPrivateDay(0),null);
});

test('Android voice is foreground and on-device only',()=>{
 const source=fs.readFileSync('app/src/main/java/uk/homecinema/launcher/HaloSpeech.java','utf8');
 assert.match(source,/createOnDeviceSpeechRecognizer/);
 assert.doesNotMatch(source,/\.createSpeechRecognizer\(|\.startService\(|EXTRA_PREFER_OFFLINE/);
 assert.match(source,/ticket\.equals\(key\)/);
 assert.match(source,/host\.hasWindowFocus\(\)/);
 assert.match(source,/if \(active != recognizer\) return/);
 assert.match(source,/postDelayed\(timeout, 14000\)/);
});
