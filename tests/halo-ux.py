"""No credentials, outbound browser requests, provider apps or real devices."""
import shutil
from playwright.sync_api import sync_playwright
from pathlib import Path

root = Path('.')
def serve(route):
    url = route.request.url.split('?')[0]
    name = url.removeprefix('https://halo.test/')
    path = root / name
    if url.startswith('https://halo.test/') and '/' not in name and path.suffix in ('.html','.css','.js') and path.is_file():
        route.fulfill(path=path)
    else:
        route.abort()

def launcher(p):
    # Exercise all historical checks in the preserved Classic layout.
    p.add_init_script("""localStorage.setItem('halo-appearance-v1','{"classic":true}')""")
    p.goto('https://halo.test/index.html')
    p.evaluate("""()=>{
      const settings=document.querySelector('#apps').previousElementSibling.querySelector('.launcher-link');
      settings.parentElement.style.flexWrap='wrap';
      for(const [id,label] of [['who','Two ▾'],['shows','Shows']]){
        const el=document.createElement('button');
        el.className='launcher-link'; el.id='halo-'+id; el.textContent=label;
        settings.before(el);
      }
    }""")
    p.add_script_tag(path=root/'app/src/main/assets/netflix-tv.js')

def measure(p,w,h):
    for key in ('launcher','home','family'):
        p.evaluate('navigateHome("'+key+'")')
        p.wait_for_timeout(120)
        sizes=p.evaluate("""()=>[innerWidth,document.body.scrollWidth,...[
          '#homeScreenNav button','#halo-shows','#halo-tv','#apps .tile','.ha-connect-trigger',
          '.coffee-card','#familyTodoPanel button'].map(selector=>{
          const el=document.querySelector(selector);
          return el && el.offsetWidth ? el.offsetHeight : 0;
        })]""")
        print(w,h,key,sizes,flush=True)
        assert sizes[1]<=sizes[0]
        if key=='launcher':
            assert sizes[2]>=34 and sizes[3]>=34 and sizes[4]>=34
            assert p.evaluate("""()=>[...document.querySelectorAll('#apps .tile')].every(el=>{
              const r=el.getBoundingClientRect();
              return !el.offsetWidth || (r.top>=document.querySelector('#halo-tv').getBoundingClientRect().bottom-1 &&
                (r.bottom<=document.querySelector('.launcher-photos').getBoundingClientRect().top+1 ||
                matchMedia('(orientation:landscape)').matches));
            })""")

def tv(p):
    p.evaluate("navigateHome('launcher')")
    p.locator('#halo-tv').click()
    p.locator('#halo-tv-menu').get_by_role('button',name='Connect Home Assistant',exact=True).click()
    p.locator('#haBaseUrl').fill('bad address')
    p.keyboard.press('Enter')
    p.keyboard.press('Enter')
    p.locator('#haSetupStatus').get_by_text('Enter a valid',exact=False).wait_for()
    p.keyboard.press('Escape')
    assert p.evaluate("document.activeElement.id")== 'halo-tv'
    p.evaluate("""()=>{
      haVerified=true; window.writes=0; window.messages=[];
      new MutationObserver(()=>messages.push(document.querySelector('dialog#halo-tv-menu').innerText))
        .observe(document.querySelector('#halo-tv-menu'),{subtree:true,childList:true});
      eufyWsCommand=async cmd=>{
        if(cmd.service_data.operation==='menu')return {success:true,result:{response:{
          people:['One','Two','Three','Four'].map((name,i)=>({name,title:i===3?'':'Programme '+i}))}}};
        writes++;
        return new Promise(resolve=>window.reply=resolve);
      };
    }""")
    p.locator('#halo-tv').click()
    cards=p.locator('.tv-grid button')
    cards.nth(2).click()
    p.keyboard.press('Escape')
    assert cards.nth(2).evaluate('e=>e===document.activeElement')
    p.keyboard.press('Enter')
    ms=p.evaluate("""async()=>{
      const b=document.querySelector('#halo-tv-menu .primary');
      const start=performance.now();
      b.click(); b.click();
      await new Promise(resolve=>requestAnimationFrame(resolve));
      return document.querySelector('#halo-tv-menu progress')?.offsetWidth ? performance.now()-start : -1;
    }""")
    assert ms>=0
    print('Pending indicator laid out at next frame (ms)',round(ms,1),flush=True)
    assert p.locator('#halo-tv-menu progress').is_visible()
    p.locator('#halo-tv-menu .dismiss').click()
    p.evaluate('reply({success:false})')
    p.get_by_text('Netflix TV · Result',exact=True).wait_for(state='attached')
    p.locator('#halo-tv').click()
    assert 'Could not confirm' in p.locator('#halo-tv-menu').inner_text()
    assert p.evaluate("writes===1 && messages.every(t=>!t.includes('Commands sent')&&!t.includes('TV is on'))")
    p.keyboard.press('Escape')
    print('Offline setup, Back, duplicate input, hidden failure, no success flash passed',flush=True)

def tasks(p):
    p.evaluate("""()=>{
      navigateHome('family'); showFamilyList('todo');
      const socket=haSocket=new EventTarget();
      socket.readyState=1;
      window.updates=0;
      socket.send=text=>{
        const cmd=JSON.parse(text);
        if(cmd.domain!=='todo')return;
        const answer=(success,result)=>socket.dispatchEvent(new MessageEvent('message',{
          data:JSON.stringify({id:cmd.id,type:'result',success,result})}));
        if(cmd.service==='get_items' && window.readFails)return answer(false,{});
        if(cmd.service==='get_items')answer(true,{response:{'todo.family_tasks':{
          items:window.empty?[]:[{uid:'1',summary:'Test item',status:'needs_action'}]}}});
        else {updates++;window.fail=()=>answer(false,{});window.accept=()=>answer(true,{})}
      };
      window.dispatchEvent(new Event('home-states-updated'));
    }""")
    p.evaluate('openFamilyTasks()')
    done=p.locator('.family-task-list-dialog').get_by_role('button',name='Complete Test item')
    done.wait_for()
    p.evaluate("""()=>{
      const btn=document.querySelector('.family-task-list-dialog button[aria-label^=Complete]');
      btn.click();btn.click();
    }""")
    assert 'Saving task' in p.locator('.family-task-list-dialog').inner_text()
    p.evaluate('fail()')
    assert p.evaluate('updates===1')
    assert 'Update not confirmed' in p.locator('.family-task-list-dialog').inner_text()
    assert done.is_enabled()
    p.locator('.family-task-list-dialog .family-task-open').click()
    editor=p.locator('.family-task-dialog:not(.family-task-list-dialog)')
    editor.locator('input[type=text]').fill('Edited item')
    editor.locator('button[type=submit]').click()
    p.evaluate('window.readFails=true;fail()')
    assert editor.is_visible() and editor.locator('input[type=text]').input_value()=='Edited item'
    p.evaluate('window.readFails=false')
    editor.get_by_role('button',name='Refresh list').click()
    assert 'List refreshed' in editor.inner_text()
    p.keyboard.press('Escape')
    done.click()
    p.evaluate('window.empty=true;accept()')
    assert 'Task update accepted' in p.locator('.family-task-list-dialog').inner_text()
    assert 'No matching tasks' in p.locator('.family-task-list-dialog').inner_text()
    p.keyboard.press('Escape')
    print('Repeated task completion, failed save and refresh passed',flush=True)

def split_layout(browser):
    p=browser.new_page(viewport=dict(width=360,height=800),service_workers='block',has_touch=True)
    p.route('**/*',serve)
    errors=[]
    p.on('pageerror',lambda e: errors.append(e.name))
    p.set_default_timeout(4000)
    p.goto('https://halo.test/index.html')
    assert p.locator('#homeScreenNav button').all_text_contents()==['Home','TV','Smart Home','Family Organiser']
    assert p.locator('#haloCards [data-id=offline]').is_visible()
    p.get_by_role('button',name='Edit pins').click()
    p.locator('[data-choice=room]').click()
    p.locator('[data-choice=event]').click()
    assert p.locator('[data-choice=shopping]').is_disabled()
    p.locator('#haloAppearance').get_by_text('Save',exact=True).click()
    assert p.locator('#haloCards button').count()==3
    for w,h in [(360,800),(393,852),(695,324),(732,360),(780,354),(800,1280),(1280,800),(960,540),(540,960),(1920,1080),(1080,1920),(800,400)]:
        p.set_viewport_size(dict(width=w,height=h))
        p.evaluate("navigateHome('launcher')")
        boxes=p.evaluate("""()=>['#photoStage','#haloCards','main.shell>.footer','#homeScreenNav'].map(sel=>{
          const r=document.querySelector(sel).getBoundingClientRect();
          return [r.x,r.y,r.width,r.height].map(Math.round)
        })""")
        assert p.evaluate('''()=>{const rects=[...document.querySelectorAll('#homeScreenNav button')].map(b=>b.getBoundingClientRect());
          return rects.length===4 && rects.every(r=>Math.abs(r.width-rects[0].width)<=1 && Math.abs(r.height-rects[0].height)<=1 && r.height>=40)
        }'''),(w,h,'uneven navigation')
        for screen in ['tv','home','family','launcher']:
            p.evaluate('s=>navigateHome(s)',screen)
            assert p.evaluate("""()=>{const nav=document.querySelector('#homeScreenNav');
              const r=nav.getBoundingClientRect();
              const buttons=[...nav.querySelectorAll('button')];
              return r.top>=0 && r.bottom<=innerHeight+1 && (innerHeight>500 || r.height<=43)
                && buttons.every(b=>Math.abs(b.offsetWidth-buttons[0].offsetWidth)<=1
                  && b.scrollHeight<=b.clientHeight+1 && b.offsetHeight===buttons[0].offsetHeight)
                && document.body.scrollWidth<=innerWidth+1;
            }"""),(w,h,screen)
        print('Home',w,h,boxes,flush=True)
        for x,y,width,height in boxes:
            assert width>0 and height>0 and x>=0 and x+width<=w+1
        assert boxes[2][1]+boxes[2][3]<=h+1
        if w<h: assert boxes[2][1]+boxes[2][3]<=boxes[3][1]+1
        assert p.locator('#photoStage').is_visible()
        assert boxes[0][3]>=110 and boxes[1][1]+boxes[1][3]<=boxes[2][1]+1
        p.locator('#haloWelcome').get_by_text('Appearance').click()
        for tab in ['Appearance','Pins','Favourites']:
            p.locator('#haloAppearance>.hhRow').get_by_text(tab,exact=True).click()
            def check_dialog():
                return p.evaluate("""()=>{
                  const d=document.querySelector('#haloAppearance');
                  const pane=d.querySelector('.hhPane'),footer=d.querySelector('.hhFoot');
                  const r=d.getBoundingClientRect(),f=footer.getBoundingClientRect();
                  const c=pane.getBoundingClientRect();
                  const grid=pane.querySelector('.hhGrid').getBoundingClientRect();
                  const last=pane.querySelector('.hhLayout')||pane.querySelector('.hhGrid button:last-child');
                  last.scrollIntoView({block:'nearest'});
                  const b=last.getBoundingClientRect();
                  return r.left>=0 && r.right<=innerWidth+1 && r.top>=0 && r.bottom<=innerHeight+1
                    && pane.scrollWidth<=pane.clientWidth+1 && c.bottom<=f.top+1 && c.height>=40
                    && b.bottom<=f.top+1 && b.top>=c.top-1 && f.bottom<=r.bottom+1
                    && (d.dataset.page!=='look'||grid.height<=c.height);
                }""")
            assert check_dialog(),(w,h,tab)
        p.keyboard.press('Escape')
        assert not p.locator('#haloAppearance').is_visible()
        p.evaluate("navigateHome('tv')")
        assert p.locator('#apps').is_visible() and not p.locator('#photoStage').is_visible()
        p.evaluate("navigateHome('launcher')")
    p.set_viewport_size(dict(width=360,height=800))
    def click(text):
        p.locator('#haloAppearance').get_by_text(text,exact=True).click()
    p.locator('#haloWelcome').get_by_text('Appearance').click()
    click('Golden Hour')
    assert p.locator('body').get_attribute('data-palette')=='2'
    click('Cancel')
    assert p.locator('body').get_attribute('data-palette')=='0'
    p.locator('#haloWelcome').get_by_text('Appearance').click()
    click('Atlantic Blue')
    click('Save')
    p.reload()
    assert p.locator('body').get_attribute('data-palette')=='1'
    assert p.locator('#haloCards button').count()==3
    p.evaluate("""()=>{
      window.AndroidLauncher={tvPage:(launch,recent)=>window.launched=launch};
      haloNativeReady(true);navigateHome('tv');
    }""")
    assert p.evaluate("window.launched===true")
    # Module summaries are anonymous and never contact external services.
    p.evaluate("""()=>{
      haVerified=haStatesReady=true;haSocket=new EventTarget();haSocket.readyState=1;
      haSocket.send=()=>{throw new Error('Highlights must not send requests')};
      window.haloVehicleSummary=()=>({age:2,count:1,unlocked:true});
      window.haloCalendarSummary=()=>({count:1,next:'18:30'});
      window.haloTaskSummary=()=>2; window.haloShoppingSummary=()=>4;
      haloPaint();
    }""")
    summary=p.locator('#haloCards')
    assert summary.locator('button').count()==3
    assert 'Home alert' in summary.inner_text()
    assert 'unlocked' not in summary.inner_text() and '18:30' not in summary.inner_text()
    p.evaluate('haloNativeReady(false)')
    assert 'Car unlocked' in summary.inner_text() and '18:30' in summary.inner_text()
    p.evaluate("window.haloVehicleSummary=()=>({age:90,count:1,unlocked:true});haloPaint()")
    assert 'Check last report' in summary.inner_text() and 'Car unlocked' not in summary.inner_text()
    p.evaluate("haVerified=haStatesReady=false;haSocket=null;haloPaint()")
    assert 'Home Assistant offline' in summary.inner_text() and '18:30' not in summary.inner_text()
    p.locator('#haloWelcome').get_by_text('Appearance').click()
    click('Favourites')
    p.locator('[data-choice="NOW"]').click()
    p.locator('[data-choice="Disney+"]').click()
    click('Save')
    assert p.evaluate('haloTvOptions().favourites')==['Netflix','BBC iPlayer','Prime Video','Disney+']
    p.locator('#haloWelcome').get_by_text('Appearance').click()
    click('Layout · Home and TV')
    click('Save')
    assert p.locator('#homeScreenNav button').count()==3
    p.locator('#haloClassicSettings').click()
    click('Layout · Classic launcher')
    click('Save')
    assert p.locator('#homeScreenNav button').count()==4
    assert not errors,errors
    p.close()

def snapshots(browser):
    global root
    for label,folder in [('before','original'),('after','.')]:
        root=Path(folder)
        if not (root/'index.html').exists():continue
        p=browser.new_page(viewport=dict(width=360,height=800),has_touch=True,service_workers='block')
        p.route('**/*',serve)
        launcher(p)
        # Capture only the three generic navigation labels.
        nav=p.locator('#homeScreenNav')
        assert nav.locator('button').all_text_contents()==['Launcher','Smart Home','Family Organiser']
        nav.screenshot(path='ux-images/'+label+'-nav.png')
        p.close()
        p=browser.new_page(viewport=dict(width=1280,height=800))
        p.set_content('<body style="background:#12243c;font-family:Arial"><button id="halo-shows">Shows</button>')
        p.evaluate("""()=>{
          window.haVerified=true;
          window.eufyWsCommand=async()=>({success:true,result:{response:{people:
            ['One','Two','Three','Four'].map((name,i)=>({name,title:i===3?'':'Programme '+i}))}}});
        }""")
        p.add_script_tag(path=root/'app/src/main/assets/netflix-tv.js')
        p.locator('#halo-tv').click()
        p.locator('.tv-grid button').nth(1).click()
        p.locator('dialog').screenshot(path='ux-images/'+label+'-tv.png')
        p.close()

def palette_and_tv_return(browser):
    p=browser.new_page(viewport=dict(width=695,height=324),service_workers='block',has_touch=True)
    p.route('**/*',serve)
    p.set_default_timeout(4000)
    p.add_init_script("localStorage.setItem('halo-appearance-v1',JSON.stringify({theme:2}))")
    p.goto('https://halo.test/index.html')
    p.evaluate("""()=>{
      window.auditSurfaces=()=>[...new Set(Array.from(document.querySelectorAll('body *')).flatMap(el=>{
        if(!el.getClientRects().length||el.closest('#apps,.hhGrid [style],svg,.brand-logo'))return [];
        const s=getComputedStyle(el);
        return (s.backgroundColor+' '+s.backgroundImage).match(/rgba?\\([^)]+\\)/g)?.flatMap(m=>{
          const [r,g,b,a=1]=m.match(/[0-9.]+/g).map(Number);
          return a>.3 && b>r+14 && b>g+6 && r<100 ? [el.tagName+'#'+el.id+'.'+el.className+' '+m]:[];
        })||[];
      }))];
    }""")
    errors={}
    for dest in ['launcher','home','family']:
        p.evaluate("s=>navigateHome(s)",dest)
        errors[dest]=p.evaluate("auditSurfaces()")
    for action in ['openCalendar','openBirthdayDetails','openFamilyTasks','openHomeWeather','openFamilyMap','openKiaDetails','openSalusModal','showPetDetails','openPhotoSettings','openLaunchSettings']:
        p.evaluate('name=>window[name]()',action)
        errors[action]=p.evaluate('auditSurfaces()')
        p.keyboard.press('Escape')
    assert not any(errors.values()), errors
    for theme in range(6):
        p.evaluate("i=>localStorage.setItem('halo-appearance-v1',JSON.stringify({theme:i}))",theme)
        p.reload()
        p.evaluate("navigateHome('family')")
        assert p.evaluate("""()=>{
          const el=document.querySelector('.family-view-switch button[aria-pressed=true]');
          const probe=document.createElement('span');probe.style.background='var(--hh-selected)';document.body.append(probe);
          return el && getComputedStyle(el).backgroundColor===getComputedStyle(probe).backgroundColor;
        }"""),theme
    p.evaluate("navigateHome('launcher')")
    for dest,sign in [('home',1),('launcher',-1)]:
        assert p.evaluate("""([dest,sign])=>{
          haloReturn(dest,'',37);
          const slide=document.getAnimations().find(a=>a.effect.target.matches('.launcher-split,.overview-layout')&&a.playState==='paused');
          if(!slide||slide.effect.getTiming().duration!==185||slide.effect.getKeyframes()[0].transform!=='translateX('+(sign*10)+'%)')return false;
          haloReveal(36);
          if(slide.playState!=='paused')return false;
          haloReveal(37);
          return slide.playState==='running'&&document.body.dataset.homeScreen===dest;
        }""",[dest,sign]),dest
    p.evaluate("haloReturn('home','',38);navigateHome('family',false,false,true);haloReveal(38)")
    assert p.evaluate("document.body.dataset.homeScreen==='family' && !document.getAnimations().some(a=>a.playState==='paused')")
    p.emulate_media(reduced_motion='reduce')
    p.evaluate("haloReturn('launcher','',39)")
    assert p.evaluate("!document.getAnimations().some(a=>a.playState==='paused')")
    print('Palette surfaces, six themes and both staged TV returns passed',flush=True)
    p.close()

def highlight_return(browser):
    for pins in [['room','range'],['heat','pets'],['event']]:
        p=browser.new_page(viewport=dict(width=695,height=324),service_workers='block',has_touch=True)
        p.route('**/*',serve)
        p.set_default_timeout(4000)
        import json
        p.add_init_script("localStorage.setItem('halo-appearance-v1',JSON.stringify({theme:3,pins:"+json.dumps(pins)+"}))")
        p.goto('https://halo.test/index.html')
        assert p.locator('#haloCards [data-id=range]').count()==0
        p.evaluate('haloNativeReady(false)')
        for key in pins:
            print('Highlight',key,flush=True)
            card=p.locator('#haloCards [data-id='+key+']')
            card.click()
            assert p.locator('body').get_attribute('data-home-screen')=='launcher'
            modal=p.locator('dialog[open],#calendarOverlay:not(.hidden),#petOverlay:not(.hidden),#salusOverlay:not(.hidden)').first
            assert modal.is_visible(),key
            p.keyboard.press('Escape')
            modal.wait_for(state='hidden')
            assert p.locator('body').get_attribute('data-home-screen')=='launcher'
            assert card.evaluate('b=>document.activeElement===b'),key
        p.close()

def startup_and_swipes(browser):
    p=browser.new_page(viewport=dict(width=695,height=324),has_touch=True,service_workers='block')
    p.set_default_timeout(5000)
    held=[]
    def slow(route):
        if route.request.url.split('?')[0].endswith('/view-state.js'):
            held.append(route)
        else:
            serve(route)
    p.route('**/*',slow)
    p.add_init_script("""localStorage.setItem('home-view-resume-v1',JSON.stringify({
      at:Date.now(),screen:'launcher',panel:{kind:'appSettings'}}))""")
    p.goto('https://halo.test/index.html',wait_until='commit')
    p.wait_for_function("document.body && document.querySelector('#homeScreenNav button') && document.readyState==='loading'")
    assert p.evaluate("getComputedStyle(document.body).visibility==='visible'")
    p.wait_for_function("!!document.querySelector('script[src*=\"view-state.js\"]')")
    assert held
    serve(held.pop())
    p.wait_for_load_state('load')
    p.keyboard.press('Escape')
    p.evaluate("navigateHome('launcher',false,true)")
    result=p.evaluate("""()=>{
      const nav=document.querySelector('#homeScreenNav');
      const screen=()=>document.body.dataset.homeScreen;
      const swipe=dx=>{
        const target=nav.querySelector('[aria-pressed=true]');
        for(const [name,x] of [['touchstart',300],['touchend',300+dx]]){
          const finger=new Touch({identifier:1,target,clientX:x,clientY:20});
          target.dispatchEvent(new TouchEvent(name,{bubbles:true,touches:name==='touchstart'?[finger]:[],changedTouches:[finger]}));
        }
        return screen();
      };
      const path=[swipe(-120),swipe(-120),swipe(-120),swipe(120)];
      nav.children[0].click();
      path.push(screen());
      return path;
    }""")
    assert result==['tv','home','family','home','launcher'],result
    print('Visible pending restore, rapid swipes, reversal and immediate tab selection passed',flush=True)
    p.close()

def glass(el,token,alpha):
    assert el.evaluate("""(e,[token,alpha])=>{
      const style=getComputedStyle(e), probe=document.createElement('span');
      probe.style.backgroundColor='color-mix(in srgb,var(--hh-'+token+') '+alpha+'%,transparent)';
      document.body.append(probe);
      const expected=getComputedStyle(probe).backgroundColor;probe.remove();
      return style.backgroundColor===expected && style.backgroundImage.includes('linear-gradient');
    }""",[token,alpha]),el

def continuity(browser):
    p=browser.new_page(viewport=dict(width=695,height=324),service_workers='block',has_touch=True,reduced_motion='reduce')
    p.route('**/*',serve)
    p.set_default_timeout(4000)
    p.add_init_script("""localStorage.setItem('halo-appearance-v1',JSON.stringify({theme:2,pins:['tasks','shopping']}))""")
    p.goto('https://halo.test/index.html')
    home=p.locator('body')
    for key in ['tasks','shopping']:
        card=p.locator('#haloCards [data-id='+key+']')
        card.click()
        assert home.get_attribute('data-home-screen')=='launcher'
        assert p.locator('dialog[open]').is_visible()
        glass(p.locator('dialog[open]'),'base',94)
        p.keyboard.press('Escape')
        assert card.evaluate('b=>document.activeElement===b')
    for dest in ['launcher','tv','home','family','home','tv','launcher']:
        p.locator('#homeScreenNav [data-home-screen='+dest+']').click()
        assert home.get_attribute('data-home-screen')==dest
        if dest in ('launcher','tv'):
            header=p.locator('#haloWelcome .hhInfo')
            assert header.is_visible()
            assert header.locator('b').inner_text()==p.locator('#dashTopTime').text_content()
            assert header.locator(':scope > span').inner_text()==p.locator('#dashTopDate').text_content()
            p.evaluate('''()=>{
              const el=document.querySelector('.dash-top-info [data-weather-summary]');
              el.textContent='Example 6° · Cloudy · 35% rain';
              const sun=document.createElement('span');sun.className='wx-sun-summary';
              sun.textContent='🌅 08:05  🌇 16:25';el.append(sun);
            }''')
            assert '35% rain' in header.inner_text() and '16:25' in header.inner_text()
            assert p.evaluate("haloBanner().sun.includes('08:05')")
        if dest=='home':
            for css in ['.kia-placeholder','.home-history-link']:
                glass(p.locator(css).first,'panel',72)
    card=p.locator('#haloCards [data-id=tasks]')
    card.click(delay=620)
    assert p.locator('#haloAppearance[open] .hhTarget').get_attribute('data-choice')=='tasks'
    p.get_by_role('button',name='Move Tasks due later').click()
    p.get_by_role('button',name='Save',exact=True).click()
    assert p.evaluate("JSON.parse(localStorage.getItem('halo-appearance-v1')).pins")==['shopping','tasks']
    p.locator('#haloSaved button').click()
    assert p.evaluate("JSON.parse(localStorage.getItem('halo-appearance-v1')).pins")==['tasks','shopping']
    p.emulate_media(reduced_motion='no-preference')
    p.evaluate("""()=>{
      window.slides=[];
      const animate=Element.prototype.animate;
      Element.prototype.animate=function(frames,opts){
        if(frames[0]?.transform?.startsWith('translateX'))slides.push(frames[0].transform);
        return animate.call(this,frames,opts);
      };
      haloReturn('home');
      navigateHome('family',false,false,true);
      navigateHome('home',false,false,true);
      haloReturn('launcher');
    }""")
    assert p.evaluate('slides')==['translateX(10%)','translateX(10%)','translateX(-10%)','translateX(-10%)']
    p.close()

def editors(browser):
    p=browser.new_page(viewport=dict(width=695,height=324),service_workers='block',reduced_motion='reduce')
    p.route('**/*',serve)
    p.set_default_timeout(3000)
    p.goto('https://halo.test/index.html')
    d=p.locator('#haloAppearance')
    p.locator('#haloWelcome').get_by_text('Appearance').click()
    d.get_by_text('Favourites',exact=True).click()
    assert d.locator('.hhPane').evaluate('e=>e.scrollHeight<=e.clientHeight+1')
    grips=d.locator('.hhOrder span')
    grips.first.drag_to(grips.nth(1))
    assert 'NOW' in grips.first.inner_text()
    d.get_by_role('button',name='Move NOW later').click()
    assert 'Netflix' in grips.first.inner_text()
    d.locator('[data-choice=NOW]').click()
    d.get_by_text('Appearance',exact=True).click()
    print('Editor hint visible:', 'more favourite' in d.inner_text(),flush=True)
    d.get_by_text('Choose 1 more favourite').click()
    assert p.evaluate("document.activeElement.matches('[data-choice]')")
    d.locator('[data-choice="Disney+"]').click()
    p.keyboard.press('Escape')
    assert 'NOW' in p.evaluate('haloTvOptions().favourites')
    p.get_by_text('Edit pins',exact=True).click()
    d.locator('[data-choice=room]').click()
    p.evaluate("()=>{window.originalSave=Storage.prototype.setItem;Storage.prototype.setItem=()=>{throw Error()}}")
    for _ in range(3):
        d.locator('.hhFoot button:last-child').evaluate('b=>b.click()')
    print('Editor errors:',d.inner_text().count('Could not save'),flush=True)
    assert d.inner_text().count('Could not save')==1
    assert not p.locator('#haloSaved').inner_text()
    p.evaluate('()=>{Storage.prototype.setItem=originalSave}')
    d.get_by_text('Save',exact=True).click()
    assert 'Preferences saved' in p.locator('#haloSaved').inner_text()
    assert p.evaluate("JSON.parse(localStorage.getItem('halo-appearance-v1')).pins.includes('room')")
    p.reload()
    p.evaluate("""()=>{
      navigateHome('family');showFamilyList('todo');
      haVerified=true;
      const socket=haSocket=new EventTarget();
      socket.readyState=1;
      window.writes=0;
      socket.send=text=>{
        const cmd=JSON.parse(text);
        if(cmd.domain!=='todo')return;
        const reply=success=>socket.dispatchEvent(new MessageEvent('message',{
          data:JSON.stringify({id:cmd.id,type:'result',success,result:{response:{'todo.family_tasks':{items:window.rows||[]}}}})}));
        if(cmd.service==='get_items' && window.holdRead)window.finishRead=()=>reply(true);
        else if(cmd.service==='get_items')reply(true);
        else {writes++;window.reply=reply}
      };
      window.dispatchEvent(new Event('home-states-updated'));
    }""")
    p.evaluate('openFamilyTasks()')
    p.locator('.family-task-list-dialog .family-task-tools button').first.click()
    editor=p.locator('.family-task-dialog:not(.family-task-list-dialog)')
    title=editor.locator('input[type=text]')
    print('Editor title focused:',title.evaluate('t=>t===document.activeElement'),flush=True)
    assert title.evaluate('t=>t===document.activeElement')
    title.fill('   ')
    title.press('Enter')
    assert p.evaluate('writes===0')
    title.fill('Demo')
    p.evaluate("""()=>{
      window.announcements=[];
      new MutationObserver(records=>{
        for(const r of records)for(const n of r.addedNodes)announcements.push(n.textContent)
      }).observe(document.body,{childList:true,subtree:true})
    }""")
    submit=editor.locator('button[type=submit]')
    submit.click()
    print('Editor pending:',submit.inner_text(),title.is_disabled(),flush=True)
    assert title.is_disabled() and 'Saving task' in submit.inner_text()
    submit.evaluate('b=>{b.click();b.form.requestSubmit()}')
    assert p.evaluate('writes===1')
    p.evaluate('window.holdRead=true;reply(false)')
    assert submit.inner_text()=='Checking list…'
    submit.evaluate('b=>b.form.requestSubmit()')
    assert p.evaluate('writes===1')
    p.evaluate('window.holdRead=false;finishRead()')
    assert 'Update not confirmed' in editor.inner_text()
    assert not p.evaluate("announcements.some(t=>t.includes('Task update accepted'))")
    assert title.is_enabled()
    assert title.input_value()=='Demo'
    submit.click()
    assert p.evaluate('writes===2')
    p.evaluate('reply(true)')
    assert not editor.is_visible()
    assert 'Task update accepted' in p.locator('.family-task-list-dialog').inner_text()
    # Reordering identical labels must not redirect the next remote action.
    p.evaluate("""()=>{
      window.rows=['a','b'].map(uid=>({uid,summary:'Demo',status:'needs_action'}));
      document.querySelector('.family-task-list-dialog [aria-label="Refresh tasks"]').click();
    }""")
    row=p.locator('.family-task-list-dialog [data-task-id="b"] .family-task-open')
    row.focus()
    p.evaluate("""()=>{
      rows.reverse();
      document.querySelector('.family-task-list-dialog [aria-label="Refresh tasks"]').click();
    }""")
    assert row.evaluate('b=>document.activeElement===b')
    p.keyboard.press('Escape')
    p.close()

with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=shutil.which('google-chrome') or shutil.which('chromium'))
    palette_and_tv_return(browser)
    highlight_return(browser)
    startup_and_swipes(browser)
    continuity(browser)
    editors(browser)
    split_layout(browser)
    snapshots(browser)
    for w,h in [(360,800),(800,1280),(1280,800),(960,540),(1920,1080),(800,400)]:
        p=browser.new_page(viewport=dict(width=w,height=h),service_workers='block',has_touch=w<900,reduced_motion='reduce')
        p.set_default_timeout(4000)
        p.route('**/*',serve)
        errors=[]
        p.on('pageerror',lambda e: errors.append(e.name))
        launcher(p)
        measure(p,w,h)
        assert not errors,errors
        p.close()
    for w,h in [(360,800),(960,540),(1280,800)]:
        p=browser.new_page(viewport=dict(width=w,height=h),service_workers='block',has_touch=w<900,reduced_motion='reduce')
        p.set_default_timeout(4000)
        p.route('**/*',serve)
        errors=[]
        p.on('pageerror',lambda e: errors.append(e.name))
        launcher(p)
        p.evaluate("navigateHome('family')")
        if w==360:
            p.evaluate("navigateHome('home')")
            p.locator('.coffee-card').focus()
            p.keyboard.press('Enter')
            panel=p.locator('dialog.coffee-detail')
            assert panel.is_visible()
            assert panel.get_by_role('button',name='Switch machine on').is_disabled()
            panel.get_by_role('button',name='Machine',exact=True).click()
            assert panel.get_by_role('button',name='Machine',exact=True).evaluate('b=>document.activeElement===b')
            assert p.evaluate("""()=>!document.dispatchEvent(new KeyboardEvent('keydown',
              {key:'BrowserBack',bubbles:true,cancelable:true}))""")
            assert not panel.is_visible()
            p.locator('.coffee-details').tap()
            assert panel.is_visible()
            p.keyboard.press('Escape')
            print('Offline coffee and Machine focus passed',flush=True)
        if w in (360,960):
            tv(p)
            tasks(p)
        if w==1280:
            p.set_viewport_size(dict(width=800,height=1280))
            p.add_style_tag(content='button,input{font-size:125%!important}')
            p.evaluate('openFamilyTasks()')
            assert p.evaluate("document.querySelector('.family-task-list-dialog').scrollWidth<=document.querySelector('.family-task-list-dialog').clientWidth")
            p.keyboard.press('Escape')
            assert p.evaluate("document.body.dataset.homeScreen==='family'")
            print('Rotation with enlarged button text passed',flush=True)
        assert not errors,errors
        p.close()
    browser.close()
