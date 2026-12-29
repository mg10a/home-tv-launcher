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
            if folder=='.':
                assert cold==[3,2]
                # Drop an old chart in flight and reconnect to an empty account.
                p.evaluate('''()=>{
                  openRoomDetails('Test');
                  haVerified=false;dispatchEvent(new Event('home-states-updated'));
                  haStates={};haSocket=makeSocket();haVerified=true;
                  dispatchEvent(new Event('home-states-updated'));
                }''')
                p.wait_for_timeout(100)
                assert not p.locator('.room-detail polyline').count()
                assert p.evaluate('haSocket.calls.length')==3
                assert 'No recorded data' in p.locator('.room-history-chart').inner_text()
                # A warm registry must not retain an error or suppress a retry.
                p.evaluate('''()=>{
                  haStates['sensor.fixture_1']={entity_id:'sensor.fixture_1',state:'21',
                    attributes:{friendly_name:'Test sensor',device_class:'temperature'}};
                  window.origSend=haSocket.send;
                  haSocket.send=()=>{throw Error('offline')};
                  openRoomDetails('Test');
                }''')
                p.wait_for_function("document.querySelector('.room-history-chart').innerText.includes('No recorded data')")
                p.evaluate("haSocket.send=origSend;openRoomDetails('Test')")
                p.wait_for_function("document.querySelectorAll('.room-detail polyline').length===1")
                print('Room session isolation and transport retry passed',flush=True)
            p.close()
    browser.close()
