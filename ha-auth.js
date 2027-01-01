// Extracted without behaviour changes; synchronous classic script using existing dashboard globals.
function haRandom(){const bytes=new Uint8Array(32);crypto.getRandomValues(bytes);return Array.from(bytes,b=>b.toString(16).padStart(2,'0')).join('')}
async function startHaOAuth(){
 stopHaRestore();
 const base=validHaUrl(document.getElementById('haBaseUrl').value);
 if(!base){haProgress('Enter a valid HTTPS Nabu Casa address.');return}
 if(!window.crypto?.subtle){haProgress('Secure sign-in needs a modern HTTPS browser.');return}
 try{
 localStorage.setItem(HA_URL_KEY,base);
 const verifier=haRandom()+haRandom();const state=haRandom();
 const digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(verifier));
 const challenge=btoa(String.fromCharCode(...new Uint8Array(digest))).split('+').join('-').split('/').join('_').replace(/=+$/,'');
 sessionStorage.setItem('ha-oauth-pending',JSON.stringify({base,verifier,state,created:Date.now()}));
 const u=new URL(base+'/auth/authorize');u.search=new URLSearchParams({response_type:'code',client_id:HA_CLIENT_ID,redirect_uri:HA_REDIRECT,state,code_challenge:challenge,code_challenge_method:'S256'}).toString();
 haProgress('Opening Home Assistant sign-in…');
 if(window.AndroidLauncher?.openAuth)window.AndroidLauncher.openAuth(u.href);else window.location.assign(u.href);
 }catch{haProgress('Could not start secure sign-in. Please try again.')}
}
async function finishHaOAuth(){
 stopHaRestore();
 const url=new URL(location.href);const code=url.searchParams.get('code'),state=url.searchParams.get('state'),error=url.searchParams.get('error');
 if(!code&&!error)return;
 url.searchParams.delete('code');url.searchParams.delete('state');url.searchParams.delete('error');url.searchParams.delete('error_description');history.replaceState(null,'',url.pathname+url.search+url.hash);
 const pending=JSON.parse(sessionStorage.getItem('ha-oauth-pending')||'null');sessionStorage.removeItem('ha-oauth-pending');
 if(error){openHaSetup();haProgress('Home Assistant sign-in was cancelled or rejected.');return}
 if(!pending||pending.state!==state||Date.now()-pending.created>600000){openHaSetup();haProgress('Sign-in expired or failed verification. Please start again.');return}
 try{
 const body=new URLSearchParams({grant_type:'authorization_code',code,client_id:HA_CLIENT_ID,code_verifier:pending.verifier});
 const response=await fetch(pending.base+'/auth/token',{method:'POST',body});
 if(!response.ok)throw Error('Token exchange failed ('+response.status+')');
 const data=await response.json();haAccessToken=data.access_token;window.dispatchEvent(new Event('halo-session-replaced'));
 localStorage.setItem('ha-oauth-session',JSON.stringify({base:pending.base,refresh:data.refresh_token}));
 haSetStage('haStepAuth','② Sign in securely — completed ✓');
 openHaSetup();haProgress('Signed in ✓ · Connecting to Home Assistant live data…');connectHaSocket(pending.base);
 }catch(err){openHaSetup();haProgress('Sign-in could not finish: '+err.message+'. Check browser privacy settings and try again.')}
}
// Only refresh the saved login. OAuth callback exchanges and device commands
// never enter this retry path. Nothing here persists access tokens or errors.
let haRestoring=null,haRestoreTimer=null,haRestoreFailures=0,haRestoreStatus='';
let haRetrySession=null,haRetryAfter=0;
function haSavedSession(){
 try{return JSON.parse(localStorage.getItem('ha-oauth-session')||sessionStorage.getItem('ha-oauth-session')||'null')}
 catch{return null}
}
function sameHaSession(a,b){
 return !!a&&!!b&&a.base===b.base&&a.refresh===b.refresh;
}
function stopHaRestore(){
 clearTimeout(haRestoreTimer);haRestoreTimer=null;haRetrySession=null;haRetryAfter=0;
 haRestoreFailures=0;haRestoreStatus='';
 const old=haRestoring;haRestoring=null;old?.controller.abort();
}
function retryHaRestore(){
 if(!haRetrySession||document.hidden||haAccessToken||haSocket||haRestoring||Date.now()<haRetryAfter)return;
 if(!sameHaSession(haSavedSession(),haRetrySession)){stopHaRestore();return}
 resumeHaSession();
}
function resumeHaSession(){
 const session=haSavedSession();
 if(!session?.refresh||!validHaUrl(session.base)||session.base!==haStoredUrl()){
  stopHaRestore();
  if(haStoredUrl())haProgress('No matching saved Home Assistant sign-in. Please reconnect.');
  return;
 }
 if(sameHaSession(haRestoring?.session,session))return haRestoring.promise;
 if(haRestoring||!sameHaSession(haRetrySession,session))stopHaRestore();
 if(Date.now()<haRetryAfter)return;
 clearTimeout(haRestoreTimer);haRestoreTimer=null;
 const task={session,controller:new AbortController()};
 haRestoring=task;
 task.promise=restoreHaToken(task);
 return task.promise;
}
async function restoreHaToken(task){
 const {controller,session}=task;
 const current=()=>haRestoring===task&&haStoredUrl()===session.base&&sameHaSession(haSavedSession(),session);
 const timeout=setTimeout(()=>controller.abort(),15000);
 let status=0;
 haRestoreStatus='Restoring saved connection';haProgress(haRestoreStatus+'…');
 try{
  const response=await fetch(session.base+'/auth/token',{method:'POST',signal:controller.signal,
   body:new URLSearchParams({grant_type:'refresh_token',refresh_token:session.refresh,client_id:HA_CLIENT_ID})});
  if(!current())return;
  status=response.status||0;
  if(!response.ok){
   if(status!==408&&status!==429&&status<500){
    haRestoreStatus='Saved sign-in rejected. Please reconnect.';
    haRetrySession=null;haProgress(haRestoreStatus);return;
   }
   const wait=response.headers?.get('Retry-After');
   if(wait){
    const until=/^\d+$/.test(wait)?Date.now()+Number(wait)*1000:Date.parse(wait);
    if(Number.isFinite(until))haRetryAfter=Math.max(haRetryAfter,until);
   }
   throw Error('temporary');
  }
  const data=await response.json();
  if(!current()||controller.signal.aborted)return;
  if(typeof data.access_token!=='string'||!data.access_token)throw Error('missing token');
  if(data.refresh_token||!localStorage.getItem('ha-oauth-session')){
   localStorage.setItem('ha-oauth-session',JSON.stringify({base:session.base,refresh:data.refresh_token||session.refresh}));
  }
  haAccessToken=data.access_token;haRetrySession=null;haRestoreFailures=0;haRetryAfter=0;haRestoreStatus='';
  window.dispatchEvent(new Event('halo-session-replaced'));
  haSetStage('haStepAuth','② Sign in securely — completed ✓');
  connectHaSocket(session.base);
 }catch{
  if(!current())return;
  haRetrySession=session;
  const delay=Math.max(haRetryAfter-Date.now(),Math.min(60000,2000*2**Math.min(haRestoreFailures++,5)));
  haRestoreStatus=controller.signal.aborted?'Sign-in request timed out':status?'Sign-in service unavailable':'Network offline or unavailable';
  if(haAccessToken){haRetrySession=null;haProgress(haRestoreStatus);return}
  haProgress(haRestoreStatus+' · will retry automatically.');
  haRestoreTimer=setTimeout(()=>{haRestoreTimer=null;retryHaRestore()},Math.min(delay,2147483647));
 }finally{
  clearTimeout(timeout);
  if(haRestoring===task)haRestoring=null;
 }
}
