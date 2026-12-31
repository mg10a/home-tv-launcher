package uk.homecinema.launcher;

import android.app.Activity;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.content.pm.ResolveInfo;
import android.content.res.Configuration;
import android.os.Bundle;
import android.os.Build;
import android.webkit.*;
import android.widget.*;
import android.view.View;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.view.WindowManager;
import android.graphics.Color;
import android.util.Base64;
import org.json.JSONObject;
import java.net.*;
import java.io.*;
import java.util.*;
import java.util.concurrent.*;

public final class MainActivity extends Activity {
  private WebView web,authWeb;
  private final android.os.Handler mainHandler=new android.os.Handler(android.os.Looper.getMainLooper());
  private final ExecutorService pool=Executors.newFixedThreadPool(3);
  private static final String LAUNCHER="https://mg10a.github.io/home-tv-launcher/?v="+BuildConfig.VERSION_NAME;
  private static final String VTECH_PACKAGE="com.cams.vtech.mvb.pro";
  // Match the installed package, even when Pages still serves an older dashboard.
  static String footerScript() {
    String product="Halo";
    return """
        (app => {
          const label = document.querySelector('main.shell > .footer > span:first-child');
          if (!label) return;
          const version = label.dataset.webVersion || label.textContent.match(/v([0-9.]+)$/)?.[1];
          if (version) label.dataset.webVersion = version;
          label.textContent = app + (version ? ' · Web v' + version : '');
        })
        """ + "(" + JSONObject.quote(product+" v"+BuildConfig.VERSION_NAME) + ")";
  }

  @Override public void onCreate(Bundle b){super.onCreate(b);
    web=new WebView(this);setContentView(web);
    web.setBackgroundColor(Color.BLACK);
    fitWebViewsToWindow();
    updateSystemBars(getResources().getConfiguration());
    WebSettings settings=web.getSettings();settings.setJavaScriptEnabled(true);settings.setDomStorageEnabled(true);settings.setMediaPlaybackRequiresUserGesture(false);
    web.addJavascriptInterface(new Bridge(),"HomeTVNative");
    web.addJavascriptInterface(new LauncherBridge(),"AndroidLauncher");
    web.setWebViewClient(new WebViewClient(){
      @Override public void onPageFinished(WebView view,String url) {
        if(!isLauncher(android.net.Uri.parse(url))) return;
        view.evaluateJavascript(footerScript(),null);
        // Older hosted dashboards also work with this APK.
        view.evaluateJavascript("""
          (() => {
            const settings = document.querySelector('#apps')?.previousElementSibling?.querySelector('.launcher-link');
            if (!settings || document.getElementById('halo-shows')) return;
            const button = document.createElement('button');
            button.id = 'halo-shows';
            button.className = 'launcher-link';
            button.textContent = 'Shows';
            button.onclick = () => AndroidLauncher.showProgrammes();
            settings.before(button);
          })()
          """,null);
        refreshFamily();
        boolean shared=(getResources().getConfiguration().uiMode & 15)==4;
        view.evaluateJavascript("window.haloNativeReady?.("+shared+")",null);
      }
      @Override public boolean shouldOverrideUrlLoading(WebView v,WebResourceRequest r){if(r.isForMainFrame() && isSamsungFood(r.getUrl())){new LauncherBridge().openSamsungFood(r.getUrl().toString());return true;}if(r.isForMainFrame() && isGroobarbs(r.getUrl())){new LauncherBridge().openGroobarbs();return true;}return !isLauncher(r.getUrl());}
      @Override public WebResourceResponse shouldInterceptRequest(WebView v,WebResourceRequest r){
        String url=r.getUrl().toString();
        if(!url.contains("/api/eufy_viewer/playback/"))return null;
        String base=webBase,token=webToken;
        if(base==null||token==null||!url.startsWith(base+"/api/eufy_viewer/playback/"))return null;
        try {
          HttpURLConnection c=(HttpURLConnection)new URL(url).openConnection();c.setConnectTimeout(12000);c.setReadTimeout(30000);
          c.setRequestProperty("Authorization","Bearer "+token);
          String range=r.getRequestHeaders().get("Range");if(range!=null)c.setRequestProperty("Range",range);
          int status=c.getResponseCode();if(status!=200&&status!=206)return null;
          Map<String,String> h=new HashMap<>();
          for(String key:new String[]{"Content-Range","Accept-Ranges","Content-Length"}){String value=c.getHeaderField(key);if(value!=null)h.put(key,value);}
          return new WebResourceResponse(c.getContentType()==null?"video/mp4":c.getContentType(),"binary",status,status==206?"Partial Content":"OK",h,c.getInputStream());
        }catch(Exception e){return null;}
      }
    });
    // Fetch current HTML on a cold launch without clearing sign-in or album preferences.
    // Versioned CSS/JS can still use the normal resource cache.
    web.loadUrl(LAUNCHER+"&launch="+UUID.randomUUID(),Collections.singletonMap("Cache-Control","no-cache"));
    if(b==null && FamilyActivity.enabled(this) && getSharedPreferences("family",0).getBoolean("showsFirst",false))
      startTv(getSharedPreferences("family",0).getString("tvPage","{}"),false);
  }

  @Override protected void onResume() {
    super.onResume();
    refreshFamily();
  }

  private void startTv(String options,boolean recent) {
    Intent intent=new Intent(this,FamilyActivity.class);
    if(options!=null && !options.isEmpty())intent.putExtra(TvPage.CONFIG,options).putExtra("recent",recent);
    startActivityForResult(intent,FAMILY_REQUEST);
  }

  private static final int FAMILY_REQUEST=440;
  private boolean pendingTv;
  private String tvMenu;

  @Override protected void onActivityResult(int request,int result,Intent data) {
    super.onActivityResult(request,result,data);
    if(request!=FAMILY_REQUEST || result!=RESULT_OK || data==null)return;
    if(data.getBooleanExtra("netflixTv",false))pendingTv=true;
    else if(web!=null && web.getUrl()!=null && isLauncher(android.net.Uri.parse(web.getUrl()))) {
      String dest=data.getStringExtra("destination"), app=data.getStringExtra("webApp");
      String route="window.haloReturn?.("+JSONObject.quote(dest)+","+JSONObject.quote(app)+")";
      if("home".equals(dest)||"family".equals(dest)||"launcher".equals(dest)){
        // Keep the outgoing activity visible until the WebView has drawn the
        // destination. Never hold the window indefinitely on a stalled renderer.
        final WebView view=web;
        class Gate implements android.view.ViewTreeObserver.OnPreDrawListener,Runnable {
          boolean waiting=true;
          public boolean onPreDraw(){return !waiting;}
          public void run(){
            if(!waiting)return;
            waiting=false;
            if(view.getViewTreeObserver().isAlive())view.getViewTreeObserver().removeOnPreDrawListener(this);
            view.removeCallbacks(this);
            view.invalidate();
          }
        }
        Gate gate=new Gate();
        view.getViewTreeObserver().addOnPreDrawListener(gate);
        view.postDelayed(gate,250);
        view.evaluateJavascript(route,ignoredResult->{
          if(!gate.waiting||!view.isAttachedToWindow()){gate.run();return;}
          view.postVisualStateCallback(0,new WebView.VisualStateCallback(){
            @Override public void onComplete(long id){gate.run();}
          });
        });
      }else web.evaluateJavascript(route,null);
    }
  }

  private void refreshFamily() {
    if(!FamilyActivity.enabled(this) || web==null || web.getUrl()==null ||
        !isLauncher(android.net.Uri.parse(web.getUrl()))) return;
    web.evaluateJavascript("""
      (() => {
        const shows=document.getElementById('halo-shows');
        if(!shows) return;
        const who=document.getElementById('halo-who') || document.createElement('button');
        who.id='halo-who';
        who.className='launcher-link';
        who.style.cssText='max-width:30%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap';
        who.onclick=()=>AndroidLauncher.chooseViewer();
        shows.parentElement.style.flexWrap='wrap';
        shows.before(who);
        shows.style.background="linear-gradient(115deg,#185e76,#284978)";
        if (document.body.classList.contains('haloSplit')) {
          who.textContent='Viewer';
          return;
        }
        who.textContent=
      """ + JSONObject.quote(FamilyActivity.viewer(this)) + ";})()",null);
    if(tvMenu==null) {
      try(InputStream in=getAssets().open("netflix-tv.js");
          Scanner reader=new Scanner(in,"UTF-8")) {
        tvMenu=reader.useDelimiter("\\A").next();
      } catch(IOException e) { return; }
    }
    web.evaluateJavascript(tvMenu,null);
    if(pendingTv) web.evaluateJavascript("""
        (()=>{const b=document.getElementById('halo-tv'); if(!b)return false; window.haloRemoteReturn?.(); b.click();return true})()
        """,ok->{if("true".equals(ok)) pendingTv=false;});
  }

  private void fitWebViewsToWindow() {
    if (Build.VERSION.SDK_INT < Build.VERSION_CODES.VANILLA_ICE_CREAM) return;

    // Android 15 draws behind the system bars. Size the WebView inside their
    // insets so viewport units and fixed dialogs use the available screen.
    getWindow().setDecorFitsSystemWindows(false);
    getWindow().setSoftInputMode(WindowManager.LayoutParams.SOFT_INPUT_ADJUST_RESIZE);
    View content=findViewById(android.R.id.content);
    content.setBackgroundColor(Color.BLACK);
    content.setOnApplyWindowInsetsListener((view, insets) -> {
      android.graphics.Insets safe=insets.getInsets(WindowInsets.Type.systemBars()
        | WindowInsets.Type.displayCutout() | WindowInsets.Type.ime());
      view.setPadding(safe.left,safe.top,safe.right,safe.bottom);
      return WindowInsets.CONSUMED;
    });
    content.requestApplyInsets();
  }

  private void updateSystemBars(Configuration config) {
    applyScreenBars(this,config,authWeb==null);
  }

  static void applyScreenBars(Activity host,Configuration config,boolean allowImmersive) {
    boolean immersive=allowImmersive&&config.orientation==Configuration.ORIENTATION_LANDSCAPE
      &&config.smallestScreenWidthDp<600
      &&host.getPackageManager().hasSystemFeature(PackageManager.FEATURE_TOUCHSCREEN);
    if(Build.VERSION.SDK_INT>=Build.VERSION_CODES.R) {
      WindowInsetsController controller=host.getWindow().getInsetsController();
      if(controller==null)return;
      controller.setSystemBarsBehavior(immersive
        ?WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE
        :WindowInsetsController.BEHAVIOR_DEFAULT);
      controller.hide(WindowInsets.Type.statusBars());
      if(immersive)controller.hide(WindowInsets.Type.navigationBars());
      else controller.show(WindowInsets.Type.navigationBars());
      return;
    }
    int flags=View.SYSTEM_UI_FLAG_FULLSCREEN;
    if(immersive)flags|=View.SYSTEM_UI_FLAG_HIDE_NAVIGATION|View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY;
    host.getWindow().getDecorView().setSystemUiVisibility(flags);
  }

  @Override public void onConfigurationChanged(Configuration config) {
    super.onConfigurationChanged(config);
    updateSystemBars(config);
  }

  @Override public void onWindowFocusChanged(boolean hasFocus) {
    super.onWindowFocusChanged(hasFocus);
    if(hasFocus)updateSystemBars(getResources().getConfiguration());
  }

  public final class LauncherBridge {
    @JavascriptInterface public boolean managesViewportInsets(){return true;}
    @JavascriptInterface public void openSamsungFood(String url){runOnUiThread(()->{
      android.net.Uri uri=android.net.Uri.parse(url);
      if(!isSamsungFood(uri))return;
      try{startActivity(new Intent(Intent.ACTION_VIEW,uri));}
      catch(android.content.ActivityNotFoundException|SecurityException e){Toast.makeText(MainActivity.this,"Install a browser or Samsung Food to open this link.",Toast.LENGTH_LONG).show();}
    });}
    @JavascriptInterface public void openGroobarbs(){runOnUiThread(()->{
      try{startActivity(new Intent(Intent.ACTION_VIEW,android.net.Uri.parse("https://my.groobarbs.co.uk/")));}
      catch(android.content.ActivityNotFoundException|SecurityException e){Toast.makeText(MainActivity.this,"No browser available. Use Manage box in the dashboard for contents and swaps.",Toast.LENGTH_LONG).show();}
    });}
    @JavascriptInterface public void openAuth(String url){runOnUiThread(()->beginAuth(url));}
    @JavascriptInterface public boolean supportsAudioApps() { return true; }
    @JavascriptInterface public boolean supportsBabyMonitorApp() { return true; }
    @JavascriptInterface public boolean babyMonitorInstalled() {
      PackageManager pm=getPackageManager();
      return pm.getLaunchIntentForPackage(VTECH_PACKAGE)!=null
        ||pm.getLeanbackLaunchIntentForPackage(VTECH_PACKAGE)!=null;
    }
    // Expose only the installed app's public icon; never camera data or credentials.
    @JavascriptInterface public String babyMonitorIcon() {
      try {
        android.graphics.drawable.Drawable icon=getPackageManager().getApplicationIcon(VTECH_PACKAGE);
        android.graphics.Bitmap bitmap=android.graphics.Bitmap.createBitmap(144,144,android.graphics.Bitmap.Config.ARGB_8888);
        android.graphics.Canvas canvas=new android.graphics.Canvas(bitmap);
        icon.setBounds(0,0,144,144);
        icon.draw(canvas);
        ByteArrayOutputStream out=new ByteArrayOutputStream();
        bitmap.compress(android.graphics.Bitmap.CompressFormat.PNG,100,out);
        bitmap.recycle();
        return "data:image/png;base64,"+Base64.encodeToString(out.toByteArray(),Base64.NO_WRAP);
      } catch(PackageManager.NameNotFoundException|SecurityException e) { return ""; }
    }

    // Read a bounded presentation configuration only from the trusted top-level page.
    @JavascriptInterface public void tvPage(boolean launch,boolean recent) {
      runOnUiThread(()->{
        if(!trustedPage())return;
        web.evaluateJavascript("window.haloTvOptions?.() || null",options->{
          if(!trustedPage() || options==null || options.length()>2048)return;
          String value=options.startsWith("{")?options:null;
          getSharedPreferences("family",0).edit().putString("tvPage",value==null?"":value).apply();
          if(!launch)return;
          if(value==null){startTv(null,recent);return;}
          // Temperature is an ephemeral display value. Never store it with preferences.
          web.evaluateJavascript("typeof window.haloWeather==='string'?window.haloWeather.slice(0,8):''",raw->{
            if(!trustedPage())return;
            String payload=value;
            try {
              String temp=new org.json.JSONArray("["+raw+"]").optString(0,"");
              if(temp.matches("-?[0-9]{1,3}([.,][0-9])?°"))
                payload=new JSONObject(value).put("temperature",temp)
                  .put("observedAt",System.currentTimeMillis()).toString();
            } catch(org.json.JSONException ignored){}
            startTv(payload,recent);
          });
        });
      });
    }
    private boolean trustedPage() {
      return !isFinishing() && !isDestroyed() && web!=null && web.getUrl()!=null
        && isLauncher(android.net.Uri.parse(web.getUrl())) && FamilyActivity.enabled(MainActivity.this);
    }
    @JavascriptInterface public void chooseViewer() {
      runOnUiThread(()->{
        if(FamilyActivity.enabled(MainActivity.this) && web.getUrl()!=null &&
            isLauncher(android.net.Uri.parse(web.getUrl())))
          startActivityForResult(new Intent(MainActivity.this,FamilyActivity.class).putExtra("choose",true), FAMILY_REQUEST);
      });
    }
    @JavascriptInterface public void showProgrammes() {
      runOnUiThread(() -> {
        if(isFinishing() || isDestroyed() || web.getUrl()==null ||
            !isLauncher(android.net.Uri.parse(web.getUrl()))) return;
        if(FamilyActivity.enabled(MainActivity.this)) {
          startActivityForResult(new Intent(MainActivity.this,FamilyActivity.class), FAMILY_REQUEST);
          return;
        }
        String[] titles=new String[SHOWS.length];
        for(int i=0;i<SHOWS.length;i++) titles[i]=SHOWS[i].title+"  ·  "+SHOWS[i].service;
        new android.app.AlertDialog.Builder(MainActivity.this)
          .setTitle("Shows").setItems(titles,(dialog,index)->openProgramme(SHOWS[index]))
          .setNegativeButton("Close",null).show();
      });
    }
    @JavascriptInterface public void openApp(String name) {
      runOnUiThread(() -> FamilyActivity.guide(MainActivity.this,name,()->launchEntertainment(name)));
    }
  }
  static final class Programme {
    final String title,service,url;
    final String[] packages;
    Programme(String title,String service,String url,String... packages) {
      this.title=title; this.service=service; this.url=url; this.packages=packages;
    }
  }
  static final Programme PRIME=new Programme("Clarkson’s Farm","Prime Video","https://www.primevideo.com/detail/0SHGKA0J8D4G01ZGD647627NEJ",
      "com.amazon.avod.thirdpartyclient","com.amazon.amazonvideo.livingroom");
  static final Programme[] SHOWS={
    new Programme("Monarch of the Glen","BBC iPlayer","https://www.bbc.co.uk/iplayer/episodes/p00tky0j/monarch-of-the-glen",
      "bbc.iplayer.android","com.bbc.iplayer.android","uk.co.bbc.iplayer"),
    PRIME,
    new Programme("PAW Patrol","Netflix","https://www.netflix.com/title/80026226",
      "com.netflix.mediaclient","com.netflix.ninja")
  };

  static boolean tryProgramme(Activity activity,Programme show) {
    String[] links = show==PRIME
      ? PrimeShareActivity.links(activity,show.url) : ShowLinks.targets(show);
    for(String pkg:show.packages) for(String link:links) {
      Intent intent=new Intent(Intent.ACTION_VIEW,android.net.Uri.parse(link)).setPackage(pkg);
      try { activity.startActivity(intent);
        return true; }
      catch(android.content.ActivityNotFoundException | SecurityException ignored) {}
    }
    return false;
  }

  void openProgramme(Programme show) {
    if(tryProgramme(this,show)) return;
    Toast.makeText(this,"Direct link unavailable. Search for "+show.title+" in "+show.service+".",Toast.LENGTH_LONG).show();
    launchEntertainment(show.service);
  }

  private void launchEntertainment(String name) { launchService(this,name); }

  static void launchService(Activity activity,String name) {
    String[] names={"NOW","Netflix","Disney+","YouTube","BBC iPlayer","ITVX","Prime Video","Apple TV","Spotify","JustWatch","NordVPN","Sonos","Yoto","MyVTech Baby Pro"};
    if(!Arrays.asList(names).contains(name))return;
    PackageManager pm=activity.getPackageManager();
    String[] packages="Yoto".equals(name)?new String[]{"com.yotoplay.yoto"}:"Sonos".equals(name)?new String[]{"com.sonos.acr2","com.sonos.acr"}:"MyVTech Baby Pro".equals(name)?new String[]{VTECH_PACKAGE}:new String[0];
    int provider=Arrays.asList(ShowLinks.SERVICES).indexOf(name);
    if(provider>=0 && FamilyActivity.enabled(activity)) packages=ShowLinks.packagesFor(name);
    for(String pkg:packages){
      Intent launch=pm.getLaunchIntentForPackage(pkg);
      if(launch==null)launch=pm.getLeanbackLaunchIntentForPackage(pkg);
      if(launch!=null){try{activity.startActivity(launch);return;}catch(android.content.ActivityNotFoundException|SecurityException ignored){}}
    }
    // Query both TV and phone launchers so the installed platform variant is used.
    for(String category:new String[]{Intent.CATEGORY_LEANBACK_LAUNCHER,Intent.CATEGORY_LAUNCHER}) {
      Intent query=new Intent(Intent.ACTION_MAIN).addCategory(category);
      for(ResolveInfo match:pm.queryIntentActivities(query,0)) {
        if(match.activityInfo==null)continue;
        String label=match.loadLabel(pm).toString().trim();
        boolean same="MyVTech Baby Pro".equals(name)
          ?VTECH_PACKAGE.equals(match.activityInfo.packageName)
          :label.equalsIgnoreCase(name)
          || ("Prime Video".equals(name)&&label.equalsIgnoreCase("Amazon Prime Video"))
          || ("BBC iPlayer".equals(name)&&label.equalsIgnoreCase("iPlayer"))
          || ("NOW".equals(name)&&(match.activityInfo.packageName.equals("com.nowtv.ie")
            ||match.activityInfo.packageName.equals("com.bskyb.nowtv.beta")
            ||label.equalsIgnoreCase("NOW TV")||label.equalsIgnoreCase("NOWTV")));
        if(!same)continue;
        Intent launch=new Intent(Intent.ACTION_MAIN).addCategory(category);
        launch.setClassName(match.activityInfo.packageName,match.activityInfo.name);
        try{activity.startActivity(launch);return;}catch(android.content.ActivityNotFoundException|SecurityException ignored){}
      }
    }
    Toast.makeText(activity,name+" app not found. Check it is installed on this device.",Toast.LENGTH_LONG).show();
  }

  private boolean isSamsungFood(android.net.Uri uri) {
    String path=uri.getPath();
    return "https".equals(uri.getScheme()) && "app.samsungfood.com".equals(uri.getHost())
      && uri.getUserInfo()==null && (uri.getPort()==-1||uri.getPort()==443)
      && path!=null && path.matches("^/(meal-plan|shopping-list|recipe-box|recipes)(/.*)?$");
  }

  private boolean isGroobarbs(android.net.Uri uri) {
    return "https".equals(uri.getScheme()) && "my.groobarbs.co.uk".equals(uri.getHost())
      && uri.getUserInfo()==null && (uri.getPort()==-1||uri.getPort()==443);
  }

  private boolean isLauncher(android.net.Uri uri) {
    return "https".equals(uri.getScheme())&&"mg10a.github.io".equals(uri.getHost())
      &&(uri.getPort()==-1||uri.getPort()==443)&&uri.getUserInfo()==null
      &&("/home-tv-launcher/".equals(uri.getPath())||"/home-tv-launcher/index.html".equals(uri.getPath()));
  }
  private void closeAuth(){
    if(authWeb!=null){WebView old=authWeb;authWeb=null;setContentView(web);old.destroy();updateSystemBars(getResources().getConfiguration());}
  }
  private void beginAuth(String url){
    android.net.Uri uri=android.net.Uri.parse(url);
    String host=uri.getHost(),redirect=uri.getQueryParameter("redirect_uri");
    if(!"https".equals(uri.getScheme())||host==null||!host.endsWith(".ui.nabu.casa")
      ||uri.getUserInfo()!=null||(uri.getPort()!=-1&&uri.getPort()!=443)
      ||!"/auth/authorize".equals(uri.getPath())||redirect==null
      ||!isLauncher(android.net.Uri.parse(redirect))){
      Toast.makeText(this,"Invalid Home Assistant sign-in address",Toast.LENGTH_LONG).show();return;
    }
    closeAuth();
    // Login pages never receive the launcher's privileged JavaScript interfaces.
    authWeb=new WebView(this);
    authWeb.getSettings().setJavaScriptEnabled(true);
    authWeb.getSettings().setDomStorageEnabled(true);
    authWeb.setWebViewClient(new WebViewClient(){
      @Override public boolean shouldOverrideUrlLoading(WebView view,WebResourceRequest request){
        android.net.Uri next=request.getUrl();
        if(request.isForMainFrame()&&isLauncher(next)){
          String callback=next.toString();
          // The launcher is detached during login: View.post waits for reattachment.
          // Use the main looper so this callback can reattach it in the first place.
          mainHandler.post(()->{
            if(authWeb!=view)return;
            closeAuth();web.loadUrl(callback);
          });return true;
        }
        return !"https".equals(next.getScheme())||!host.equals(next.getHost())
          ||next.getUserInfo()!=null||(next.getPort()!=-1&&next.getPort()!=443);
      }
    });
    setContentView(authWeb);updateSystemBars(getResources().getConfiguration());authWeb.loadUrl(url);
  }

  private volatile String webBase,webToken;
  public final class Bridge {
    @JavascriptInterface public void request(String id,String base,String token,String path,String method){
      pool.execute(()->{
        String data="";int status=500;
        try {
          URI uri=new URI(base);String host=uri.getHost();
          if(!"https".equalsIgnoreCase(uri.getScheme())||host==null||(!host.endsWith(".ui.nabu.casa")&&!host.equals("localhost")))throw new SecurityException("Only HTTPS Nabu Casa hosts supported");
          if(!path.startsWith("/api/eufy_viewer/")||path.contains(".."))throw new SecurityException("Invalid API path");
          if(token.length()<10)throw new SecurityException("Missing HA token");
          webBase=base.replaceAll("/+$","");webToken=token;
          HttpURLConnection c=(HttpURLConnection)new URL(webBase+path).openConnection();c.setConnectTimeout(12000);c.setReadTimeout(30000);
          c.setRequestProperty("Authorization","Bearer "+token);c.setRequestProperty("Accept","application/json");
          c.setRequestMethod("POST".equals(method)?"POST":"GET");
          if("POST".equals(method)){c.setDoOutput(true);c.getOutputStream().close();}
          status=c.getResponseCode();
          InputStream in=status>=400?c.getErrorStream():c.getInputStream();
          if(in!=null){byte[] bytes=in.readNBytes(2_000_000);data=Base64.encodeToString(bytes,Base64.NO_WRAP);}
          c.disconnect();
        }catch(Exception e){data=Base64.encodeToString(("{\"error\":"+JSONObject.quote(e.toString())+"}").getBytes(),Base64.NO_WRAP);}
        final String js="window.HomeTVNativeResponse("+JSONObject.quote(id)+","+status+","+JSONObject.quote(data)+")";
        runOnUiThread(()->web.evaluateJavascript(js,null));
      });
    }
  }
  @Override public void onBackPressed(){if(authWeb!=null){closeAuth();return;}if(FamilyActivity.enabled(this) && isLauncher(android.net.Uri.parse(web.getUrl()==null?"":web.getUrl()))){
      web.evaluateJavascript("""
          (() => {
            const tv = document.querySelector('#halo-tv-menu[open]');
            if (tv) {
              if (tv.haloBack) tv.haloBack();
              else tv.close();
              return true;
            }
            if (!window.HaloTVRemoteModalOpen?.()) return !!window.haloBack?.();
            const back = new KeyboardEvent('keydown', {
              key:'BrowserBack', bubbles:true, cancelable:true
            });
            return !document.dispatchEvent(back);
          })()
          """,
        closed->{if(!"true".equals(closed) && !isDestroyed() && !isFinishing()) backFromDashboard();});
    } else backFromDashboard();}
  private void backFromDashboard(){if(web.canGoBack())web.goBack();else super.onBackPressed();}
}
