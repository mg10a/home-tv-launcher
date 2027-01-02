// No microphone permission, pipeline discovery or network traffic until a user tap.
(() => {
 'use strict';
 if (window !== top || !window.HaloSpeech) return;
 const mic = '<svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="9" y="2" width="6" height="13" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v4"/></svg>';
 const bubble = document.createElement('button');
 bubble.id = 'haloMic';
 bubble.setAttribute('aria-label','Halo Voice');
 bubble.innerHTML = mic;
 const panel=document.createElement('aside');
 panel.id='haloTalk';
 panel.hidden=true;
 panel.setAttribute('aria-label','Halo Voice');
 panel.innerHTML='<header><div role="status" id="hvStatus"></div><button aria-label="Close" id="hvClose">×</button></header>'+
 '<small id="hvTiming" hidden></small><button hidden id="hvConfirm"></button><section hidden id="hvType"><form>'+
 '<input id="hvInput" aria-label="Message" placeholder="Type a request" maxlength="500" autocomplete="off" spellcheck="false">'+
 '<button id="hvSend">Send</button></form><div id="hvHint">OpenAI may process general requests.</div>'+
 '<footer><span>Private calendar</span><button id="hvToday">Today</button><button id="hvTomorrow">Tomorrow</button></footer></section>';
 const q=id=>panel.querySelector('#hv'+id);
 const input=q('Input'),status=q('Status'),confirm=q('Confirm'),type=q('Type');
 let key,job,watchdog,idle,player,local=false,listening=false,pipeline,verifiedAt=0,socket,conversation,expires=0;
 // Ephemeral monotonic stage timings. Never retain text or send metrics.
 const timing=q('Timing'),now=()=>performance.now();
 let marks={};
 function renderTimes(){
   const parts=[];
   const span=(label,a,b)=>{if(a!=null&&b>=a)parts.push(label+' '+Math.round(b-a)+' ms')};
   span('Mic',marks.tap,marks.ready);
   span('Final',marks.end,marks.submit);
   span('Setup',marks.submit,marks.discovery);
   span('HA',marks.discovery??marks.submit,marks.reply);
   span('Voice',marks.reply??marks.submit,marks.play);
   timing.textContent=parts.join(' · ');timing.hidden=!parts.length;
 }
 window.haloVoiceStage=(token,stage)=>{
   if(token!==key||document.hidden)return;
   if(listening&&(stage==='ready'||stage==='end'))marks[stage]=now();
   if(local&&stage==='play'){marks.play=now();renderTimes()}
 };
 function phase(name){
   bubble.dataset.phase=name;
   bubble.setAttribute('aria-pressed',String(name==='listening'));
   bubble.setAttribute('aria-label',({listening:'Stop listening',working:'Dismiss request',speaking:'Stop speaking'})[name]||'Halo Voice');
 }
 function notice(text,delay=8500){
   clearTimeout(idle);
   status.textContent=text;status.scrollTop=0;panel.hidden=!text;
   if(delay)idle=setTimeout(close,delay);
 }
 function silence(){
   if(local||listening)HaloSpeech.cancel(key);
   local=listening=false;clearTimeout(watchdog);
   if(player){const a=player;player=null;a.onended=a.onerror=null;a.pause();a.removeAttribute('src');a.load()}
   phase('idle');
 }
 function finish(message){
   if(job){
     const done=job;job=null;
     clearTimeout(done.timeout);
     done.ws.removeEventListener('close',lost);
     if(done.kind==='assist_pipeline/run'&&done.accepted&&done.ws===haSocket&&done.ws.readyState===1){
       try{done.ws.send(JSON.stringify({type:'unsubscribe_events',id:haRequestId++,subscription:done.id}))}catch{}
     }
   }
   if(!player&&!local)phase('idle');
   if(message)notice(message);
 }
 function close(){
   marks={};renderTimes();
   silence();finish();clearTimeout(idle);
   type.hidden=confirm.hidden=panel.hidden=true;confirm.onclick=null;
   input.value=status.textContent='';
 }
 function leave(){close();socket=pipeline=conversation=null}
 function privateDay(offset){
   close();conversation=null;
   const events=window.haloPrivateDay?.(offset);
   notice((offset?'Tomorrow':'Today')+' · Private on this screen\n'+
     (!events?'Open Family Organiser to check your calendar connection.':
       events.length?events.join('\n'):'No events in your visible calendars.'),30000);
 }
 function typing(message){
   close();type.hidden=false;notice(message,90000);
 }
 function listen(e){
   if(!e.isTrusted||document.hidden)return;
   if(listening||job||player||local){close();return}
   close();marks.tap=now();listening=true;phase('listening');
   watchdog=setTimeout(()=>typing('Microphone off. Tap to retry or type instead.'),16000);
   try{HaloSpeech.listen(key)}catch{typing('Type your question instead.')}
 }
 window.haloVoiceAttach=token=>{
   if(!token)return;
   if(key&&key!==token)leave();
   key=token;
   if(!bubble.isConnected)document.body.append(bubble,panel);
 };
 window.haloVoiceBack=()=>{if(panel.hidden&&!listening&&!job&&!local&&!player)return false;leave();return true};
 window.haloVoiceResult=(token,text,code)=>{
   if(!listening||document.hidden||token!==key)return;
   if(!bubble.getClientRects().length){close();return}
   clearTimeout(watchdog);listening=false;phase('idle');
   if(code==='ok'&&text?.trim()&&text.length<=500){submit(text.trim(),true);return}
   typing(({granted:'Tap the mic again to speak.',denied:'Microphone permission is off. You can still type.',
    unsupported:'On-device speech is unavailable. Type instead.',language:'Download the English (UK) speech model or type instead.'})[code]||
    'No speech captured. Tap to retry or type instead.');
 };
 function say(words){
   notice(words,16000);
   if(!HaloSpeech.say||words.length>350)return;
   local=true;phase('speaking');
   try{HaloSpeech.say(key,words)}catch{window.haloSpoken(key,false)}
 }
 window.haloSpoken=(token,ok)=>{
   if(token!==key||!local)return;
   local=false;phase('idle');
   notice(status.textContent+(ok?'':' · Offline voice unavailable.'),confirm.hidden?4500:10000);
 };
 function lost(){pipeline=conversation=null;finish('Disconnected. Check the result before trying again.')}
 function transmit(ws,body){
   const id=haRequestId++;
   finish();phase('working');
   job={ws,id,kind:body.type,timeout:setTimeout(()=>finish('No reply. Check the result before trying again.'),30000)};
   ws.addEventListener('close',lost);
   try{ws.send(JSON.stringify({...body,id}))}catch{lost()}
 }
 const connected=()=>haVerified&&haSocket?.readyState===1;
 const time=ms=>new Date(ms).toLocaleString('en-GB',{weekday:'long',hour:'numeric',minute:'2-digit',hour12:true});
 function freshReport(){
   const age=Date.now()-Date.parse(haStates[salusIndicators[5]]?.state);
   return haStatesReady&&haStates[salusIndicators[4]]?.state==='on'&&age>=0&&age<=900000;
 }
 function boostState(){
   const state=haStates[salusIndicators[1]]?.state;
   return freshReport()&&['on','off'].includes(state)?state:null;
 }
 // Use the same one-hour service and in-flight lock as the physical dashboard button.
 function startBoost(){
   const [,boost,,frost,gateway,report]=salusIndicators;
   const base=report.slice(7,-'_last_report'.length),device=haStates['climate.'+base];
   const read=suffix=>Number(haStates['sensor.'+base+suffix]?.state);
   const age=Date.now()-Date.parse(haStates[report]?.state);
   if(!connected()||!haStatesReady||haStates[gateway]?.state!=='on'){
     say('The heating gateway is unavailable. No boost was sent.');return;
   }
   if(!Number.isFinite(age)||age<0){say('No valid thermostat report. No boost was sent.');return}
   // Spoken starts may use the last known report. Status still requires fresh evidence.
   if(haStates[boost]?.state==='on'){say('The last report shows boost on. No new boost was sent.');return}
   if(haStates[boost]?.state!=='off'||haStates[frost]?.state!=='off'||!['auto','heat'].includes(device?.state)){
     say('Check boost status, frost protection and heating mode. No boost was sent.');return;
   }
   const room=read('_room_temperature'),set=read('_setpoint'),target=Number(device.attributes?.temperature);
   if(!(room>=5&&room<23&&set>=5&&set<=23&&target>=5&&target<=23)){
     say('The temperature readings are missing or outside the boost limits. No boost was sent.');return;
   }
   const previous=Date.parse(haStates['automation.halo_guarded_one_hour_heating_boost']?.attributes?.last_triggered);
   if(haBoostRequestId!=null||now()-salusLastStart<=60000||Date.now()-previous<=60000){
     say('A recent heating request is still pending or cooling down. No new boost was sent.');return;
   }
   const ws=haSocket;
   let id;
   try{id=salusBoostToggle(true)}catch{say('Boost outcome unknown. Check the thermostat before retrying.');return}
   if(id==null){say('The heating connection or boost state changed. No boost was sent.');return}
   phase('working');notice('Starting one-hour boost…',0);
   job={ws,id,kind:'salus-start',timeout:setTimeout(()=>finish('No reply. Check the thermostat before retrying.'),15000)};
   ws.addEventListener('close',lost);
 }
 function lastHeat(rows){
   if(Array.isArray(rows)){
     for(let i=rows.length-1;i>0;i--){
       const r=rows[i],prev=rows[i-1];
       if(!r||!prev)continue;
       if((r.s??r.state)!=='off'||(prev.s??prev.state)!=='on')continue;
       const ms=r.lc!=null?r.lc*1000:r.last_changed?Date.parse(r.last_changed):r.lu*1000;
       if(ms<=Date.now()&&ms>Date.now()-7*86400000)
         return 'The last recorded heating cycle ended on '+time(ms)+'.';
     }
   }
   return 'I couldn’t confirm a completed heating cycle in the last seven days.';
 }
 let lastWake=-Infinity;
 function offerWake(){
   const id=salusIndicators[5].replace(/^sensor\./,'button.').replace(/_last_report$/,'_refresh');
   const allowed=()=>haStates[salusIndicators[4]]?.state==='on'&&
     id.startsWith('button.')&&id.endsWith('_refresh')&&haStates[id]&&
     haStates[id].state!=='unavailable'&&!freshReport()&&now()-lastWake>60000;
   if(!allowed())return false;
   offer('Refresh thermostat only',()=>{
     if(!allowed()){say('Check the latest heating readings.');return}
     lastWake=now();marks.submit=lastWake;
     notice('Requesting a fresh report…',0);
     transmit(haSocket,{type:'call_service',domain:'button',service:'press',target:{entity_id:id}});
     if(job)job.wake=true;
   },'The thermostat report is stale. Tap to refresh it. This will not start heating.');
   return true;
 }
 function offer(label,action,prompt='Tap to confirm on this device.'){
   const ws=haSocket;
   confirm.textContent=label;confirm.hidden=false;
   confirm.onclick=e=>{
     if(!e.isTrusted||document.hidden||confirm.hidden)return;
     close();
     if(!connected()||haSocket!==ws||!haStatesReady){say('Check the Home Assistant connection.');return}
     action();
   };
   say(prompt);
 }
 function media(cmd){
   const pause=cmd==='pause',flag=pause?1:16384;
   const target=()=>{
     const ids=Object.keys(haStates).filter(id=>/^media_player\.(?:\w+_)?chromecast_remote$/.test(id));
     if(ids.length!==1)return;
     const s=haStates[ids[0]];
     if(s.state===(pause?'playing':'paused')&&(s.attributes?.supported_features&flag))return ids[0];
   };
   const id=target();
   if(!id){say('I couldn’t find one Chromecast ready to '+cmd+'.');return}
   offer((pause?'Pause ':'Resume ')+(haStates[id].attributes.friendly_name||id),()=>{
     if(target()!==id){say('Playback changed. Please check the TV.');return}
     transmit(haSocket,{type:'call_service',domain:'media_player',service:pause?'media_pause':'media_play',target:{entity_id:id}});
   });
 }
 function doorbell(words){
   const events=Object.keys(haStates).filter(id=>/^event\.doorbell(?:_dev)?_event$/.test(id));
   if(/\b(ring|rang|rung|pressed)\b/.test(words)){
     const latest=events.map(id=>haStates[id]).filter(s=>s.attributes?.event_type==='ring')
       .map(s=>Date.parse(s.state)).filter(t=>t<=Date.now()&&Date.now()-t<7*86400000);
     say(latest.length?'The doorbell reported a ring on '+time(Math.max(...latest))+'.':'I can’t confirm a ring from the latest doorbell event.');
     return;
   }
   const m=words.match(/^(?:show(?: me)?|open|view) (?:the )?(?:front door|doorbell|eufy)(?: (recordings|clips|camera|live))?$/);
   if(!m){say('Use the private doorbell viewer in Halo.');return}
   const camera=()=>eufyCameraChoices().find(id=>/^camera\.doorbell(?:_dev)?$/.test(id));
   const id=camera(),clips=['recordings','clips'].includes(m[1]);
   if(!id){say('The doorbell viewer is unavailable.');return}
   offer(clips?'View doorbell recordings here':'View live doorbell here',()=>{
     if(camera()!==id){say('The doorbell connection changed.');return}
     eufySelectedCamera=id;openEufyOverlay({mode:clips?'recordings':'live'});
   });
 }
 function submit(raw,spoken=false){
   if(job||listening||document.hidden||!raw)return;
   const captured=spoken?marks:{};
   close();marks=captured;marks.submit=now();
   const words=raw.toLowerCase().replace(/^please,\s*/,'please ').trim().replace(/[.?!]+$/,'').replace(/\s+/g,' ').replace(/^(?:(?:can|could|would) you )?(?:please )?/,'').replace(/ please$/,'');
   if(/\b(calendar|diary|agenda|schedule|appointments?|events?|meetings?|planner|organiser|organizer)\b|what.s on (today|tomorrow)/i.test(words)){
     if(/\b(today|tomorrow)\b/.test(words))privateDay(/\btomorrow\b/.test(words)?1:0);
     else typing('Choose a private calendar day.');
     return;
   }
   if(/^(?:open|show)(?: me)? (?:the )?tv(?: controls)?$/.test(words)){
     if(!window.haloLaunchTv?.())say('Open the TV tab for controls.');
     return;
   }
   if(!connected()){notice('Connect Home Assistant first.');return}
   let text=raw;
   const camera=/\b(door ?bell|front door|cameras?|eufy|footage|recordings?|who(?:.s| is) at (?:the )?door|door ?cam|security cam|video clips?)\b/.test(words);
   const tv=/\b(tv|television|chrome ?cast|netflix|media player)\b/.test(words);
   if(camera||tv||/\b(heating|boost|thermostat|salus)\b/.test(words)){
     conversation=null;
     if(!haStatesReady){say('Waiting for Home Assistant data.');return}
     if(camera){doorbell(words);return}
     if(tv){
       const cmd=words.match(/^(pause|resume) (?:the )?(?:tv|television|chrome ?cast)$/);
       if(cmd)media(cmd[1]);else say('Use the TV tab or ask me to pause or resume the TV.');
       return;
     }
     if(/^(?:when was (?:the )?heating last on|when did (?:the )?heating last (?:run|turn off|go off)|when was (?:the )?heating on last)$/.test(words)){
       const [id]=salusIndicators;
       if(haStates[id]?.state==='on'&&freshReport()){say('Heating demand is on now.');return}
       transmit(haSocket,{type:'history/history_during_period',start_time:new Date(Date.now()-7*86400000).toISOString(),
         end_time:new Date().toISOString(),entity_ids:[id],include_start_time_state:true,minimal_response:false,no_attributes:true});
       return;
     }
     if(/^(?:boost(?: the)? heating|(?:turn|switch|put) on (?:the )?(?:heating )?boost|(?:turn|switch|put) (?:the )?(?:heating )?boost on|put (?:the )?heating on (?:to )?boost|start (?:the )?(?:heating )?boost|boost(?= for ))(?: for (?:an|one|1) hour)?$/.test(words))text='Boost the heating for one hour';
     else if(/^(?:(?:cancel|stop|turn off|switch off) (?:the )?(?:heating )?boost|(?:turn|switch) (?:the )?(?:heating )?boost off)$/.test(words))text='Cancel the heating boost';
     else if(/^(?:check (?:the )?(?:heating )?boost status|is (?:the )?(?:heating )?boost (?:on|active))$/.test(words)){
       const state=boostState();
       if(!state&&offerWake())return;
       say(state?'Heating boost is '+state+'.':'I can’t confirm boost status from a fresh heating report.');return;
     }
     else{say('Try boost the heating for one hour, cancel the heating boost, or ask when the heating was last on.');return}
   }
   if(spoken&&text==='Boost the heating for one hour'){startBoost();return}
   if(text==='Boost the heating for one hour'&&!freshReport()&&offerWake())return;
   if(socket!==haSocket||Date.now()>expires)conversation=null;
   if(socket===haSocket&&pipeline&&Date.now()-verifiedAt<60000){run(pipeline,text);return}
   pipeline=null;socket=haSocket;
   transmit(socket,{type:'assist_pipeline/pipeline/list'});
   if(job)job.text=text;
 }
 function run(p,text){
   const boost=text==='Boost the heating for one hour'?'on':text==='Cancel the heating boost'?'off':null;
   if(boost){
     if(!haStatesReady){finish('Waiting for Home Assistant data.');return}
     notice(boost==='on'?'Requesting one hour of boost…':'Requesting boost cancellation…',0);
   }
   transmit(socket,{type:'assist_pipeline/run',pipeline:p.id,start_stage:'intent',end_stage:!boost&&p.tts_engine?'tts':'intent',
     input:{text},...(conversation?{conversation_id:conversation}:{})});
   if(job)job.boost=boost;
 }
 function playback(path){
   const base=validHaUrl(haStoredUrl());
   if(!base||typeof path!=='string'||!/^\/api\/tts_proxy\/[a-zA-Z0-9_.-]+$/.test(path))return;
   job.audio=true;
   silence();
   const audio=player=new Audio(base+path);
   const failed=()=>{if(player===audio){player=null;phase('idle');say(status.textContent||'Audio unavailable.')}};
   phase('speaking');clearTimeout(idle);idle=setTimeout(close,60000);
   audio.onplaying=()=>{if(player===audio){marks.play=now();renderTimes()}};
   audio.onended=()=>{if(player===audio){player=null;phase('idle');notice(status.textContent,3500)}};
   audio.onerror=failed;
   audio.play().catch(failed);
 }
 window.haloVoiceReceive=(ws,msg)=>{
   if(!job||job.id!==msg.id||job.ws!==ws)return false;
   if(job.kind==='salus-start'&&msg.type==='result'){
     marks.reply=now();renderTimes();finish();
     if(!document.hidden&&ws===haSocket&&connected()){
       say(!msg.success?'Home Assistant rejected the boost request.':boostState()==='on'?
         'Heating boost is reported on.':'One-hour boost request accepted. Waiting for Salus to confirm.');
     }
     // Let the shared button handler clear its timer and pending state.
     return false;
   }
   if(document.hidden||ws!==haSocket){close();return true}
   if(msg.type==='result'){
     if(job.kind==='history/history_during_period'||job.kind==='call_service'){
       if(job.wake){
         marks.reply=now();renderTimes();finish();
         say(msg.success?'Refresh requested. Check boost status again shortly. No boost was sent.':'Refresh failed. Check the thermostat connection.');
         return true;
       }
       const history=job.kind==='history/history_during_period';
       marks.reply=now();renderTimes();
       finish();
       say(history?(msg.success?lastHeat(msg.result?.[salusIndicators[0]]):'Heating history is unavailable.'):
         (msg.success?'Playback request sent.':'Playback request failed.'));
       return true;
     }
     if(!msg.success){pipeline=null;finish('Assist rejected the request. Check Home Assistant.');return true}
     job.accepted=true;
     if(job.kind==='assist_pipeline/pipeline/list'){
       const matches=(msg.result?.pipelines||[]).filter(p=>p.name==='Halo');
       const p=matches[0];
       if(matches.length!==1||!p.id||p.conversation_engine!=='conversation.openai_conversation'){
         finish('Check the Halo assistant and its OpenAI agent in Home Assistant.');return true;
       }
       marks.discovery=now();renderTimes();
       pipeline=p;verifiedAt=Date.now();run(p,job.text);
     }
   }else if(msg.type==='event'){
     job.accepted=true;
     const {type,data}=msg.event||{};
     if(type==='intent-end'){
       marks.reply=now();renderTimes();
       const result=data?.intent_output;
       if(job.boost){
         // Only the reported boost indicator can corroborate the requested state.
         // Keep HA's explanation visible, never repeat an unverified success aloud.
         const desired=job.boost,reported=boostState();
         const action=desired==='on'?'One hour of boost':'Boost cancellation';
         const summary=reported===desired?
           'Heating boost is reported '+reported+'.':
           action+' requested. '+(reported?'Boost still reports '+reported+'.':'No fresh boost reading.')+' Check before retrying.';
         const detail=result?.response?.speech?.plain?.speech;
         finish();say(summary);
         if(typeof detail==='string'&&detail.trim())status.textContent+='\nHome Assistant · '+detail.slice(0,350);
         return true;
       }
       conversation=result?.conversation_id||null;expires=Date.now()+60000;
       const answer=result?.response?.speech?.plain?.speech;
       job.answered=!!answer;job.answer=answer;
       notice(answer||'No spoken reply. Check the result in Home Assistant.',35000);
     }else if(type==='tts-end'&&!job.boost)playback(data?.tts_output?.url);
     else if(type==='error'||type==='run-end'){
       const {answer,audio}=job;
       finish(answer?null:'No reply. Check the result in Home Assistant.');
       if(answer&&!audio)say(answer);
     }
   }
   return true;
 };
 bubble.onclick=listen;
 bubble.oncontextmenu=e=>{e.preventDefault();if(e.isTrusted&&!job){typing('Type a request or check your private calendar.');input.focus()}};
 bubble.title='Tap to speak · Hold to type · General requests may go to OpenAI';
 q('Close').onclick=leave;
 q('Today').onclick=()=>privateDay(0);
 q('Tomorrow').onclick=()=>privateDay(1);
 panel.querySelector('form').onsubmit=e=>{e.preventDefault();if(!type.hidden)submit(input.value.trim())};
 input.oninput=()=>{clearTimeout(idle);idle=setTimeout(close,90000)};
 panel.addEventListener('touchstart',e=>e.stopPropagation());
 document.addEventListener('visibilitychange',()=>{if(document.hidden)leave()});
 window.addEventListener('pagehide',leave);
})();
