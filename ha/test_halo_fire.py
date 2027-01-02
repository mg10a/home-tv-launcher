import asyncio,time,types,sys
from types import SimpleNamespace as NS
identity=lambda fn:fn
sys.modules['voluptuous']=NS(Required=identity,In=identity)
sys.modules['homeassistant.components']=NS(websocket_api=NS(websocket_command=lambda schema:identity,require_admin=identity,async_response=identity,async_register_command=lambda *a:None))
import halo_fire as f
class API:
 def __init__(self):
  self.body=dict(deviceList=[dict(deviceType='Hub 2',deviceId='hub')],infraredRemoteList=[dict(deviceName='test',deviceId='fake',hubDeviceId='hub',remoteType='Others')])
  self.sent=[]
 async def _request(self,*args):
  assert args==('GET','devices')
  return self.body
 async def send_command(self,*args):
  self.sent.append(args)
async def main():
 api=API()
 entries=[NS(runtime_data=NS(api=api),entry_id='fixture')]
 hass=NS(config_entries=NS(async_entries=lambda d: entries),data={})
 await f.async_setup(hass,{})
 results=[];errors=[]
 conn=NS(send_result=lambda *a:results.append(a),send_error=lambda *a:errors.append(a),user=NS(is_admin=True))
 entry=NS(data=dict(remote='test',binding=['fixture','hub','fake'],**{k:'mock '+k for k in f.ACTIONS}))
 await f.async_setup_entry(hass,entry)
 await f.info(hass,conn,{'id':0})
 assert len(results[0][1]['actions'])==5
 for i,k in enumerate(f.ACTIONS):
  hass.data[f.DOMAIN]['last']=-100
  msg={'id':i,'action':k}
  await f.press(hass,conn,msg);await f.press(hass,conn,msg)
  assert api.sent[-1]==('fake','mock '+k,'customize','default') and len(api.sent)==i+1
 for mode in ['renamed','hub','duplicate','unconfigured','unloaded']:
  hass.data[f.DOMAIN]['last']=-100
  api.body=API().body
  remote=api.body['infraredRemoteList'][0]
  if mode=='renamed':remote['deviceName']='other'
  if mode=='hub':remote['hubDeviceId']='wrong'
  if mode=='duplicate':api.body['infraredRemoteList'].append(remote)
  if mode=='unconfigured':entry.data.pop('flames_down')
  if mode=='unloaded':await f.async_unload_entry(hass,entry)
  await f.press(hass,conn,msg)
  assert len(api.sent)==5
 assert len(errors)==10
 print('Five fake sends, five duplicate refusals, five invalid bindings or configuration refusals passed')
asyncio.run(main())
