// Extracted without behaviour changes; synchronous classic script using existing dashboard globals.
function haRandom(){const bytes=new Uint8Array(32);crypto.getRandomValues(bytes);return Array.from(bytes,b=>b.toString(16).padStart(2,'0')).join('')}
async function startHaOAuth(){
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
async function resumeHaSession(){
 const session=JSON.parse(localStorage.getItem('ha-oauth-session')||sessionStorage.getItem('ha-oauth-session')||'null');
 if(!session||!validHaUrl(session.base)){if(haStoredUrl())haProgress('Saved address found, but no saved sign-in in this browser profile.');return}haProgress('Restoring saved Home Assistant connection…');
 try{const response=await fetch(session.base+'/auth/token',{method:'POST',body:new URLSearchParams({grant_type:'refresh_token',refresh_token:session.refresh,client_id:HA_CLIENT_ID})});
 if(!response.ok)throw Error('Session expired');
 const data=await response.json();
 // A new sign-in can finish while an old refresh is in flight.
 const current=JSON.parse(localStorage.getItem('ha-oauth-session')||sessionStorage.getItem('ha-oauth-session')||'null');
 if(current?.base!==session.base||current.refresh!==session.refresh)return;
 haAccessToken=data.access_token;window.dispatchEvent(new Event('halo-session-replaced'));if(data.refresh_token){localStorage.setItem('ha-oauth-session',JSON.stringify({base:session.base,refresh:data.refresh_token}))}else if(!localStorage.getItem('ha-oauth-session'))localStorage.setItem('ha-oauth-session',JSON.stringify(session));haSetStage('haStepAuth','② Sign in securely — completed ✓');connectHaSocket(session.base);
 }catch(err){haProgress('Saved connection could not be restored ('+(err?.message||'network error')+'). Retry by reopening the page; sign in again only if the session expired.');}
}
