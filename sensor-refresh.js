/* Refresh only registered SwitchBot climate sensors; never reload integrations. */
(function(){
'use strict';
let registry=null,registrySocket=null,loading=null,busy=null,timer=null;
const attempts=new Map(),notes=new Map();
const ready=()=>typeof haVerified!=='undefined'&&haVerified&&(typeof haStatesReady==='undefined'||haStatesReady)&&typeof haSocket!=='undefined'&&haSocket?.readyState===1;
const missing=s=>!s||s.state==null||s.state===''||!Number.isFinite(Number(s.state));
function request(command){return new Promise((resolve,reject)=>{if(!ready())return reject(Error('Home Assistant disconnected'));const socket=haSocket,id=haRequestId++,timeout=setTimeout(()=>finish(Error('Refresh timed out')),20000);function finish(error,result){clearTimeout(timeout);socket.removeEventListener('message',receive);socket.removeEventListener('close',closed);error?reject(error):resolve(result)}function closed(){finish(Error('Home Assistant disconnected'))}function receive(e){let m;try{m=JSON.parse(e.data)}catch{return}if(m.id===id&&m.type==='result')finish(m.success?null:Error(m.error?.message||'Refresh failed'),m.result)}socket.addEventListener('message',receive);socket.addEventListener('close',closed);socket.send(JSON.stringify({id,...command}))})}
// Keep only eligible IDs, never the full registry or a prior socket's permissions.
function metadata(socket){
 if(registrySocket===socket&&registry)return Promise.resolve();
 if(loading?.socket===socket)return loading.promise;
 const job={socket};
 loading=job;
 job.promise=request({type:'config/entity_registry/list'}).then(rows=>{
  if(socket!==haSocket||!ready()||!Array.isArray(rows))return;
  registry=new Set(rows.filter(e=>e.platform==='switchbot'&&!e.disabled_by&&
   e.entity_id?.startsWith('sensor.')).map(e=>e.entity_id));
  registrySocket=socket;
 }).finally(()=>{if(loading===job)loading=null});
 return job.promise;
}
function approved(ids){
 return registrySocket===haSocket?ids.filter(id=>registry?.has(id)):[];
}
function stamp(id){let last=0;try{last=Number(sessionStorage.getItem('switchbot-refresh:'+id))||0}catch{}return attempts.get(id)||{count:0,last}}
function paint(){document.querySelectorAll('.sensor-refresh-control').forEach(box=>{const ids=JSON.parse(box.dataset.sensors),absent=ids.filter(id=>missing(haStates[id]));box.hidden=!absent.length;const b=box.querySelector('button');b.disabled=busy===haSocket||!ready()||absent.some(id=>Date.now()-stamp(id).last<60000);box.querySelector('small').textContent=absent.map(id=>notes.get(id)).find(Boolean)||'Sensor data unavailable'})}
async function refresh(ids,manual=false){
 const socket=haSocket;
 const current=()=>socket===haSocket&&ready();
 if(!current()||busy===socket||document.hidden)return;
 try{await metadata(socket)}catch{return} // Registry access may be restricted.
 if(!current()||busy===socket||document.hidden)return;
 const now=Date.now();
 const selected=approved([...new Set(ids)]).filter(id=>{
  const a=stamp(id);
  return missing(haStates[id])&&now-a.last>=(manual?60000:300000)&&(manual||a.count<2);
 });
 if(!selected.length){paint();return}
 busy=socket;
 for(const id of selected){
  const a=stamp(id);
  attempts.set(id,{count:a.count+1,last:now});
  try{sessionStorage.setItem('switchbot-refresh:'+id,String(now))}catch{}
  notes.set(id,'Requesting sensor update…');
 }
 paint();
 try{
  await request({type:'call_service',domain:'homeassistant',service:'update_entity',
   target:{entity_id:selected},service_data:{}});
  if(!current())return;
  // A state_changed event can beat the service result. Only fetch a fallback
  // if still necessary and never overwrite an event received during that read.
  const pending=new Map(selected.filter(id=>missing(haStates[id])).map(id=>[id,haStates[id]]));
  if(pending.size){
   const states=await request({type:'get_states'});
   if(!current())return;
   for(const state of states){
    const id=state.entity_id;
    if(pending.has(id)&&haStates[id]===pending.get(id))haStates[id]=state;
   }
  }
  for(const id of selected)notes.set(id,missing(haStates[id])?'Still unavailable · check battery / Bluetooth':'Reading received');
  if(typeof refreshRoomClimate==='function')refreshRoomClimate();
  window.dispatchEvent(new Event('home-states-updated'));
 }catch(e){
  if(current())for(const id of selected)notes.set(id,'Refresh failed: '+e.message);
 }finally{
  if(busy===socket){busy=null;paint()}
 }
}
async function check(){
 if(!ready()||document.hidden||busy===haSocket)return;
 const ids=typeof roomClimateEntities==='undefined'?[]:Object.values(roomClimateEntities).flat();
 for(const id of ids)if(!missing(haStates[id])){attempts.delete(id);notes.delete(id)}
 await refresh(ids);
}
window.appendSensorRefreshControl=function(host,name,sensors){const ids=sensors.filter(Boolean).map(s=>s.entity_id);if(!ready()||!ids.some(id=>missing(haStates[id]))||!approved(ids).length)return;const box=document.createElement('div');box.className='sensor-refresh-control';box.dataset.sensors=JSON.stringify(ids);const note=document.createElement('small'),b=document.createElement('button');b.type='button';b.textContent='↻ Refresh readings';b.onclick=()=>refresh(ids,true);box.append(note,b);host.append(box);paint()};
window.addEventListener('home-states-updated',()=>{
 if(registrySocket!==haSocket){registry=null;registrySocket=null;notes.clear()}
 paint();if(busy!==haSocket){clearTimeout(timer);timer=setTimeout(check,1500)}});
document.addEventListener('visibilitychange',()=>{if(!document.hidden)check()});setInterval(()=>{check();paint()},60000);setTimeout(check,2000);
})();
