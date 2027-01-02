/* Authenticated, read-only calendar views. Names and sources stay in HA user data. */
(function(){
'use strict';
const zone='Europe/London',key='home_tv_family_calendars_v1',birthdayKey='home_tv_birthday_checklist_v1';
const palette=['#83d6af','#e9b5ef','#a8caff','#ffd58a','#ffaaa6','#a5e3e4','#c5bbff','#d6dba5'];
function dayKey(value){return new Intl.DateTimeFormat('en-CA',{timeZone:zone,year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date(value))}
function addDays(day,n){const d=new Date(day+'T12:00:00Z');d.setUTCDate(d.getUTCDate()+n);return d.toISOString().slice(0,10)}
function monday(day){return addDays(day,-(new Date(day+'T12:00:00Z').getUTCDay()+6)%7)}
function midnight(day){const t=Date.parse(day+'T00:00:00Z');const h=Number(new Intl.DateTimeFormat('en-GB',{timeZone:zone,hour:'2-digit',hourCycle:'h23'}).format(t));return new Date(t-h*3600000).toISOString()}
function eventDay(value){return /^\d{4}-\d{2}-\d{2}$/.test(value)?value:dayKey(value)}
function onDay(event,day){if(!event.start||!event.end)return false;return /^\d{4}-\d{2}-\d{2}$/.test(event.start)?event.start<=day&&event.end>day:Date.parse(event.start)<Date.parse(midnight(addDays(day,1)))&&Date.parse(event.end)>Date.parse(midnight(day))}
function shiftMonth(day,n){const d=new Date(day.slice(0,7)+'-01T12:00:00Z');d.setUTCMonth(d.getUTCMonth()+n);return d.toISOString().slice(0,10)}
function monthDays(day){const start=day.slice(0,7)+'-01',end=shiftMonth(start,1);return {start,end,count:Math.round((Date.parse(end)-Date.parse(start))/86400000)}}
function period(cursor,mode){if(mode==='family')return monthDays(cursor);const month=monthDays(cursor),start=monday(month.start),count=Math.ceil((month.count+(Date.parse(month.start)-Date.parse(start))/86400000)/7)*7;return {start,end:addDays(start,count),count}}
function birthdayBucket(start,today){const day=eventDay(start);return day===today?'today':day>=addDays(today,-14)&&day<today?'past':day>today&&day<=addDays(today,28)?'upcoming':null}
function normalize(value){const calendars=Array.isArray(value?.calendars)?value.calendars.filter(x=>/^calendar\.[a-z0-9_]+$/.test(x.id)&&['agenda','person','birthday','meal','excluded'].includes(x.role)).map((x,i)=>({id:x.id,role:x.role,mealCard:x.mealCard===true||(x.mealCard!==false&&x.role==='meal'),birthdayCard:x.birthdayCard===true||(x.birthdayCard!==false&&x.role==='birthday'),calendarVisible:x.calendarVisible!==false,label:String(x.label||x.id).slice(0,100),color:/^#[0-9a-f]{6}$/i.test(x.color)?x.color:palette[i%palette.length]})):[];const placeholders=Array.isArray(value?.placeholders)?value.placeholders.map(x=>String(x).trim().slice(0,50)).filter(Boolean):[];const people=[...new Set((Array.isArray(value?.people)?value.people:[...calendars.filter(c=>c.role==='person').map(c=>c.label),...placeholders]).map(x=>String(x).trim().slice(0,50)).filter(Boolean))].slice(0,4);return {version:3,calendars,placeholders,people}}
function restoreMealSource(value,states){
 const result=normalize(value);if(result.calendars.some(c=>c.mealCard))return result;
 const matches=Object.values(states||{}).filter(s=>s.entity_id?.startsWith('calendar.')&&/^meal plan(?:ner)?$/i.test(s.attributes?.friendly_name||''));
 if(matches.length===1){const found=result.calendars.find(c=>c.id===matches[0].entity_id);if(found){if(found.mealCard!==false||!value?.calendars?.find(c=>c.id===found.id)?.hasOwnProperty('mealCard'))found.mealCard=true}else result.calendars.push(...normalize({calendars:[{id:matches[0].entity_id,role:'excluded',mealCard:true,calendarVisible:false,label:matches[0].attributes.friendly_name}]}).calendars)}
 return result;
}
function columnEvents(events,person){return events.filter(e=>e.calendar.calendarVisible!==false&&(person?e.calendar.role==='person'&&e.calendar.label===person:['agenda','birthday'].includes(e.calendar.role)))}
function birthdayOccurrence(e){return JSON.stringify([e.calendar.id,e.uid||e.summary||'Birthday',eventDay(e.start)])}
function birthdayDistance(start,today){return Math.round((Date.parse(eventDay(start))-Date.parse(today))/86400000)}
if(typeof module!=='undefined')module.exports={dayKey,addDays,monday,midnight,onDay,period,monthDays,shiftMonth,normalize,restoreMealSource,birthdayBucket,columnEvents,birthdayOccurrence,birthdayDistance};
if(typeof document==='undefined')return;
const card=document.querySelector('.family-sections>.family-section'),overlay=document.getElementById('calendarOverlay');if(!card||!overlay)return;
let config=null,settingsError='',socket=null,loadingSettings=false,requestEpoch=0,cursor=dayKey(Date.now()),miniCursor=monday(dayKey(Date.now())),mode='month',busy=false,lastFetch=0,loadedRange='',data=new Map(),errors=new Map(),activeRefresh=null,pending=new Map(),inventory='',birthdayChecks={},checksReady=false,checksQueue=Promise.resolve();
try{const saved=JSON.parse(localStorage.getItem('home-calendar-view')||'{}');if(['month','family'].includes(saved.mode))mode=saved.mode;if(/^\d{4}-\d{2}-01$/.test(saved.cursor))cursor=saved.cursor}catch{}
const make=(tag,cls,text)=>{const el=document.createElement(tag);if(cls)el.className=cls;if(text!==undefined)el.textContent=text;return el};
const button=(text,action,cls='')=>{const b=make('button',cls,text);b.type='button';b.onclick=action;return b};
const dateLabel=(day,options)=>new Date(day+'T12:00:00Z').toLocaleDateString('en-GB',{timeZone:zone,...options});
const ready=()=>typeof haVerified!=='undefined'&&haVerified&&typeof haSocket!=='undefined'&&haSocket?.readyState===1&&(typeof haStatesReady==='undefined'||haStatesReady);
const persistView=()=>{try{localStorage.setItem('home-calendar-view',JSON.stringify({mode,cursor:cursor.slice(0,7)+'-01'}))}catch{}};
card.classList.add('calendar-card');card.replaceChildren();
const heading=make('div','family-title');heading.append(make('strong','','📅 Calendar'),button('⛶',()=>openCalendar(),'calendar-expand'));heading.lastChild.setAttribute('aria-label','Expand calendar');card.append(heading);
const miniToolbar=make('div','family-calendar-toolbar'),miniPeriod=make('strong');const moveMini=n=>{miniCursor=addDays(miniCursor,n*14);draw();refresh()};const miniPrevious=button('‹',()=>moveMini(-1)),miniNext=button('›',()=>moveMini(1));miniPrevious.setAttribute('aria-label','Previous fortnight');miniNext.setAttribute('aria-label','Next fortnight');miniToolbar.append(miniPrevious,miniPeriod,miniNext);
const views=make('div','family-view-switch');views.setAttribute('aria-label','Calendar layout');const monthButton=button('14-day grid',()=>changeCalendarView('month')),familyButton=button('Family organiser',()=>changeCalendarView('family'));views.append(monthButton,familyButton);
const status=make('p','family-calendar-status');status.setAttribute('role','status');const miniGrid=make('div','family-calendar-surface');miniGrid.id='familyMiniGrid';card.append(miniToolbar,views,status,miniGrid);
const dialog=overlay.querySelector('.calendar-dialog'),grid=document.getElementById('calendarFullGrid'),foot=overlay.querySelector('.calendar-dialog-foot');grid.className='family-calendar-surface';grid.tabIndex=0;grid.setAttribute('aria-label','Calendar events');
const viewSelect=document.getElementById('calendarView');viewSelect.replaceChildren(new Option('Month','month'),new Option('Family organiser','family'));viewSelect.value=mode;
const tools=make('div','family-calendar-tools');const settings=make('details','family-calendar-settings');settings.append(make('summary','','Calendars & names'));const form=make('div');settings.append(form);tools.append(settings,button('↻',()=>refresh(true)));tools.lastChild.setAttribute('aria-label','Refresh calendars');dialog.insertBefore(tools,grid);
const legend=make('div','family-calendar-legend');dialog.insertBefore(legend,grid);
const mealBox=document.querySelector('.meal-days');mealBox.classList.add('family-meals');
const birthdayCard=make('section','family-section birthday-card');birthdayCard.setAttribute('aria-label','Birthdays');const birthdayHeading=make('div','family-title');birthdayHeading.append(make('strong','','🎂 Birthdays'),button('All',()=>showBirthdays()));birthdayHeading.lastChild.setAttribute('aria-label','Open all birthdays');const birthdayList=make('div','birthday-list');birthdayCard.append(birthdayHeading,birthdayList);document.querySelector('.family-sections').append(birthdayCard);
const detail=make('dialog','calendar-day-dialog');detail.setAttribute('aria-label','Calendar details');const detailHead=make('header'),detailTitle=make('h2');detailHead.append(detailTitle,button('✕',()=>detail.close()));detailHead.lastChild.setAttribute('aria-label','Close event details');const detailBody=make('div','calendar-day-body');detail.append(detailHead,detailBody);document.body.append(detail);let detailReturn=null;detail.addEventListener('close',()=>detailReturn?.focus());
function openDetail(title,content){detailReturn=document.activeElement;detailTitle.textContent=title;detailBody.replaceChildren(...content);if(!detail.open)detail.showModal()}
function eventNode(e,day){const el=make('article','family-calendar-event');el.style.setProperty('--calendar-color',e.calendar.color);el.append(make('small','',eventTime(e,day)+' · '+e.calendar.label),make('strong','',e.summary||'Untitled event'));if(e.location)el.append(make('span','',e.location));if(e.description)el.append(make('p','',e.description));return el}
function eventTime(e,day){return /^\d{4}-\d{2}-\d{2}$/.test(e.start)?'All day':eventDay(e.start)<day?'Continues':new Date(e.start).toLocaleTimeString('en-GB',{timeZone:zone,hour:'2-digit',minute:'2-digit'})}
function allEvents(){return (config?.calendars||[]).flatMap(c=>(data.get(c.id)||[]).map(e=>({...e,calendar:c}))).sort((a,b)=>a.start.localeCompare(b.start)||String(a.summary).localeCompare(String(b.summary)))}
function showDay(day,events,label=''){detail.dataset.resume=JSON.stringify({kind:'calendarDay',day,label,sources:[...new Set(events.map(e=>e.calendar.id))]});const content=events.map(e=>eventNode(e,day));if(!content.length)content.push(make('p','',busy?'Loading events…':!ready()?'Connect Home Assistant to see events.':errors.size?'Some calendars could not load.':label&&config?.placeholders.includes(label)?'Calendar not connected yet.':'No events.'));openDetail(dateLabel(day,{weekday:'long',day:'numeric',month:'long'})+(label?' · '+label:''),content)}
function drawMonth(target,events,compact,range=period(cursor,'month')){const today=dayKey(Date.now());target.className='family-calendar-surface calendar-month';target.style.setProperty('--weeks',range.count/7);target.replaceChildren();for(const name of ['Mon','Tue','Wed','Thu','Fri','Sat','Sun'])target.append(make('div','month-weekday',name));for(let i=0;i<range.count;i++){const day=addDays(range.start,i),items=events.filter(e=>onDay(e,day));const cell=button('',()=>showDay(day,items),'month-day'+(day===today?' today':'')+(day.slice(0,7)!==(compact?miniCursor:cursor).slice(0,7)?' adjacent':''));cell.dataset.day=day;cell.setAttribute('aria-label',dateLabel(day,{day:'numeric',month:'long'})+', '+items.length+' events');cell.append(make('b','month-date',String(Number(day.slice(8)))));const dots=make('span','month-dots');[...new Map(items.map(e=>[e.calendar.id,e.calendar])).values()].forEach(c=>{const dot=make('i');dot.style.background=c.color;dot.title=c.label;dots.append(dot)});cell.append(dots);const summaries=make('span','month-summaries');items.slice(0,compact?3:2).forEach(e=>{const text=make('span','month-event',e.summary||'Untitled event');text.style.setProperty('--calendar-color',e.calendar.color);summaries.append(text)});cell.append(summaries);if(items.length>(compact?3:2))cell.append(make('small','month-more','+'+(items.length-(compact?3:2))+' more'));target.append(cell)}}
function drawPlanner(target,events,range=monthDays(cursor)){const today=dayKey(Date.now()),people=[...(config?.people||[])];while(people.length<4)people.push('Person '+(people.length+1));target.className='family-calendar-surface calendar-planner';target.style.setProperty('--days',range.count);target.replaceChildren();target.setAttribute('role','table');target.setAttribute('aria-label',range.count===14?'Fortnight family organiser':'Monthly family organiser');const head=make('div','planner-row planner-head');head.setAttribute('role','row');head.append(make('span','planner-date','Date'));for(const name of [...people,'Other']){const h=make('strong','',name);h.setAttribute('role','columnheader');const source=config?.calendars.find(c=>c.role==='person'&&c.label===name);if(source)h.style.setProperty('--calendar-color',source.color);if(config?.placeholders.includes(name))h.title='Calendar not connected yet';head.append(h)}target.append(head);for(let i=0;i<range.count;i++){const day=addDays(range.start,i),row=make('div','planner-row'+(day===today?' today':'')+([0,6].includes(new Date(day+'T12:00:00Z').getUTCDay())?' weekend':''));row.dataset.day=day;row.setAttribute('role','row');const date=make('span','planner-date',Number(day.slice(8))+' '+dateLabel(day,{weekday:'short'}));date.setAttribute('role','rowheader');row.append(date);for(const person of [...people,null]){const items=columnEvents(events,person).filter(e=>onDay(e,day)),cell=button('',()=>showDay(day,items,person||'Other'),'planner-cell');cell.setAttribute('aria-label',dateLabel(day,{day:'numeric',month:'short'})+' '+(person||'Other')+': '+(items.length?items.map(e=>e.summary).join('; '):config?.placeholders.includes(person)?'Not connected':'No events'));const text=make('span','',items.map(e=>(/^\d{4}-\d{2}-\d{2}$/.test(e.start)?'':eventTime(e,day)+' ')+(e.summary||'Untitled event')).join(' · ')||'');if(items[0])cell.style.setProperty('--calendar-color',items[0].calendar.color);if(config?.placeholders.includes(person))cell.classList.add('placeholder-cell');cell.append(text);if(items.length>1)cell.append(make('small','planner-count',String(items.length)));row.append(cell)}target.append(row)}}
function birthdayGroups(){const groups={today:[],upcoming:[],past:[]},today=dayKey(Date.now());for(const e of allEvents().filter(e=>e.calendar.birthdayCard)){const group=birthdayBucket(e.start,today);if(group)groups[group].push(e)}groups.past.reverse();return groups}
function birthdayRow(e,checklist=false){
 const delta=birthdayDistance(e.start,dayKey(Date.now())),cls='birthday-item'+(delta<0?' birthday-past':'')+(delta===0?' birthday-today':'')+(Math.abs(delta)<=3&&delta!==0?' birthday-near':'');
 const row=make('div',cls),label=button('',()=>checklist?showDay(eventDay(e.start),[e]):showBirthdays(e),'birthday-open');
 label.append(make('span','',e.summary||'Birthday'),make('small','',delta===0?'Today':delta<0?Math.abs(delta)+'d ago':delta===1?'Tomorrow':dateLabel(eventDay(e.start),{day:'numeric',month:'short'})));
 row.append(label);if(!checklist)return row;
 const fields=make('div','birthday-checks');const occurrence=birthdayOccurrence(e);
 for(const [field,title] of [['planMessage','Plan message'],['messageSent','Message sent'],['planPresent','Plan present'],['presentSent','Present sent']]){
  const wrap=make('label'),input=make('input');input.type='checkbox';input.checked=birthdayChecks[occurrence]?.[field]===true;input.disabled=!checksReady;input.setAttribute('aria-label',title+' for '+(e.summary||'Birthday')+' on '+eventDay(e.start));wrap.append(input,make('span','',title));fields.append(wrap);
  input.onchange=()=>{const value=input.checked;input.disabled=true;const active=socket;notice.textContent='Saving…';checksQueue=checksQueue.catch(()=>{}).then(async()=>{try{if(!ready()||socket!==active)throw Error();const latest=await requests({type:'frontend/get_user_data',key:birthdayKey});if(socket!==active)throw Error();const next=latest?.value&&typeof latest.value==='object'&&!Array.isArray(latest.value)?latest.value:{};next[occurrence]={...next[occurrence],[field]:value};await requests({type:'frontend/set_user_data',key:birthdayKey,value:next});if(socket!==active)throw Error();birthdayChecks=next;notice.textContent='Saved';}catch{input.checked=!value;notice.textContent='Could not save. Try again.'}finally{input.disabled=!checksReady}})};
 }
 const notice=make('small','birthday-save',checksReady?'':'Checklist unavailable — reopen to retry');notice.setAttribute('role','status');row.append(fields,notice);return row;
}
async function loadBirthdayChecks(){checksReady=false;const active=socket;try{const result=await requests({type:'frontend/get_user_data',key:birthdayKey});if(socket!==active)return;birthdayChecks=result?.value&&typeof result.value==='object'&&!Array.isArray(result.value)?result.value:{};checksReady=true}catch{birthdayChecks={}}}
window.getFamilyDetailView=()=>detail.open&&detailTitle.textContent!=='Birthdays'?JSON.parse(detail.dataset.resume||'null'):null;
window.restoreCalendarDay=async view=>{if(!/^\d{4}-\d{2}-\d{2}$/.test(view.day))return;cursor=view.day;await refresh(true);showDay(view.day,allEvents().filter(e=>onDay(e,view.day)&&(!view.sources?.length||view.sources.includes(e.calendar.id))),view.label||'')};
window.openBirthdayDetails=()=>showBirthdays();
window.familyViewReady=()=>!!config&&!busy&&!loadingSettings;
async function showBirthdays(focusEvent){
 await loadBirthdayChecks();const content=[],groups=birthdayGroups(),anchor=make('h3','birthday-today-anchor','Today');
 content.push(make('p','','14 days ago through 28 days ahead. Checkboxes only record your plans and actions; they do not send anything.'));
 if(!ready()||busy||!config?.calendars.some(c=>c.birthdayCard)||config.calendars.some(c=>c.birthdayCard&&errors.has(c.id))){content.push(make('p','',!ready()?'Connect Home Assistant.':busy?'Loading birthdays…':'Choose a birthday source or refresh calendars.'));openDetail('Birthdays',content);return}
 content.push(make('h3','','Past 14 days'));const past=[...groups.past].reverse().map(e=>birthdayRow(e,true));content.push(...past);if(!past.length)content.push(make('p','','None'));
 content.push(anchor,...groups.today.map(e=>birthdayRow(e,true)));if(!groups.today.length)content.push(make('p','','No birthdays today'));
 content.push(make('h3','','Next 28 days'),...groups.upcoming.map(e=>birthdayRow(e,true)));if(!groups.upcoming.length)content.push(make('p','','None'));
 openDetail('Birthdays',content);
 const all=[...groups.past].reverse().concat(groups.today,groups.upcoming),rows=[...detailBody.querySelectorAll('.birthday-item')];const index=focusEvent?all.findIndex(e=>birthdayOccurrence(e)===birthdayOccurrence(focusEvent)):-1;
 requestAnimationFrame(()=>{const target=index>=0?rows[index]:anchor;const inset=index>=0?65:Math.max(70,Math.min(280,detail.clientHeight*.35));if(target)detail.scrollTop=Math.max(0,detail.scrollTop+target.getBoundingClientRect().top-detail.getBoundingClientRect().top-inset)});
}
const requests=(command)=>new Promise((resolve,reject)=>{if(!ready()||haSocket!==socket)return reject(Error('Home Assistant disconnected'));const id=haRequestId++;const timer=setTimeout(()=>{pending.delete(id);reject(Object.assign(Error('Request timed out'),{code:'timeout'}))},25000);pending.set(id,{resolve,reject,timer});try{socket.send(JSON.stringify({id,...command}))}catch(e){clearTimeout(timer);pending.delete(id);reject(e)}});
function rejectPending(){for(const p of pending.values()){clearTimeout(p.timer);p.reject(Error('Home Assistant disconnected'))}pending.clear()}
function message(e){let msg;try{msg=JSON.parse(e.data)}catch{return}const p=pending.get(msg.id);if(msg.type!=='result'||!p)return;clearTimeout(p.timer);pending.delete(msg.id);msg.success?p.resolve(msg.result):p.reject(Object.assign(Error(msg.error?.message||'Request failed'),{code:msg.error?.code}))}
async function connect(){
 if(!ready()){if(socket){socket.removeEventListener('message',message);socket=null;rejectPending();requestEpoch++;activeRefresh=null;config=null;birthdayChecks={};checksReady=false;data.clear();errors.clear();loadedRange='';busy=false;loadingSettings=false}draw();return}
 const ids=Object.values(haStates).filter(s=>s.entity_id.startsWith('calendar.')).map(s=>s.entity_id+'|'+s.state).join(';');if(socket===haSocket){if(ids!==inventory){inventory=ids;if(config)refresh(true)}else if(config&&Date.now()-lastFetch>300000)refresh();return}inventory=ids;
 if(socket)socket.removeEventListener('message',message);rejectPending();socket=haSocket;socket.addEventListener('message',message);const active=socket;requestEpoch++;activeRefresh=null;config=null;data.clear();errors.clear();loadedRange='';busy=false;loadingSettings=true;settingsError='';draw();
 try{const result=await requests({type:'frontend/get_user_data',key});if(socket!==active)return;config=restoreMealSource(result?.value,haStates);}
 catch(e){if(socket===active)settingsError='Could not load your calendar choices. Try Refresh.'}
 finally{if(socket===active){loadingSettings=false;draw();if(config)refresh(true)}}
}
function drawSettings(){
 if(!settings.open)return;form.replaceChildren();
 if(!ready()||!config){form.append(make('p','',settingsError||'Connect Home Assistant to choose calendars.'));return}
 form.append(make('p','','Calendar visibility, birthdays and meal plans are independent. Excluding a calendar does not switch off its card. Choices follow your Home Assistant account.'));
 const states=Object.values(haStates).filter(s=>s.entity_id.startsWith('calendar.')).sort((a,b)=>(a.attributes?.friendly_name||a.entity_id).localeCompare(b.attributes?.friendly_name||b.entity_id));
 const rows=[];states.forEach((s,i)=>{const saved=config.calendars.find(c=>c.id===s.entity_id);const row=make('div','family-calendar-setting');row.append(make('span','',s.attributes?.friendly_name||s.entity_id),make('small','',s.entity_id));const select=make('select');select.setAttribute('aria-label','Use '+s.entity_id);select.append(new Option('Excluded',''),new Option('Shared / holiday','agenda'),new Option('Person','person'),new Option('Birthdays','birthday'),new Option('Meal plan','meal'));select.value=saved?.role==='excluded'?'':saved?.role||'';const label=make('input');label.value=saved?.label||s.attributes?.friendly_name||s.entity_id;label.setAttribute('aria-label','Display name for '+s.entity_id);const color=make('input');color.type='color';color.value=saved?.color||palette[i%palette.length];color.setAttribute('aria-label','Colour for '+s.entity_id);row.append(select,label,color);const options=make('div','calendar-source-options');const calendarVisible=make('input');calendarVisible.type='checkbox';calendarVisible.checked=saved?.calendarVisible!==false;calendarVisible.setAttribute('aria-label','Show in calendar '+s.entity_id);const birthdays=make('input');birthdays.type='checkbox';birthdays.checked=saved?.birthdayCard===true;birthdays.setAttribute('aria-label','Show in birthday card '+s.entity_id);const meals=make('input');meals.type='checkbox';meals.checked=saved?.mealCard===true;meals.setAttribute('aria-label','Show in meal plan card '+s.entity_id);for(const [input,text] of [[calendarVisible,'Show in calendar'],[birthdays,'Birthday card (independent)'],[meals,'Meal plan card (independent)']]){const option=make('label');option.append(input,make('span','',text));options.append(option)}select.onchange=()=>{if(select.value==='birthday')birthdays.checked=true;if(select.value==='meal')meals.checked=true};row.append(options);form.append(row);rows.push({id:s.entity_id,select,label,color,calendarVisible,birthdays,meals})});
 // Preserve unavailable selections rather than silently dropping them when saving.
 const missing=config.calendars.filter(c=>!states.some(s=>s.entity_id===c.id));if(missing.length)form.append(make('p','','Unavailable selections kept: '+missing.map(c=>c.label).join(', ')));
 const placeholder=make('input');placeholder.value=config.placeholders.join(', ');placeholder.placeholder='Future calendar names, separated by commas';placeholder.setAttribute('aria-label','Future calendars');form.append(placeholder);
 const peopleInput=make('input');peopleInput.value=config.people.join(', ');peopleInput.setAttribute('aria-label','People column order');peopleInput.placeholder='Four names, in column order';form.append(make('p','','People columns: four display names in order, including future calendars.'),peopleInput);
 const result=make('p','family-calendar-status');const save=button('Save calendars',async()=>{save.disabled=true;result.textContent='Saving…';const next=normalize({calendars:[...rows.filter(r=>r.select.value||r.birthdays.checked||r.meals.checked).map(r=>({id:r.id,role:r.select.value||'excluded',birthdayCard:r.birthdays.checked,mealCard:r.meals.checked,calendarVisible:r.calendarVisible.checked,label:r.label.value,color:r.color.value})),...missing],placeholders:placeholder.value.split(','),people:peopleInput.value.split(',')});const active=socket;try{await requests({type:'frontend/set_user_data',key,value:next});if(socket!==active)return;config=next;;settings.open=false;settings.querySelector('summary').focus();loadedRange='';refresh(true)}catch(e){result.textContent='Could not save. Your previous choices are unchanged.'}finally{save.disabled=false}});form.append(save,result);
}
settings.addEventListener('toggle',()=>{if(settings.open)drawSettings()});
// Derived only from the displayed account's successful calendar snapshot.
// Private display only. Never include event data in Assist input or speech output.
window.haloPrivateDay=offset=>{
 if(![0,1].includes(offset)||!window.haloCalendarSummary())return null;
 const day=addDays(dayKey(Date.now()),offset);
 return allEvents().filter(e=>e.calendar.calendarVisible!==false&&
  ['agenda','person'].includes(e.calendar.role)&&onDay(e,day))
  .map(e=>eventTime(e,day)+' · '+(e.summary||'Busy'));
};
window.haloCalendarSummary=()=>{
 if(!ready()||socket!==haSocket||busy||!config||errors.size||Date.now()-lastFetch>600000)return null;
 const eligible=c=>c.calendarVisible!==false&&['agenda','person'].includes(c.role);
 if(!config.calendars.some(eligible))return null;
 const now=Date.now(),day=dayKey(now);
 const events=allEvents().filter(e=>eligible(e.calendar)&&onDay(e,day));
 const upcoming=events.filter(e=>Date.parse(e.start)>now).sort((a,b)=>Date.parse(a.start)-Date.parse(b.start));
 return {count:events.length,next:upcoming.length?eventTime(upcoming[0],day):'',
   open:()=>showDay(day,events)};
};
function draw(){
 window.haloQueue?.();
 const today=dayKey(Date.now()),week=monday(today),connected=ready();const msg=!connected?'Connect Home Assistant':loadingSettings?'Loading calendars…':settingsError||(!config?.calendars.length?'Choose calendars in the expanded view':busy?'Loading…':errors.size?'Could not load: '+config.calendars.filter(c=>errors.has(c.id)).map(c=>c.label).join(', '):'');status.textContent=msg;foot.textContent=errors.size?msg+' · '+[...new Set(errors.values())].join(' '):msg||'UK time · Tap a date or cell for all events';
 const badge=document.querySelector('.family-panel .offline-pill');if(badge)badge.textContent=!connected?'Not connected':errors.size?'Calendar issue':config?.calendars.length?'Calendars connected':'Choose calendars';
 const label=dateLabel(cursor,{month:'long',year:'numeric'});miniPeriod.textContent=dateLabel(miniCursor,{day:'numeric',month:'short'})+' – '+dateLabel(addDays(miniCursor,13),{day:'numeric',month:'short'});miniPeriod.title='14 days · expand for full month';document.getElementById('calendarPeriodLabel').textContent=label;monthButton.setAttribute('aria-pressed',String(mode==='month'));familyButton.setAttribute('aria-pressed',String(mode==='family'));viewSelect.value=mode;
 const events=connected&&!busy?allEvents():[],monthEvents=events.filter(e=>e.calendar.calendarVisible!==false&&['agenda','person'].includes(e.calendar.role)),plannerEvents=events.filter(e=>e.calendar.calendarVisible!==false&&['agenda','person','birthday'].includes(e.calendar.role));
 for(const [target,compact] of [[miniGrid,true],[grid,false]]){const range=compact?{start:miniCursor,end:addDays(miniCursor,14),count:14}:undefined;if(mode==='family')drawPlanner(target,plannerEvents,range);else {target.removeAttribute('role');target.removeAttribute('aria-label');drawMonth(target,monthEvents,compact,range)}}
 legend.replaceChildren();for(const c of config?.calendars.filter(c=>c.calendarVisible!==false&&['agenda','person'].includes(c.role))||[]){const item=make('span','',c.label);item.style.setProperty('--calendar-color',c.color);legend.append(item)}for(const name of config?.placeholders||[])legend.append(make('span','calendar-placeholder',name+' · not connected'));
 if(!window.renderSamsungFoodMeals?.(mealBox,week)){ mealBox.replaceChildren();const meals=events.filter(e=>e.calendar.mealCard),mealSources=config?.calendars.filter(c=>c.mealCard)||[];for(let i=0;i<7;i++){const day=addDays(week,i),row=button('',()=>showDay(day,meals.filter(e=>onDay(e,day)),'Meals'),'family-meal-day');row.append(make('strong','',dateLabel(day,{weekday:'short'})),make('span','',!connected?'Not connected':busy?'Loading…':!mealSources.length?'Choose calendar':mealSources.some(c=>errors.has(c.id))?'Could not load':meals.filter(e=>onDay(e,day)).map(e=>e.summary||'Untitled meal').join(' · ')||'Not planned'));mealBox.append(row)}}

 birthdayHeading.querySelector('button').textContent='All';birthdayList.replaceChildren();const birthdaySources=config?.calendars.filter(c=>c.birthdayCard)||[];if(!connected||busy||!birthdaySources.length||birthdaySources.some(c=>errors.has(c.id))){birthdayList.append(make('p','',!connected?'Connect Home Assistant':busy?'Loading…':!birthdaySources.length?'Choose a birthday calendar':'Birthdays could not load'));return}
 const groups=birthdayGroups();const items=[...groups.past.slice(0,2).reverse(),...groups.today,...groups.upcoming];items.forEach(e=>birthdayList.append(birthdayRow(e)));if(!items.length)birthdayList.append(make('p','','No birthdays in this window'));
 birthdayHeading.querySelector('button').textContent='All ('+(groups.past.length+groups.today.length+groups.upcoming.length)+')';
}
async function refresh(force=false){
 if(!ready())return connect();if(!config){if(!loadingSettings){socket?.removeEventListener('message',message);socket=null;return connect()}return}
 const range=period(cursor,'month'),today=dayKey(Date.now()),week=monday(today);const start=[range.start,miniCursor,week,addDays(today,-14)].sort()[0],end=[range.end,addDays(miniCursor,14),addDays(week,7),addDays(today,29)].sort().at(-1);const signature=JSON.stringify([start,end,config.calendars.map(c=>c.id)]);
 if(activeRefresh?.signature===signature)return activeRefresh.promise;
 if(!force&&signature===loadedRange&&Date.now()-lastFetch<300000)return;
 const epoch=++requestEpoch,active=socket;
 busy=true;data.clear();errors.clear();draw();
 const promise=Promise.all(config.calendars.map(async c=>{
  try{
   if(!haStates[c.id]||haStates[c.id].state==='unavailable')throw Object.assign(Error(),{code:'unavailable'});
   const result=await requests({type:'call_service',domain:'calendar',service:'get_events',target:{entity_id:c.id},service_data:{start_date_time:midnight(start),end_date_time:midnight(end)},return_response:true});
   const events=result?.response?.[c.id]?.events;
   if(!Array.isArray(events))throw Error('No calendar response');
   if(epoch===requestEpoch&&socket===active)data.set(c.id,events.filter(e=>e.start&&e.end));
  }catch(error){
   if(epoch!==requestEpoch||socket!==active)return;
   const message=error.code==='unavailable'?'Calendar unavailable in Home Assistant.':
    error.code==='timeout'?'Home Assistant did not return calendar events in time.':
    error.code==='unauthorized'?'This Home Assistant account cannot access the calendar.':
    'Check the calendar integration in Home Assistant.';
   errors.set(c.id,message);
  }
 })).then(()=>{
  if(epoch!==requestEpoch||socket!==active)return;
  activeRefresh=null;busy=false;lastFetch=Date.now();loadedRange=signature;draw();
 });
 activeRefresh={signature,promise};
 return promise;
}
window.renderCalendar=()=>{draw();refresh()};window.openCalendar=()=>{cursor=miniCursor;overlay.classList.remove('hidden');draw();refresh();overlay.querySelector('.calendar-dialog-head button').focus()};window.closeCalendar=()=>{overlay.classList.add('hidden');card.querySelector('.calendar-expand').focus()};window.moveCalendar=n=>{cursor=shiftMonth(cursor,n);persistView();draw();refresh()};window.resetCalendar=()=>{cursor=dayKey(Date.now());persistView();draw();refresh()};window.changeCalendarView=value=>{mode=value==='family'?'family':'month';persistView();draw();refresh()};
// Native form editing and modal focus stay separate from screen navigation.
document.addEventListener('keydown',e=>{
 if(detail.open)return;
 if(overlay.classList.contains('hidden'))return;
 if(['Escape','BrowserBack'].includes(e.key)){e.preventDefault();e.stopImmediatePropagation();closeCalendar();return}
 if(e.target.matches('input,select,textarea')&&e.key!=='Tab'){e.stopImmediatePropagation();return}
 const items=[...overlay.querySelectorAll('button:not(:disabled),select,input,summary')].filter(el=>el.getClientRects().length);
 if(e.key==='Tab'){e.stopImmediatePropagation();const first=items[0],last=items.at(-1);if(e.shiftKey&&document.activeElement===first){e.preventDefault();last?.focus()}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first?.focus()}return}
 if(e.key.startsWith('Arrow')){e.preventDefault();e.stopImmediatePropagation();const current=document.activeElement,index=items.indexOf(current);let step=['ArrowLeft','ArrowUp'].includes(e.key)?-1:1;if(grid.contains(current)&&['ArrowUp','ArrowDown'].includes(e.key))step*=mode==='month'?7:5;items[Math.max(0,Math.min(items.length-1,index+step))]?.focus();return}
 if(e.key==='Enter'||e.key===' ')e.stopImmediatePropagation();
},true);
window.addEventListener('home-states-updated',connect);document.addEventListener('visibilitychange',()=>{if(!document.hidden){connect();refresh()}});setInterval(()=>{if(!document.hidden){connect();refresh()}},60000);connect();
})();
