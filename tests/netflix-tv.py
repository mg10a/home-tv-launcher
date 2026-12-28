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
