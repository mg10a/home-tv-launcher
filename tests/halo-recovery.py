"""One isolated page per burst. Count transport work, not provider latency."""
from pathlib import Path
import shutil
from playwright.sync_api import sync_playwright

def page(browser, root):
    p=browser.new_page(service_workers='block')
    p.route('**/*',lambda route:route.abort())
    p.set_default_timeout(3000)
    p.set_content('<body></body>')
    p.evaluate("""()=>{
      window.haStates={}; window.haRequestId=1; window.haVerified=true;
      window.createCoffeePanel=()=>({update(){}});
      for(let i=0;i<200;i++){
        const id='sensor.fixture_'+i;
        haStates[id]={entity_id:id,state:'20',attributes:{friendly_name:'Test sensor '+i,
          device_class:i===198?'temperature':i===199?'humidity':'other'}};
      }
      window.makeSocket=()=>{
        const s=new EventTarget();
        s.readyState=1;s.calls=[];
        s.send=raw=>{
          const c=JSON.parse(raw);
          if(s.calls.length>=70 || c.type==='call_service')throw Error('Stop limit');
          s.calls.push(c);
          const id=c.entity_ids?.[0];
          const result=c.type==='config/area_registry/list'?[{area_id:'zone',name:'Test'}]:
            c.type==='config/device_registry/list'?[{id:'dev',area_id:'zone'}]:
            c.type==='config/entity_registry/list'?Object.keys(haStates).map(entity_id=>({entity_id,device_id:'dev'})):
            {[id]:[{s:'17',lu:Date.now()/1000-60},{s:'19',lu:Date.now()/1000}]};
          setTimeout(()=>s.dispatchEvent(new MessageEvent('message',{data:JSON.stringify({
            type:'result',id:c.id,success:true,result})})),25);
        };
        return s;
      };
      window.haSocket=makeSocket();
    }""")
    p.add_script_tag(path=root/'room-controls.js')
    return p

def burst(p,n):
    p.evaluate("""n=>{
      haSocket.calls=[];
      for(let i=0;i<n;i++)openRoomDetails('Test');
    }""",n)
    p.wait_for_function("document.querySelectorAll('.room-detail polyline').length===2")
    p.wait_for_timeout(120)
    return p.evaluate("""()=>[haSocket.calls.filter(c=>c.type.startsWith('config/')).length,
      haSocket.calls.filter(c=>c.type.startsWith('history/')).length]""")

with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=shutil.which('google-chrome') or shutil.which('chromium'))
    print('Chrome',browser.version)
    for folder in ('original','.'):
        for n in (1,3,8):
            p=page(browser,Path(folder))
            cold=burst(p,n)
            warm=burst(p,1)
            print('Room',folder,n,'cold and recovery [registry, history]',cold,warm,flush=True)
            assert warm==[0,2]
            p.close()
    browser.close()
