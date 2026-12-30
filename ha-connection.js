// Synchronous dashboard script. Only the current transport owns the heartbeat.
function connectHaSocket(base){
 clearInterval(haHeartbeatTimer);haHeartbeatTimer=null;haHeartbeatPending=null;petHistoryRequestId=null;haHistoryWsId=null;haGetStatesRequestId=null;
 if(haReconnectTimer){clearTimeout(haReconnectTimer);haReconnectTimer=null}if(haSocket)haSocket.close();
 const ws=new WebSocket(base.replace(/^https:/,'wss:')+'/api/websocket');haSocket=ws;
 // Do not expose the previous session's snapshot during the authentication gap.
 haStates={};
 if(haVerified || haStatesReady)haConnectionStatus(false);
 const timeout=setTimeout(()=>{if(haSocket===ws&&!haVerified)ws.close()},20000);
 ws.onmessage=e=>{if(haSocket!==ws)return;haLastMessageAt=Date.now();const data=JSON.parse(e.data);
 
 if(data.type==='auth_required')ws.send(JSON.stringify({type:'auth',access_token:haAccessToken}));
 if(data.type==='auth_ok'){clearTimeout(timeout);haConnectionStatus(true);haSetStage('haStepLive','③ Home Assistant authenticated ✓ · loading live data');haRetryCount=0;haLastPong=Date.now();haHeartbeatPending=null;
 clearInterval(haHeartbeatTimer);haHeartbeatTimer=setInterval(()=>{
  if(haSocket!==ws||ws.readyState!==WebSocket.OPEN||!haVerified||document.hidden)return;
  if(haHeartbeatPending!==null){if(Date.now()-haHeartbeatSent>45000&&Date.now()-haLastMessageAt>45000){haLastDisconnect='Heartbeat timed out';ws.close()}return}
  haHeartbeatPending=haRequestId++;haHeartbeatSent=Date.now();ws.send(JSON.stringify({id:haHeartbeatPending,type:'ping'}));
 },30000);ws.send(JSON.stringify({id:haRequestId++,type:'subscribe_events',event_type:'state_changed'}));haGetStatesRequestId=haRequestId++;ws.send(JSON.stringify({id:haGetStatesRequestId,type:'get_states'}));haProgress('Authenticated ✓ · Reading thermostat…')}
 if(data.type==='pong'&&data.id===haHeartbeatPending){haLastPong=Date.now();haHeartbeatPending=null}
 if(data.type==='auth_invalid'){haAccessToken=null;haConnectionStatus(false,'Home Assistant rejected this session. Sign in again.');haSetStage('haStepLive','Connection failed')}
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
 if(data.type==='event'&&data.event?.event_type==='state_changed'){const change=data.event.data;if(change?.new_state){if(change.entity_id==='binary_sensor.brereton_ds_boost'&&change.new_state.state==='off'){boostEnd=0;localStorage.removeItem(BOOST_END_KEY)}haStates[change.entity_id]=change.new_state;window.dispatchEvent(new Event('home-states-updated'));if(typeof eufyTileUpdate==='function'&&(/^(camera\.|sensor\.)/.test(change.entity_id)))eufyTileUpdate();if(change.entity_id.startsWith('sensor.'))refreshRoomClimate();if(change.entity_id.startsWith('light.'))refreshRoomLights();eufyObserveDoorEvent(change);petObserveChange(change);renderPets();if(change.entity_id.startsWith("lock.conservatory_"))petLockStateChanged();if(change.entity_id==='climate.brereton_ds'&&salusDraftTarget!=null&&Number(change.new_state.attributes?.temperature)===salusDraftTarget){clearTimeout(salusDebounceTimer);salusDraftTarget=null;salusNotice('Target confirmed ✓',2500)}salusRender()}}
 if(data.type==='result'&&data.id===haGetStatesRequestId){
 haGetStatesRequestId=null;
 if(!data.success||!Array.isArray(data.result)){haProgress('Connected, but device states could not be loaded. Retrying…');haSetStage('haStepLive','③ Connected ✓ · retrying device states');setTimeout(()=>{if(haSocket===ws&&ws.readyState===WebSocket.OPEN){haGetStatesRequestId=haRequestId++;ws.send(JSON.stringify({id:haGetStatesRequestId,type:'get_states'}))}},5000);return}

 haStates=Object.fromEntries(data.result.map(x=>[x.entity_id,x]));haStatesReady=true;window.dispatchEvent(new Event('home-states-updated'));if(typeof eufyTileUpdate==='function')eufyTileUpdate();refreshRoomClimate();refreshRoomLights();renderPets();if(Date.now()-petHistoryLastFetch>300000)setTimeout(petLoadHistory,1500);if(haStates['binary_sensor.brereton_ds_boost']?.state==='off'){boostEnd=0;localStorage.removeItem(BOOST_END_KEY)}
 const entity=data.result.find(x=>x.entity_id==='climate.brereton_ds');
 if(!entity||['unknown','unavailable'].includes(entity.state)){haProgress('Home Assistant connected ✓ · thermostat currently unavailable');haSetStage('haStepLive','③ Connected ✓ · thermostat unavailable');closeHaSetup();salusRender();return}
 const temp=entity.attributes.current_temperature;const target=entity.attributes.temperature;
 haProgress('Live connection verified ✓ · Brereton DS '+(temp??'—')+'°C · target '+(target??'—')+'°C');
 haSetStage('haStepLive','Connected');haConnectionStatus(true);haRetryCount=0;closeHaSetup();salusRender();if(!document.getElementById('salusOverlay').classList.contains('hidden'))salusHistory(document.getElementById('salusHistoryPeriod').value);
 const pills=document.querySelectorAll('.offline-pill');if(pills[0])pills[0].textContent='Connected';
 const small=document.querySelector('.salus-strip small');
 }
 };
 ws.onerror=()=>{if(haSocket===ws)haLastDisconnect='WebSocket network error'};
 ws.onclose=event=>{
 clearTimeout(timeout);
 if(haSocket!==ws)return;
 clearInterval(haHeartbeatTimer);haHeartbeatTimer=null;haHeartbeatPending=null;
 haDisconnectCount++;haLastDisconnect=haLastDisconnect||('WebSocket closed ('+event.code+')');haConnectionStatus(false,'Home Assistant connection lost. Reconnecting automatically…');if(haAccessToken){const delay=Math.min(30000,1500*Math.pow(2,Math.min(haRetryCount++,4)));haReconnectTimer=setTimeout(()=>connectHaSocket(base),delay)}};
}
function resumeHaTransport(){
 if(!haAccessToken || !haStoredUrl())return;
 // Online and visibility events often arrive together on Android.
 if(haSocket && (haSocket.readyState===0 || haSocket.readyState===WebSocket.OPEN))return;
 connectHaSocket(haStoredUrl());
}
document.addEventListener('visibilitychange',()=>{if(!document.hidden)resumeHaTransport()});
window.addEventListener('online',resumeHaTransport);
