const {dashboardSource}=require('./helpers/dashboard-source.cjs');
const {readFileSync}=require('node:fs');
const {test}=require('node:test');
const assert=require('node:assert/strict');
const vm=require('node:vm');

const html=dashboardSource('index.html');
const liveSource=html.slice(html.indexOf('/* DEV live view:'),html.indexOf('let eufyAbort=',html.indexOf('/* DEV live view:'))).replace("document.addEventListener('visibilitychange',()=>{if(document.hidden)eufyStopLive()});",'');
assert.ok(liveSource.includes('eufyRtcReady'), 'DEV WebRTC implementation must exist');
const stateSource=html.slice(html.indexOf('let eufyWaitingForStates=false;'),html.indexOf('async function loadEufyRecordings',html.indexOf('let eufyWaitingForStates=false;')));

test('all inline scripts parse without JavaScript errors',()=>{
 const scripts=[...html.matchAll(/<script(?: [^>]*)?>([\s\S]*?)<\/script>/g)];
 assert.ok(scripts.length>=2);
 for(const [i,s] of scripts.entries())assert.doesNotThrow(()=>new vm.Script(s[1],{filename:'inline-'+i+'.js'}));
});
test('Halo version and original snapshot path preserved',()=>{
 assert.match(html,/<div class="footer"><span data-web-version="(\d+\.\d+(?:\.\d+)?)">Halo Web v\1<\/span>/);
 assert.match(html,/id="eufyLiveVideo"/);
 assert.match(html,/id="eufyCameraSelect"/);
 assert.match(html,/async function refreshEufySnapshot\(\)/);
 assert.match(html,/eufyJpegFirstFrame\(entity\)/);
 assert.match(html,/type:'eufy_viewer\/watch',entity_id:entity,transport:'jpeg'/);
});
test('recordings use installed authenticated WebSocket metadata and HTTP signed playback',()=>{
 assert.ok(html.includes("type:'eufy_viewer/launcher_events'"));
 assert.ok(html.includes("type:'eufy_viewer/launcher_thumbnail'"));
 assert.ok(html.includes("eufyApi(path,{method:'POST',signal})"));
});


function harness(dev=false,entity='camera.driveway',friendly_name,statesReady=true,viewer_card=false){
 const sent=[],elements={};
 let now=100000,heartbeat=null,retryTimer=null;
 class Clock extends Date{static now(){return now}}
 const advance=(ms)=>{now+=ms;heartbeat?.()};
 const fireRetry=()=>{const action=retryTimer;retryTimer=null;action?.()};
 const classes=hidden=>({hidden,add(x){if(x==='hidden')this.hidden=true},remove(x){if(x==='hidden')this.hidden=false},contains(x){return x==='hidden'&&this.hidden}});
 for(const id of ['eufyLiveButton','eufyLiveVideo','eufyStill','eufyStillPlaceholder','eufyMeta','eufyOverlay']){
  elements[id]={textContent:'',classList:classes(id!=='eufyOverlay'),
   pause(){},play(){return Promise.resolve()},srcObject:null,
   requestVideoFrameCallback(cb){this.paint=cb;return 2},
   cancelVideoFrameCallback(){this.paint=null}};
 }
 const document={getElementById(id){assert.ok(elements[id],id);return elements[id]},hidden:false};
 const events={};const win={addEventListener(name,fn){events[name]=fn}};
 const haSocket={readyState:1,send(s){sent.push(JSON.parse(s))}};
 const WebSocket={OPEN:1};
 const haStates={[entity]:{attributes:{viewer_webrtc:true,viewer_dev_bridge:dev,friendly_name,viewer_card}}};
 class Peer{constructor(){this.connectionState='new';Peer.last=this}addTransceiver(){}
  async createOffer(){return {sdp:'offer-test'}}
  async setLocalDescription(x){this.localDescription=x}
  async setRemoteDescription(x){this.remoteDescription=x}
  async addIceCandidate(x){this.lastCandidate=x}
  close(){this.closed=true}}
 class MediaStream{constructor(){this.tracks=[]}addTrack(t){this.tracks.push(t)}getTracks(){return this.tracks}}
 const deps={document,WebSocket,haSocket,haStates,haStatesReady:statesReady,window:win,eufyMode:'live',eufyWsPending:new Map(),haVerified:true,
  RTCPeerConnection:Peer,MediaStream,eufyCameraEntity:()=>entity,
  eufyBattery:()=> '46%',eufyStopJpeg:()=>{},
  eufyWsCommand:async x=>{sent.push(x);return {success:true,result:{accepted:true}}},
  setInterval:fn=>{heartbeat=fn;return 1},clearInterval:()=>{heartbeat=null},
  setTimeout:fn=>{retryTimer=fn;return 2},clearTimeout:()=>{retryTimer=null},Date:Clock};
 const fn=new Function(...Object.keys(deps),
  "let haRequestId=900;"+liveSource+stateSource+
  ';return {start:eufyStartLive,event:eufyLiveEvent,stop:eufyStopLive,id:()=>eufyLiveSubscription,pending:()=>eufyLiveAwaitingStates,setReady:value=>{haStatesReady=value}};');
 return {api:fn(...Object.values(deps)),sent,elements,Peer,advance,fireRetry,fireState:()=>events['home-states-updated']?.()};
}
test('live doorbell waits for HA camera states and resumes without duplicate wake requests',()=>{
 const {api,sent,elements,fireState}=harness(true,'camera.doorbell_dev','Doorbell',false);
 api.start();
 assert.equal(sent.filter(s=>s.type==='eufy_viewer/watch').length,0,'do not attempt a camera session before HA states load');
 assert.match(elements.eufyMeta.textContent,/Waiting for Home Assistant/);
 assert.equal(api.pending(),true);
 api.setReady(true);fireState();
 assert.equal(sent.filter(s=>s.type==='eufy_viewer/watch').length,1,'start one camera session when HA entities arrive');
 fireState();
 assert.equal(sent.filter(s=>s.type==='eufy_viewer/watch').length,1,'repeated state events must not launch duplicate streams');
 api.stop();
});
test('WebRTC offers, accepts a displayed frame, and unsubscribes on stop',async()=>{
 const {api,sent,elements,Peer}=harness();
 api.start();
 assert.equal(sent.find(x=>x.type==='eufy_viewer/watch')?.transport,'webrtc');
 api.event({event:{type:'ready',fallback:true,ice_servers:[]}});
 for(let i=0;i<10;i++)await Promise.resolve();
 assert.equal(sent.find(x=>x.type==='eufy_viewer/signal'&&x.offer)?.offer,'offer-test');
 assert.ok(Peer.last);
 Peer.last.ontrack?.({track:{stop(){}}});
 await Promise.resolve();
 assert.equal(elements.eufyLiveVideo.classList.hidden,false,'video must be visible to paint');
 api.event({event:{type:'answer',sdp:'answer-test'}});
 api.event({event:{type:'tick',sequence:1}});
 elements.eufyLiveVideo.paint?.();
 for(let i=0;i<4;i++)await Promise.resolve();
 assert.equal(sent.find(x=>x.type==='eufy_viewer/ack')?.sequence,1);
 api.stop();
 assert.ok(sent.some(x=>x.type==='unsubscribe_events'));
 assert.ok(Peer.last.closed);
});
test('bridge fallback moves from WebRTC to authenticated JPEG on same lease',async()=>{
 const {api,sent,elements}=harness();
 api.start();
 const id=api.id();
 api.event({event:{type:'fallback'}});
 assert.equal(api.id(),id,'fallback must retain same viewer subscription');
 api.event({event:{type:'frame',jpeg:'/9j/',sequence:1}});
 assert.equal(typeof elements.eufyStill.onload,'function');
 elements.eufyStill.onload();
 for(let i=0;i<4;i++)await Promise.resolve();
 assert.ok(sent.some(x=>x.type==='eufy_viewer/ack'&&x.subscription===id&&x.sequence===1));
 api.stop();
});

test('stalled JPEG fallback retries a fresh owner after seven seconds, maximum twice',()=>{
 const {api,sent,elements,advance,fireRetry}=harness();
 api.start();
 let id=api.id();
 api.event({event:{type:'fallback'}});
 assert.equal(api.id(),id,'must initially retain existing viewer on JPEG fallback');
 advance(7001);
 assert.match(elements.eufyMeta.textContent,/Retry 1\/2/);
 assert.equal(sent.filter(x=>x.type==='eufy_viewer/watch').length,1);
 fireRetry();
 assert.equal(sent.filter(x=>x.type==='eufy_viewer/watch').length,2,'retry must create a fresh viewer');
 id=api.id();
 api.event({event:{type:'fallback'}});
 advance(7001);
 assert.match(elements.eufyMeta.textContent,/Retry 2\/2/);
 fireRetry();
 assert.equal(sent.filter(x=>x.type==='eufy_viewer/watch').length,3);
 api.event({event:{type:'fallback'}});
 advance(7001);
 assert.match(elements.eufyMeta.textContent,/stopped/);
 fireRetry();
 assert.equal(sent.filter(x=>x.type==='eufy_viewer/watch').length,3,'must never retry indefinitely');
 api.stop();
});
test('JPEG fallback that delivers a frame does not prematurely restart camera session',async()=>{
 const {api,sent,elements,advance}=harness();
 api.start();const id=api.id();api.event({event:{type:'fallback'}});
 api.event({event:{type:'frame',jpeg:'/9j/',sequence:1}});
 elements.eufyStill.onload();
 await Promise.resolve();await Promise.resolve();
 advance(7001);
 assert.equal(api.id(),id,'JPEG playback should retain a healthy existing lease');
 assert.equal(sent.filter(x=>x.type==='eufy_viewer/watch').length,1);
 api.stop();
});

test('dashboard can choose a second HA Eufy camera without changing the original',()=>{
 const start=html.indexOf('let eufySelectedCamera=null;');
 const end=html.indexOf('let eufyTileFrameAt=',start);
 assert.ok(start>=0&&end>start,'source selection script exists');
 const source=html.slice(start,end);
 const haStates={
  'camera.front_door':{attributes:{viewer_card:true,friendly_name:'Front Door'}},
  'camera.front_door_2':{attributes:{viewer_card:true,friendly_name:'Front Door DEV'}}
 };
 const selection={value:'',hidden:true,options:[],
  replaceChildren(){this.options=[]},
  appendChild(option){this.options.push(option)}};
 const field={textContent:'',classList:{add(){},remove(){}},replaceChildren(){}};
 const elements={eufyCameraSelect:selection,eufyRecordingGrid:field,eufyRecordingNote:field,
  eufyStill:field,eufyStillPlaceholder:field};
 const document={getElementById(id){return elements[id]},createElement(){return {value:'',textContent:''}}};
 let restarted=0;
 const deps={haStates,document,eufyStopLive(){},eufyStopJpeg(){},eufyAbort:null,
  closeEufyPlayer(){},eufyClearThumbs(){},eufyMode:'live',eufySetMode(mode){assert.equal(mode,'live');restarted++}};
 const fn=new Function(...Object.keys(deps),source+
  ';return {selected:eufyCameraEntity,options:eufyCameraOptions,changed:eufyCameraChanged};');
 const api=fn(...Object.values(deps));
 assert.equal(api.selected(),'camera.front_door','original is preserved by default');
 api.options();assert.equal(selection.hidden,false);
 assert.deepEqual(selection.options.map(x=>x.value),['camera.front_door','camera.front_door_2']);
 assert.equal(selection.options[1].title,'Front Door DEV');
 selection.value='camera.front_door_2';api.changed();
 assert.equal(api.selected(),'camera.front_door_2');
 assert.equal(restarted,1,'switch initiates only the chosen camera session');
});

test('doorbell without a viewer card stays on JPEG',()=>{
 for(const [entity,name] of [['camera.doorbell'],['camera.front_door'],['camera.entry','Doorbell']]){
  const {api,sent,advance,fireRetry}=harness(false,entity,name);
  api.start();
  advance(25001);
  fireRetry();
  assert.deepEqual(sent.filter(x=>x.type==='eufy_viewer/watch').map(x=>[x.entity_id,x.transport]),[[entity,'jpeg'],[entity,'jpeg']]);
  api.stop();
 }
});

test('DEV camera starts authenticated live JPEG and releases its lease',()=>{const {api,sent,elements}=harness(true);api.start();assert.equal(sent[0].transport,'jpeg');api.event({event:{type:'frame',jpeg:'/9j/',sequence:1}});elements.eufyStill.onload();assert.match(elements.eufyMeta.textContent,/Live JPEG/);api.stop();assert.ok(sent.some(x=>x.type==='unsubscribe_events'));});



test('one physical doorbell hides duplicate while a future camera restores selector',()=>{
 const source=html.slice(html.indexOf('let eufySelectedCamera=null;'),html.indexOf('let eufyTileFrameAt='));
 const haStates={'camera.doorbell':{attributes:{viewer_card:true}},'camera.doorbell_dev':{attributes:{viewer_card:true,viewer_dev_bridge:true}}};
 const select={options:[],replaceChildren(){this.options=[]},appendChild(x){this.options.push(x)}};
 const document={getElementById(){return select},createElement(){return {}}};
 const api=new Function('haStates','document',source+';return {choices:eufyCameraChoices,options:eufyCameraOptions,selected:eufyCameraEntity}') (haStates,document);
 api.options();assert.deepEqual(api.choices(),['camera.doorbell_dev']);assert.equal(select.hidden,true);assert.equal(select.options[0].textContent,'Doorbell');
 haStates['camera.garden']={attributes:{viewer_card:true,friendly_name:'Garden'}};api.options();assert.equal(select.hidden,false);assert.equal(select.options.length,2);assert.equal(api.selected(),'camera.doorbell_dev');
});
test('single-step connection keeps PKCE and uses isolated native login when available',()=>{
 assert.ok(!html.includes('Verify live thermostat'));assert.ok(!html.includes('onclick="saveHaAddress()"'));
 assert.ok(html.includes('localStorage.setItem(HA_URL_KEY,base)'));assert.ok(html.includes('window.AndroidLauncher.openAuth(u.href)'));assert.ok(html.includes("code_challenge_method:'S256'"));
});

test('advertised doorbell can recover from zero JPEG frames on one alternate lease',()=>{
 const {api,sent,advance,fireRetry}=harness(false,'camera.doorbell','Doorbell',true,true);
 api.start();
 advance(25001);fireRetry();
 assert.deepEqual(sent.map(s=>s.type),['eufy_viewer/watch','unsubscribe_events','eufy_viewer/watch']);
 assert.equal(sent[1].subscription,sent[0].id);
 assert.equal(sent[2].transport,'webrtc');
 api.event({event:{type:'ended'}});
 fireRetry();
 assert.equal(sent.at(-1).transport,'jpeg');
 api.stop();
});

test('zero-based JPEG sequence is presented and acknowledged once',()=>{
 const {api,sent,elements}=harness(true);
 api.start();
 const event={event:{type:'frame',jpeg:'/9j/',sequence:0}};
 api.event(event);elements.eufyStill.onload();api.event(event);
 assert.equal(sent.filter(s=>s.type==='eufy_viewer/ack'&&s.sequence===0).length,1);
 api.stop();
});
