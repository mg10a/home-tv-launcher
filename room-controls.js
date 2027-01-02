/* Room details use the existing authenticated HA connection; no credentials are stored here. */
(function(){
'use strict';
const el=(tag,text,cls)=>{const n=document.createElement(tag);if(text)n.textContent=text;if(cls)n.className=cls;return n};
const dialog=el('dialog',null,'room-detail');document.body.append(dialog);
const option=(text,value)=>{const n=el('option',text);n.value=value;return n};
let room='',epoch=0,registry=null,registrySocket=null,period='24h',lightPage=0,coffeePage=0,historyData=null;
const seriesVisible={temperature:true,humidity:true};
const stamp=v=>typeof v==='number'?(v<1e11?v*1000:v):Date.parse(v);
const stateMap=()=>typeof haStates==='undefined'?{}:haStates;
const connected=()=>typeof haVerified!=='undefined'&&haVerified;
function request(command){return new Promise((resolve,reject)=>{if(!connected()||haSocket.readyState!==1)return reject(Error('Home Assistant disconnected'));const socket=haSocket,id=haRequestId++;const cleanup=()=>{clearTimeout(timer);socket.removeEventListener('message',receive);socket.removeEventListener('close',closed)};const closed=()=>{cleanup();reject(Error('Home Assistant disconnected'))};const receive=e=>{let m;try{m=JSON.parse(e.data)}catch{return}if(m.id!==id||m.type!=='result')return;cleanup();m.success?resolve(m.result):reject(Error(m.error?.message||'Request failed'))};const timer=setTimeout(()=>{cleanup();reject(Error('Home Assistant request timed out'))},30000);socket.addEventListener('message',receive);socket.addEventListener('close',closed);try{socket.send(JSON.stringify({id,...command}))}catch(error){cleanup();reject(error)}})}
const norm=s=>String(s||'').toLowerCase().replace(/[’']/g,'').replace(/[_-]/g,' ').trim();
function aliases(name){return (typeof lightRoomAliases!=='undefined'&&lightRoomAliases[name]||[name]).map(norm)}
function belongs(s,name){const a=aliases(name),r=registry?.entities.get(s.entity_id),d=registry?.devices.get(r?.device_id),area=registry?.areas.get(r?.area_id||d?.area_id);if(area)return a.includes(norm(area.name));return [s.attributes?.friendly_name,s.entity_id.split('.').slice(1).join('.')].some(label=>a.some(x=>norm(label)===x||norm(label).startsWith(x+' ')))}
function entities(name,domains){return Object.values(stateMap()).filter(s=>domains.includes(s.entity_id.split('.')[0])&&belongs(s,name))}
function btn(text,action){const b=el('button',text);b.type='button';b.onclick=action;return b}
function readings(name){const fixed=typeof roomClimateEntities!=='undefined'?roomClimateEntities[name]:null;const sensors=entities(name,['sensor']);return ['temperature','humidity'].map((kind,i)=>['Living Room','Kitchen','Spare Bedroom'].includes(name)&&fixed?stateMap()[fixed[i]]:stateMap()[fixed?.[i]]||sensors.find(s=>s.attributes?.device_class===kind))}
function value(s){return !s||['unknown','unavailable'].includes(s.state)?'Unavailable':s.state+' '+(s.attributes?.unit_of_measurement||'')}
async function call(b,domain,service,id,extra={}){if(!roomReady())return;b.disabled=true;const status=dialog.querySelector('.room-command-status');status.textContent='Sending…';try{await request({type:'call_service',domain,service,target:{entity_id:id},service_data:extra});status.textContent='Command sent. Waiting for updated state.'}catch(e){status.textContent=e.message}finally{b.disabled=false}}
function shortName(s){const name=s.attributes?.friendly_name||s.entity_id;return name.replace(new RegExp('^'+room.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'[ ·_-]*','i'),'')||name}
function picker(trigger,title,choices,selected,onChoose){
 dialog.querySelector('.room-picker')?.remove();const panel=el('section',null,'room-picker');panel.setAttribute('role','dialog');panel.setAttribute('aria-label',title);let page=0;
 function close(){panel.remove();trigger.setAttribute('aria-expanded','false');trigger.focus()}
 function render(){panel.replaceChildren();const head=el('header');head.append(el('strong',title),btn('Close',close));const list=el('div',null,'room-picker-options');for(const c of choices.slice(page*6,page*6+6)){const b=btn(c.label,()=>{close();onChoose(c)});b.setAttribute('aria-pressed',String(c.value===selected));list.append(b)}panel.append(head,list);if(choices.length>6){const nav=el('div',null,'room-pager'),prev=btn('‹',()=>{page--;render()}),next=btn('›',()=>{page++;render()});prev.disabled=page===0;next.disabled=(page+1)*6>=choices.length;prev.setAttribute('aria-label','Previous choices');next.setAttribute('aria-label','Next choices');nav.append(prev,el('span',`${page+1} / ${Math.ceil(choices.length/6)}`),next);panel.append(nav)}}
 trigger.setAttribute('aria-expanded','true');panel.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();e.stopPropagation();close()}});render();dialog.append(panel);panel.querySelector('button').focus();
}
function sceneControl(host){const scenes=entities(room,['scene']),selectors=entities(room,['select']).filter(s=>/scene/i.test(s.entity_id+' '+s.attributes?.friendly_name));if(!scenes.length&&!selectors.length)return;const choices=[];for(const s of selectors)for(const name of s.attributes?.options||[])choices.push({label:name,value:s.entity_id+':'+name,domain:'select',id:s.entity_id,extra:{option:name}});for(const s of scenes)if(s.state!=='unavailable'&&!choices.some(c=>norm(c.label)===norm(shortName(s))))choices.push({label:shortName(s),value:s.entity_id,domain:'scene',id:s.entity_id});choices.sort((a,b)=>a.label.localeCompare(b.label,'en-GB',{numeric:true,sensitivity:'base'}));const label=el('div',null,'room-scene-control');label.append(el('span','Hue scene'));const active=choices.find(c=>c.domain==='select'&&stateMap()[c.id]?.state===c.extra.option),choose=btn((active?.label||'Choose scene')+' ▾',()=>picker(choose,'Hue scene',choices,active?.value,c=>call(choose,c.domain,c.domain==='scene'?'turn_on':'select_option',c.id,c.extra)));choose.setAttribute('aria-label','Choose Hue scene');choose.setAttribute('aria-haspopup','dialog');choose.disabled=!connected();label.append(choose);host.append(label)}
function roomReady(){
 return connected() && (typeof haStatesReady==='undefined'||haStatesReady);
}
// Fixed commands over the authenticated HA connection only. IR has no reliable state feedback.
const fireActions=[['Power toggle','power'],['Heat on','heat_on'],['Heat off','heat_off'],['Flames up','flames_up'],['Flames down','flames_down']];
let fireBusy=false,fireLast=-Infinity;
async function firePanel(trigger){
 if(!dialog.open||room!=='Living Room'||!roomReady())return;
 const ws=haSocket,opened=opening;
 const panel=el('section',null,'room-picker fire-panel');
 panel.setAttribute('role','dialog');panel.setAttribute('aria-label','Optimyst fire');
 function close(){panel.remove();if(trigger.isConnected)trigger.focus()}
 const head=el('header'),exit=btn('Close',close);head.append(el('strong','Optimyst fire'),exit);
 const status=el('p','Check the fire in person. Infrared cannot confirm its state.');
 status.setAttribute('role','status');
 const list=el('div',null,'room-picker-options');
 panel.append(head,status,list);
 let allowed=[];
 const ready=id=>dialog.open&&panel.isConnected&&!document.hidden&&room==='Living Room'&&
   opened===opening&&roomReady()&&haSocket===ws&&ws?.readyState===1&&allowed.includes(id);
 function options(){
   list.replaceChildren();
   let pending=false;
   for(const [label,action] of fireActions){
     const id=action;
     const control=btn(label,e=>{
       if(!e.isTrusted||!ready(id)||fireBusy)return;
       status.textContent='Confirm '+label.toLowerCase()+' while you can see the fire.';
       const expires=performance.now()+10000;
       const cancel=btn('Cancel',()=>{status.textContent='Cancelled.';options();exit.focus()});
       const send=btn('Confirm '+label,async e=>{
         if(!e.isTrusted||!send.isConnected||fireBusy)return;
         if(!ready(id)||performance.now()>expires||performance.now()-fireLast<1800){
           status.textContent='Not sent. Check the connection and select again.';options();return;
         }
         fireBusy=true;fireLast=performance.now();send.disabled=cancel.disabled=true;
         status.textContent='Sending once…';
         try{
           const result=await request({type:'halo_fire/press',action:id});
           if(!result?.accepted)throw Error('Not confirmed');
           status.textContent='Request sent. Check the fire.';
         }catch{status.textContent='Outcome unknown. Check the fire before retrying.'}
         finally{fireBusy=false;if(panel.isConnected){options();exit.focus()}}
       });
       list.replaceChildren(cancel,send);cancel.focus();
     });
     control.disabled=!ready(id)||fireBusy;pending||=control.disabled;list.append(control);
   }
   if(pending&&!fireBusy)status.textContent='Unavailable buttons need a matching Halo IR action.';
 }
 panel.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();e.stopPropagation();close()}});
 dialog.append(panel);options();exit.focus();
 status.textContent='Checking available buttons…';
 try{
   const result=await request({type:'halo_fire/info'});
   if(!panel.isConnected||ws!==haSocket||opened!==opening)return;
   allowed=Array.isArray(result?.actions)?result.actions:[];
   status.textContent='Check the fire in person. Infrared cannot confirm its state.';
   options();
 }catch{status.textContent='Fire controls unavailable. Check Halo IR and administrator access.'}
}
function renderControls(){const host=dialog.querySelector('.room-live');if(!host)return;
if(!roomReady()){
 host.replaceChildren(el('p',connected()?'Waiting for fresh readings…':'Offline · last light settings unavailable'));
}else{
if(dialog.querySelector('.room-picker')||dialog.querySelector('input[type=range]:focus'))return;host.replaceChildren();sceneControl(host);const [temp,humidity]=readings(room);host.append(el('p',value(temp)+'  ·  '+value(humidity)+' humidity','room-climate-now'));window.appendSensorRefreshControl?.(host,room,[temp,humidity]);
}
const lights=entities(room,['light']).sort((a,b)=>shortName(a).localeCompare(shortName(b),'en-GB',{numeric:true,sensitivity:'base'}));const title=el('div',null,'room-light-heading');title.append(el('h3','Lighting'));lightPage=Math.min(lightPage,Math.max(0,Math.ceil(lights.length/4)-1));
if(lights.length>4){const pager=el('div',null,'room-pager'),prev=btn('‹',()=>{lightPage--;renderControls()}),next=btn('›',()=>{lightPage++;renderControls()});prev.setAttribute('aria-label','Previous lights');next.setAttribute('aria-label','Next lights');prev.disabled=lightPage===0;next.disabled=(lightPage+1)*4>=lights.length;pager.append(prev,el('span',`${lightPage+1} / ${Math.ceil(lights.length/4)}`),next);title.append(pager)}host.append(title);
const list=el('div',null,'room-light-list');if(!lights.length)list.append(el('p',connected()?'No lights assigned in HA.':'Connect Home Assistant to see this room.'));
for(const s of lights.slice(lightPage*4,lightPage*4+4)){const row=el('div',null,'room-control-row room-light-row'),available=roomReady()&&['on','off'].includes(s.state),on=s.state==='on';const toggle=btn(shortName(s),()=>call(toggle,'light',stateMap()[s.entity_id]?.state==='on'?'turn_off':'turn_on',s.entity_id));toggle.className='room-light-name';toggle.disabled=!available;if(available)toggle.setAttribute('aria-pressed',String(on));toggle.setAttribute('aria-label',shortName(s)+': '+(!available?'unavailable':on?'turn off':'turn on'));row.classList.toggle('is-on',available&&on);row.onclick=e=>{if(!e.target.closest('button,input'))toggle.click()};const percent=on?(Number.isFinite(s.attributes?.brightness)?Math.max(1,Math.min(100,Math.round(s.attributes.brightness/255*100))):100):0;const output=el('output',available?(on?percent+'%':'Off'):'Unavailable');row.append(toggle,output);
const modes=s.attributes?.supported_color_modes||[],dimmable='brightness' in (s.attributes||{})||modes.some(m=>!['onoff','unknown'].includes(m));if(dimmable){const slider=el('input');slider.type='range';slider.min='0';slider.max='100';slider.step='1';slider.value=String(percent);slider.disabled=!available;slider.setAttribute('aria-label',shortName(s)+' brightness');slider.setAttribute('aria-valuetext',available?(percent?percent+' percent':'Off'):'Unavailable');slider.oninput=()=>{output.textContent=Number(slider.value)?slider.value+'%':'Off';slider.setAttribute('aria-valuetext',Number(slider.value)?slider.value+' percent':'Off')};slider.onclick=e=>e.stopPropagation();slider.onchange=()=>{const brightness=Number(slider.value);return call(slider,'light',brightness?'turn_on':'turn_off',s.entity_id,brightness?{brightness_pct:brightness}:{})};slider.onblur=()=>setTimeout(renderControls,0);row.append(slider)}else row.append(el('small','On/off light','room-light-no-dim'));list.append(row)}host.append(list);
if(room==='Living Room'){
 const pair=typeof roomClimateEntities!=='undefined'&&roomClimateEntities[room];
 const hub=pair?.[0]?.includes('_hub_2_');
 const label=hub?'Hub 2 · Temperature and humidity':pair?.length===0?'Multiple Hub 2 sensors · Check room assignment':'Room sensor';
 const fire=btn('Optimyst fire',e=>{if(e.isTrusted)firePanel(fire)});
 fire.setAttribute('aria-haspopup','dialog');
 host.append(el('small',label,'room-fire-note'),fire);
}
}
const periods={'24h':'24 hours',week:'Week',month:'Month','6month':'6 months',year:'Year'};
function renderHistory(){const target=dialog.querySelector('.room-history-chart');if(!target||!historyData)return;target.replaceChildren();const {start,end,days,series}=historyData,shown=series.filter(s=>seriesVisible[s.kind]&&s.points.length);if(!shown.length){
 if(series.some(s=>seriesVisible[s.kind] && s.failed)){
   target.append(el('p','History unavailable. Check your connection and reopen this room.'));
   return;
 }
 target.append(el('p',Object.values(seriesVisible).some(Boolean)?'No recorded data for the selected readings and period.':'Select Temperature or Humidity above.'));return}const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.setAttribute('viewBox','0 0 600 260');svg.setAttribute('role','img');svg.setAttribute('aria-label',room+' temperature in degrees Celsius and humidity in percent');const draw=(tag,attrs,text)=>{const n=document.createElementNS(svg.namespaceURI,tag);for(const [k,v] of Object.entries(attrs))n.setAttribute(k,v);if(text)n.textContent=text;svg.append(n);return n};
for(let i=0;i<5;i++)draw('line',{x1:60,x2:540,y1:20+i*47,y2:20+i*47,stroke:'#38516e','stroke-dasharray':'3 4'});
for(const data of shown){const humidity=data.kind==='humidity',values=data.points.map(p=>p[1]),min=Math.min(...values),max=Math.max(...values),low=humidity?0:Math.floor(min*2)/2,high=humidity?100:Math.max(low+1,Math.ceil(max*2)/2),color=humidity?'#d6b1f6':'#9ecbff';for(let i=0;i<5;i++)draw('text',{x:humidity?548:52,y:24+i*47,'text-anchor':humidity?'start':'end',fill:color,'font-size':12},(high-i*(high-low)/4).toFixed(humidity?0:1)+(humidity?'%':'°C'));draw('polyline',{points:data.points.map(p=>`${60+Math.max(0,Math.min(1,(p[0]-start)/(end-start)))*480},${208-(p[1]-low)/(high-low)*188}`).join(' '),fill:'none',stroke:color,'stroke-width':2,'data-series':data.kind})}
for(let i=0;i<4;i++){const d=new Date(+start+(end-start)*i/3),x=60+i*160;draw('text',{x,y:230,'text-anchor':i===0?'start':i===3?'end':'middle',fill:'#bed0e4','font-size':12},d.toLocaleDateString('en-GB',{timeZone:'Europe/London',day:'numeric',month:'short'}));if(days<=7)draw('text',{x,y:247,'text-anchor':i===0?'start':i===3?'end':'middle',fill:'#bed0e4','font-size':12},d.toLocaleTimeString('en-GB',{timeZone:'Europe/London',hour:'2-digit',minute:'2-digit'}))}target.append(svg);const missing=series.filter(s=>seriesVisible[s.kind]&&!s.points.length).map(s=>s.kind+': '+(s.error||'no stored data'));if(missing.length||days>7)target.append(el('small',[...missing,...(days>7?['HA long-term averages']:[])].join(' · ')))}
// Keep first-match behaviour for duplicate rows. Data belongs to one HA socket.
function byId(rows,key){
 const index=new Map();
 for(const row of rows)if(!index.has(row[key]))index.set(row[key],row);
 return index;
}
let registryRead=null, pendingChart=null, opening=0;
function roomRegistry(socket){
 if(registryRead?.socket===socket)return registryRead.promise;
 const job={socket};
 registryRead=job;
 job.promise=Promise.all(['config/area_registry/list','config/device_registry/list','config/entity_registry/list']
   .map(type=>request({type}))).then(([areas,devices,entities])=>{
   if(registryRead!==job || socket!==haSocket || !connected())return false;
   registry={areas:byId(areas,'area_id'),devices:byId(devices,'id'),entities:byId(entities,'entity_id')};
   registrySocket=socket;
   return true;
 }).finally(()=>{if(registryRead===job)registryRead=null});
 return job.promise;
}
function seriesKey(sensors){
 return JSON.stringify([period,...sensors.map(s=>[s?.entity_id,s?.attributes?.unit_of_measurement])]);
}
function readSeries(sensors,start,end,days){
 return Promise.all(sensors.map(async(sensor,i)=>{const kind=i?'humidity':'temperature';if(!sensor)return {kind,points:[],error:'no sensor assigned'};try{let points;if(days<=7){const result=await request({type:'history/history_during_period',start_time:start.toISOString(),end_time:end.toISOString(),entity_ids:[sensor.entity_id],minimal_response:false,no_attributes:true});points=(result[sensor.entity_id]||(Array.isArray(result)?result[0]:[])||[]).map(s=>[stamp(s.last_updated??s.last_changed??s.lu??s.lc),(s.state??s.s)==null||(s.state??s.s)===''?NaN:Number(s.state??s.s)])}else{const result=await request({type:'recorder/statistics_during_period',start_time:start.toISOString(),end_time:end.toISOString(),statistic_ids:[sensor.entity_id],period:days>30?'day':'hour',types:['mean']});points=(result[sensor.entity_id]||[]).map(s=>[stamp(s.start),s.mean==null?NaN:Number(s.mean)])}points=points.filter(p=>p.every(Number.isFinite)).sort((a,b)=>a[0]-b[0]);if(kind==='temperature'&&sensor.attributes?.unit_of_measurement==='°F')points=points.map(([t,v])=>[t,(v-32)*5/9]);return {kind,points}}catch(e){return {kind,points:[],failed:true,error:'history unavailable'}}}));
}
async function history(){
 const target=dialog.querySelector('.room-history-chart');
 if(!target)return;
 if(!roomReady()){
   waitingForRoom=true;
   historyData=null;
   target.replaceChildren(el('p','Waiting for fresh readings…'));
   return;
 }
 const current=++epoch,name=room,socket=typeof haSocket==='undefined'?null:haSocket;
 historyData=null;
 target.replaceChildren(el('p','Loading climate history…'));
 const sensors=readings(name),key=seriesKey(sensors);
 let job=pendingChart;
 // Share only overlapping reads, never a completed chart or a device command.
 if(!job || job.socket!==socket || job.key!==key || Date.now()-job.end>1000){
   const days={'24h':1,week:7,month:30,'6month':183,year:365}[period];
   const end=new Date(),start=new Date(+end-days*86400000);
   job={socket,key,days,start,end,promise:readSeries(sensors,start,end,days)};
   pendingChart=job;
 }
 const series=await job.promise;
 if(pendingChart===job)pendingChart=null;
 if(current!==epoch || room!==name || !dialog.open || socket!==(typeof haSocket==='undefined'?null:haSocket))return;
 const {start,end,days}=job;
 historyData={start,end,days,series};
 renderHistory();
}
async function loadRoom(){
 const ticket=++opening;
 if(!connected() || registrySocket!==haSocket){registry=null;registrySocket=null}
 renderControls();
 const key=seriesKey(readings(room));
 history();
 if(!roomReady() || registrySocket===haSocket)return;
 const socket=haSocket;
 try{
   if(!await roomRegistry(socket) || ticket!==opening || !dialog.open || socket!==haSocket)return;
   renderControls();
   if(seriesKey(readings(room))!==key)history();
 }catch{/* Restricted registries keep the existing name-based fallback. */}
}
window.openRoomDetails=async function(name){room=name;lightPage=0;epoch++;dialog.setAttribute('aria-label',name+' room controls');dialog.replaceChildren();const head=el('header');head.append(el('h2',name),btn('Close',()=>dialog.close()));const live=el('div',null,'room-live'),status=el('p','','room-command-status');status.setAttribute('role','status');const section=el('section',null,'room-history'),label=el('div',null,'room-history-heading');label.append(el('strong','Climate history'));const periodButton=btn(periods[period]+' ▾',()=>picker(periodButton,'History period',Object.entries(periods).map(([value,label])=>({value,label})),period,c=>{period=c.value;periodButton.textContent=c.label+' ▾';history()}));periodButton.setAttribute('aria-label','History period');periodButton.setAttribute('aria-haspopup','dialog');label.append(periodButton);const pills=el('div',null,'room-series-pills');for(const [kind,text] of [['temperature','Temperature'],['humidity','Humidity']]){const b=btn(text,()=>{seriesVisible[kind]=!seriesVisible[kind];b.setAttribute('aria-pressed',String(seriesVisible[kind]));renderHistory()});b.dataset.series=kind;b.setAttribute('aria-pressed',String(seriesVisible[kind]));pills.append(b)}section.append(label,pills,el('div',null,'room-history-chart'));dialog.append(head,live,status,section);if(!dialog.open)dialog.showModal();await loadRoom()};
function bind(){document.querySelectorAll('#homeRoomGrid .home-room').forEach(b=>{b.disabled=false;b.classList.remove('disabled');b.onclick=()=>openRoomDetails(b.querySelector('strong').textContent);const info=b.querySelector('.room-info');if(info)info.onclick=null});}
const grid=document.getElementById('homeRoomGrid');if(grid){new MutationObserver(bind).observe(grid,{childList:true});bind()}
let waitingForRoom=false;
window.addEventListener('home-states-updated',()=>{
 if(!connected() || (registrySocket && registrySocket!==haSocket)){
   registry=null;registrySocket=null;registryRead=null;pendingChart=null;historyData=null;
   opening++;epoch++;
   waitingForRoom=dialog.open;
   if(dialog.open){
     dialog.querySelector('.room-picker')?.remove();
     dialog.querySelector('.room-history-chart')?.replaceChildren(el('p','Waiting for fresh readings…'));
   }
 }
 if(!dialog.open)return;
 if(waitingForRoom && roomReady()){
   waitingForRoom=false;loadRoom();return;
 }
 renderControls();
});
dialog.addEventListener('close',()=>{if(!dialog.open){epoch++;opening++;waitingForRoom=false}});
document.addEventListener('keydown',e=>{if(dialog.open&&['Escape','Backspace','BrowserBack'].includes(e.key)){e.preventDefault();e.stopImmediatePropagation();const picker=dialog.querySelector('.room-picker');if(picker){picker.querySelector('header button').click();return}dialog.close()}},true);
const coffeeDialog=el('dialog',null,'coffee-detail');document.body.append(coffeeDialog);
function coffeeAutomation(){return Object.values(stateMap()).find(s=>s.entity_id.startsWith('automation.')&&String(s.attributes?.id)==='1764506571330')||Object.values(stateMap()).find(s=>s.entity_id.startsWith('automation.')&&s.attributes?.friendly_name==='Coffee')}
function coffeeEntities(){return Object.values(stateMap()).filter(s=>/coffee|coffeemaker|eq900|eq700/i.test(s.entity_id+' '+s.attributes?.friendly_name)&&['sensor','binary_sensor','switch'].includes(s.entity_id.split('.')[0]))}
function coffeeReady(){const remote=coffeeEntities().find(s=>/remote.?start/i.test(s.entity_id+' '+s.attributes?.friendly_name));return connected()&&!!coffeeAutomation()&&remote?.state==='on'}
let coffeePending=false;
async function makeCoffee(){const status=document.querySelector('.coffee-status');if(coffeePending||!coffeeReady())return;coffeePending=true;refreshCoffee();status.textContent='Sending…';try{await request({type:'call_service',domain:'automation',service:'trigger',target:{entity_id:coffeeAutomation().entity_id},service_data:{skip_condition:false}});status.textContent='Coffee routine requested'}catch(e){status.textContent=e.message}finally{coffeePending=false;refreshCoffee(false)}}
function refreshCoffee(updateStatus=true){const b=document.querySelector('.make-coffee');if(!b)return;b.disabled=coffeePending||!coffeeReady();if(updateStatus)document.querySelector('.coffee-status').textContent=coffeePending?'Sending…':coffeeReady()?'Ready':!connected()?'Connect Home Assistant':!coffeeAutomation()?'Coffee automation unavailable':'Enable remote start on machine'}
const coffeePanel=window.createCoffeePanel({dialog:coffeeDialog,request,states:stateMap,connected});
function showCoffee(){coffeePanel.open()}
window.openCoffeeDetails=showCoffee;
window.addEventListener('home-states-updated',()=>{refreshCoffee();coffeePanel.update()});
const services=document.querySelector('.home-services'),security=document.querySelector('.home-security'),heat=document.querySelector('.salus-strip'),pets=document.querySelector('.compact-pets');
if(services&&security&&heat&&pets){document.querySelector('.music-strip')?.remove();const stack=el('div',null,'home-compact-stack');stack.append(heat,pets);security.append(stack);const camera=security.querySelector('.compact-eufy');if(camera){const slot=el('div',null,'doorbell-slot');camera.before(slot);slot.append(camera)}services.hidden=true;const kia=el('section',null,'kia-placeholder');kia.append(el('strong','🚙 Kia Connect'),el('small','Sorento'),el('small','Dashboard controls coming later'));security.append(kia);window.createKiaPanel({card:kia,request,states:stateMap,connected});const coffee=el('section',null,'coffee-card'),make=btn('Make coffee',makeCoffee),details=btn('Details',()=>{coffeePage=0;showCoffee()});make.className='make-coffee';details.className='coffee-details';coffee.tabIndex=0;coffee.setAttribute('aria-label','Coffee machine details');coffee.onclick=e=>{if(!e.target.closest('button'))showCoffee()};coffee.onkeydown=e=>{if(e.target===coffee&&['Enter',' '].includes(e.key)){e.preventDefault();showCoffee()}};coffee.append(el('strong','☕ Coffee'),el('small','','coffee-status'),make,details);security.append(coffee);refreshCoffee()}
function miniHeating(){if(!heat)return;let host=heat.querySelector('.mini-heat-gauge');if(!host){host=el('span',null,'mini-heat-gauge');heat.append(host)}const climate=stateMap()['climate.brereton_ds'],raw=climate?.attributes?.current_temperature,target=climate?.attributes?.temperature,available=connected()&&climate&&!['unknown','unavailable'].includes(climate.state)&&raw!=null&&Number.isFinite(Number(raw)),temp=available?Number(raw):null;
 // The SVG and its accessible label share these inputs. Scope reuse to this host.
 const previous=host.haloReading;
 if(previous&&host.firstChild===previous.svg&&previous.temp===temp&&previous.target===target)return;
 const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg');svg.setAttribute('viewBox','0 0 120 78');svg.setAttribute('role','img');svg.setAttribute('aria-label',available?`Room ${temp} degrees Celsius, target ${target??'unknown'}`:'Heating temperature unavailable');const add=(tag,attrs,text)=>{const n=document.createElementNS(ns,tag);for(const [k,v] of Object.entries(attrs))n.setAttribute(k,v);if(text)n.textContent=text;svg.append(n)};add('path',{d:'M12 60 A48 48 0 0 1 108 60',fill:'none',stroke:'#3c536d','stroke-width':7,'stroke-linecap':'round'});if(available){const f=Math.max(0,Math.min(1,(temp-5)/30)),angle=Math.PI*(1-f),x=60+48*Math.cos(angle),y=60-48*Math.sin(angle);add('path',{d:`M12 60 A48 48 0 0 1 ${x} ${y}`,fill:'none',stroke:typeof salusTemperatureColour==='function'?salusTemperatureColour(temp):'#9ecbff','stroke-width':7,'stroke-linecap':'round'});if(target!=null&&Number.isFinite(Number(target))){const a=Math.PI*(1-Math.max(0,Math.min(1,(Number(target)-5)/30)));add('circle',{cx:60+48*Math.cos(a),cy:60-48*Math.sin(a),r:3,fill:'#f7dda2'})}}add('text',{x:60,y:58,'text-anchor':'middle',fill:'#f1f7ff','font-size':21,'font-weight':650},available?temp.toFixed(1)+'°':'—');add('text',{x:60,y:74,'text-anchor':'middle',fill:'#b5c9e0','font-size':10},'Room °C');host.replaceChildren(svg);host.haloReading={svg,temp,target}}
window.addEventListener('home-states-updated',miniHeating);miniHeating();
})();
