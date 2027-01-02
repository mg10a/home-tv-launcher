const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm');
test('Living room uses one Hub 2 pair, preserving offline and ambiguous readings',()=>{
 const html=require('fs').readFileSync('index.html','utf8');
 const ctx={haStates:{}};
 vm.runInNewContext(html.slice(html.indexOf('let roomSnapshot,'),html.indexOf('function refreshRoomClimate()')),ctx);
 const read=()=>ctx.roomClimateText('Living Room');
 const old={'sensor.lounge_temperature':{state:'10'},'sensor.lounge_humidity':{state:'40'}};
 const hub={'sensor.living_room_hub_2_test_temperature':{state:'21'},'sensor.living_room_hub_2_test_humidity':{state:'52'}};
 ctx.haStates={...old};assert.match(read(),/—.*—/);
 ctx.haStates={...old,...hub};assert.match(read(),/21.0°C.*52%/);
 ctx.haStates['sensor.living_room_hub_2_test_temperature']={state:'unavailable'};assert.match(read(),/—.*52%/);
 ctx.haStates={...old,'sensor.living_room_hub_2_test_temperature':{state:'22'}};assert.match(read(),/22.0°C.*—/);
 ctx.haStates={...old,...hub,'sensor.living_room_hub_2_second_humidity':{state:55}};assert.match(read(),/—.*—/);
 ctx.haStates={};assert.match(read(),/—.*—/);
});

test('Meter pairs select the preferred feed without mixing history and fallback',()=>{
 const html=require('fs').readFileSync('index.html','utf8'),ctx={haStates:{}};
 vm.runInNewContext(html.slice(html.indexOf('let roomSnapshot,'),html.indexOf('function refreshRoomClimate()')),ctx);
 for(const [room,stem,suffix,backup] of [['Kitchen','kitchen','_2','kitchen'],['Spare Bedroom','guest_room','','spare_bedroom']]){
   const read=()=>ctx.roomClimateText(room);
   const set=(base,end,temp,hum)=>{
     ctx.haStates['sensor.'+base+'_temperature'+end]={state:temp};
     ctx.haStates['sensor.'+base+'_humidity'+end]={state:hum};
   };
   set(backup,'','unavailable','70');set(stem,suffix,'19','42');
   assert.match(read(),/19.0°C.*42%/);
   set(stem,suffix,'20','unknown');assert.match(read(),/20.0°C.*—/);
   set(backup,'','17','70');assert.match(read(),/17.0°C.*70%/);
   set(stem,suffix,'21','43');assert.match(read(),/21.0°C.*43%/);
   ctx.haStates={};assert.match(read(),/—.*—/);
 }
});

test('Moving a meter requires a unique renamed pair and never replaces the hub',()=>{
 const html=require('fs').readFileSync('index.html','utf8'),ctx={haStates:{}};
 vm.runInNewContext(html.slice(html.indexOf('let roomSnapshot,'),html.indexOf('function refreshRoomClimate()')),ctx);
 const read=()=>[...ctx.movedMeterPair('Example’s Bedroom')];
 const pair=stem=>['temperature','humidity'].map(k=>'sensor.'+stem+'_'+k);
 for(const id of pair('lounge'))ctx.haStates[id]={state:'21'};
 assert.deepEqual(read(),[]);
 for(const id of pair('examples_room'))ctx.haStates[id]={state:'22'};
 assert.deepEqual(read(),pair('examples_room'));
 for(const id of pair('examples_bedroom'))ctx.haStates[id]={state:'20'};
 assert.deepEqual(read(),[]);
 assert.match(ctx.roomClimateText('Living Room'),/—.*—/);
});
