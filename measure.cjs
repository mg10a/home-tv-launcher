const {chromium}=require('playwright');
(async()=>{let b=await chromium.launch({executablePath:process.env.HALO_CHROMIUM,args:['--no-sandbox']});
let p=await b.newPage({serviceWorkers:'block',hasTouch:true});await p.route('**/*',r=>{let f=new URL(r.request().url()).pathname.slice(1);return /^[\w.-]+\.(js|css|html)$/.test(f)&&require('fs').existsSync(f)?r.fulfill({path:f}):r.abort()});
for(let [width,height] of [[780,360],[890,412],[1280,800],[960,540]]){
await p.setViewportSize({width,height});await p.goto('https://halo.test/index.html');
console.log(width,await p.evaluate(()=>[...document.querySelectorAll('#homeScreenNav,#homeScreenNav button,#haloWelcome,.hhInfo>*')].map(e=>{let {x,y,width,height}=e.getBoundingClientRect(),c=getComputedStyle(e);return [x,y,width,height].map(n=>n.toFixed(1)).join(',')+' '+c.font+' '+c.backgroundColor+' '+c.color})))}
await b.close()})();
