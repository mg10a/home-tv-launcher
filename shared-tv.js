// A port is transferred by the Family APK to the top-level launcher only.
(()=>{
'use strict';
const body=document.body, shell=document.querySelector('main.shell');
const split=shell?.querySelector('.launcher-split'), welcome=document.querySelector('#haloWelcome');
const info=welcome?.querySelector('.hhInfo'), dashboard=document.querySelector('.dashboard-top');
if(!split||!info||!dashboard||window!==top)return;
const make=(tag,label,cls)=>{
 const el=document.createElement(tag);
 if(label)el.textContent=label;
 if(cls)el.className=cls;
 return el;
};
function button(label,fn,cls){
 const b=make('button',label,cls);b.type='button';b.onclick=fn;return b;
}
const panel=make('section'), side=make('div',null,'tvSide'), logos=make('div',null,'tvLogos');
const library=make('div',null,'tvLibrary'), tools=make('div',null,'tvTools'), shelves=make('div',null,'tvShelves');
panel.id='sharedTv';
panel.setAttribute('aria-label','TV library');
const names=['All','Mine','Family','Kids','Recent'];
let port,nonce,active=false,request=0,filter=0,pages=[0,0,0,0,0],pending,layout='',art={},focusKey;
const tiles=new Map();
let expiry,ready=false,selectedShelf,restoreKey;
function release(){
 clearTimeout(expiry);clearTimeout(pending);
 ready=false;request++;send('leave');tiles.clear();shelves.replaceChildren();viewer.textContent='Viewer';
}
const enabled=()=>!!port&&body.classList.contains('haloSplit');
const send=(cmd,args={})=>port?.postMessage(JSON.stringify({cmd,...args}));
const fallback=()=>send('native');
let editorReturn;
function editorButton(label,cmd){
 const control=button(label,()=>{
  editorReturn=control;
  control.blur();
  send(cmd);
 });
 return control;
}
const viewer=editorButton('Viewer','viewer');
const filters=names.map((name,i)=>button(name,()=>{filter=i;load()}));
filters[1].hidden=true;
tools.append(viewer,editorButton('+ Show','add'),editorButton('Manage','manage'),...filters);
library.append(tools,shelves);
const remote=button('Netflix TV',()=>{
 const target=document.getElementById('halo-tv');
 if(target)target.click();else fallback();
});
remote.title='Living room remote';
side.append(logos,button('Settings',()=>openLaunchSettings()),remote);
panel.append(side,library);split.append(panel);
const nativeButton=button('Native TV',fallback,'tvNative');
nativeButton.title='Open the original Android TV screen';
function shortcuts(){
 const order=new Set([...window.haloTvOptions().favourites,'Netflix','NOW','BBC iPlayer','Prime Video',
  'Disney+','YouTube','ITVX','Apple TV','JustWatch','Spotify','Sonos','Yoto']);
 const key=JSON.stringify([...order]);
 if(logos.dataset.order===key)return;
 logos.dataset.order=key;
 logos.replaceChildren(...[...order].map(name=>{
  const b=button(name,()=>openEntertainment(name));
  b.dataset.provider=name;
  b.setAttribute('aria-label','Open '+name+' on this device');
  return b;
 }));
 paintLogos();
}
function paintLogos(){
 for(const b of logos.children){
  const name=b.dataset.provider;
  if(!art[name])continue;
  const img=make('img');img.alt=name;img.src='data:image/png;base64,'+art[name];
  b.replaceChildren(img);
 }
}
function dimensions(){
 const w=innerWidth,h=innerHeight;
 return {cols:w<600?2:w<720?3:w<960?4:Math.max(4,Math.min(6,Math.floor((w-230)/162))),
  rows:h>=700&&w>h?3:2};
}
function load(){
 if(!active)return;
 ready=false;
 const d=dimensions();
 layout=JSON.stringify(d);
 panel.style.setProperty('--cols',d.cols);
 panel.style.setProperty('--rows',d.rows);
 clearTimeout(pending);
 send('page',{request:++request,filter,page:pages[filter],recent:pages[4],...d});
 pending=setTimeout(failed,5000);
}
function failed(){
 clearTimeout(pending);
 shelves.replaceChildren(button('Retry shows',load),button('Open Android TV',fallback));
}
function card(item,kind){
 const cover=make('span',Array.from(item.title)[0],'tvCover');
 const title=make('strong',item.title),service=make('small');
 const b=button('',()=>{
  selectedShelf=kind;send('play',{key:item.key});
 },'tvCard');
 const describe=status=>service.textContent=[item.service,status,item.kids?'Kids':''].filter(Boolean).join(' · ');
 describe();
 b.title=item.title;
 if(item.restore&&kind===selectedShelf)restoreKey=b;
 b.append(cover,title,service);
 if(item.hint)b.append(make('small',item.hint));
 const options=()=>send('options',{key:item.key});
 let held=false;
 b.oncontextmenu=e=>{e.preventDefault();held=true;options()};
 b.onpointerdown=()=>{held=false};
 b.addEventListener('click',e=>{if(held){e.stopImmediatePropagation();held=false}},true);
 b.onkeydown=e=>{
  if(e.key==='ContextMenu'){e.preventDefault();options()}
  if(e.key==='Enter'){
   e.stopPropagation();e.preventDefault();
   if(!e.repeat)held=false;
   else if(!held){held=true;options()}
  }
 };
 b.onkeyup=e=>{if(e.key==='Enter'){e.preventDefault();if(!held)b.click();held=false}};
 tiles.set(item.key,delta=>{
  if(delta.art){
   const img=make('img');img.alt='';img.decoding='async';img.src=delta.art;cover.replaceChildren(img);
  }
  if(delta.title)b.title=title.textContent=delta.title;
  if(delta.status)describe(delta.status);
 });
 return b;
}
function render(data){
 clearTimeout(pending);
 ready=true;tiles.clear();restoreKey=null;
 const focused=document.activeElement;
 const pos=[...shelves.querySelectorAll('button')].indexOf(focused);
 filter=data.filter;
 viewer.textContent=data.viewer;
 filters[1].hidden=!data.personal;
 filters.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===filter)));
 const rows=data.shelves.map(s=>{
  pages[s.kind]=s.page;
  const name=s.kind===0?'All shows':names[s.kind];
  const row=make('section',null,'tvShelf'),head=make('div',null,'tvShelfHead');
  head.append(make('strong',name));
  if(s.count>1){
   head.append(make('small',(s.page+1)+' / '+s.count));
   for(const step of [-1,1]){
    const label=(step<0?'Previous ':'Next ')+name+' page';
    const arrow=button(step<0?'‹':'›',()=>{
     pages[s.kind]=(s.page+step+s.count)%s.count;
     focusKey=label;load();
    });
    arrow.setAttribute('aria-label',label);head.append(arrow);
   }
  }
  const grid=make('div',null,'tvGrid');
  grid.append(...s.items.map(item=>card(item,s.kind)));
  if(!s.items.length)grid.append(make('small',s.kind===4?'Open a show to see it here.':'No shows here yet. Add a show or choose another filter.'));
  row.append(head,grid);
  return row;
 });
 shelves.classList.toggle('two',rows.length===2);
 shelves.replaceChildren(...rows);
 if(pos>=0||restoreKey){
  const target=[...shelves.querySelectorAll('button')].find(b=>b.getAttribute('aria-label')===focusKey);
  (restoreKey||target||shelves.querySelectorAll('button')[pos]||filters[filter]).focus({preventScroll:true});
 }
 focusKey=null;restoreKey=null;selectedShelf=null;
}
function message(event){
 const data=JSON.parse(event.data);
 if(data.logos){art=data.logos;paintLogos();return}
 if(data.refresh){
  if(!active){release();return}
  // Reattach in one task to republish the library after returning from the
  // native editor. Keep the same nodes, artwork, tab and scroll position.
  if(editorReturn){
   const target=editorReturn;
   editorReturn=null;
   if(panel.parentElement===split){
    panel.remove();split.append(panel);
    if(document.activeElement===document.body&&!document.querySelector('dialog[open]'))
     target.focus({preventScroll:true});
   }
  }
  if(data.viewerChanged){filter=0;pages.fill(0);shelves.replaceChildren()}
  load();return;
 }
 if(!active&&!ready)return;
 if(data.failed){failed();return}
 if(data.request!==request)return;
 if(data.key)tiles.get(data.key)?.(data);
 else render(data);
}
function screen(name){
 const shared=enabled();
 body.classList.toggle('sharedTv',shared);
 const dash=shared&&(name==='home'||name==='family');
 if(dash&&info.parentNode!==dashboard)dashboard.append(info);
 if(!dash&&info.parentNode!==welcome)welcome.append(info);
 const show=shared&&name==='tv';
 if(show===active)return;
 active=show;
 if(show){
  clearTimeout(expiry);
  welcome.insertBefore(nativeButton,info);shell.scrollTop=0;shortcuts();
  if(!ready||layout!==JSON.stringify(dimensions()))load();
 }else{
  editorReturn=null;
  nativeButton.remove();
  // Retain one finished page briefly for reversals. Never retain a pending request.
  if(ready&&shared)expiry=setTimeout(release,8000);else release();
 }
}
window.haloSharedTv={enabled,screen,open(recent){
 if(filter!==(recent?4:0))ready=false;
 filter=recent?4:0;
 if(active)load();else navigateHome('tv',true,false,true);
}};
window.haloAcceptTv=value=>{
 if(port||!body.classList.contains('haloSplit'))return false;
 nonce=value;return true;
};
window.addEventListener('message',event=>{
 if(!nonce||port||event.source||event.ports.length!==1||
   (event.data!==nonce&&event.data!==nonce+':first'))return;
 const first=event.data===nonce+':first';
 nonce=null;port=event.ports[0];port.onmessage=message;
 if(first)navigateHome('tv',false,true);
 else screen(body.dataset.homeScreen);
});
document.addEventListener('visibilitychange',()=>{
 if(document.hidden&&!active&&port)release();
});
window.addEventListener('resize',()=>{
 screen(body.dataset.homeScreen);
 if(active&&layout!==JSON.stringify(dimensions()))load();
});
})();
