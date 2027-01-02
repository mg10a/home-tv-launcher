// No microphone permission, pipeline discovery or network traffic until a user tap.
(() => {
 'use strict';
 if (window !== top || !window.HaloSpeech || !window.HTMLDialogElement) return;
 const mic = '<svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="9" y="2" width="6" height="13" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v4"/></svg>';
 const bubble = document.createElement('button');
 bubble.id = 'haloMic';
 bubble.setAttribute('aria-label','Halo Voice');
 bubble.innerHTML = mic;
 const panel = document.createElement('dialog');
 panel.id = 'haloTalk';
 panel.setAttribute('aria-labelledby','hvTitle');
 panel.innerHTML = '<header><strong id="hvTitle">Halo Voice</strong><button aria-label="Close" id="hvClose">×</button></header>'+
  '<div role="status" id="hvStatus"></div><form><button type="button" id="hvSpeak" aria-label="Speak">'+mic+'</button>'+
  '<input id="hvInput" aria-label="Message" placeholder="Speak or type" maxlength="500" autocomplete="off" spellcheck="false">'+
  '<button id="hvSend" type="submit">Send</button></form>'+
  '<div id="hvHint">Review before sending to Assist. OpenAI may process your question.</div>'+
  '<footer><span>Private calendar</span><button id="hvToday">Today</button><button id="hvTomorrow">Tomorrow</button></footer>';
 const q = id => panel.querySelector('#hv'+id);
 const input=q('Input'), status=q('Status'), speak=q('Speak'), send=q('Send');
 let pipeline, verifiedAt=0;
 let key, listening=false, watchdog, job, player, socket, conversation, expires=0, idle;
 const notice = text => {status.textContent=text;status.scrollTop=0};
 function controls(){
   input.disabled=!!job||listening;
   send.disabled=input.disabled||!input.value.trim();
   speak.disabled=q('Today').disabled=q('Tomorrow').disabled=!!job;
   speak.setAttribute('aria-pressed',String(listening));
   speak.setAttribute('aria-label',listening?'Stop listening':'Speak');
 }
 function silence(){
   if(player){player.pause();player.removeAttribute('src');player.load();player=null}
 }
 function stop(){
   clearTimeout(watchdog);
   if(listening) HaloSpeech.cancel(key);
   listening=false;
   controls();
 }
 function resetIdle(){
   clearTimeout(idle);
   idle=setTimeout(close,90000);
 }
 function finish(message){
   if(job){
     const done=job;job=null;
     clearTimeout(done.timeout);
     done.ws.removeEventListener('close',lost);
     // Assist runs register websocket subscriptions. Release ours, never the HA state stream.
     if(done.kind==='assist_pipeline/run'&&done.accepted&&done.ws===haSocket&&done.ws.readyState===1){
       try{done.ws.send(JSON.stringify({type:'unsubscribe_events',id:haRequestId++,subscription:done.id}))}catch{}
     }
   }
   if(message)notice(message);
   controls();
 }
 function close(){
   stop();silence();finish();clearTimeout(idle);
   pipeline=conversation=socket=null;expires=0;input.value='';notice('');
   if(panel.open)panel.close();
 }
 function privateDay(offset){
   if(job)return;
   stop();silence();resetIdle();
   input.value='';conversation=null;controls();
   const events=window.haloPrivateDay?.(offset);
   notice((offset?'Tomorrow':'Today')+' · Private on this screen\n'+
     (!events?'Open Family Organiser to check your calendar connection.':
       events.length?events.join('\n'):'No events in your visible calendars.'));
 }
 function listen(e){
   if(!e.isTrusted||job||document.hidden)return;
   if(listening){stop();notice('Microphone off.');return}
   silence();resetIdle();
   if(!panel.open){panel.showModal();speak.focus()}
   input.value='';
   listening=true;controls();notice('Listening on this device…');
   watchdog=setTimeout(()=>{stop();notice('Microphone off. Tap to retry or type instead.')},16000);
   try{HaloSpeech.listen(key)}catch{stop();notice('Type your question instead.')}
 }
 window.haloVoiceAttach = token => {
   if(!token)return;
   if(key&&key!==token)close();
   key=token;
   if(!bubble.isConnected)document.body.append(bubble,panel);
 };
 window.haloVoiceBack = ()=>{if(!panel.open)return false;close();return true};
 window.haloVoiceResult = (token,text,code)=>{
   if(!listening||!panel.open||document.hidden||token!==key)return;
   clearTimeout(watchdog);listening=false;
   if(code==='ok'&&text){
     input.value=text.slice(0,500);
     notice('Check the words, then tap Send.');
   }else{
     notice(({granted:'Tap the mic again to speak.',denied:'Microphone permission is off. You can still type.',
      unsupported:'On-device speech is unavailable. Type instead.',language:'Download the English (UK) speech model or type instead.'})[code]||
      'No speech captured. Tap to retry or type instead.');
   }
   controls();
 };
 function lost(){
   silence();pipeline=conversation=null;
   finish('Disconnected. Check the result before trying again.');
 }
 function transmit(ws,body){
   const id=haRequestId++;
   finish();
   job={ws,id,kind:body.type,timeout:setTimeout(()=>finish('No reply. Check the result before trying again.'),30000)};
   ws.addEventListener('close',lost);
   controls();
   try{ws.send(JSON.stringify({...body,id}))}catch{lost()}
 }
 function submit(e){
   e.preventDefault();
   if(!panel.open||job||listening||document.hidden)return;
   const text=input.value.trim();
   if(!text)return;
   silence();resetIdle();
   if(/\b(calendar|diary|agenda|schedule|appointments?|events?|meetings?|planner|organiser|organizer)\b|what.s on (today|tomorrow)/i.test(text)){
     if(/\b(today|tomorrow)\b/i.test(text))privateDay(/\btomorrow\b/i.test(text)?1:0);
     else notice('Private calendar requests stay here. Choose Today or Tomorrow, or open Family Organiser.');
     return;
   }
   if(!haSocket||!haVerified||haSocket.readyState!==1){notice('Connect Home Assistant first.');return}
   if(socket!==haSocket||Date.now()>expires)conversation=null;
   // Only reuse a recent match in the same open dialog and authenticated transport.
   if(socket===haSocket&&pipeline&&Date.now()-verifiedAt<60000){run(pipeline);return}
   pipeline=null;socket=haSocket;
   notice('Connecting to Halo…');
   transmit(socket,{type:'assist_pipeline/pipeline/list'});
 }
 function run(p){
   const text=input.value.trim();input.value='';
   notice('Asking Halo…');
   transmit(socket,{type:'assist_pipeline/run',pipeline:p.id,start_stage:'intent',end_stage:p.tts_engine?'tts':'intent',
     input:{text},...(conversation?{conversation_id:conversation}:{})});
 }
 function playback(path){
   const base=validHaUrl(haStoredUrl());
   if(!base||typeof path!=='string'||!/^\/api\/tts_proxy\/[a-zA-Z0-9_.-]+$/.test(path))return;
   silence();
   const audio=player=new Audio(base+path);
   const failed=()=>{if(player===audio&&panel.open){player=null;status.textContent+='\nAudio unavailable.'}};
   audio.onerror=failed;
   audio.play().catch(failed);
 }
 window.haloVoiceReceive=(ws,msg)=>{
   if(!job||job.id!==msg.id||job.ws!==ws)return false;
   if(!panel.open||document.hidden||ws!==haSocket){close();return true}
   if(msg.type==='result'){
     if(!msg.success){pipeline=null;finish('Assist rejected the request. Check Home Assistant.');return true}
     job.accepted=true;
     if(job.kind==='assist_pipeline/pipeline/list'){
       const matches=(msg.result?.pipelines||[]).filter(p=>p.name==='Halo');
       const p=matches[0];
       if(matches.length!==1||!p.id||p.conversation_engine!=='conversation.openai_conversation'){
         finish('Check the Halo assistant and its OpenAI agent in Home Assistant.');return true;
       }
       pipeline=p;verifiedAt=Date.now();run(p);
     }
   }else if(msg.type==='event'){
     job.accepted=true;
     const {type,data}=msg.event||{};
     if(type==='intent-end'){
       const result=data?.intent_output;
       conversation=result?.conversation_id||null;expires=Date.now()+60000;
       const answer=result?.response?.speech?.plain?.speech;
       job.answered=!!answer;
       notice(answer||'No spoken reply. Check the result in Home Assistant.');
     }else if(type==='tts-end')playback(data?.tts_output?.url);
     else if(type==='error')finish(job.answered?null:'Assist could not finish. Check the result before trying again.');
     else if(type==='run-end')finish(job.answered?null:'No reply. Check the result in Home Assistant.');
   }
   return true;
 };
 bubble.onclick=speak.onclick=listen;
 q('Close').onclick=close;
 q('Today').onclick=()=>privateDay(0);
 q('Tomorrow').onclick=()=>privateDay(1);
 input.oninput=controls;
 panel.querySelector('form').onsubmit=submit;
 panel.oncancel=e=>{e.preventDefault();close()};
 panel.addEventListener('pointerdown',resetIdle);
 panel.addEventListener('keydown',resetIdle);
 panel.addEventListener('touchstart',e=>e.stopPropagation());
 document.addEventListener('visibilitychange',()=>{if(document.hidden)close()});
 window.addEventListener('pagehide',close);
})();
