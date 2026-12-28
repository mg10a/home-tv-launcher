// Family preview only. Uses the dashboard's authenticated request dispatcher.
// All profile names, title assignments and remote commands stay in Home Assistant.
(() => {
  const shows = document.getElementById('halo-shows');
  if (!shows || document.getElementById('halo-tv')) return;
  const entry = document.createElement('button');
  entry.id = 'halo-tv';
  entry.className = 'launcher-link';
  entry.textContent = 'Netflix TV';
  entry.style.background = 'linear-gradient(115deg,#993349,#512748)';
  shows.after(entry);
  const css = document.createElement('style');
  css.textContent = `
    #halo-tv-menu{box-sizing:border-box;width:min(94vw,640px);max-height:91vh;overflow:auto;
      background:linear-gradient(145deg,#172e4d,#0c192d 64%);color:#f5f9ff;border:1px solid #536e92;
      padding:clamp(14px,3vw,26px);border-radius:20px;box-shadow:0 20px 70px #0008;text-align:left}
    #halo-tv-menu::backdrop{background:#030b19ce}
    #halo-tv-menu h2{margin:8px 0;font-size:clamp(21px,4vw,30px)}
    #halo-tv-menu p{font-size:15px;line-height:1.45;color:#c5d8ee;margin:8px 0 14px}
    #halo-tv-menu small{color:#a6dfff;letter-spacing:1.6px;font-weight:700}
    #halo-tv-menu .tv-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}
    #halo-tv-menu button{display:block;width:100%;border:1px solid #526c8d;background:#243b59;
      color:white;font:inherit;font-weight:600;min-height:48px;padding:12px;border-radius:13px;
      text-align:left;overflow-wrap:anywhere;cursor:pointer;margin:8px 0 0}
    #halo-tv-menu .tv-grid button{margin:0;min-height:90px;font-size:18px}
    #halo-tv-menu span{display:block;color:#ceebff;font-size:14px;font-weight:400;margin-top:5px}
    #halo-tv-menu button.primary{background:#146375}
    #halo-tv-menu button:focus,#halo-tv-menu button:hover{outline:3px solid #a6dfff;outline-offset:1px}
    #halo-tv-menu progress{width:100%;accent-color:#86defa}
    #halo-tv-menu .dismiss{text-align:center;background:transparent}
  `;
  document.head.append(css);
  const dialog = document.createElement('dialog');
  dialog.id = 'halo-tv-menu';
  dialog.setAttribute('aria-labelledby','halo-tv-heading');
  document.body.append(dialog);
  let busy = false;
  function node(tag, value, parent = dialog) {
    const el = document.createElement(tag);
    el.textContent = value;
    parent.append(el);
    return el;
  }
  function button(title, fn, parent, style = '') {
    const b = node('button', title, parent);
    b.className = style;
    b.onclick = fn;
    return b;
  }
  function page(title, note) {
    dialog.replaceChildren();
    node('small','NETFLIX   /   LIVING ROOM TV');
    node('h2',title).id = 'halo-tv-heading';
    node('p',note).setAttribute('role','status');
  }
  function closeButton(text = 'Close') {
    return button(text, () => dialog.close(), dialog, 'dismiss');
  }
  async function call(data) {
    if (typeof haVerified === 'undefined' || !haVerified || typeof eufyWsCommand !== 'function')
      throw Error('offline');
    const reply = await eufyWsCommand({type:'call_service',domain:'script',service:'halo_netflix_tv',
      service_data:data,return_response:true},data.operation === 'menu' ? 12000 : 75000);
    if (!reply.success || !reply.result?.response) throw Error('unconfirmed');
    return reply.result.response;
  }
  async function power() {
    if (busy) return;
    busy = true;
    page('Turning on the TV…','Waiting for the living room LG and Chromecast. This won’t start Netflix.');
    node('progress','').setAttribute('aria-label','Waiting for TV power');
    closeButton('Hide · Power check will continue').focus();
    try {
      const result = await call({operation:'power'});
      if (result.status !== 'on') throw Error();
      page('TV is on','Home Assistant reports the LG and Chromecast are both on.');
    } catch (e) {
      page('Check your TV','Could not confirm TV power. Check Home Assistant and the Chromecast connection.');
    } finally {
      busy = false;
      if (dialog.open) {
        button('Choose a Netflix profile',load,dialog,'primary').focus();
        closeButton();
      }
    }
  }
  async function start(person, slot, watch, picker) {
    if (busy) return;
    busy = true;
    const what = watch ? person.title : person.name;
    page('Getting '+what+' ready…','Switching to '+person.name+' on the TV. Leave the remote untouched and check the profile before watching.');
    node('progress','').setAttribute('aria-label','Sending TV commands');
    closeButton('Hide · TV commands will continue').focus();
    try {
      const result = await call({operation:watch?'watch':'switch',slot,picker});
      if (result.status !== 'sent') throw Error();
      page('Check your TV','Commands sent for '+person.name+(watch?' · '+what:'')+'. Netflix may ask you to choose a profile or enter a PIN.');
    } catch (e) {
      page('Check your TV',e.message === 'offline' ? 'Connect Home Assistant in Halo first.' :
        'Could not confirm completion. Check Netflix and the active profile before trying again.');
    } finally {
      busy = false;
      if (dialog.open) closeButton().focus();
    }
  }
  async function load() {
    if (busy) return;
    busy = true;
    page('Who’s watching?','Connecting to Home Assistant…');
    closeButton().focus();
    try {
      const {people} = await call({operation:'menu'});
      if (!Array.isArray(people) || people.length !== 4 || !people.every(p =>
        typeof p?.name === 'string' && p.name.trim() && typeof p.title === 'string')) throw Error();
      if (!dialog.open) return;
      const list = () => {
        page('Who’s watching?','Choose a Netflix profile for the living room TV.');
        const grid = node('div','');
        grid.className = 'tv-grid';
        const viewer = document.getElementById('halo-who')?.textContent.replace(/ ▾$/,'');
        let preferred;
        people.forEach((p,i) => {
          const card = button(p.name, () => {
            page(p.name,'This wakes the TV if needed and interrupts playback. Check the TV profile order before continuing. Halo will aim for position '+(i+1)+' and cannot verify the result.');
            let picker = false;
            const mode = button('',null,dialog);
            function modeLabel() {
              mode.textContent = picker ? 'Starting screen · Profile picker' : 'Starting screen · Netflix home or playback';
              node('span',picker?'Skip Back and Left. Only use when the picker is visible.':'Opens Netflix if needed. Change this if the profile picker is showing.',mode);
            }
            modeLabel();
            mode.onclick = () => { picker = !picker; modeLabel(); };
            if (p.title) button('Watch '+p.title,()=>start(p,i+1,true,picker),dialog,'primary');
            button('Switch profile only',()=>start(p,i+1,false,picker),dialog,p.title?'':'primary');
            button('Change viewer',list);
            closeButton();
            dialog.querySelector('.primary').focus();
          },grid);
          node('span',p.title || 'Switch profile only',card);
          if (p.name === viewer) preferred = card;
        });
        button('Turn on TV',power,dialog,'primary');
        closeButton();
        (preferred || grid.firstChild).focus();
      };
      list();
    } catch (e) {
      if (!dialog.open) return;
      page('TV controls unavailable',e.message === 'offline' ? 'Connect Home Assistant in Halo, then try again.' :
        'Check the Halo Netflix TV script and Home Assistant connection.');
      button('Try again',load).focus();
      closeButton();
    } finally { busy = false; }
  }
  entry.onclick = () => {
    if (dialog.open) return;
    dialog.showModal();
    if (!busy) load();
  };
})();
