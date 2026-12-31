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
test('a replaced registry cannot authorize a new session or suppress its lookup',async()=>{
 if(baseline)return;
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
test('no refresh while syncing or hidden, valid fallback still applies',async()=>{
 if(baseline)return;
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
