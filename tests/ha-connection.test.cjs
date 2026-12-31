const test=require('node:test');
const assert=require('node:assert/strict');
const vm=require('node:vm');
const fs=require('node:fs');
const {webcrypto}=require('node:crypto');
function harness(){
 const timeouts=new Map(),intervals=new Map(),events={},elements=new Map();let timer=0;
 const storage=()=>{const m=new Map();return {getItem:k=>m.get(k)||null,setItem:(k,v)=>m.set(k,v),removeItem:k=>m.delete(k)}};
 const node=id=>{if(!elements.has(id))elements.set(id,{value:'https://example.ui.nabu.casa',classList:{contains:()=>true,toggle(){}},textContent:''});return elements.get(id)};
 const c={URL,URLSearchParams,TextEncoder,Uint8Array,crypto:webcrypto,btoa:s=>Buffer.from(s,'binary').toString('base64'),Date,Map,JSON,
 localStorage:storage(),sessionStorage:storage(),location:{href:'https://example.test/',assign:u=>c.redirect=u},history:{replaceState:(...a)=>c.cleaned=a[2]},
 HA_URL_KEY:'base',HA_CLIENT_ID:'https://example.test/',HA_REDIRECT:'https://example.test/',
 document:{hidden:false,getElementById:node,querySelector:()=>node('query'),querySelectorAll:()=>[],addEventListener:(k,f)=>events[k]=f},
 window:{crypto:webcrypto,dispatchEvent(){},addEventListener:(k,f)=>events[k]=f},Event:class{},
 setTimeout:(f,ms)=>{timeouts.set(++timer,{f,ms});return timer},clearTimeout:id=>timeouts.delete(id),setInterval:(f,ms)=>{intervals.set(++timer,{f,ms});return timer},clearInterval:id=>intervals.delete(id),
 haAccessToken:'synthetic',haSocket:null,haRequestId:1,haVerified:false,haStatesReady:false,haStates:{},haReconnectTimer:null,haRetryCount:0,haHeartbeatTimer:null,haHeartbeatPending:null,haGetStatesRequestId:null,haHeartbeatSent:0,haLastMessageAt:0,haLastPong:0,haDisconnectCount:0,haLastDisconnect:'',
 petHistoryRequestId:null,haHistoryWsId:null,petRegistryRequestId:null,petLockRequestId:null,haBoostRequestId:null,eufyJpegSubscription:null,eufyLiveSubscription:null,eufyWsPending:new Map(),salusTargetRequests:new Map(),haServiceTimers:new Map(),petHistoryLastFetch:Date.now(),BOOST_END_KEY:'boost',salusDraftTarget:null,
 haStoredUrl:()=> 'https://example.ui.nabu.casa',validHaUrl:u=>u.startsWith('https://')?u:null,haProgress:m=>c.progress=m,haSetStage(){},openHaSetup(){},closeHaSetup(){},salusRender(){},renderPets(){},refreshRoomClimate(){},refreshRoomLights(){},eufyTileUpdate(){},eufyObserveDoorEvent(){},petObserveChange(){},petLockStateChanged(){},salusHistoryResult:d=>c.historyResult=d,petHistoryResult(){},petRegistryResult(){},petLockResult(){},salusNotice(){},eufyJpegEvent:d=>c.jpeg=d,eufyLiveEvent:d=>c.live=d,
 haConnectionStatus:ok=>{c.haVerified=ok;if(!ok)c.haStatesReady=false},fetch:async()=>({ok:true,json:async()=>({access_token:'new-synthetic'})})};
 c.WebSocket=class{static OPEN=1;constructor(url){this.url=url;this.readyState=1;this.sent=[]}send(s){this.sent.push(JSON.parse(s))}close(){this.closed=true}message(d){this.onmessage({data:JSON.stringify(d)})}};
 c.window.location=c.location;
 vm.createContext(c);for(const file of ['ha-auth.js','ha-connection.js'])vm.runInContext(fs.readFileSync(file,'utf8'),c);
 return {c,events,timeouts,intervals,connect:()=>{c.connectHaSocket(c.haStoredUrl());return c.haSocket}};
}
test('native OAuth keeps PKCE and stores only pending verification data',async()=>{const {c}=harness();c.window.AndroidLauncher={openAuth:u=>c.native=u};await c.startHaOAuth();const u=new URL(c.native),p=JSON.parse(c.sessionStorage.getItem('ha-oauth-pending'));assert.equal(u.searchParams.get('state'),p.state);assert.equal(u.searchParams.get('code_challenge_method'),'S256');assert.equal(p.verifier.length,128);assert.equal(c.redirect,undefined)});
test('browser OAuth uses same authorization flow',async()=>{const {c}=harness();await c.startHaOAuth();assert.equal(new URL(c.redirect).pathname,'/auth/authorize')});
test('invalid callback state never exchanges credentials and clears callback',async()=>{const {c}=harness();c.location.href+='?code=synthetic&state=wrong#home';c.sessionStorage.setItem('ha-oauth-pending',JSON.stringify({state:'expected',created:Date.now()}));c.fetch=()=>assert.fail('must not fetch');await c.finishHaOAuth();assert.equal(c.cleaned,'/#home');assert.match(c.progress,/verification/)});
test('saved session refresh preserves existing refresh token and opens socket',async()=>{const {c}=harness();c.localStorage.setItem('ha-oauth-session',JSON.stringify({base:c.haStoredUrl(),refresh:'synthetic-refresh'}));await c.resumeHaSession();assert.equal(c.haAccessToken,'new-synthetic');assert.equal(JSON.parse(c.localStorage.getItem('ha-oauth-session')).refresh,'synthetic-refresh');assert.ok(c.haSocket)});
test('authentication and state readiness remain separate; IDs are unique',()=>{const {c,connect}=harness(),ws=connect();ws.message({type:'auth_required'});assert.equal(ws.sent[0].access_token,'synthetic');ws.message({type:'auth_ok'});assert.equal(c.haVerified,true);assert.equal(c.haStatesReady,false);const req=ws.sent.find(x=>x.type==='get_states');assert.equal(new Set(ws.sent.filter(x=>x.id).map(x=>x.id)).size,2);ws.message({type:'result',id:req.id,success:true,result:[]});assert.equal(c.haStatesReady,true)});
test('failed state snapshot retries on current socket only',()=>{const {c,connect,timeouts}=harness(),ws=connect();ws.message({type:'auth_ok'});ws.message({type:'result',id:c.haGetStatesRequestId,success:false});const retry=[...timeouts.values()].find(x=>x.ms===5000);assert.ok(retry);const n=ws.sent.length;connect();retry.f();assert.equal(ws.sent.length,n)});
test('result dispatch consumes pending callback once and routes subscriptions',()=>{const {c,connect}=harness(),ws=connect();let n=0;c.eufyWsPending.set(42,()=>n++);ws.message({type:'result',id:42,success:true});ws.message({type:'result',id:42,success:true});assert.equal(n,1);c.eufyJpegSubscription=43;ws.message({type:'event',id:43});assert.equal(c.jpeg.id,43);c.haHistoryWsId=44;ws.message({type:'result',id:44});assert.equal(c.historyResult.id,44)});
test('replacing socket closes old subscription transport and ignores stale messages',()=>{const {c,connect}=harness(),old=connect(),ws=connect();assert.equal(old.closed,true);old.message({type:'auth_ok'});assert.equal(c.haVerified,false);assert.equal(ws.sent.length,0)});
test('disconnect clears heartbeat, marks states unready and schedules reconnect',()=>{const {c,connect,timeouts,intervals}=harness(),ws=connect();ws.message({type:'auth_ok'});c.haStatesReady=true;ws.onclose({code:1006});assert.equal(intervals.size,0);assert.equal(c.haStatesReady,false);assert.ok([...timeouts.values()].some(t=>t.ms===1500))});
test('rejected auth prevents reconnect with invalid token',()=>{const {c,connect,timeouts}=harness(),ws=connect();ws.message({type:'auth_invalid'});ws.onclose({code:1008});assert.equal(c.haAccessToken,null);assert.equal(timeouts.size,0)});
test('valid callback exchanges PKCE code, saves session and removes callback fields',async()=>{const {c}=harness();c.location.href+='?code=synthetic-code&state=expected&view=home#room';c.sessionStorage.setItem('ha-oauth-pending',JSON.stringify({state:'expected',created:Date.now(),base:c.haStoredUrl(),verifier:'synthetic-verifier'}));let body;c.fetch=async(u,o)=>{body=o.body;return {ok:true,json:async()=>({access_token:'access',refresh_token:'refresh'})}};await c.finishHaOAuth();assert.equal(body.get('code_verifier'),'synthetic-verifier');assert.equal(c.cleaned,'/?view=home#room');assert.equal(c.sessionStorage.getItem('ha-oauth-pending'),null);assert.equal(JSON.parse(c.localStorage.getItem('ha-oauth-session')).refresh,'refresh');assert.ok(c.haSocket)});
test('network failure retains saved session for retry',async()=>{const {c}=harness();const saved=JSON.stringify({base:c.haStoredUrl(),refresh:'synthetic'});c.localStorage.setItem('ha-oauth-session',saved);c.fetch=async()=>{throw Error('offline')};await c.resumeHaSession();assert.equal(c.localStorage.getItem('ha-oauth-session'),saved);assert.match(c.progress,/offline/);assert.equal(c.haSocket,null)});
test('heartbeat waits while hidden and clears matched pong',()=>{const {c,connect,intervals}=harness(),ws=connect();ws.message({type:'auth_ok'});const heartbeat=[...intervals.values()][0].f;const n=ws.sent.length;c.document.hidden=true;heartbeat();assert.equal(ws.sent.length,n);c.document.hidden=false;heartbeat();const id=c.haHeartbeatPending;assert.equal(ws.sent.at(-1).type,'ping');ws.message({type:'pong',id});assert.equal(c.haHeartbeatPending,null)});
test('foreground and online reconnect only when transport is not open',()=>{const {c,connect,events}=harness(),ws=connect();events.online();assert.equal(c.haSocket,ws);ws.readyState=3;events.visibilitychange();assert.notEqual(c.haSocket,ws);assert.equal(ws.closed,true)});

test('late close of a replaced socket cannot cancel the current heartbeat',()=>{
 const {connect,intervals}=harness();
 const old=connect();old.message({type:'auth_ok'});
 const next=connect();next.message({type:'auth_ok'});
 old.onclose({code:1000});
 assert.equal(intervals.size,1);
 [...intervals.values()][0].f();
 assert.equal(next.sent.at(-1).type,'ping');
});
test('resume burst shares a connecting socket and clears prior readiness',()=>{
 const {c,connect,events}=harness();
 const original=connect();original.message({type:'auth_ok'});c.haStatesReady=true;
 const next=connect();next.readyState=0;
 for(let i=0;i<8;i++){events.online();events.visibilitychange()}
 assert.equal(next.closed,undefined);
 assert.equal(c.haSocket,next);
 assert.equal(c.haVerified,false);
 assert.equal(c.haStatesReady,false);
});
test('a session replacement drops previous readings and rejects late snapshots',()=>{
 const {c,connect}=harness();
 const first=connect();first.message({type:'auth_ok'});
 const id=c.haGetStatesRequestId;
 c.haStates={'sensor.before':{state:'20'}};
 const next=connect();
 first.message({type:'result',id,success:true,result:[{entity_id:'sensor.before'}]});
 assert.equal(Object.keys(c.haStates).length,0);
 next.message({type:'auth_ok'});
 next.message({type:'result',id:c.haGetStatesRequestId,success:true,result:[{entity_id:'sensor.after'}]});
 assert.deepEqual(Object.keys(c.haStates),['sensor.after']);
});

test('one foreground probe survives a delayed old pong and never replays controls',()=>{
 const {connect,c,events,timeouts,intervals}=harness(),ws=connect();
 ws.message({type:'auth_ok'});
 ws.message({type:'result',id:c.haGetStatesRequestId,success:true,result:[]});
 [...intervals.values()][0].f();
 const old=c.haHeartbeatPending,n=ws.sent.length;
 for(let i=0;i<5;i++){events.visibilitychange();events.online()}
 assert.deepEqual(ws.sent.slice(n).map(x=>x.type),['ping']);
 ws.message({type:'pong',id:old});
 const check=[...timeouts.values()].find(x=>x.ms===15000);
 ws.message({type:'pong',id:c.haHeartbeatPending});
 check.f();
 assert.equal(c.haSocket,ws);
});
test('silent resume is retired once even if close never arrives',()=>{
 const {c,connect,events,timeouts}=harness(),ws=connect();
 ws.message({type:'auth_ok'});events.online();
 [...timeouts.values()].find(x=>x.ms===15000).f();
 assert.equal(c.haSocket,null);assert.equal(c.haVerified,false);
 ws.onclose({code:1006});assert.equal(c.haDisconnectCount,1);
 const retry=[...timeouts.values()].find(x=>x.ms===1500);
 retry.f();const current=c.haSocket;
 ws.message({type:'auth_ok'});assert.equal(c.haVerified,false);
 assert.notEqual(current,ws);assert.deepEqual(current.sent,[]);
});
test('missing snapshot has a deadline and hidden sockets get a new chance on wake',()=>{
 const {c,connect,events,timeouts}=harness(),ws=connect();
 ws.message({type:'auth_ok'});const old=c.haGetStatesRequestId;
 c.document.hidden=true;
 [...timeouts.values()].find(x=>x.ms===25000).f();assert.equal(c.haSocket,ws);
 c.document.hidden=false;events.visibilitychange();
 assert.notEqual(c.haGetStatesRequestId,old);
 ws.message({type:'result',id:old,success:true,result:[]});assert.equal(c.haStatesReady,false);
 ws.message({type:'pong',id:c.haHeartbeatPending});
 [...timeouts.values()].find(x=>x.ms===25000).f();assert.equal(c.haSocket,null);
});
test('expired access can refresh only once before a successful snapshot',async()=>{
 const {connect,c}=harness(),ws=connect();
 c.localStorage.setItem('ha-oauth-session',JSON.stringify({base:c.haStoredUrl(),refresh:'sample'}));
 ws.message({type:'auth_invalid'});await new Promise(setImmediate);
 assert.ok(c.haSocket&&c.haSocket!==ws);
 c.haSocket.message({type:'auth_invalid'});await new Promise(setImmediate);
 assert.equal(c.haAccessToken,null);
});
test('connection summary excludes server text, address, token and device payloads',()=>{
 const {connect,c}=harness(),ws=connect();
 ws.message({type:'auth_ok'});
 assert.match(c.haTransportSummary(),/Waiting for device data/);
 ws.message({type:'result',id:c.haGetStatesRequestId,success:true,result:[{entity_id:'sensor.sample'}]});
 assert.match(c.haTransportSummary(),/Live data loaded/);
 ws.onclose({code:1006,reason:'private message'});
 const summary=c.haTransportSummary();
 assert.match(summary,/Interruptions 1 · WebSocket closed \(1006\)/);
 assert.doesNotMatch(summary,/private|synthetic|example|sample/);
});
test('late refresh cannot replace a new session',async()=>{
 const {c}=harness(),key='ha-oauth-session';
 c.localStorage.setItem(key,JSON.stringify({base:c.haStoredUrl(),refresh:'sample'}));
 const pending=c.resumeHaSession();
 c.localStorage.setItem(key,JSON.stringify({base:c.haStoredUrl(),refresh:'replacement'}));
 await pending;
 assert.equal(c.haSocket,null);
 assert.equal(JSON.parse(c.localStorage.getItem(key)).refresh,'replacement');
});
