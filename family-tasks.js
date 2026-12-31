/* Shared family tasks are stored in Home Assistant, including schedule metadata. */
(function(){
'use strict';
const entity='todo.family_tasks',root=document.getElementById('familyTodoPanel');if(!root)return;
const el=(tag,text)=>{const n=document.createElement(tag);if(text)n.textContent=text;return n},button=(text,fn)=>{const b=el('button',text);b.type='button';b.onclick=fn;return b};
const today=()=>new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/London',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
const ready=()=>typeof haVerified!=='undefined'&&haVerified&&typeof haSocket!=='undefined'&&haSocket?.readyState===1;
let items=[],loading=false,busy=false,error='',last=0,all=false,person="Everyone";
function request(command){return new Promise((resolve,reject)=>{if(!ready())return reject(Error('Connect Home Assistant'));const socket=haSocket,id=haRequestId++;const clean=()=>{clearTimeout(timer);socket.removeEventListener('message',receive);socket.removeEventListener('close',closed)};const closed=()=>{clean();reject(Error('Home Assistant disconnected'))};const receive=e=>{let m;try{m=JSON.parse(e.data)}catch{return}if(m.id!==id||m.type!=='result')return;clean();m.success?resolve(m.result):reject(Error(m.error?.message||'Request failed'))};const timer=setTimeout(()=>{clean();reject(Error('Home Assistant timed out'))},20000);socket.addEventListener('message',receive);socket.addEventListener('close',closed);try{socket.send(JSON.stringify({id,...command}))}catch(e){clean();reject(e)}})}
const service=(name,data,response=false)=>request({type:'call_service',domain:'todo',service:name,target:{entity_id:entity},service_data:data,...(response?{return_response:true}:{})});
function meta(item){const text=item.description||'',match=text.match(/\n\[Family task data\]\n([\s\S]+)$/);if(match){try{return JSON.parse(match[1])}catch{}}return {created:(text.match(/Created: (.+)/)?.[1]||''),owners:(text.match(/Assigned to: (.+)/)?.[1]||'').split(',').map(s=>s.trim()).filter(Boolean),repeat:/fortnightly/i.test(text)?14:/every Sunday/i.test(text)?7:0,status:item.status==='completed'?'completed':'pending',notes:match?'':text.replace(/^(Assigned to|Created|Repeat|Status):.*$/gm,'').trim()};}
function description(m){return 'Assigned to: '+(m.owners.join(', ')||'Anyone')+'\nCreated: '+m.created+'\nRepeat: '+(m.repeat?'every '+m.repeat+' days':'one-off')+'\nStatus: '+m.status+'\n'+(m.notes||'')+'\n[Family task data]\n'+JSON.stringify(m)}
function nextDate(due,days){let d=new Date(due+'T12:00:00Z');if(!Number.isFinite(+d))d=new Date(today()+'T12:00:00Z');do{d.setUTCDate(d.getUTCDate()+days)}while(d.toISOString().slice(0,10)<=today());return d.toISOString().slice(0,10)}
let taskSocket=null, session=0;
function resetTasks(){
 session++; revision++;
 clearTimeout(feedbackTimer);
 const uncertain=busy;
 if(dialog.open)setPending(dialog.querySelector('form'),false);
 loading=busy=false;
 items=[];last=0;error='';
 needsRefresh=true;
 feedback=uncertain?'Update not confirmed. Check the list before trying again.':'';
 if(dialog.open)status.textContent=feedback || 'Connection changed. Refresh tasks before saving.';
 listBody.replaceChildren();
}
function syncTasks(){
 const socket=ready()?haSocket:null;
 if(socket!==taskSocket){
   resetTasks();
   taskSocket=socket;
   render();
 }
 if(socket)load();
}
let feedbackTimer, feedback='', revision=0, needsRefresh=false;
async function load(force=false){
 if(loading || busy || !ready() || (!force && Date.now()-last<15000))return;
 const token=++revision, socket=haSocket;
 loading=true;
 if(force)feedback='';
 render();
 try{
  const result=await service('get_items',{},true);
  if(token!==revision || socket!==haSocket)return;
  const list=result?.response?.[entity]?.items;
  if(!Array.isArray(list))throw Error('Family tasks list could not be read');
  items=list;
  last=Date.now();
  error='';
  needsRefresh=false;
 }catch(e){
  if(token===revision){
   // State events can be frequent. Apply the read interval on failure too.
   last=Date.now();needsRefresh=true;
   error=items.length?'Showing the previous list. Refresh before editing.':'Could not load tasks. Check the connection and refresh.';
  }
 }finally{
  if(token===revision){loading=false;render()}
 }
}
function setPending(form,pending){
 if(!form)return;
 form.setAttribute('aria-busy',String(pending));
 for(const field of form.elements)field.disabled=pending;
 form.querySelector('button[type=submit]').textContent=pending?'Saving task…':'Save task';
}
async function save(fn){
 if(busy)return;
 if(!ready() || taskSocket!==haSocket){
   status.textContent='Reconnect and refresh before saving.';
   return;
 }
 const owner=session;
 if(needsRefresh){
  status.textContent='Refresh the list before sending another update.';
  addRetry();
  return;
 }
 ++revision;
 loading=false;
 busy=true;
 const editing=dialog.open;
 feedback='Saving task…';
 const form=editing?dialog.querySelector('form'):null;
 if(editing){
  status.textContent=feedback;
  setPending(form,true);
  status.scrollIntoView({block:'nearest'});
 }
 render();
 try{
  await fn();
  if(owner!==session)return;
  feedback='Task update accepted';
  clearTimeout(feedbackTimer);
  feedbackTimer=setTimeout(()=>{if(feedback==='Task update accepted'){feedback='';render()}},4500);
  if(editing && dialog.open)dialog.close();
 }catch(e){
  if(owner!==session)return;
  feedback='Update not confirmed. Check the list before trying again.';
  if(editing && dialog.open){
   status.textContent=feedback;
   form.querySelector('button[type=submit]').textContent='Checking list…';
  }
 }finally{
  if(owner===session){
   busy=false;
   needsRefresh=true;
   last=0;
   await load();
   if(owner===session && editing && dialog.open && form.isConnected){
    setPending(form,false);
    if(needsRefresh)addRetry();
    status.scrollIntoView({block:'nearest'});
    if(document.activeElement===document.body || document.activeElement===dialog)
      (status.querySelector('button')||form.querySelector('button[type=submit]')).focus({preventScroll:true});
   }
   render();
  }
 }
}
function addRetry(){
 const retry=button('Refresh list',async()=>{
   const owner=session;
   retry.disabled=true;
   await load(true);
   if(owner!==session)return;
   retry.disabled=false;
   status.textContent=needsRefresh?'Still unavailable. Reconnect and refresh.':'List refreshed. Check the task before resubmitting.';
   if(needsRefresh)status.append(retry);
 });
 status.append(retry);
}
const dialog=el('dialog');dialog.className='family-task-dialog';const status=el('p');status.setAttribute('role','status');document.body.append(dialog);
function edit(item){const m=item?meta(item):{created:today(),owners:[],repeat:0,status:'pending',notes:''};dialog.replaceChildren();const head=el('header');head.append(el('h2',item?'Edit task':'Add task'),button('Close',()=>dialog.close()));const form=el('form');const field=(label,type,value)=>{const wrap=el('label',label),input=el('input');input.type=type;input.value=value||'';wrap.append(input);form.append(wrap);return input};const title=field('Title','text',item?.summary);title.required=true;title.maxLength=200;const due=field('Deadline / show from','date',item?.due?.slice(0,10)||today());due.required=true;form.append(el('small','Created: '+m.created));const owners=el('fieldset');owners.append(el('legend','Assigned to'));for(const person of ['Martin','Gill','Cameron','Molly']){const label=el('label',person),check=el('input');check.type='checkbox';check.value=person;check.checked=m.owners.includes(person);label.prepend(check);owners.append(label)}form.append(owners);const repeatLabel=el('label','Repeat'),repeat=el('select');for(const [v,t] of [[0,'One-off'],[1,'Daily'],[7,'Weekly'],[14,'Fortnightly'],[28,'Every 4 weeks']]){const o=el('option',t);o.value=v;repeat.append(o)}repeat.value=m.repeat||0;repeatLabel.append(repeat);form.append(repeatLabel,el('small','Weekly and fortnightly tasks keep the weekday of their deadline.'));const stateLabel=el('label','Status'),state=el('select');for(const [v,t] of [['pending','Pending'],['in progress','In progress'],['completed','Completed'],['cancelled','Cancelled']]){if(!item&&['completed','cancelled'].includes(v))continue;const o=el('option',t);o.value=v;state.append(o)}state.value=item?.status==='completed'&&m.status!=='cancelled'?'completed':m.status;stateLabel.append(state);form.append(stateLabel);const notesLabel=el('label','Notes'),notes=el('textarea');notes.value=m.notes||'';notesLabel.append(notes);form.append(notesLabel);const submit=el('button','Save task');submit.type='submit';form.append(submit);form.onsubmit=e=>{e.preventDefault();if(busy||form.getAttribute('aria-busy')==='true'||!form.reportValidity())return;if(!title.value.trim()){
 title.setCustomValidity('Enter a task title.');
 title.reportValidity();
 return;
}
const data={...m,owners:[...owners.querySelectorAll('input:checked')].map(n=>n.value),repeat:Number(repeat.value),status:state.value,notes:notes.value};let date=due.value;if(data.status==='completed'&&data.repeat){data.lastCompleted=new Date().toISOString();data.status='pending';date=nextDate(date,data.repeat)}const payload={description:description(data),due_date:date};save(()=>item?service('update_item',{item:item.uid,rename:title.value.trim(),status:['completed','cancelled'].includes(data.status)?'completed':'needs_action',...payload}):service('add_item',{item:title.value.trim(),...payload}))};
 title.oninput=()=>title.setCustomValidity('');
 title.autofocus=!item;
 status.textContent='';
 dialog.setAttribute('aria-labelledby','taskEditorHeading');
 head.firstElementChild.id='taskEditorHeading';
 dialog.append(head,form,status);
 dialog.showModal();
 if(item)head.querySelector('button').focus();
 else title.focus();
}
async function complete(item){const m=meta(item);m.lastCompleted=new Date().toISOString();m.status=m.repeat?'pending':'completed';await save(()=>service('update_item',{item:item.uid,status:m.repeat?'needs_action':'completed',description:description(m),...(m.repeat?{due_date:nextDate(item.due?.slice(0,10),m.repeat)}:{})}))}
const listDialog=el('dialog');listDialog.className='family-task-dialog family-task-list-dialog';listDialog.setAttribute('aria-label','Family tasks');const listHead=el('header'),listBody=el('section');listHead.append(el('h2','Family tasks'),button('Close',()=>listDialog.close()));listDialog.append(listHead,listBody);document.body.append(listDialog);
function openList(){all=true;renderPanel(listBody,true);if(!listDialog.open)listDialog.showModal();listHead.querySelector('button').focus()}
window.openFamilyTasks=openList;
window.haloTaskSummary=()=>{
 if(!ready()||taskSocket!==haSocket||needsRefresh||error||!last||Date.now()-last>150000)return null;
 const day=today();
 return items.filter(i=>i.status!=='completed'&&i.due&&i.due.slice(0,10)<=day).length;
};
window.haloOpenDue=()=>{person='Everyone';openList();all=false;render()};
function render(){window.haloQueue?.();renderPanel(root);if(listDialog.open)renderPanel(listBody,true)}
function renderPanel(host,expanded=false){
 const active=document.activeElement;
 const buttons=[...host.querySelectorAll('button')];
 const index=buttons.indexOf(active);
 const rowId=active?.closest('.family-task-row')?.dataset.taskId;
 const top=host.querySelector('.family-task-items')?.scrollTop || 0;
 renderList(host,expanded);
 const list=host.querySelector('.family-task-items');
 if(list)list.scrollTop=top;
 const controls=[...host.querySelectorAll('button')];
 const refresh=host.querySelector('[aria-label="Refresh tasks"]');
 refresh.disabled=loading || busy || !ready();
 for(const control of controls){
   if(control===refresh)continue;
   if((busy || needsRefresh) && (control.closest('.family-task-row') || control===controls[0]))control.disabled=true;
 }
 if(ready()){
   const note=el('span',feedback || (loading?'Refreshing…':''));
   note.setAttribute('role','status');
   if(note.textContent)host.querySelector('.family-task-tools').after(note);
   if(error || loading)list?.querySelector('p')?.remove();
 }
 if(index>=0){
   const target=rowId?controls.find(b=>b.closest('.family-task-row')?.dataset.taskId===rowId &&
      b.classList.contains('family-task-open')===active.classList.contains('family-task-open')):controls[index];
   const same=target && !target.disabled && (rowId || target.textContent===active.textContent) &&
     target.getAttribute('aria-label')===active.getAttribute('aria-label');
   (same?target:controls.find(b=>!b.disabled))?.focus({preventScroll:true});
 }
}
function renderList(host,expanded=false){host.replaceChildren();const tools=el('div');tools.className='family-task-tools';const add=button('+ Add',()=>edit()),toggle=button(expanded?(all?'Due now':'All tasks'):'Open list ↗',()=>{if(expanded){all=!all;render()}else openList()}),refresh=button('↻',()=>load(true));add.disabled=!ready()||busy;refresh.disabled=loading||busy;refresh.setAttribute('aria-label','Refresh tasks');tools.append(add,toggle,refresh);host.append(tools);if(expanded){const filters=el('div');filters.className='family-task-filters';for(const name of ['Everyone','Martin','Gill','Cameron','Molly']){const b=button(name,()=>{person=name;render()});b.setAttribute('aria-pressed',String(person===name));filters.append(b)}host.append(filters)}if(!ready()){host.append(el('p','Connect Home Assistant to load tasks.'));return}if(error)host.append(el('p',error));const shown=items.filter(i=>(!expanded||person==='Everyone'||meta(i).owners.includes(person))).filter(i=>(expanded&&all)||(i.status!=='completed'&&(!i.due||i.due.slice(0,10)<=today()))).sort((a,b)=>(a.status==='completed')-(b.status==='completed')||(a.due||'').localeCompare(b.due||''));const list=el('div');list.className='family-task-items';for(const item of shown){const m=meta(item),due=item.due?.slice(0,10),row=el('div');row.className='family-task-row';if(item.uid)row.dataset.taskId=item.uid;const open=button(item.summary,()=>edit(item));open.className='family-task-open';const detail=el('small',(m.owners.join(' & ')||'Anyone')+' · '+(item.status==='completed'?m.status:due?(due<today()?'Overdue · ':'Due · ')+due:'No deadline')+(m.repeat?' · repeats':''));if(item.status!=='completed'&&due<today())detail.className='task-overdue';open.append(detail);row.append(open);if(item.status!=='completed'){const done=button('✓',()=>complete(item));done.setAttribute('aria-label','Complete '+item.summary);done.disabled=busy;row.append(done)}list.append(row)}if(!shown.length)list.append(el('p',loading?'Loading tasks…':expanded&&all?'No matching tasks.':'Nothing due today. Open the list for upcoming tasks.'));host.append(list)}
const css=el('style');css.textContent='.family-task-tools{display:flex;gap:5px;margin:5px 0}.family-task-items{overflow:auto;min-height:0}.family-task-row{display:flex;gap:5px;border-bottom:1px solid var(--hh-line,#3c526a);padding:5px 0}.family-task-open{flex:1;text-align:left;min-width:0}.family-task-open small{display:block;font-size:11px;color:var(--hh-muted,#bed0e4);margin-top:3px}.family-task-open .task-overdue{color:#ffd18b}.family-task-dialog{width:min(620px,92vw);max-height:90dvh;overflow:auto;background:var(--hh-inset,#192d43);color:var(--hh-text,#edf5ff);border:1px solid var(--hh-line,#6e879f);border-radius:16px;padding:16px}.family-task-dialog::backdrop{background:var(--hh-scrim,#050b17cc)}.family-task-dialog header{display:flex;justify-content:space-between;align-items:center}.family-task-dialog h2{margin:0;font-size:22px}.family-task-dialog form{display:grid;gap:10px}.family-task-dialog label{display:flex;flex-direction:column;gap:4px}.family-task-dialog input:not([type=checkbox]),.family-task-dialog select,.family-task-dialog textarea{background:var(--hh-panel,#233b55);color:var(--hh-text,#edf5ff);border:1px solid var(--hh-line,#637e99);border-radius:8px;padding:9px;font:inherit}.family-task-dialog fieldset{display:flex;flex-wrap:wrap;gap:14px;border:1px solid var(--hh-line,#637e99);border-radius:8px}.family-task-dialog fieldset label{flex-direction:row}.family-task-dialog button,.family-task-tools button,.family-task-row button{background:var(--hh-panel,#233b55);color:var(--hh-text,#edf5ff);border:1px solid var(--hh-line,#637e99);border-radius:8px;padding:7px;font:inherit}.family-task-dialog small{color:var(--hh-muted,#b7cbe0)}';css.textContent+=`
#familyTodoPanel{display:flex;flex-direction:column;gap:3px;overflow:hidden!important}
#familyTodoPanel .family-task-tools{flex:none;margin:2px 0;gap:4px}
#familyTodoPanel button{font-size:11px!important;line-height:1.2!important;padding:5px 6px!important;min-height:28px!important}
#familyTodoPanel .family-task-row{padding:3px 0;align-items:center}
#familyTodoPanel .family-task-open{font-size:12px!important;border:0;background:transparent;line-height:1.25!important}
#familyTodoPanel .family-task-open small{font-size:10px!important;line-height:1.25}
#familyTodoPanel p{font-size:11px;line-height:1.35;margin:6px 2px}
#familyTodoPanel .family-task-row>button:last-child:not(.family-task-open){flex:0 0 30px;max-width:30px}
.family-task-list-dialog{width:min(940px,94vw);height:86dvh;box-sizing:border-box;overflow:hidden}
.family-task-list-dialog[open]{display:flex;flex-direction:column;gap:10px}
.family-task-list-dialog>section{display:flex;flex-direction:column;min-height:0;flex:1;gap:8px}
.family-task-list-dialog .family-task-items{flex:1;overflow:auto}
.family-task-list-dialog .family-task-open{font-size:15px;line-height:1.35}
.family-task-list-dialog .family-task-open small{font-size:12px}
.family-task-filters{display:flex;flex-wrap:wrap;gap:5px}
.family-task-filters button{font-size:13px}.family-task-filters button[aria-pressed=true]{background:var(--hh-selected,#2c6054);border-color:var(--hh-accent,#85c5ac)}
#dashboardPage .birthday-card .birthday-open{font-size:11px!important;padding:3px 5px!important;min-height:23px!important;line-height:1.15!important}
#dashboardPage .birthday-card .birthday-open small{font-size:10px!important}
#dashboardPage .birthday-card .birthday-item{min-height:23px!important;margin:2px 0!important}
#dashboardPage .family-sections>.find-panel{justify-content:flex-start!important;gap:5px!important;padding:8px!important}
#dashboardPage .find-panel .family-title{font-size:12px!important;line-height:1.2!important;margin:0!important}
#dashboardPage .find-panel .family-location-preview{display:flex;flex-direction:row;align-items:center;justify-content:flex-start;flex-wrap:wrap;gap:5px;min-height:0}
#dashboardPage .find-panel .family-location-preview button{font-size:11px!important;line-height:1.2!important;padding:5px 7px!important;min-height:28px!important;flex:1 1 42%;margin:0!important}
#dashboardPage .find-panel .family-location-summary{font-size:9px!important;line-height:1.2!important;margin:0!important}
.family-task-dialog form button[type=submit]{min-height:46px}
.family-task-dialog form[aria-busy=true] button[type=submit]{opacity:1;color:#fff;background:var(--hh-raised,#294665)}
.family-task-dialog [role=status]{overflow-wrap:anywhere}
.family-task-dialog [role=status]:empty{display:none}
`;document.head.append(css);
// A new sign-in must never reuse another account's draft. Ordinary socket
// recovery retains the editor but requires a fresh list before another write.
window.addEventListener('halo-session-replaced',()=>{
 if(dialog.open)dialog.close();
 dialog.replaceChildren();
 person='Everyone';
 taskSocket=null;
 resetTasks();
 render();
});
window.addEventListener('home-states-updated',syncTasks);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)syncTasks()});
setInterval(()=>{if(!document.hidden)syncTasks()},60000);
render();syncTasks();
})();
