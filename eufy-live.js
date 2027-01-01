// Shared authenticated Eufy transport. Page adapters supply start/retry presentation.
let eufyJpegSubscription=null,eufyJpegResolve=null,eufyJpegReject=null,eufyJpegTimer=null;
function eufyJpegEvent(data){const ev=data.event;if(ev?.type==='frame'&&typeof ev.jpeg==='string'&&eufyJpegResolve){const resolve=eufyJpegResolve;eufyJpegResolve=null;eufyJpegReject=null;clearTimeout(eufyJpegTimer);resolve('data:image/jpeg;base64,'+ev.jpeg);eufyStopJpeg()}else if(ev?.type==='ended'&&eufyJpegReject){const reject=eufyJpegReject;eufyJpegResolve=null;eufyJpegReject=null;clearTimeout(eufyJpegTimer);reject(Error('Viewer ended before receiving a frame'));eufyStopJpeg()}}
function eufyStopJpeg(){const id=eufyJpegSubscription;eufyJpegSubscription=null;if(id===null)return;eufyWsPending.delete(id);clearTimeout(eufyJpegTimer);if(eufyJpegReject){const reject=eufyJpegReject;eufyJpegResolve=null;eufyJpegReject=null;reject(Error('JPEG request cancelled'))}if(haSocket?.readyState===WebSocket.OPEN)haSocket.send(JSON.stringify({id:haRequestId++,type:'unsubscribe_events',subscription:id}))}
async function eufyJpegFirstFrame(entity){eufyStopJpeg();const id=haRequestId++;eufyJpegSubscription=id;return new Promise((resolve,reject)=>{eufyJpegResolve=resolve;eufyJpegReject=reject;eufyJpegTimer=setTimeout(()=>{eufyJpegResolve=null;eufyJpegReject=null;eufyStopJpeg();reject(Error('JPEG viewer timed out'))},16000);eufyWsPending.set(id,data=>{if(!data.success){clearTimeout(eufyJpegTimer);eufyJpegResolve=null;eufyJpegReject=null;eufyStopJpeg();reject(Error(data.error?.message||'Eufy viewer rejected request'))}});haSocket.send(JSON.stringify({id,type:'eufy_viewer/watch',entity_id:entity,transport:'jpeg'}))})}
const eufyWsPending=new Map();function eufyWsCommand(command,timeoutMs=30000){return new Promise((resolve,reject)=>{if(haSocket?.readyState!==WebSocket.OPEN)return reject(Error('Home Assistant disconnected'));const id=haRequestId++;const timeout=setTimeout(()=>{eufyWsPending.delete(id);reject(Object.assign(Error('Eufy request timed out'),{name:'TimeoutError'}))},timeoutMs);eufyWsPending.set(id,result=>{clearTimeout(timeout);resolve(result)});try{haSocket.send(JSON.stringify({id,...command}))}catch(err){clearTimeout(timeout);eufyWsPending.delete(id);reject(err)}})}

/* DEV live view: use the Eufy Viewer's existing WebRTC signaling first when
   supported. Its own fallback retains the existing authenticated JPEG path.
   All media is lease-bound, acknowledged only when presented, and stopped
   when the overlay closes. Never start a separate P2P session for a fallback. */

let eufyLiveSubscription=null,eufyLiveGuard=null,eufyLiveRetryTimer=null;
let eufyAlternateOnce=false;
let eufyLiveActive=false,eufyLiveLastFrame=0,eufyLiveFrames=0,eufyLiveLastSequence=-1,eufyLiveRetries=0,eufyLiveMode='jpeg';
// On a server-initiated fallback, briefly wait for JPEG; restart a fresh
// camera lease only when that fallback cannot deliver a single frame.
let eufyLiveFallbackAt=0,eufyLiveFallbackJpegFrames=0;
let eufyRtc=null,eufyRtcTick=null,eufyRtcCandidates=[],eufyRtcPendingCandidates=[],eufyRtcFallbackSupported=false,eufyRtcFallbackRequested=false,eufyRtcPaintHandle=null;
function eufyLiveButtonUpdate(){
 const button=document.getElementById('eufyLiveButton');
 if(button)button.textContent=eufyLiveActive?'■ Stop live':'▶ Live video';
}
function eufyRtcClose(){
 const video=document.getElementById('eufyLiveVideo'),pc=eufyRtc;
 eufyRtc=null;eufyRtcTick=null;eufyRtcCandidates=[];eufyRtcPendingCandidates=[];
 if(video.cancelVideoFrameCallback&&eufyRtcPaintHandle!==null)try{video.cancelVideoFrameCallback(eufyRtcPaintHandle)}catch(e){}
 eufyRtcPaintHandle=null;
 if(pc){pc.ontrack=null;pc.onconnectionstatechange=null;pc.onicecandidate=null;pc.onicecandidateerror=null;pc.close()}
 video.pause();if(video.srcObject){video.srcObject.getTracks().forEach(track=>track.stop());video.srcObject=null}
 video.classList.add('hidden');
}
function eufyStopLive(){
 const id=eufyLiveSubscription;
 eufyLiveSubscription=null;eufyLiveActive=false;
 eufyLiveFallbackAt=0;eufyLiveFallbackJpegFrames=0;
 clearInterval(eufyLiveGuard);eufyLiveGuard=null;
 clearTimeout(eufyLiveRetryTimer);eufyLiveRetryTimer=null;
 eufyRtcClose();
 if(id!==null){
  eufyWsPending.delete(id);
  if(haSocket?.readyState===WebSocket.OPEN){
   try{haSocket.send(JSON.stringify({id:haRequestId++,type:'unsubscribe_events',subscription:id}))}catch(e){}
  }
 }
 eufyLiveButtonUpdate();
}
function eufyLivePainted(kind){
 eufyLiveLastFrame=Date.now();eufyLiveFrames++;
 document.getElementById('eufyStillPlaceholder').classList.add('hidden');
 if(eufyLiveFrames===1||eufyLiveFrames%20===0)
  document.getElementById('eufyMeta').textContent='Live '+kind+' · '+eufyLiveFrames+' frames · '+new Date().toLocaleTimeString()+(eufyBattery()?' · Battery '+eufyBattery():'');
}
async function eufyRtcFallback(reason,id){
 if(!eufyLiveActive||eufyLiveSubscription!==id||eufyRtcFallbackRequested)return;
 eufyRtcFallbackRequested=true;eufyRtcClose();eufyLiveLastFrame=Date.now();
 if(!eufyRtcFallbackSupported){eufyLiveRestart('WebRTC '+reason+'; JPEG fallback unavailable');return}
 document.getElementById('eufyMeta').textContent='WebRTC unavailable ('+reason+'). Switching this session to live JPEG…';
 try{
  const result=await eufyWsCommand({type:'eufy_viewer/fallback',subscription:id,reason});
  if(!result.success||!result.result?.accepted)throw Error('Fallback rejected');
 }catch(e){if(eufyLiveSubscription===id)eufyLiveRestart('fallback failed')}
}
function eufyRtcPaint(id,pc){
 const video=document.getElementById('eufyLiveVideo');
 if(!video.requestVideoFrameCallback)return;
 eufyRtcPaintHandle=video.requestVideoFrameCallback(()=>{
  if(!eufyLiveActive||eufyLiveSubscription!==id||eufyRtc!==pc)return;
  if(eufyLiveFrames===0){video.classList.remove('hidden');document.getElementById('eufyStill').classList.add('hidden')}
  eufyLivePainted('WebRTC');
  const tick=eufyRtcTick;eufyRtcTick=null;
  if(tick!==null)eufyWsCommand({type:'eufy_viewer/ack',subscription:id,sequence:tick})
    .then(result=>{if(eufyLiveSubscription===id&&(!result.success||!result.result?.accepted))eufyRtcFallback('playback_error',id)})
    .catch(()=>{if(eufyLiveSubscription===id)eufyRtcFallback('playback_error',id)});
  eufyRtcPaint(id,pc);
 });
}
async function eufyRtcReady(ev,id){
 if(eufyRtc||eufyLiveSubscription!==id||!eufyLiveActive)return;
 eufyRtcFallbackSupported=ev.fallback===true;
 const video=document.getElementById('eufyLiveVideo');
 if(typeof RTCPeerConnection!=='function'||typeof video.requestVideoFrameCallback!=='function'){
  await eufyRtcFallback('signaling_error',id);return;
 }
 let pc;
 try{
  pc=new RTCPeerConnection({iceServers:Array.isArray(ev.ice_servers)?ev.ice_servers:[]});
  if(eufyLiveSubscription!==id){pc.close();return}
  eufyRtc=pc;
  pc.addTransceiver('video',{direction:'recvonly'});
  pc.addTransceiver('audio',{direction:'recvonly'});
  const stream=new MediaStream();video.srcObject=stream;video.muted=true;
  pc.ontrack=event=>{
   if(eufyRtc!==pc||eufyLiveSubscription!==id)return;
   stream.addTrack(event.track);
   // A display:none video may never deliver painted-frame callbacks.
   video.classList.remove('hidden');document.getElementById('eufyStill').classList.add('hidden');
   video.play().catch(()=>{if(eufyRtc===pc)eufyRtcFallback('playback_error',id)});
  };
  pc.onconnectionstatechange=()=>{
   if(eufyRtc===pc&&['failed','disconnected','closed'].includes(pc.connectionState))eufyRtcFallback('connection_failed',id);
  };
  let offered=false,candidateCount=0;
  const pending=[];
  const send=candidate=>{
   if(eufyRtc!==pc||eufyLiveSubscription!==id)return;
   eufyWsCommand({type:'eufy_viewer/signal',subscription:id,candidate})
    .then(r=>{if(eufyRtc===pc&&(!r.success||!r.result?.accepted))eufyRtcFallback('signaling_error',id)})
    .catch(()=>{if(eufyRtc===pc)eufyRtcFallback('signaling_error',id)});
  };
  pc.onicecandidate=event=>{
   if(!event.candidate||eufyRtc!==pc)return;
   const candidate=event.candidate.candidate;
   if(typeof candidate!=='string'||candidate.length>2048||++candidateCount>64){eufyRtcFallback('signaling_error',id);return}
   if(offered)send(candidate);else pending.push(candidate);
  };
  const offer=await pc.createOffer();
  if(eufyRtc!==pc)return;
  await pc.setLocalDescription(offer);
  if(eufyRtc!==pc)return;
  const result=await eufyWsCommand({type:'eufy_viewer/signal',subscription:id,offer:offer.sdp});
  if(eufyRtc!==pc)return;
  if(!result.success||!result.result?.accepted)throw Error('WebRTC offer rejected');
  offered=true;pending.forEach(send);
  document.getElementById('eufyMeta').textContent='WebRTC connected to Home Assistant; waiting for moving video…';
  eufyRtcPaint(id,pc);
 }catch(e){if(eufyLiveSubscription===id)eufyRtcFallback('signaling_error',id)}
}
async function eufyRtcSignal(ev,id){
 const pc=eufyRtc;if(!pc||eufyLiveSubscription!==id)return;
 try{
  if(ev.type==='answer'){
   if(typeof ev.sdp!=='string'||pc.remoteDescription)throw Error('Invalid WebRTC answer');
   await pc.setRemoteDescription({type:'answer',sdp:ev.sdp});
   if(eufyRtc!==pc)return;
   for(const candidate of eufyRtcPendingCandidates.splice(0))await pc.addIceCandidate(candidate);
  }else if(ev.type==='candidate'){
   if(typeof ev.candidate!=='string'||ev.candidate.length>2048||eufyRtcPendingCandidates.length>=64)throw Error('Invalid WebRTC candidate');
   const candidate={candidate:ev.candidate,sdpMid:'0',sdpMLineIndex:0};
   if(pc.remoteDescription)await pc.addIceCandidate(candidate);else eufyRtcPendingCandidates.push(candidate);
  }else if(ev.type==='tick'){
   if(!Number.isInteger(ev.sequence)||eufyRtcTick!==null)throw Error('Invalid tick');
   eufyRtcTick=ev.sequence;
  }
 }catch(e){if(eufyRtc===pc)eufyRtcFallback('signaling_error',id)}
}
function eufyLiveEvent(data){
 const ev=data.event,id=eufyLiveSubscription;
 if(!eufyLiveActive||id===null||!ev)return;
 if(ev.type==='ended'){eufyLiveRestart(ev.reason||'session ended');return}
 if(ev.type==='fallback'){
  eufyRtcClose();eufyLiveMode='jpeg';eufyRtcFallbackRequested=false;
  eufyLiveLastSequence=-1;eufyLiveFallbackAt=Date.now();eufyLiveFallbackJpegFrames=0;eufyLiveLastFrame=eufyLiveFallbackAt;
  document.getElementById('eufyMeta').textContent='WebRTC switched to JPEG. Waiting briefly for frames; a stalled fallback will trigger a bounded reconnect…';
  return;
 }
 if(eufyLiveMode==='webrtc'&&ev.type==='ready'){void eufyRtcReady(ev,id);return}
 if(eufyLiveMode==='webrtc'&&['answer','candidate','tick'].includes(ev.type)){void eufyRtcSignal(ev,id);return}
 if(ev.type!=='frame'||typeof ev.jpeg!=='string'||!Number.isInteger(ev.sequence)||ev.sequence<=eufyLiveLastSequence)return;
 eufyLiveLastSequence=ev.sequence;
 const img=document.getElementById('eufyStill');
 img.onload=()=>{
  if(eufyLiveSubscription!==id||!eufyLiveActive)return;
  img.classList.remove('hidden');document.getElementById('eufyLiveVideo').classList.add('hidden');
  if(eufyLiveFallbackAt)eufyLiveFallbackJpegFrames++;
  eufyLivePainted('JPEG');
  if(typeof eufyTileRemember==='function')eufyTileRemember(img.src);
  eufyWsCommand({type:'eufy_viewer/ack',subscription:id,sequence:ev.sequence})
   .then(result=>{if(eufyLiveSubscription===id&&(!result.success||!result.result?.accepted))eufyLiveRestart('frame acknowledgement rejected')})
   .catch(()=>{if(eufyLiveSubscription===id)eufyLiveRestart('frame acknowledgement failed')});
 };
 img.onerror=()=>{if(eufyLiveSubscription===id)eufyLiveRestart('JPEG decode failed')};
 img.src='data:image/jpeg;base64,'+ev.jpeg;
}
function toggleEufyLive(){
 if(eufyLiveActive||eufyLiveRetryTimer){eufyStopLive();document.getElementById('eufyMeta').textContent='Live stopped · any remaining still is not live';return}
 eufyStartLive();
}
document.addEventListener('visibilitychange',()=>{if(document.hidden)eufyStopLive()});
