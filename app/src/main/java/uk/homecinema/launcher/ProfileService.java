package uk.homecinema.launcher;

import android.accessibilityservice.*;
import android.content.*;
import android.os.*;
import android.view.accessibility.*;
import java.util.*;
import org.json.JSONObject;

public final class ProfileService extends AccessibilityService {
  static final String[] PACKAGES={"com.netflix.mediaclient","com.amazon.avod.thirdpartyclient",
      "com.disney.disneyplus","bbc.iplayer.android"};
  static final String[] MODES={"Off","Detect only","Auto-select"};
  static final int WINDOW_MS=12000;
  static ProfileService running;
  private final Handler handler=new Handler(Looper.getMainLooper());
  private int provider=-1,mode,scans;
  private long end;
  private String wanted,last;
  private AccessibilityNodeInfo candidate;
  private final Runnable check=this::scan;

  static SharedPreferences prefs(Context c) {
    return c.getSharedPreferences("picker421",MODE_PRIVATE);
  }
  static int index(String name) { return Arrays.asList(ShowLinks.SERVICES).indexOf(name); }
  static void record(Context c,int i,String result) {
    prefs(c).edit().putString("result"+i,result).putLong("time"+i,System.currentTimeMillis()).apply();
  }
  static void cancel() {
    if(running!=null && running.provider>=0) running.stop("Returned to Halo · "+running.last);
  }

  // Called only after startActivity succeeds, on the same main thread as service callbacks.
  static void launched(Context c,String service,String pkg) {
    if(!FamilyActivity.enabled(c)) return;
    cancel();
    int i=index(service);
    if(i<0) return;
    int mode=prefs(c).getInt("mode"+i,0);
    if(mode==0) return;
    if(!PACKAGES[i].equals(pkg)) { record(c,i,"Unsupported app variant · skipped"); return; }
    JSONObject p=FamilyLibrary.read(c).active();
    String name=p==null?"":p.optString(service).trim();
    if(name.isEmpty()) { record(c,i,"Set a viewer and profile name first"); return; }
    if(running==null) { record(c,i,"Accessibility service disconnected"); return; }
    running.begin(i,mode,name);
  }

  @Override protected void onServiceConnected() {
    super.onServiceConnected();
    running=this;
  }
  @Override public void onInterrupt() { stop("Interrupted"); }
  @Override public boolean onUnbind(Intent intent) {
    stop("Service disabled");
    if(running==this) running=null;
    return super.onUnbind(intent);
  }
  @Override public void onDestroy() {
    stop("Service stopped");
    if(running==this) running=null;
    super.onDestroy();
  }

  private void begin(int i,int selected,String name) {
    provider=i; mode=selected; wanted=name; scans=0;
    end=SystemClock.elapsedRealtime()+WINDOW_MS;
    last="No provider window seen";
    record(this,i,"Waiting for picker");
    handler.postDelayed(check,250);
  }

  private void stop(String result) {
    handler.removeCallbacks(check);
    clearCandidate();
    if(provider>=0) record(this,provider,result+" · "+scans+" scans");
    provider=-1; wanted=null;
  }
  private void clearCandidate() {
    if(candidate!=null) candidate.recycle();
    candidate=null;
  }

  @Override public void onAccessibilityEvent(AccessibilityEvent event) {
    if(provider<0) return;
    if(SystemClock.elapsedRealtime()>=end) { stop("Timed out · "+last); return; }
    if(event.getEventType()==AccessibilityEvent.TYPE_VIEW_CLICKED) {
      stop("Manual action · "+last);
    } else if(event.getEventType()==AccessibilityEvent.TYPE_WINDOW_STATE_CHANGED &&
        event.getPackageName()!=null && !PACKAGES[provider].contentEquals(event.getPackageName())) {
      stop("Another service opened");
    }
  }

  private void scan() {
    if(provider<0) return;
    if(SystemClock.elapsedRealtime()>=end) { stop("Timed out · "+last); return; }
    AccessibilityNodeInfo root=null;
    try {
      root=getRootInActiveWindow();
      if(root==null || !PACKAGES[provider].equals(String.valueOf(root.getPackageName()))) {
        clearCandidate();
        if(scans>0) { stop("Left provider · "+last); return; }
      } else {
        scans++;
        PickerScan<AccessibilityNodeInfo> result=new PickerScan<>(wanted);
        budget=240;
        inspect(root,null,0,0,result);
        last=result.summary();
        if(result.blocked) { stop(last); return; }
        if(result.ready()) {
          AccessibilityNodeInfo button=result.target;
          if(button.equals(candidate) && SystemClock.elapsedRealtime()<end) {
            if(mode==1) { stop("Detect only · "+last); return; }
            // Only one attempt, never replay or infer the selected profile from click acceptance.
            if(mode==2 && button.refresh() && button.isVisibleToUser() && button.isEnabled()
                && button.isClickable() && !button.isPassword() && !button.isEditable()
                && PACKAGES[provider].equals(String.valueOf(button.getPackageName()))
                && SystemClock.elapsedRealtime()<end) {
              boolean sent=button.performAction(AccessibilityNodeInfo.ACTION_CLICK);
              stop(sent?"Click sent · verify profile in app":"Click rejected");
            } else stop("Button changed · skipped");
            return;
          }
          clearCandidate();
          candidate=AccessibilityNodeInfo.obtain(button);
        } else clearCandidate();
      }
      handler.postDelayed(check,Math.min(450,Math.max(1,end-SystemClock.elapsedRealtime())));
    } catch(RuntimeException e) { stop("Screen unavailable · stopped"); }
    finally { if(root!=null) root.recycle(); }
  }

  int budget;
  private void inspect(AccessibilityNodeInfo node,AccessibilityNodeInfo parent,int distance,int depth,
      PickerScan<AccessibilityNodeInfo> result) {
    if(--budget<0 || depth>32) { result.incomplete=true; return; }
    if(!PACKAGES[provider].equals(String.valueOf(node.getPackageName()))) { result.incomplete=true; return; }
    if(node.isVisibleToUser()) {
      if(node.isPassword() || node.isEditable()) { result.blocked=true; return; }
      if(node.isClickable()) {
        parent=node.isEnabled() && depth>0 && node.getChildCount()<=4 ? node:null;
        distance=0;
      }
      result.visit(node.getText(),node.getContentDescription(),false,
          node.isEnabled() && distance<=2 ? parent:null);
    }
    for(int i=0;i<node.getChildCount() && !result.blocked && !result.incomplete;i++) {
      AccessibilityNodeInfo child=node.getChild(i);
      if(child==null) { result.incomplete=true; return; }
      inspect(child,parent,distance+1,depth+1,result);
      if(child!=result.target) child.recycle();
    }
  }
}
