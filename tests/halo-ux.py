import shutil
from playwright.sync_api import sync_playwright
from pathlib import Path
import sys
root=Path(".")
def serve(route):
 f=root/route.request.url.split('?')[0].split('halo.test/')[-1]
 if route.request.url.startswith('https://halo.test/') and f.is_file():route.fulfill(path=f)
 else:route.abort()
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=shutil.which('google-chrome'),args=['--no-sandbox'])
 for w,h in [(360,800),(800,1280),(1280,800),(960,540),(1920,1080),(800,400)]:
  p=b.new_page(viewport=dict(width=w,height=h),service_workers='block',has_touch=w<900)
  p.route('**/*',serve)
  p.on('pageerror',lambda e: print("page error",e.name))
  p.goto('https://halo.test/index.html')
  p.evaluate("""()=>{let settings=document.querySelector('#apps').previousElementSibling.querySelector('.launcher-link');settings.parentElement.style.flexWrap='wrap'; for(let [id,label] of [['who','Two ▾'],['shows','Shows']]){let el=document.createElement('button'); el.className='launcher-link';el.id='halo-'+id;el.textContent=label;settings.before(el)}}""")
  p.add_script_tag(path=root/'app/src/main/assets/netflix-tv.js')
  for key in ['launcher','home','family']:
   p.evaluate('navigateHome("'+key+'")');p.wait_for_timeout(120)
   print(w,key,p.evaluate("""()=>[innerWidth,document.body.scrollWidth,...[...document.querySelectorAll('#homeScreenNav button,.launcher-link,#familyTodoPanel button,#eufyConnectionCheck,.coffee-card')].filter(e=>e.offsetWidth).map(e=>[e.id||e.className,e.offsetHeight,Math.round(e.getBoundingClientRect().bottom)])]"""))
  p.close()
