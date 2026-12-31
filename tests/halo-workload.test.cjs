const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const html=fs.readFileSync('index.html','utf8');
const baseline=process.env.HALO_BASELINE==='1';
function section(from,to){
 const start=html.indexOf(from),end=html.indexOf(to,start);
 assert.ok(start>=0&&end>start);
 return html.slice(start,end);
}
function display(){
 const gauge=section('function salusRender()', 'let salusDraftTarget=');
 const climate=gauge.match(/haStates\['(climate\.[^']+)'\]/)[1];
 let paths=0,scans=0;
 const node=()=>({style:{},classList:{toggle(){}},setAttribute(k,v){this[k]=v},replaceChildren(f){this.children=f}});
 const elements=new Map(),getElementById=id=>{
  if(!elements.has(id))elements.set(id,node());
  return elements.get(id);
 };
 const rows=Array.from({length:7},(_,i)=>({label:{textContent:'Zone '+i},info:{},querySelector(s){return s==='strong'?this.label:this.info}}));
 const haStates={[climate]:{state:'heat',attributes:{temperature:20,current_temperature:17}}};
 for(let i=0;i<999;i++)haStates[i]={entity_id:'sensor.sample_'+i,state:'0'};
 const ctx={document:{getElementById,querySelector:()=>null,querySelectorAll:s=>s.includes('homeRoomGrid')?rows:[],
  createDocumentFragment:()=>({append(){},prepend(){}}),createElementNS(ns,type){if(type==='path')paths++;return node()}},
  haStates,haVerified:true,haSocket:{readyState:1},WebSocket:{OPEN:1},haServiceTimers:new Map(),
  haPendingTarget:null,salusDraftTarget:null,salusNoticeActive:false,
  Object:{values(o){if(o===haStates)scans++;return Object.values(o)}}};
 vm.runInNewContext(section('function salusText(', '// Sure Petcare:')+gauge+section('const lightRoomAliases=', 'function openRoomLights('),ctx);
 return {ctx,rows,attrs:haStates[climate].attributes,count:()=>[paths,scans],getElementById};
}
test('dashboard render workload with 1000 states and 7 enabled room rows',{timeout:5000},()=>{
 const samples=[];
 for(let run=0;run<5;run++){
  const {ctx,attrs,rows,count,getElementById}=display();
  const phases=[];
  for(const size of [1,10,40,1]){
   const before=count();
   for(let i=0;i<size;i++){
    ctx.haStates[0]={entity_id:'light.zone_0',state:i%2?'off':'on',attributes:{friendly_name:'Zone 0 Lamp'}};
    ctx.refreshRoomLights();ctx.salusRender();
    assert.ok(rows[0].info.textContent.includes(i%2?'0 / 1':'1 / 1'));
    assert.ok(rows[1].info.textContent.includes('View lights'));
   }
   phases.push(count().map((n,i)=>n-before[i]));
  }
  samples.push(phases);
  const marker=getElementById('salusGaugeTarget'),old=marker.cx;
  attrs.current_temperature=19;ctx.salusRender();assert.notEqual(marker.cx,old);
  const before=count()[0];attrs.temperature=21;ctx.salusRender();assert.equal(count()[0]-before,96);
  ctx.haSocket.readyState=3;ctx.salusRender();assert.ok(getElementById('salusPlus').disabled);
 }
 console.log('paths and full state scans per phase',JSON.stringify(samples));
 for(const phases of samples)assert.deepEqual(phases,baseline?[[90,7],[900,70],[3600,280],[90,7]]:[[90,1],[0,10],[0,40],[0,1]]);
});

const sensor='sensor.sample';
const tick=()=>new Promise(resolve=>setImmediate(resolve));
function transport(){
 const sent=[],events={};
 return {sent,readyState:1,send(raw){sent.push(JSON.parse(raw))},
  addEventListener(type,f){(events[type]??=new Set()).add(f)},
  removeEventListener(type,f){events[type].delete(f)},
  answer(result,success=true){
   const id=sent.at(-1).id;
   for(const f of [...events.message])f({data:JSON.stringify({id,type:'result',result,success})});
   return tick();
  }};
}
function sensors(){
 const socket=transport(),timers=new Map(),events={};let id=0;
 const ctx={haVerified:true,haStatesReady:true,haSocket:socket,haRequestId:1,haStates:{},
  roomClimateEntities:{Example:[sensor]},Event:class{},sessionStorage:{getItem(){},setItem(){}},
  document:{hidden:false,querySelectorAll:()=>[],addEventListener(k,f){events[k]=f}},
  window:{addEventListener(k,f){events[k]=f},dispatchEvent(){}},
  setTimeout(f,ms){timers.set(++id,{f,ms});return id},clearTimeout(i){timers.delete(i)},setInterval(){}};
 vm.runInNewContext(fs.readFileSync('sensor-refresh.js','utf8'),ctx);
 return {ctx,socket,events,timers};
}
const registry=[{entity_id:sensor,platform:'switchbot'}];
test('sensor burst, live response, fallback and late results',{timeout:5000},async()=>{
 let lists=0,commands=0,reads=0,stale=0;
 for(let run=0;run<10;run++){
  const {ctx,socket,events}=sensors();
  for(let i=0;i<8;i++)events.visibilitychange();
  assert.equal(socket.sent.length,1);
  await socket.answer(registry);
  assert.equal(socket.sent.at(-1).type,'call_service');
  const current={entity_id:sensor,state:'21'};
  if(run<5)ctx.haStates[sensor]=current;
  await socket.answer(null);
  if(run>=5)ctx.haStates[sensor]=current;
  if(socket.sent.at(-1).type==='get_states')await socket.answer([{entity_id:sensor,state:'18'}]);
  if(ctx.haStates[sensor]!==current)stale++;
  lists+=socket.sent.filter(x=>x.type==='config/entity_registry/list').length;
  commands+=socket.sent.filter(x=>x.type==='call_service').length;
  reads+=socket.sent.filter(x=>x.type==='get_states').length;
 }
 console.log({lists,commands,reads,stale});
 assert.deepEqual([lists,commands,reads,stale],baseline?[10,10,10,10]:[10,10,5,0]);
});
test('retired socket cannot write its result into a replacement session',async()=>{
 const {ctx,socket,events}=sensors();events.visibilitychange();
 await socket.answer(registry);await socket.answer(null);
 ctx.haSocket=transport();ctx.haStates={};
 await socket.answer([{entity_id:sensor,state:'18'}]);
 assert.equal(!!ctx.haStates[sensor],baseline);
 assert.equal(ctx.haSocket.sent.length,0);
});
test('timeout stops a sensor request and does not replay a command',async()=>{
 const {socket,events,timers}=sensors();events.visibilitychange();
 await socket.answer(registry);
 [...timers.values()].find(t=>t.ms===20000).f();await tick();
 events.visibilitychange();await tick();
 assert.equal(socket.sent.length,2);
});
test('a replaced registry cannot authorize a new session or suppress its lookup',{skip:baseline},async()=>{
 const {ctx,socket,events}=sensors();
 events.visibilitychange();
 const next=ctx.haSocket=transport();
 events.visibilitychange();
 assert.equal(next.sent.length,1);
 await socket.answer(registry);await next.answer([],false);
 assert.equal(next.sent.length,1);
 events.visibilitychange();await next.answer([{...registry[0],disabled_by:'user'}]);
 assert.deepEqual(next.sent.map(x=>x.type),['config/entity_registry/list','config/entity_registry/list']);
});
test('no refresh while syncing or hidden, valid fallback still applies',{skip:baseline},async()=>{
 const {ctx,socket,events}=sensors();
 ctx.haStatesReady=false;events.visibilitychange();assert.equal(socket.sent.length,0);
 ctx.haStatesReady=true;events.visibilitychange();ctx.document.hidden=true;
 await socket.answer(registry);assert.equal(socket.sent.length,1);
 ctx.document.hidden=false;events.visibilitychange();await tick();
 await socket.answer(null);
 await socket.answer([{entity_id:sensor,state:'18'},{entity_id:'sensor.other',state:'0'}]);
 assert.equal(ctx.haStates[sensor].state,'18');
 assert.equal(ctx.haStates['sensor.other'],undefined);
});
test('a staged thermostat edit is bound to the originating connection and sequence',()=>{
 const source=section('let salusDraftTarget=', 'function salusGaugeDragValue(');
 const id=source.match(/haStates\['(climate\.[^']+)'\]/)[1];
 const timers=[],ctx={haSocket:transport(),haVerified:true,haStatesReady:true,WebSocket:{OPEN:1},
  haStates:{[id]:{state:'heat',attributes:{temperature:18}}},haRequestId:1,haServiceTimers:new Map(),
  clearTimeout(){},setTimeout(fn,ms){if(ms===2000)timers.push(fn)},salusRender(){},salusNotice(){}};
 vm.runInNewContext(source,ctx);
 ctx.salusStageTarget(19);
 ctx.haSocket=transport();
 timers.shift()();
 console.log('commands on replacement socket',ctx.haSocket.sent.length);
 assert.equal(ctx.haSocket.sent.length,baseline?1:0);
 if(baseline)return;
 ctx.salusStageTarget(20);ctx.salusStageTarget(21);
 timers.shift()();assert.equal(ctx.haSocket.sent.length,0);
 timers.shift()();assert.equal(ctx.haSocket.sent.length,1);
 assert.equal(ctx.haSocket.sent[0].service_data.temperature,21);
 ctx.salusStageTarget(22);ctx.haStates[id].state='unavailable';timers.shift()();
 assert.equal(ctx.haSocket.sent.length,1);
});
test('compact heating tile only changes when displayed readings change',()=>{
 const file=fs.readFileSync('room-controls.js','utf8');
 const source=file.slice(file.indexOf('function miniHeating()'),file.indexOf("window.addEventListener('home-states-updated',miniHeating"));
 const id=source.match(/\['(climate\.[^']+)'\]/)[1];
 let renders=0,online=true;
 const state={state:'heat',attributes:{temperature:21,current_temperature:18}};
 const host={replaceChildren(node){this.firstChild=node;renders++}};
 const ctx={connected:()=>online,heat:{querySelector:()=>host},stateMap:()=>({[id]:state}),
  document:{createElementNS(){return {append(){},setAttribute(key,value){this[key]=value}}}}};
 vm.runInNewContext(source,ctx);
 for(let i=0;i<52;i++)ctx.miniHeating();
 assert.equal(renders,baseline?52:1);
 state.attributes.temperature=20;ctx.miniHeating();assert.match(host.firstChild['aria-label'],/target 20/);
 online=false;ctx.miniHeating();assert.match(host.firstChild['aria-label'],/unavailable/);
 online=true;ctx.miniHeating();assert.match(host.firstChild['aria-label'],/Room 18/);
});
test('disconnect clears previously live values and disables actions', {skip:baseline},()=>{
 const {ctx,getElementById}=display();
 ctx.salusRender();
 assert.equal(getElementById('salusCurrent').textContent,'20 °C');
 ctx.haVerified=false;ctx.haStates={};ctx.salusRender();
 assert.equal(getElementById('salusCurrent').textContent,'— °C');
 assert.equal(getElementById('salusSetpoint').textContent,'— °C');
 assert.equal(getElementById('salusGaugeTarget').style.display,'none');
 assert.equal(getElementById('salusBoost').disabled,true);
});
test('a late service result cannot trigger a new full read on another account',{skip:baseline},async()=>{
 const {ctx,socket,events}=sensors();
 events.visibilitychange();await socket.answer(registry);
 assert.equal(socket.sent.at(-1).type,'call_service');
 const next=ctx.haSocket=transport();
 await socket.answer(null);
 assert.equal(next.sent.length,0);
});
