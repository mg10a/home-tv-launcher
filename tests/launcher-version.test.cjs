const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {chromium}=require('playwright');

test('Launcher shows the installed package and the independent web revision',async()=>{
 const source=fs.readFileSync('app/src/main/java/uk/homecinema/launcher/MainActivity.java','utf8');
 const script=source.match(/static String footerScript\(\)[\s\S]*?return """([\s\S]*?)"""/)[1];
 assert.match(source,/if\(!isLauncher\(android\.net\.Uri\.parse\(url\)\)\) return;\s*view\.evaluateJavascript\(footerScript\(\),null\)/);
 const version=fs.readFileSync('app/build.gradle','utf8').match(/versionName \(family \? '([\d.]+)'/)[1];
 const app='Halo Family v'+version;
 const browser=await chromium.launch({executablePath:process.env.HALO_CHROMIUM,args:['--no-sandbox']});
 try{
  for(const [width,height] of [[360,800],[800,400],[800,1280],[1280,800],[960,540],[1920,1080]]){
   const p=await browser.newPage({viewport:{width,height},hasTouch:width<=800,serviceWorkers:'block'});
   await p.route('**/*',route=>{
    const url=new URL(route.request().url()),file=url.pathname.slice(1);
    return url.origin==='https://halo.test' && /^[\w.-]+\.(js|css|html)$/.test(file) && fs.existsSync(file)
      ?route.fulfill({path:file}):route.abort();
   });
   await p.goto('https://halo.test/index.html');
   const label=p.locator('main.shell > .footer > span:first-child');
   const revision=await label.getAttribute('data-web-version');
   assert.equal(await label.textContent(),'Halo Web v'+revision);
   for(const web of [revision,'4.0']){
    if(web==='4.0')await label.evaluate(el=>{delete el.dataset.webVersion;el.textContent='Home TV · v4.0'});
    for(let i=0;i<2;i++)await p.evaluate(script+'('+JSON.stringify(app)+')');
    assert.equal(await label.textContent(),app+' · Web v'+web);
    const box=await label.boundingBox();
    assert(box && box.width>0 && box.height>0 && box.x>=0 && box.x+box.width<=width+1 && box.y+box.height<=height+1,
      'Footer must fit '+width+'x'+height+' '+JSON.stringify(box));
   }
   await p.close();
  }
 }finally{await browser.close()}
});
