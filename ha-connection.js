// Synchronous dashboard script. Only the current transport owns the heartbeat.
let haLastMessageAt=0,haRefreshAttempted=false;
// On-demand and memory-only. Never include a URL, entity, message or server reason.
function haTransportSummary(){
 const state=haVerified?(haStatesReady?'Live data loaded':'Waiting for device data'):
  haAccessToken?'Reconnecting':haRestoreStatus||'Disconnected';
 const age=haLastMessageAt?Math.max(0,Math.floor((Date.now()-haLastMessageAt)/1000)):null;
 return [state,age===null?'':('Last message '+age+'s ago'),
  haDisconnectCount?('Interruptions '+haDisconnectCount+' · '+haLastDisconnect):''].filter(Boolean).join(' · ');
}
function connectHaSocket(base){
 clearInterval(haHeartbeatTimer);haHeartbeatTimer=null;haHeartbeatPending=null;petHistoryRequestId=null;haHistoryWsId=null;haGetStatesRequestId=null;
 if(haReconnectTimer){clearTimeout(haReconnectTimer);haReconnectTimer=null}if(haSocket)haSocket.close();
 const ws=new WebSocket(base.replace(/^https:/,'wss:')+'/api/websocket');haSocket=ws;
 let deadline,probe,subscription,reason='',failed=false;
 // State and command observers remain synchronous. Coalesce only redraws.
 let paint=null,dirty=0;
 function renderChanges(){
  if(!dirty||haSocket!==ws||failed||document.hidden)return;
  const flags=dirty;dirty=0;
  if((flags&1)&&typeof eufyTileUpdate==='function')eufyTileUpdate();
  if(flags&2)refreshRoomClimate();
  if(flags&4)refreshRoomLights();
  renderPets();salusRender();
 }
 function queueChanges(id){
  dirty|=8;
  if(id.startsWith('sensor.'))dirty|=3;
  if(id.startsWith('camera.'))dirty|=1;
  if(id.startsWith('light.'))dirty|=4;
  if(document.hidden||paint!==null)return;
  if(typeof requestAnimationFrame!=='function'){renderChanges();return}
  paint=requestAnimationFrame(()=>{paint=null;renderChanges()});
 }
 function fail(message){
  if(haSocket!==ws||failed)return;
  failed=true;reason=message;
  ws.close();
  // A half-open network can delay the close event for many seconds.
  disconnected({code:1006});
 }
 function ping(){
  haHeartbeatPending=haRequestId++;haHeartbeatSent=Date.now();
  try{ws.send(JSON.stringify({id:haHeartbeatPending,type:'ping'}));return true}
  catch{fail('Heartbeat send failed');return false}
 }
 function snapshot(){
  haGetStatesRequestId=haRequestId++;
  try{ws.send(JSON.stringify({id:haGetStatesRequestId,type:'get_states'}))}
  catch{fail('Snapshot send failed');return}
  clearTimeout(deadline);
  deadline=setTimeout(()=>{
   if(haSocket!==ws||haGetStatesRequestId===null)return;
   if(document.hidden){haGetStatesRequestId=null;return}
   fail('Device snapshot timed out');
  },25000);
 }
 ws.haloSuspend=()=>{
  clearTimeout(probe);probe=null;
  haHeartbeatPending=null;
 };
 ws.haloResume=()=>{
  if(document.hidden||!haVerified||probe||failed||haSocket!==ws)return;
  renderChanges();
  if(!ping())return;
  const id=haHeartbeatPending;
  const timer=setTimeout(()=>{
   if(probe!==timer)return;
   probe=null;
   if(!document.hidden&&haSocket===ws&&haHeartbeatPending===id)fail('Resume probe timed out');
  },15000);probe=timer;
  if(!haStatesReady&&haGetStatesRequestId===null)snapshot();
 };
 // Do not expose the previous session's snapshot during the authentication gap.
 haStates={};
 if(haVerified || haStatesReady)haConnectionStatus(false);
 const timeout=setTimeout(()=>{if(haSocket===ws&&!haVerified)fail('Authentication timed out')},20000);
 ws.onmessage=e=>{if(haSocket!==ws||failed)return;haLastMessageAt=Date.now();const data=JSON.parse(e.data);
 if(window.haloVoiceReceive && window.haloVoiceReceive(ws,data))return;
 
 if(data.type==='auth_required'){
  try{ws.send(JSON.stringify({type:'auth',access_token:haAccessToken}))}
  catch{fail('Authentication send failed');return}
 }
 if(data.type==='auth_ok'){clearTimeout(timeout);haConnectionStatus(true);haSetStage('haStepLive','③ Home Assistant authenticated ✓ · loading live data');haLastPong=Date.now();haHeartbeatPending=null;
 clearInterval(haHeartbeatTimer);
 haHeartbeatTimer=setInterval(()=>{
  if(haSocket!==ws||ws.readyState!==WebSocket.OPEN||!haVerified||document.hidden||probe)return;
  if(haHeartbeatPending!==null){
   if(Date.now()-haHeartbeatSent<=45000)return;
   if(Date.now()-haLastMessageAt>45000){fail('Heartbeat timed out');return}
  }
  ping();
 },30000);
 subscription=haRequestId++;
 try{ws.send(JSON.stringify({id:subscription,type:'subscribe_events',event_type:'state_changed'}))}
 catch{fail('Subscription send failed');return}
 snapshot();haProgress('Authenticated ✓ · Reading thermostat…')}
 // A current subscription event demonstrates incoming traffic. Keep the
 // outstanding ping for the normal heartbeat check if the pong is delayed.
 if(probe&&data.type==='event'&&data.id===subscription&&data.event?.event_type==='state_changed'){
  clearTimeout(probe);probe=null;
 }
 if(data.type==='pong'&&data.id===haHeartbeatPending){haLastPong=Date.now();haHeartbeatPending=null;clearTimeout(probe);probe=null}
 if(data.type==='result'&&data.id===subscription&&!data.success){fail('State subscription rejected');return}
 if(data.type==='auth_invalid'){haAccessToken=null;
  if(!haRefreshAttempted){
   let saved;
   try{saved=JSON.parse(localStorage.getItem('ha-oauth-session')||'null')}catch{}
   if(saved?.base===base&&saved.refresh){
    haRefreshAttempted=true;
    fail('Session expired');
    resumeHaSession();
    return;
   }
  }
  fail('Session rejected');haSetStage('haStepLive','Connection failed');return;
 }
 if(data.type==='event'&&eufyJpegSubscription!==null&&data.id===eufyJpegSubscription){eufyJpegEvent(data)}
 if(data.type==='event'&&eufyLiveSubscription!==null&&data.id===eufyLiveSubscription){eufyLiveEvent(data)}
 if(data.type==='result'&&eufyWsPending.has(data.id)){const cb=eufyWsPending.get(data.id);eufyWsPending.delete(data.id);cb(data)}
 if(data.type==='result'&&data.id===haHistoryWsId){salusHistoryResult(data)}
 if(data.type==='result'&&data.id===petHistoryRequestId){petHistoryResult(data)}
 if(data.type==='result'&&data.id===petRegistryRequestId){petRegistryResult(data)}
 if(data.type==='result'&&data.id===petLockRequestId){petLockResult(data)}
 if(data.type==='result'&&salusTargetRequests.has(data.id)){const sequence=salusTargetRequests.get(data.id);salusTargetRequests.delete(data.id);if(!data.success&&sequence===salusTargetSequence){salusDraftTarget=null;salusRender()}}
 if(data.type==='result'&&data.id===haBoostRequestId){if(!data.success){boostEnd=0;localStorage.removeItem(BOOST_END_KEY)}haBoostRequestId=null;document.getElementById('salusBoost').disabled=false}
 if(data.type==='result'&&haServiceTimers.has(data.id)){clearTimeout(haServiceTimers.get(data.id));haServiceTimers.delete(data.id);salusNotice(data.success?'Command accepted ✓ · checking thermostat state':'Home Assistant rejected command: '+(data.error?.message||'unknown error'),6500)}
 if(data.type==='event'&&data.event?.event_type==='state_changed'){const change=data.event.data;if(change?.new_state){if(change.entity_id==='binary_sensor.brereton_ds_boost'&&change.new_state.state==='off'){boostEnd=0;localStorage.removeItem(BOOST_END_KEY)}haStates[change.entity_id]=change.new_state;window.dispatchEvent(new Event('home-states-updated'));eufyObserveDoorEvent(change);petObserveChange(change);if(change.entity_id.startsWith("lock.conservatory_"))petLockStateChanged();if(change.entity_id==='climate.brereton_ds'&&salusDraftTarget!=null&&Number(change.new_state.attributes?.temperature)===salusDraftTarget){clearTimeout(salusDebounceTimer);salusDraftTarget=null;salusNotice('Target confirmed ✓',2500)}queueChanges(change.entity_id)}}
 if(data.type==='result'&&data.id===haGetStatesRequestId){
 clearTimeout(deadline);haGetStatesRequestId=null;
 if(!data.success||!Array.isArray(data.result)){haProgress('Connected, but device states could not be loaded. Retrying…');haSetStage('haStepLive','③ Connected ✓ · retrying device states');setTimeout(()=>{if(haSocket===ws&&ws.readyState===WebSocket.OPEN&&!haStatesReady&&haGetStatesRequestId===null)snapshot()},5000);return}

 dirty=0;haStates=Object.fromEntries(data.result.map(x=>[x.entity_id,x]));haStatesReady=true;haRefreshAttempted=false;haRetryCount=0;haConnectionStatus(true);if(typeof eufyTileUpdate==='function')eufyTileUpdate();refreshRoomClimate();refreshRoomLights();renderPets();if(Date.now()-petHistoryLastFetch>300000)setTimeout(petLoadHistory,1500);if(haStates['binary_sensor.brereton_ds_boost']?.state==='off'){boostEnd=0;localStorage.removeItem(BOOST_END_KEY)}
 const entity=data.result.find(x=>x.entity_id==='climate.brereton_ds');
 if(!entity||['unknown','unavailable'].includes(entity.state)){haProgress('Home Assistant connected ✓ · thermostat currently unavailable');haSetStage('haStepLive','③ Connected ✓ · thermostat unavailable');closeHaSetup();salusRender();return}
 const temp=entity.attributes.current_temperature;const target=entity.attributes.temperature;
 haProgress('Live connection verified ✓ · Brereton DS '+(temp??'—')+'°C · target '+(target??'—')+'°C');
 haSetStage('haStepLive','Connected');closeHaSetup();salusRender();if(!document.getElementById('salusOverlay').classList.contains('hidden'))salusHistory(document.getElementById('salusHistoryPeriod').value);
 const pills=document.querySelectorAll('.offline-pill');if(pills[0])pills[0].textContent='Connected';
 const small=document.querySelector('.salus-strip small');
 }
 };
 ws.onerror=()=>fail('WebSocket network error');
 ws.onclose=disconnected;
 function disconnected(event){
 clearTimeout(timeout);clearTimeout(deadline);clearTimeout(probe);
 if(haSocket!==ws)return;
 clearInterval(haHeartbeatTimer);haHeartbeatTimer=null;haHeartbeatPending=null;
 haSocket=null;haStates={};haDisconnectCount++;
 haLastDisconnect=reason||('WebSocket closed ('+event.code+')');
 haConnectionStatus(false,haAccessToken?'Home Assistant connection lost. Reconnecting automatically…':'Session ended. Check your saved sign-in.');
 if(haAccessToken){
  const delay=Math.min(30000,1500*Math.pow(2,Math.min(haRetryCount++,4)));
  haReconnectTimer=setTimeout(()=>{
   if(!document.hidden&&haAccessToken&&!haSocket)connectHaSocket(base);
  },delay);
 }
 }
}
function resumeHaTransport(){
 if(document.hidden||!haStoredUrl())return;
 if(!haAccessToken){retryHaRestore();return}
 // Online and visibility events often arrive together on Android.
 if(haSocket?.readyState===0)return;
 if(haSocket?.readyState===WebSocket.OPEN){haSocket.haloResume?.();return}
 connectHaSocket(haStoredUrl());
}
document.addEventListener('visibilitychange',()=>{if(document.hidden)haSocket?.haloSuspend?.();else resumeHaTransport()});
window.addEventListener('online',resumeHaTransport);
