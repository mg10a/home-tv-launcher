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
  private SharedTv sharedTv;
  private boolean showsFirst,connecting;
  private Button offlineShows;
  private int documentId;
  private final HaloSpeech speech = new HaloSpeech(this, () ->
      authWeb == null && new LauncherBridge().trustedPage());

  @Override protected void onPause(){
    speech.pause();
    super.onPause();
  }

  @Override public void onRequestPermissionsResult(int code,String[] permissions,int[] results){
    super.onRequestPermissionsResult(code,permissions,results);
    if(code==HaloSpeech.REQUEST)
      speech.permissionResult(results.length>0 && results[0]==PackageManager.PERMISSION_GRANTED);
  }

  boolean currentTv(SharedTv session){
    return session==sharedTv && new LauncherBridge().trustedPage();
  }
  private void detachTv(){
    documentId++;
    connecting=false;
    if(sharedTv!=null){sharedTv.close();sharedTv=null;}
  }
  void tvEditor(String command,int target){
    if(tvOpening)return;
    tvOpening=true;
    String config=getSharedPreferences("family",0).getString("tvPage","{}");
    if("native".equals(command)){startTv(config,false);return;}
    Intent editor=new Intent(this,FamilyActivity.class).putExtra(TvPage.CONFIG,config)
      .putExtra("sharedEditor",command).putExtra("target",target);
    startActivityForResult(editor,FAMILY_REQUEST);
  }
  private void connectTv(){
    if(loadFailed||connecting||sharedTv!=null||!new LauncherBridge().trustedPage())return;
    int id=documentId;
    connecting=true;
    String nonce=UUID.randomUUID().toString();
    web.evaluateJavascript("!!window.haloAcceptTv?.("+JSONObject.quote(nonce)+")",ok->{
      if(id!=documentId||!new LauncherBridge().trustedPage())return;
      connecting=false;
      if("true".equals(ok))sharedTv=new SharedTv(this,web,nonce,showsFirst);
      else if(showsFirst)startTv(getSharedPreferences("family",0).getString("tvPage","{}"),false);
      showsFirst=false;
    });
  }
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

  // The dashboard loads remotely. Keep startup independent of the renderer,
  // and do not replay requests or clear local storage after a failed load.
  private LinearLayout opening;
  private TextView openingText;
  private Button retry;
  private String launchUrl;
  private boolean tvOpening;
  private volatile boolean loadingAssets;
  private boolean startupRetried, awaitingFrame, loadFailed;
  private long launchStarted;
  private volatile long lastProgress;
  // A slow but advancing renderer should not invite restarting a healthy load.
  // Keep the manual escape bounded even if a subresource never finishes.
  static boolean offerRetry(long elapsed,long idle){
    return elapsed>=16000||(elapsed>=9000&&idle>=6000);
  }
  private final Runnable slowLoad=this::showStartupProgress;
  private void showStartupProgress(){
    if(web==null||opening.getVisibility()!=View.VISIBLE||loadFailed||isDestroyed())return;
    long now=android.os.SystemClock.elapsedRealtime();
    String stage=awaitingFrame?"Waiting for the first screen":loadingAssets?
        "Preparing dashboard controls":"Waiting for the dashboard page";
    if(offerRetry(now-launchStarted,now-lastProgress)){
      showRetry(stage+"… You can keep waiting or retry.");
      return;
    }
    openingText.setText(stage+"…");
    mainHandler.postDelayed(slowLoad,1000);
  }
  private static final java.util.regex.Pattern STATIC_URL=java.util.regex.Pattern.compile(
      "https://mg10a[.]github[.]io/home-tv-launcher/([A-Za-z0-9_-]+[.](js|css))[?]v=([A-Za-z0-9_-]+)");
  static WebResourceResponse packagedResource(android.content.res.AssetManager assets,String url){
    java.util.regex.Matcher m=STATIC_URL.matcher(url);
    if(!m.matches())return null;
    try{
      InputStream in=assets.open("halo-static/"+m.group(1)+"."+m.group(3));
      return new WebResourceResponse("js".equals(m.group(2))?"application/javascript":"text/css",
          "UTF-8",200,"OK",Collections.singletonMap("Cache-Control","no-store"),in);
    }catch(IOException missing){return null;}
  }
  private void showRetry(String message){
    if(opening==null || opening.getVisibility()!=View.VISIBLE)return;
    openingText.setText(message);
    retry.setVisibility(View.VISIBLE);
    if(FamilyActivity.enabled(this))offlineShows.setVisibility(View.VISIBLE);
  }
  // One retry per cold launch. Only the initial dashboard GET is eligible.
  // Never replay OAuth callbacks, media, subresources or a working page.
  private final Runnable retryStartup=()->{
    if(web==null||isDestroyed()||isFinishing()||opening.getVisibility()!=View.VISIBLE||!loadFailed)return;
    if(authWeb!=null||!hasWindowFocus()){
      showRetry("Dashboard unavailable. Tap Retry to reconnect.");
      return;
    }
    openDashboard();
  };
  private void startupFailure(String message,boolean transientFailure){
    if(opening.getVisibility()!=View.VISIBLE||loadFailed||awaitingFrame)return;
    loadFailed=true;
    mainHandler.removeCallbacks(slowLoad);
    if(!startupRetried&&transientFailure){
      startupRetried=true;
      openingText.setText("Reconnecting to dashboard…");
      retry.setVisibility(View.GONE);
      mainHandler.postDelayed(retryStartup,1200);
    }else showRetry(message);
  }
  private void cancelStartupTimers(){
    mainHandler.removeCallbacks(slowLoad);
    mainHandler.removeCallbacks(retryStartup);
  }
  private void openDashboard(){
    cancelStartupTimers();
    loadFailed=false;awaitingFrame=false;loadingAssets=false;
    opening.setVisibility(View.VISIBLE);
    openingText.setText("Opening dashboard…");
    retry.setVisibility(View.GONE);
    offlineShows.setVisibility(View.GONE);
    launchStarted=lastProgress=android.os.SystemClock.elapsedRealtime();
    mainHandler.postDelayed(slowLoad,3000);
    launchUrl=LAUNCHER+"&launch="+UUID.randomUUID();
    web.loadUrl(launchUrl,Collections.singletonMap("Cache-Control","no-cache"));
  }
  private void startupPanel(int[] palette){
    opening=new LinearLayout(this);
    opening.setOrientation(LinearLayout.VERTICAL);
    opening.setGravity(android.view.Gravity.CENTER);
    opening.setBackgroundColor(palette[0]);
    opening.setClickable(true);
    TextView title=new TextView(this);
    title.setText("Halo");title.setTextColor(palette[2]);title.setTextSize(32);
    title.setGravity(android.view.Gravity.CENTER);
    opening.addView(title);
    openingText=new TextView(this);
    openingText.setTextColor(Color.WHITE);openingText.setTextSize(16);
    openingText.setGravity(android.view.Gravity.CENTER);
    openingText.setPadding(24,16,24,24);
    openingText.setAccessibilityLiveRegion(View.ACCESSIBILITY_LIVE_REGION_POLITE);
    opening.addView(openingText);
    retry=new Button(this);
    retry.setText("Retry");
    retry.setBackgroundTintList(android.content.res.ColorStateList.valueOf(palette[2]));
    retry.setTextColor(Color.BLACK);
    retry.setOnClickListener(v->{if(web!=null){web.stopLoading();openDashboard();}});
    opening.addView(retry,new LinearLayout.LayoutParams(-2,-2));
    offlineShows=new Button(this);
    offlineShows.setText("Open saved shows");
    offlineShows.setVisibility(View.GONE);
    offlineShows.setOnClickListener(v->{showsFirst=false;tvEditor("native",-1);});
    opening.addView(offlineShows,new LinearLayout.LayoutParams(-2,-2));
    addContentView(opening,new FrameLayout.LayoutParams(-1,-1));
  }
  private void checkDashboard(String url){
    if(loadFailed||awaitingFrame||url==null||!url.equals(launchUrl)||opening.getVisibility()!=View.VISIBLE||web==null)return;
    web.evaluateJavascript("window.haloPaint && document.querySelector('#homeScreenNav button') && document.body.getClientRects().length ? 1 : (!document.body?.childElementCount ? 0 : -1)",ready->{
      if(loadFailed||awaitingFrame||!url.equals(launchUrl)||isDestroyed()||web==null)return;
      if("1".equals(ready)){
        awaitingFrame=true;lastProgress=android.os.SystemClock.elapsedRealtime();
        WebView current=web;
        current.postVisualStateCallback(0,new WebView.VisualStateCallback(){
          @Override public void onComplete(long ignored){
            if(current!=web||isDestroyed()||!url.equals(launchUrl))return;
            mainHandler.removeCallbacks(slowLoad);
            opening.setVisibility(View.GONE);
          }
        });
      }else startupFailure("Halo could not finish loading. Check your connection.","0".equals(ready));
    });
  }
  // Render the last native layout over the stale WebView frame, without
  // allocating a screenshot, moving focus or blocking WebView draws.
  private View returnCover;
  private long returnId;
  private final Runnable expireCover=()->revealReturn(returnId);
  private void revealReturn(long id){
    if(id!=returnId||returnCover==null)return;
    mainHandler.removeCallbacks(expireCover);
    if(web!=null){
      web.getOverlay().remove(returnCover);
      if(!isDestroyed()&&web.getUrl()!=null&&isLauncher(android.net.Uri.parse(web.getUrl())))
        web.evaluateJavascript("window.haloReveal?.("+id+")",null);
    }
    returnCover=null;
  }

  private void returnFromTv(Intent data,String dest,String app){
    revealReturn(returnId);
    Bundle extras=data.getExtras();
    android.os.IBinder handle=extras==null?null:extras.getBinder(TvPage.FRAME);
    View source=handle instanceof TvPage.ReturnFrame frame?frame.content.get():null;
    long id=++returnId;
    boolean cover=source!=null && source.getWidth()==web.getWidth() && source.getHeight()==web.getHeight()
        && web.getWidth()>0 && opening.getVisibility()!=View.VISIBLE && authWeb==null;
    if(cover){
      returnCover=new View(this){
        @Override protected void onDraw(android.graphics.Canvas canvas){source.draw(canvas);}
      };
      returnCover.layout(0,0,web.getWidth(),web.getHeight());
      web.getOverlay().add(returnCover);
      // A watchdog only. Normal returns reveal immediately on the renderer
      // callback. A new input or rotation also releases the cover immediately.
      mainHandler.postDelayed(expireCover,2000);
    }
    WebView dashboard=web;
    String route="window.haloReturn?.("+JSONObject.quote(dest)+","+JSONObject.quote(app)+(cover?","+id:"")+")";
    dashboard.evaluateJavascript(route,ignored->{
      if(web!=dashboard||returnCover==null||id!=returnId||isDestroyed())return;
      // The next draw must already contain the selected page at slide frame zero.
      dashboard.postVisualStateCallback(id,new WebView.VisualStateCallback(){
        @Override public void onComplete(long ready){revealReturn(ready);}
      });
    });
  }

  @Override protected void onDestroy(){
    speech.detach();
    revealReturn(returnId);
    cancelStartupTimers();
    detachTv();
    super.onDestroy();
  }

  @Override public void onCreate(Bundle b){super.onCreate(b);
    web=new WebView(this);setContentView(web);
    int[] palette=TvPage.savedPalette(this);
    web.setBackgroundColor(palette[0]);
    startupPanel(palette);
    fitWebViewsToWindow();
    updateSystemBars(getResources().getConfiguration());
    WebSettings settings=web.getSettings();settings.setJavaScriptEnabled(true);settings.setDomStorageEnabled(true);settings.setMediaPlaybackRequiresUserGesture(false);
    web.addJavascriptInterface(speech,"HaloSpeech");
    web.addJavascriptInterface(new Bridge(),"HomeTVNative");
    web.addJavascriptInterface(new LauncherBridge(),"AndroidLauncher");
    web.setWebViewClient(new WebViewClient(){
      @Override public void onPageStarted(WebView view,String url,android.graphics.Bitmap icon){speech.detach();detachTv();}
      @Override public void onReceivedError(WebView view,WebResourceRequest request,WebResourceError error){
        if(request.isForMainFrame() && request.getUrl().toString().equals(launchUrl)){
          int code=error.getErrorCode();
          startupFailure("Dashboard unavailable. Check your connection.",
              code==ERROR_HOST_LOOKUP||code==ERROR_CONNECT||code==ERROR_IO||code==ERROR_TIMEOUT);
        }
      }
      @Override public void onReceivedHttpError(WebView view,WebResourceRequest request,WebResourceResponse response){
        if(view==web&&request.isForMainFrame()&&request.getUrl().toString().equals(launchUrl)){
          int status=response.getStatusCode();
          startupFailure("Dashboard unavailable (HTTP "+status+").",status==502||status==503||status==504);
        }
      }
      @Override public boolean onRenderProcessGone(WebView view,RenderProcessGoneDetail detail){
        if(view!=web)return false;
        speech.detach();
        returnCover=null;mainHandler.removeCallbacks(expireCover);
        cancelStartupTimers();
        if(view.getParent() instanceof android.view.ViewGroup)
          ((android.view.ViewGroup)view.getParent()).removeView(view);
        detachTv();web=null;view.destroy();
        if(authWeb!=null)closeAuth();
        if(opening.getParent()==null)setContentView(opening);
        opening.setVisibility(View.VISIBLE);
        showRetry("The dashboard stopped. Reopen Halo to continue.");
        retry.setOnClickListener(v->recreate());
        return true;
      }
      @Override public void onPageFinished(WebView view,String url) {
        if(view!=web||url==null)return;
        if(!isLauncher(android.net.Uri.parse(url))) return;
        view.evaluateJavascript(footerScript(),null);
        speech.attach(view);
        checkDashboard(url);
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
        connectTv();
      }
      @Override public boolean shouldOverrideUrlLoading(WebView v,WebResourceRequest r){if(r.isForMainFrame() && isSamsungFood(r.getUrl())){new LauncherBridge().openSamsungFood(r.getUrl().toString());return true;}if(r.isForMainFrame() && isGroobarbs(r.getUrl())){new LauncherBridge().openGroobarbs();return true;}return !isLauncher(r.getUrl());}
      @Override public WebResourceResponse shouldInterceptRequest(WebView v,WebResourceRequest r){
        String url=r.getUrl().toString();
        if(!r.isForMainFrame()&&"GET".equals(r.getMethod())&&url.startsWith("https://mg10a.github.io/home-tv-launcher/")){
          WebResourceResponse local=packagedResource(getAssets(),url);
          if(local!=null){loadingAssets=true;lastProgress=android.os.SystemClock.elapsedRealtime();return local;}
        }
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
    openDashboard();
    showsFirst=b==null && FamilyActivity.enabled(this) && getSharedPreferences("family",0).getBoolean("showsFirst",false);
  }

  @Override protected void onResume() {
    super.onResume();
    if(returnCover==null)refreshFamily();
    if(sharedTv!=null)sharedTv.resume();
  }

  private void startTv(String options,boolean recent) {
    Intent intent=new Intent(this,FamilyActivity.class);
    if(options!=null && !options.isEmpty())intent.putExtra(TvPage.CONFIG,options).putExtra("recent",recent);
    startActivityForResult(intent,FAMILY_REQUEST);
    if(intent.hasExtra(TvPage.CONFIG))overridePendingTransition(0,0);
  }

  private static final int FAMILY_REQUEST=440;
  private boolean pendingTv;
  private String tvMenu;

  @Override protected void onActivityResult(int request,int result,Intent data) {
    super.onActivityResult(request,result,data);
    if(request==FAMILY_REQUEST)tvOpening=false;
    if(request!=FAMILY_REQUEST || result!=RESULT_OK || data==null)return;
    if(data.getBooleanExtra("netflixTv",false))pendingTv=true;
    else if(web!=null && web.getUrl()!=null && isLauncher(android.net.Uri.parse(web.getUrl()))) {
      String dest=data.getStringExtra("destination"), app=data.getStringExtra("webApp");
      returnFromTv(data,dest,app);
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
        shows.style.background="var(--hh-panel,#284978)";
        if (document.body.classList.contains('haloSplit')) {
          who.textContent='Viewer';
          return;
        }
        return true;
      })()
      """,classic->{
        if(!"true".equals(classic)||web==null||isDestroyed()||web.getUrl()==null||
            !isLauncher(android.net.Uri.parse(web.getUrl())))return;
        // Only Classic displays a viewer name. Avoid reparsing the library
        // on every return to the four-tab launcher.
        String label=JSONObject.quote(FamilyActivity.viewer(this));
        web.evaluateJavascript("(()=>{const b=document.getElementById('halo-who');"+
          "if(b&&!document.body.classList.contains('haloSplit'))b.textContent="+label+"})()",null);
      });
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

  @Override public boolean dispatchTouchEvent(android.view.MotionEvent event){
    if(returnCover!=null && event.getActionMasked()==android.view.MotionEvent.ACTION_DOWN)
      revealReturn(returnId);
    return super.dispatchTouchEvent(event);
  }

  @Override public boolean dispatchKeyEvent(android.view.KeyEvent event){
    if(returnCover!=null && event.getAction()==android.view.KeyEvent.ACTION_DOWN)
      revealReturn(returnId);
    return super.dispatchKeyEvent(event);
  }

  @Override public void onConfigurationChanged(Configuration config) {
    revealReturn(returnId);
    super.onConfigurationChanged(config);
    updateSystemBars(config);
  }

  @Override public void onWindowFocusChanged(boolean hasFocus) {
    super.onWindowFocusChanged(hasFocus);
    if(hasFocus)updateSystemBars(getResources().getConfiguration());
  }

  public final class LauncherBridge {
    @JavascriptInterface public void dashboardReady(){
      runOnUiThread(()->{
        if(!trustedPage()||opening.getVisibility()!=View.VISIBLE||launchUrl==null||!launchUrl.equals(web.getUrl()))return;
        web.evaluateJavascript(footerScript(),null);
        speech.attach(web);
        web.evaluateJavascript("window.haloNativeReady?.("+((getResources().getConfiguration().uiMode & 15)==4)+")",null);
        checkDashboard(launchUrl);
        connectTv();
      });
    }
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
        if(!trustedPage() || (launch && tvOpening))return;
        if(launch)tvOpening=true;
        // One renderer round trip. Only the appearance object may enter storage.
        String query=launch
          ? "[window.haloTvOptions?.() || null,window.haloBanner?.() || null]"
          : "[window.haloTvOptions?.() || null,null]";
        web.evaluateJavascript(query,raw->{
          if(!trustedPage()||raw==null||raw.length()>4096){if(launch)tvOpening=false;return;}
          try{
            org.json.JSONArray result=new org.json.JSONArray(raw);
            JSONObject config=result.optJSONObject(0);
            String value=config==null?"":config.toString();
            if(value.length()>2048){if(launch)tvOpening=false;return;}
            if(!launch){
              getSharedPreferences("family",0).edit().putString("tvPage",value).apply();
              return;
            }
            JSONObject banner=result.optJSONObject(1);
            if(config!=null && banner!=null && banner.toString().length()<=1024){
              config.put("banner",banner).put("observedAt",System.currentTimeMillis());
            }
            startTv(config==null?null:config.toString(),recent);
          }catch(org.json.JSONException e){if(launch)tvOpening=false;}
        });
      });
    }
    private boolean trustedPage() {
      return !isFinishing() && !isDestroyed() && web!=null && web.getUrl()!=null
        && isLauncher(android.net.Uri.parse(web.getUrl())) && FamilyActivity.enabled(MainActivity.this);
    }
    @JavascriptInterface public void chooseViewer() {
      runOnUiThread(()->{
        if(FamilyActivity.enabled(MainActivity.this) && web!=null && web.getUrl()!=null &&
            isLauncher(android.net.Uri.parse(web.getUrl())))
          startActivityForResult(new Intent(MainActivity.this,FamilyActivity.class).putExtra("choose",true), FAMILY_REQUEST);
      });
    }
    @JavascriptInterface public void showProgrammes() {
      runOnUiThread(() -> {
        if(isFinishing() || isDestroyed() || web==null || web.getUrl()==null ||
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
    if(authWeb!=null){WebView old=authWeb;authWeb=null;setContentView(web!=null?web:opening);old.destroy();updateSystemBars(getResources().getConfiguration());}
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
            if(authWeb!=view||web==null)return;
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
        runOnUiThread(()->{if(web!=null&&!isDestroyed())web.evaluateJavascript(js,null);});
      });
    }
  }
  @Override public void onBackPressed(){if(authWeb!=null){closeAuth();return;}if(web==null){finish();return;}if(FamilyActivity.enabled(this) && isLauncher(android.net.Uri.parse(web.getUrl()==null?"":web.getUrl()))){
      web.evaluateJavascript("""
          (() => {
            if (window.haloVoiceBack?.()) return true;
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
  private void backFromDashboard(){if(web!=null && web.canGoBack())web.goBack();else super.onBackPressed();}
}
