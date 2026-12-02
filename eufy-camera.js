// Shared camera selection and battery readings. Uses the existing HA state map.
let eufySelectedCamera=null;
function eufyCameraAvailable(id){
 const state=haStates?.[id];
 return !!state&&!['unknown','unavailable'].includes(state.state);
}
function eufyCameraChoices(){
 const ids=Object.keys(haStates||{}).filter(id=>id.startsWith('camera.')&&
  haStates[id]?.attributes?.viewer_card===true&&eufyCameraAvailable(id));
 // Deduplicate only available feeds: a stopped DEV bridge must not hide production.
 return ids.filter(id=>!(id==='camera.doorbell'&&ids.includes('camera.doorbell_dev')));
}
function eufyCameraEntity(){
 const ids=eufyCameraChoices();
 if(eufySelectedCamera&&ids.includes(eufySelectedCamera))return eufySelectedCamera;
 const dev=ids.find(id=>haStates[id]?.attributes?.viewer_dev_bridge===true);
 if(dev)return dev;
 if(ids.length)return ids[0];
 // Preserve the original snapshot camera fallback for older HA installations.
 const fallback=Object.keys(haStates||{}).filter(id=>id.startsWith('camera.')&&eufyCameraAvailable(id)&&
  /doorbell|front.?door|eufy/i.test(id+' '+(haStates[id]?.attributes?.friendly_name||'')));
 return fallback[0]||null;
}
function eufyBattery(){
 const preferDev=eufyCameraEntity()==='camera.doorbell_dev';
 const entries=Object.entries(haStates||{}).filter(([id,v])=>{
  if(!id.startsWith('sensor.')||!/doorbell.*battery|battery.*doorbell/i.test(id+' '+(v?.attributes?.friendly_name||'')))return false;
  const raw=v?.state;
  if(raw===null||raw===undefined||String(raw).trim()==='')return false;
  const value=Number(raw);
  return Number.isFinite(value)&&value>=0&&value<=100;
 });
 // Skip unavailable bridge sensors before choosing the active camera's reading.
 entries.sort(([a],[b])=>Number(b.includes('doorbell_dev')===preferDev)-Number(a.includes('doorbell_dev')===preferDev));
 return entries.length?Math.round(Number(entries[0][1].state))+'%':null;
}
