/* Presentation preferences only. No account data, provider URLs or readings are persisted. */
(function(){
'use strict';
const themes=[
 ['Halo Mint','#101b2d','#213851','#66d5be'],
 ['Atlantic Blue','#0a1930','#173961','#88caff'],
 ['Golden Hour','#211d18','#473b27','#ffd66b'],
 ['Forest Walk','#0e221e','#204437','#96e49f'],
 ['Ember Red','#26161f','#502936','#ff9a99'],
 ['Northern Lights','#1a1832','#36315b','#c7afff']
];
// Keep each theme's canvas. The optional pair supplies the glass and highlight.
const balancedPairs=[
 ['#164746', '#ffce94'],
 ['#303f69', '#ffe18a'],
 ['#194448', '#ffda7c'],
 ['#384429', '#ffc29b'],
 ['#493052', '#ffae99'],
 ['#174456', '#dfbdff']
];
function scheme(i,balanced){
 const [name,base]=themes[i];
 return balanced?[name,base,...balancedPairs[i]]:themes[i];
}
const pins={room:'Living room temperature',event:'Next event',tasks:'Tasks due',shopping:'Shopping count',
 heat:'Heating',range:'Vehicle range',pets:'Pet care battery',recent:'Recently opened shows'};
const defaults=['Netflix','NOW','BBC iPlayer','Prime Video'];
function list(value,allowed,max){
 return [...new Set(Array.isArray(value)?value:[])].filter(x=>allowed.includes(x)).slice(0,max);
}
function options(value={}){
 return {classic:value?.classic===true,balanced:value?.balanced===true,theme:Number.isInteger(value?.theme)&&themes[value.theme]?value.theme:0,
   pins:list(value?.pins,Object.keys(pins),2),
   favourites:list([...(Array.isArray(value?.favourites)?value.favourites:[]),...defaults],apps,4)};
}
function choose(cards,selected){
 const priority=['offline','alert',...selected,'event','tasks','shopping','quiet','room'];
 return [...new Set(priority)].filter(k=>cards[k]&&(selected.includes(k)||!cards[k].optional)).slice(0,3);
}
if(typeof module!=='undefined'&&module.exports){module.exports={choose,list,themes,scheme};return}
const key='halo-appearance-v1', body=document.body, shell=document.querySelector('main.shell');
if(!shell||!window.haloLayout)return;
let settings=options(),native=false,shared=true,queued=false,lastFocus=null;
try{settings=options(JSON.parse(localStorage.getItem(key)))}catch{}
const make=(tag,label)=>{const n=document.createElement(tag);if(label)n.textContent=label;return n};
function button(label,fn){const b=make('button',label);b.type='button';b.onclick=fn;return b}
const top=make('section'),summary=make('section'),cards=make('div'),dialog=make('dialog');
top.id='haloWelcome'; summary.id='haloSummary'; cards.id='haloCards';dialog.id='haloAppearance';
dialog.setAttribute('aria-labelledby','haloTitle');
const greeting=make('strong'),weather=button('Weather',()=>window.openHomeWeather?.());
const info=make('div'),timeLabel=make('b'),dateLabel=make('span');
info.className='hhInfo';weather.className='wx-summary';
const source=document.querySelector('.dash-top-info [data-weather-summary]');
window.haloClock=(time,day)=>{
 setText(timeLabel,time);setText(dateLabel,day);
 setText(greeting,document.getElementById('greeting').textContent);
};
const setText=(el,value)=>{if(el.textContent!==value)el.textContent=value};
function forecast(){
 return {brief:source?.firstChild?.textContent?.trim()||'Weather unavailable',
   sun:source?.querySelector('.wx-sun-summary')?.textContent||''};
}
function syncForecast(){
 const {brief,sun}=forecast();
 weather.replaceChildren(document.createTextNode(brief));
 if(sun){
  const line=make('span',sun);line.className='wx-sun-summary';weather.append(line);
 }
 weather.setAttribute('aria-label',source?.getAttribute('aria-label')||brief+'. Open weather details');
}
if(source)new MutationObserver(syncForecast).observe(source,{childList:true,subtree:true,characterData:true});
syncForecast();
info.append(timeLabel,dateLabel,weather);
top.append(greeting,button('Appearance',()=>edit('look')),info);
window.haloBanner=()=>({...forecast(),fromRight:body.dataset.homeScreen==='launcher',
 fromIndex:['launcher','tv','home','family'].indexOf(body.dataset.homeScreen),
 reduced:matchMedia('(prefers-reduced-motion: reduce)').matches});
const head=make('div');
head.append(make('strong','Highlights'),button('Edit pins',()=>edit('pins')));
summary.append(head,cards);
shell.prepend(top);shell.querySelector('.launcher-split').append(summary);body.append(dialog);
const classic=button('Appearance',()=>edit('look'));
classic.className='launcher-link';classic.id='haloClassicSettings';
shell.querySelector('.footer').append(classic);
const browserNote=make('small','Open apps here. Saved Shows are available in Halo for Android.');
browserNote.id='haloBrowserNote';shell.querySelector('.launcher-entertainment').append(browserNote);

function palette(i,balanced){
 const [,base,panel,accent]=scheme(i,balanced);
 body.toggleAttribute('data-balanced',balanced);
 // Resolve once on selection. Late-injected styles and dialogs inherit the same
 // colours without rewriting the DOM or scanning the document on each update.
 function mix(a,b,amount){
  const rgb=hex=>parseInt(hex.slice(1),16);
  return '#'+[16,8,0].map(shift=>{
   const channel=hex=>(rgb(hex)>>shift)&255;
   return Math.round(channel(a)*(1-amount)+channel(b)*amount).toString(16).padStart(2,'0');
  }).join('');
 }
 const colours={base,panel,accent,
  well:mix(base,'#000000',.24),inset:mix(base,panel,.52),
  raised:mix(panel,accent,.10),selected:balanced?mix(panel,accent,.12):i===0?'#285b4c':mix(panel,accent,.22),
  line:mix(panel,accent,.43),text:mix('#ffffff',accent,.06),
  muted:mix('#ffffff',panel,.21),'on-accent':'#131313',
  scrim:mix(base,'#000000',.68)+'ab',veil:base+'e8'};
 // The camera is portalled directly under html to escape WebView clipping.
 // Publish the tokens there too, including during preview, cancel and undo.
 for(const [name,value] of Object.entries(colours)){
  document.documentElement.style.setProperty('--hh-'+name,value);
  body.style.setProperty('--hh-'+name,value);
 }
 body.dataset.palette=String(i);
}
function permitted(k){return !(shared&&['recent','range'].includes(k))&&(k!=='recent'||native)}
const confirmation=make('span');
confirmation.id='haloSaved';
confirmation.setAttribute('role','status');
body.append(confirmation);
let confirmationTimer;
// One transient, reversible local action. Never undo across an intervening edit.
function saved(previous,stored){
 const clear=()=>{clearTimeout(confirmationTimer);confirmation.replaceChildren()};
 const undo=button('Undo',()=>{
  try{
   if(localStorage.getItem(key)!==stored){clear();notify('Preferences changed. Reopen Halo to see the latest settings.');return}
   localStorage.setItem(key,JSON.stringify(previous));
  }catch{notify('Could not restore preferences. Try Undo again.');return}
  clear();settings=previous;apply(true);
  (settings.classic?classic:top.querySelector('button')).focus({preventScroll:true});
  notify('Previous preferences restored');
 });
 confirmation.replaceChildren(make('span','✓ Preferences saved'),undo);
 const expire=()=>{if(!confirmation.matches(':focus-within')&&!(matchMedia('(hover:hover)').matches&&confirmation.matches(':hover')))clear()};
 const start=()=>{clearTimeout(confirmationTimer);confirmationTimer=setTimeout(expire,5000)};
 undo.onblur=start;confirmation.onpointerleave=start;start();
}
function edit(page,highlight){
 clearTimeout(confirmationTimer);
 confirmation.textContent='';
 const trigger=document.activeElement;
 const issue=make('p');
 issue.className='hhIssue';
 issue.setAttribute('role','alert');
 function updateSave(){
  const missing=4-draft.favourites.length;
  save.disabled=missing>0&&page==='apps';
  save.textContent=missing?'Choose '+missing+' more favourite'+(missing===1?'':'s'):'Save';
 }

 let draft=options(settings);
 const close=()=>{palette(settings.theme,settings.balanced);dialog.close()};
 function draw(){
  const title=make('h2','Personalise Halo');title.id='haloTitle';
  const actions=make('div');actions.className='hhRow';
  for(const [id,label] of [['look','Appearance'],['pins','Pins'],['apps','Favourites']]){
   const tab=button(label,()=>{page=id;draw();dialog.querySelector('[aria-pressed=true]')?.focus()});
   tab.setAttribute('aria-pressed',String(page===id));actions.append(tab);
  }
  const pane=make('div');pane.className='hhPane';
  dialog.dataset.page=page;
  dialog.replaceChildren(title,actions,pane);
  const grid=make('div');grid.className='hhGrid';
  if(page==='look'){
   const mode=button('',event=>{
    // Touch selects the labelled half. Space, Enter and the remote toggle.
    const box=mode.getBoundingClientRect();
    draft.balanced=event.detail&&event.clientX?event.clientX>=box.left+box.width/2:!draft.balanced;
    preview();
   });
   mode.className='hhMode';
   mode.setAttribute('role','switch');
   mode.setAttribute('aria-label','Use 60:30:10 colours');
   mode.append(make('span','Original'),make('span','60:30:10'));
   const hint=make('p');
   hint.id='hhModeHint';
   mode.setAttribute('aria-describedby',hint.id);
   function preview(){
    palette(draft.theme,draft.balanced);
    mode.setAttribute('aria-checked',String(draft.balanced));
    hint.textContent=draft.balanced?'60% background · 30% panels · 10% highlights':'Use the original colours for each theme.';
    [...grid.children].forEach((el,i)=>{
     const [,base,panel,accent]=scheme(i,draft.balanced);
     el.style.setProperty('--sample',accent);
     el.style.setProperty('--canvas',base);
     el.style.setProperty('--glass',panel);
     el.style.background=panel;
     el.style.color=accent;
     el.setAttribute('aria-pressed',String(i===draft.theme));
    });
   }
   themes.forEach(([name],i)=>grid.append(button(name,()=>{draft.theme=i;preview()})));
   preview();
   pane.append(mode,hint,grid);
   const layout=button('',()=>{draft.classic=!draft.classic;refresh()});
   const refresh=()=>{layout.textContent=draft.classic?'Layout · Classic launcher':'Layout · Home and TV'};
   refresh();layout.className='hhLayout';
   pane.append(layout,make('p','Switch layouts without losing albums, pins, favourites or Shows.'));
  }else{
   const isPin=page==='pins',max=isPin?2:4,selected=isPin?draft.pins:draft.favourites;
   const note=make('p');note.setAttribute('role','status');
   const order=make('div');order.className='hhOrder';
   const name=id=>isPin?pins[id]:id;
   pane.append(note,order,grid);
   function move(id,to){
    const from=selected.indexOf(id);
    if(from<0||to<0||to>=selected.length||from===to)return;
    selected.splice(from,1);selected.splice(to,0,id);update();
    order.children[to].querySelector('button:enabled').focus({preventScroll:true});
    note.textContent=name(id)+' moved to position '+(to+1)+'. Save to keep this order.';
   }
   function row(id,i){
    const line=make('div'),grip=make('span','⠿  '+(i+1)+' · '+name(id));
    line.append(grip);
    for(const step of [-1,1]){
     const b=button(step<0?'↑':'↓',()=>move(id,i+step));
     b.setAttribute('aria-label','Move '+name(id)+(step<0?' earlier':' later'));
     b.disabled=i+step<0||i+step>=selected.length;line.append(b);
    }
    const target=e=>Array.from(order.children).findIndex(el=>{
     const r=el.getBoundingClientRect();
     return e.clientY>=r.top&&e.clientY<=r.bottom&&e.clientX>=r.left&&e.clientX<=r.right;
    });
    grip.onpointerdown=e=>{
     if(!e.isPrimary||e.button!==0)return;
     grip.setPointerCapture(e.pointerId);line.classList.add('lifting');
    };
    grip.onpointermove=e=>{
     if(!grip.hasPointerCapture(e.pointerId))return;
     const at=target(e);
     Array.from(order.children).forEach((el,j)=>el.classList.toggle('landing',j===at&&j!==i));
    };
    grip.onlostpointercapture=()=>{for(const child of order.children)child.classList.remove('landing','lifting')};
    grip.onpointerup=e=>{if(grip.hasPointerCapture(e.pointerId))move(id,target(e))};
    return line;
   }
   const update=()=>{
    note.textContent=isPin?selected.length+' pinned · '+(3-selected.length)+' automatic. Alerts come first.':
      selected.length===4?'Drag to reorder · Deselect an app to replace it.':selected.length+' of 4 selected · Choose another app.';
    order.replaceChildren(...(selected.length>1&&(!isPin||selected.every(permitted))?selected.map(row):[]));
    for(const b of grid.children){
     const n=selected.indexOf(b.dataset.choice);
     b.setAttribute('aria-pressed',String(n>=0));b.disabled=n<0&&selected.length>=max;
     b.textContent=(n>=0?(isPin?'✓ ':String(n+1)+' · '):'')+(isPin?pins[b.dataset.choice]:b.dataset.choice);
    }
    updateSave();
   };
   for(const id of isPin?Object.keys(pins).filter(permitted):apps){
    const b=button('',()=>{const n=selected.indexOf(id);if(n>=0)selected.splice(n,1);else if(selected.length<max)selected.push(id);update()});
    b.dataset.choice=id;grid.append(b);
   }
   update();
   if(highlight && isPin){
    const choice=Array.from(grid.children).find(b=>b.dataset.choice===highlight);
    if(choice)choice.classList.add('hhTarget');
   }
  }
  const foot=make('div');foot.className='hhRow hhFoot';
  foot.append(button('Cancel',close),save);
  dialog.append(issue,foot);
  updateSave();
 }
 const save=button('Save',()=>{
   if(draft.favourites.length!==4){
    page='apps';draw();
    dialog.querySelector('[data-choice][aria-pressed=false]:enabled')?.focus();
    return;
   }
   try{localStorage.setItem(key,JSON.stringify(draft))}catch{issue.textContent='Could not save on this device. Try again or cancel.';return}
   const previous=settings;settings=options(draft);close();apply(true);
   const target=settings.classic?classic:trigger?.getClientRects().length?trigger:top.querySelector('button');
   target.focus({preventScroll:true});
   saved(previous,JSON.stringify(draft));
 });
 draw();dialog.showModal();
 const target=dialog.querySelector('.hhTarget');
 if(target&&!target.disabled)target.focus();
 else dialog.querySelector('.hhRow [aria-pressed=true]')?.focus({preventScroll:true});
 target?.scrollIntoView({block:'nearest'});
}
dialog.addEventListener('close',()=>{if(!dialog.open)palette(settings.theme,settings.balanced)});
function apply(reset){
 palette(settings.theme,settings.balanced);
 body.classList.toggle('haloSplit',!settings.classic);
 window.haloLayout(!settings.classic);
 const screen=body.dataset.homeScreen;
 const restoring=document.querySelector('.view-resume-boot,dialog[open]')||document.documentElement.classList.contains('view-resume-boot');
 if(restoring){
  document.querySelectorAll('#homeScreenNav button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.homeScreen===screen)));
 }else navigateHome(reset||(!settings.classic&&!sessionStorageSafe())?'launcher':screen,false,true);
 if(native)AndroidLauncher.tvPage(false,false);
 window.haloPaint();
}
function sessionStorageSafe(){
 try{
  const v=JSON.parse(localStorage.getItem('home-view-resume-v1'));
  return !!(v?.panel&&Date.now()-v.at<120000);
 }catch{return false}
}
window.haloTvOptions=()=>settings.classic?null:{theme:settings.theme,balanced:settings.balanced,favourites:settings.favourites,
 web:apps.filter(name=>launchPreferences()[name]==='web')};
window.haloNativeReady=tv=>{
 const available=typeof window.AndroidLauncher?.tvPage==='function';
 if(native&&available&&shared===!!tv)return;
 shared=!!tv;
 native=available;
 if(native)AndroidLauncher.tvPage(false,false);
 window.haloPaint();
};
window.haloLaunchTv=(recent=false)=>{
 if(!native||settings.classic)return false;
 if(window.haloSharedTv?.enabled()){
  window.haloSharedTv.open(recent);return true;
 }
 AndroidLauncher.tvPage(true,recent);return true;
};
window.haloReturn=(screen,app,hold)=>{
 if(app&&apps.includes(app)){openEntertainment(app);return}
 if(screen==='apps'){
  navigateHome('tv',true,true);openLaunchSettings();return;
 }
 if(['launcher','home','family'].includes(screen)){
  navigateHome(screen,true,true);
  window.haloSlide?.(1,['launcher','tv','home','family'].indexOf(screen),hold);
 }
 if(screen==='launcher'&&lastFocus)cards.querySelector('[data-id="'+lastFocus+'"]')?.focus();
};
window.haloRemoteReturn=()=>{
 if(settings.classic||!native||window.haloSharedTv?.enabled())return;
 const remote=document.getElementById('halo-tv-menu');
 remote?.addEventListener('close',()=>setTimeout(()=>{
   if(!window.HaloTVRemoteModalOpen?.()&&!document.querySelector('dialog[open],#haSetup:not(.hidden)'))window.haloLaunchTv();
 },0),{once:true});
};
window.haloBack=()=>{
 if(settings.classic||window.HaloTVRemoteModalOpen?.())return false;
 if(document.getElementById('launchSettings')?.open){document.getElementById('launchSettings').close();return true}
 if(document.querySelector('#roomsPage:not(.hidden),#historyPage:not(.hidden),#cameraPage:not(.hidden)')){
  navigateHome('home',true);return true;
 }
 if(body.dataset.homeScreen==='launcher')return false;
 window.haloReturn('launcher');return true;
};
document.getElementById('launchSettings')?.addEventListener('close',()=>{
 if(native&&!settings.classic&&!window.haloSharedTv?.enabled()&&body.dataset.homeScreen==='tv')window.haloLaunchTv();
});
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'&&body.dataset.homeScreen==='tv'&&!document.querySelector('dialog[open]')&&window.haloBack())e.preventDefault();
});
function summaryDialog(title,description,open){
 const modal=make('dialog');modal.className='hhDetail';
 modal.setAttribute('aria-label',title);
 modal.append(make('h2',title),make('p',description));
 if(open)modal.append(button('Open Recent on TV',()=>{modal.close();open()}));
 modal.append(button('Close',()=>modal.close()));
 modal.addEventListener('close',()=>modal.remove(),{once:true});
 body.append(modal);modal.showModal();
}
function openHighlight(id){
 const current=model()[id];
 if(!current)return;
 lastFocus=id;
 const trigger=cards.querySelector('[data-id="'+id+'"]');
 trigger?.focus({preventScroll:true});
 current.open();
 // Native dialogs restore focus themselves. Legacy overlays normally return
 // to hidden Smart Home controls, so restore the initiating highlight instead.
 const overlays=[...document.querySelectorAll('#calendarOverlay,#petOverlay,#salusOverlay')].filter(el=>!el.classList.contains('hidden'));
 for(const overlay of overlays){
  const observer=new MutationObserver(()=>{
   if(!overlay.classList.contains('hidden'))return;
   observer.disconnect();
   if(body.dataset.homeScreen==='launcher'&&!document.querySelector('dialog[open]'))
    (cards.querySelector('[data-id="'+id+'"]')||cards.firstElementChild)?.focus({preventScroll:true});
  });
  observer.observe(overlay,{attributes:true,attributeFilter:['class']});
 }
}
function model(){
 const connected=haVerified&&haStatesReady&&haSocket?.readyState===1;
 const result={};
 const add=(id,title,sub,open,optional=false)=>{result[id]={title,sub,open,optional}};
 const detail=fn=>()=>fn?.();
 const room=detail(()=>window.openRoomDetails?.('Living Room'));
 const vehicle=detail(()=>window.openKiaDetails?.());
 const family=detail(()=>window.openCalendar?.());
 const tasks=detail(()=>{window.haloOpenDue?.()});
 const shopping=detail(()=>{window.haloShoppingOpen?.()});
 const actions={room,range:vehicle,event:family,tasks,shopping,
  heat:detail(()=>openSalusModal()),pets:detail(()=>showPetDetails()),recent:()=>summaryDialog('Recent shows','Continue watching in the TV tab.',()=>window.haloLaunchTv(true))};
 for(const id of settings.pins)if(permitted(id))add(id,pins[id],'Unavailable',actions[id],true);
 if(native&&!shared)add('recent','Recent shows','Open TV on this device',actions.recent,true);
 if(!connected){
  add('offline','Home Assistant offline','Check connection',()=>openHaSetup());return result;
 }
 const car=window.haloVehicleSummary?.(),cal=window.haloCalendarSummary?.();
 const due=window.haloTaskSummary?.(),count=window.haloShoppingSummary?.();
 if(car){
  const fresh=car.age!=null&&car.age<=30;
  const age=car.age==null?'Report time unknown':(fresh?'Updated ':'Last report · ')+car.age+' min ago';
  if(car.count)add('alert',!fresh?'Check last report':shared?'Home alert':car.unlocked?'Car unlocked':'Vehicle alert',age,vehicle);
  if(car.range&&!shared)add('range',(fresh?'Range · ':'Last range · ')+car.range,age,vehicle,true);
 }
 if(cal){
  const label=cal.next&&!shared?'Next event at '+cal.next:cal.count+' event'+(cal.count===1?'':'s')+' today';
  add('event',label,'Family Organiser',cal.count?detail(cal.open):family,!cal.count);
 }
 if(due!=null)add('tasks',due+' task'+(due===1?'':'s')+' due','Today and overdue',tasks,!due);
 if(count!=null)add('shopping',count+' shopping item'+(count===1?'':'s'),'Shopping list',shopping,!count);
 const sensor=haStates[roomClimateEntities['Living Room']?.[0]];
 const stamp=Date.parse(sensor?.last_reported||sensor?.last_updated);
 const current=Number.isFinite(stamp)&&Date.now()-stamp>=0&&Date.now()-stamp<=3600000;
 const temp=roomClimateText('Living Room').match(/-?\d+(?:\.\d+)?°C/)?.[0];
 if(temp)add('room','Living room · '+temp,current?'Room details':'Last reading · Check room',room,!current);
 const heat=document.getElementById('salusCurrent')?.textContent?.trim();
 if(heat&&/\d/.test(heat))add('heat','Heating target · '+heat,'Heating details',actions.heat,true);
 const battery=document.getElementById('petBattery')?.textContent?.match(/\d+\s*%/)?.[0];
 if(battery)add('pets','Pet care · '+battery,'Flap battery',actions.pets,true);
 if(!car?.count&&!cal?.count&&!due&&!count){
  const ready=car?.age!=null&&car.age<=30&&cal&&due!=null&&count!=null;
  add('quiet',ready?'All caught up':'Some updates unavailable',ready?'No reported alerts or tasks due':'Check update status',()=>summaryDialog('Home status',shared?(ready?'No reported alerts or tasks due.':'Some devices have not reported. Check Smart Home for details.'):[car?.age!=null?'Vehicle report · '+car.age+' min ago':'Vehicle report unavailable',cal?'Calendar · '+cal.count+' today':'Calendar unavailable',due!=null?'Tasks due · '+due:'Tasks unavailable',count!=null?'Shopping · '+count:'Shopping unavailable'].join(' · ')));
 }
 return result;
}
window.haloPaint=()=>{
 if(settings.classic||!['launcher','tv'].includes(body.dataset.homeScreen))return;
 window.haloClock(document.getElementById('dashTopTime').textContent,document.getElementById('dashTopDate').textContent);
 if(body.dataset.homeScreen==='tv')return;
 const values=model(),selected=settings.pins.filter(permitted),ids=choose(values,selected);
 const active=document.activeElement?.dataset?.id;
 const fingerprint=JSON.stringify([ids.map(id=>values[id]),selected]);
 if(cards.dataset.summary===fingerprint)return;
 cards.dataset.summary=fingerprint;
 cards.replaceChildren(...ids.map(id=>{
  const item=values[id],b=button('',()=>openHighlight(id));
  if(pins[id]&&permitted(id)){
   let timer,held=false;
   const cancel=()=>clearTimeout(timer);
   const customise=()=>{cancel();if(!dialog.open&&b.isConnected){b.focus();edit('pins',id)}};
   b.oncontextmenu=e=>{e.preventDefault();customise()};
   b.onpointerdown=e=>{
    cancel();held=false;
    if(!e.isPrimary||e.button!==0)return;
    const x=e.clientX,y=e.clientY;
    b.onpointermove=p=>{if(Math.hypot(p.clientX-x,p.clientY-y)>9)cancel()};
    timer=setTimeout(()=>{held=true;customise()},500);
   };
   b.onpointerup=b.onpointercancel=b.onpointerleave=cancel;
   b.onclick=e=>{if(!dialog.open&&(!held||!e.detail))openHighlight(id);held=false};
  }
  b.dataset.id=id;b.append(make('strong',item.title),make('small',(selected.includes(id)?'Pinned · ':'')+item.sub));return b;
 }));
 if(active)(cards.querySelector('[data-id="'+active+'"]')||cards.firstElementChild)?.focus({preventScroll:true});
};
window.haloQueue=()=>{
 if(queued||document.hidden)return;
 queued=true;requestAnimationFrame(()=>{queued=false;window.haloPaint()});
};
window.addEventListener('home-states-updated',window.haloQueue);
document.addEventListener('visibilitychange',window.haloQueue);
window.addEventListener('halo-session-replaced',()=>{cards.replaceChildren();delete cards.dataset.summary;lastFocus=null;window.haloQueue()});
window.addEventListener('pageshow',window.haloQueue);
apply(false);
document.addEventListener('DOMContentLoaded',()=>window.AndroidLauncher?.dashboardReady?.(),{once:true});
})();
