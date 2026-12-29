from playwright.sync_api import sync_playwright
from pathlib import Path
import shutil
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=shutil.which('google-chrome'))
 for width,height in [(320,550),(800,420),(960,540),(1920,1080)]:
  p=b.new_page(viewport=dict(width=width,height=height),has_touch=True)
  p.set_default_timeout(5000)
  errors=[]
  p.on('pageerror',lambda e: errors.append(str(e)))
  p.set_content('<meta name="viewport" content="width=device-width, initial-scale=1"><body style="font-family:Arial;background:#12243c"><button id="halo-who">Two ▾</button><button id="halo-shows">Shows</button>')
  p.add_script_tag(path="tv-remote.js")
  p.evaluate("""() => {window.haVerified=true;window.requests=[];window.eufyWsCommand=async cmd=>{
    if(cmd.domain!=='script'||cmd.service!=='halo_netflix_tv'||!cmd.return_response)throw Error();
    requests.push(cmd.service_data);
    const people=['One','Two','Three','Four'].map((name,i)=>({name,title:i===3?'':'Programme '+i}));
    return {success:true,result:{response:cmd.service_data.operation==='menu'?{people}:{status:cmd.service_data.operation==='power'?'on':'sent'}}}
  }}""")
  for i in range(2): p.add_script_tag(path='app/src/main/assets/netflix-tv.js')
  assert p.locator('#halo-tv').count()==1
  for i in range(4):
   p.locator('#halo-tv').tap()
   p.wait_for_selector('.tv-grid')
   assert p.evaluate("document.activeElement.innerText.startsWith('Two')")
   assert p.evaluate("document.querySelector('dialog').scrollWidth<=document.querySelector('dialog').clientWidth")
   if i==2:
    p.keyboard.press('ArrowLeft');p.keyboard.press('ArrowDown');p.keyboard.press('Enter')
   else: p.locator('.tv-grid button').nth(i).tap()
   if i==1:p.locator('#halo-tv-menu button').first.tap()
   if i==3:assert not p.get_by_text('Watch ',exact=False).count()
   p.locator('dialog .primary').focus()
   p.keyboard.press('Enter')
   p.get_by_text('Check your TV',exact=True).wait_for()
   assert p.evaluate('requests.at(-1)')==dict(operation='switch' if i==3 else 'watch',slot=i+1,picker=i==1),p.evaluate('requests')
   p.get_by_text('Close',exact=True).click()
  p.locator('#halo-tv').tap()
  p.get_by_role('button',name='Turn on TV',exact=True).tap()
  p.get_by_text('TV is on',exact=True).wait_for()
  assert p.evaluate('requests.at(-1)')==dict(operation='power')
  p.get_by_role('button',name='Choose a Netflix profile').click()
  p.wait_for_selector('.tv-grid')
  p.get_by_role('button',name='Close',exact=True).click()
  p.evaluate("haVerified=false")
  p.locator('#halo-tv').tap()
  p.get_by_text('TV controls unavailable').wait_for()
  assert p.evaluate('requests.length')==11
  p.evaluate("haVerified=true;window.eufyWsCommand=async()=>({success:false})")
  p.get_by_role('button',name='Try again',exact=True).tap()
  p.get_by_text('TV controls unavailable').wait_for()
  assert not errors,errors
  print(width,'touch, remote, four slots, no duplicate injection, offline passed')
  p.close()
 b.close()

# A menu response or a confirmed write from a retired socket must not cross sessions.
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=shutil.which('google-chrome') or shutil.which('chromium'))
 p=b.new_page()
 p.set_default_timeout(3000)
 p.route('**/*',lambda route:route.abort())
 p.set_content('<button id="halo-shows">Shows</button>')
 p.evaluate("""()=>{
  window.haVerified=true;window.haSocket={readyState:1};window.writes=0;
  window.people=['One','Two','Three','Four'].map(name=>({name,title:''}));
  window.eufyWsCommand=cmd=>new Promise(resolve=>{
    if(cmd.service_data.operation!=='menu')writes++;
    window.respond=result=>resolve({success:true,result:{response:result}});
  });
  window.swap=()=>{haSocket={readyState:1};dispatchEvent(new Event('home-states-updated'))};
 }""")
 p.add_script_tag(path='app/src/main/assets/netflix-tv.js')
 p.locator('#halo-tv').click()
 p.evaluate('swap();respond({people})')
 assert not p.locator('.tv-grid').count()
 p.locator('dialog .dismiss').click()
 p.locator('#halo-tv').click()
 p.evaluate('respond({people})')
 p.locator('.tv-grid button').first.click()
 p.locator('dialog .primary').click()
 p.evaluate("swap();respond({status:'sent'})")
 assert p.evaluate('writes===1')
 assert 'Commands sent' not in p.locator('dialog').inner_text()
 assert 'Could not confirm' in p.locator('dialog').inner_text()
 print('Retired Netflix menu and delayed command response isolated')
 b.close()
