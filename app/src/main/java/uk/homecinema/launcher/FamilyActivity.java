package uk.homecinema.launcher;

import android.app.*;
import android.content.*;
import android.graphics.*;
import android.graphics.drawable.*;
import android.net.Uri;
import android.os.Bundle;
import android.util.Base64;
import android.view.*;
import android.widget.*;
import org.json.*;
import java.io.*;
import java.util.*;
import java.util.List;
import static java.nio.charset.StandardCharsets.UTF_8;

public final class FamilyActivity extends Activity {
  static boolean enabled(Context c) { return c.getPackageName().endsWith(".family"); }
  static String viewer(Context c) {
    return viewer(FamilyLibrary.read(c));
  }
  static String viewer(FamilyLibrary library) {
    JSONObject p=library.active();
    return p==null ? "Family ▾" : p.optString("name")+" ▾";
  }

  static AlertDialog.Builder dialogBuilder(Activity host){
    if(!(host instanceof FamilyActivity family)||family.tvPage==null)return new AlertDialog.Builder(host);
    TvPage theme=family.tvPage;
    return new AlertDialog.Builder(host){
      @Override public AlertDialog show(){
        AlertDialog dialog=super.show();
        Window window=dialog.getWindow();
        if(window!=null){
          GradientDrawable surface=new GradientDrawable(GradientDrawable.Orientation.TL_BR,
              new int[]{theme.panel,theme.bg,theme.bg});
          surface.setCornerRadius(family.dp(18));
          surface.setStroke(family.dp(1),0x55ffffff);
          window.setBackgroundDrawable(new InsetDrawable(surface,family.dp(8)));
        }
        for(int which:new int[]{-1,-2,-3}){
          Button b=dialog.getButton(which);
          if(b!=null)b.setTextColor(theme.accent);
        }
        return dialog;
      }
    };
  }

  static void guide(Activity a,String service,Runnable open) {
    if(!enabled(a) || !Arrays.asList(ShowLinks.SERVICES).contains(service)) { open.run(); return; }
    JSONObject p=FamilyLibrary.read(a).active();
    if(p==null) { open.run(); return; }
    String name=p.optString(service);
    String hint=name.isEmpty() ? "No profile mapped. Check the active profile in "+service+"."
      : "Use “"+name+"” in "+service+".";
    dialogBuilder(a).setTitle(p.optString("name")+"  ·  "+service)
      .setMessage(hint+"\n\nCheck the active profile in the app before playing.")
      .setPositiveButton("Open",(d,w)->open.run()).setNegativeButton("Cancel",null).show();
  }

  FamilyLibrary lib;
  TvPage tvPage;
  boolean recentChanged,enteredTv;
  String lastTapped, targetShelf;
  // Recent and All can contain the same URL. Restore the row as well as the show.
  final Map<View,String> shelfNames=new WeakHashMap<>();
  private float downX,downY;
  private boolean pageSwipe;

  private boolean insideShelf(View v,float x,float y) {
    if(!v.isShown())return false;
    android.graphics.Rect bounds=new android.graphics.Rect();
    if(!v.getGlobalVisibleRect(bounds)||!bounds.contains((int)x,(int)y))return false;
    if(v instanceof HorizontalScrollView)return true;
    if(v instanceof ViewGroup){
      ViewGroup g=(ViewGroup)v;
      for(int i=0;i<g.getChildCount();i++)if(insideShelf(g.getChildAt(i),x,y))return true;
    }
    return false;
  }
  @Override public boolean dispatchTouchEvent(MotionEvent e) {
    if(tvPage!=null && !manage) {
      if(e.getActionMasked()==MotionEvent.ACTION_DOWN){
        downX=e.getRawX();downY=e.getRawY();
        pageSwipe=!insideShelf(getWindow().getDecorView(),downX,downY);
      } else if(e.getPointerCount()>1 || e.getActionMasked()==MotionEvent.ACTION_CANCEL)pageSwipe=false;
      else if(pageSwipe && e.getActionMasked()==MotionEvent.ACTION_UP) {
        float dx=e.getRawX()-downX;
        if(Math.abs(dx)>dp(65)&&Math.abs(dx)>1.5*Math.abs(e.getRawY()-downY)&&e.getEventTime()-e.getDownTime()<1200){
          MotionEvent cancel=MotionEvent.obtain(e);cancel.setAction(MotionEvent.ACTION_CANCEL);
          super.dispatchTouchEvent(cancel);cancel.recycle();
          tvPage.go(dx>0?"launcher":"home");return true;
        }
      }
    }
    return super.dispatchTouchEvent(e);
  }
  LinearLayout body;
  boolean manage;
  String focusedShow;
  View restoredCard;
  @Override public void onBackPressed() {
    if(sharedEditor()){finish();return;}
    if(manage) { manage=false; render(); }
    else if(tvPage!=null)tvPage.go("launcher");
    else super.onBackPressed();
  }
  private boolean sharedEditor(){return getIntent().hasExtra("sharedEditor");}
  int filter;
  final String[] sections={"All","Mine","Family","Kids","Recent"};
  @Override public void onConfigurationChanged(android.content.res.Configuration config) {
    super.onConfigurationChanged(config);
    if(tvPage!=null){
      tvPage=new TvPage(this);
      MainActivity.applyScreenBars(this,config,true);
    }
    if(artwork==null) render();
  }
  @Override public void onWindowFocusChanged(boolean focused) {
    super.onWindowFocusChanged(focused);
    if(focused && tvPage!=null)MainActivity.applyScreenBars(this,getResources().getConfiguration(),true);
  }
  String art;
  Button artwork;
  CheckBox automatic;
  ProviderArtwork.Fetch artworkFetcher=Series.NETWORK;
  private static final int[] PROVIDER_ORDER={0,1,3,2};
  static final int PICK=1, EXPORT=2, IMPORT=3;
  static final int INK=0xff0c192d, BLUE=0xff243b59, ICE=0xffa6dfff;

  @Override public void onCreate(Bundle state) {
    super.onCreate(state);
    if(getIntent().hasExtra(TvPage.CONFIG)){
      tvPage=new TvPage(this);
      if(getIntent().getBooleanExtra("recent",false))filter=4;
    }
    getWindow().setStatusBarColor(tvPage==null?INK:tvPage.bg);
    getWindow().setNavigationBarColor(tvPage==null?INK:tvPage.bg);
    if(android.os.Build.VERSION.SDK_INT>=35) {
      View content=findViewById(android.R.id.content);
      content.setOnApplyWindowInsetsListener((view,insets)->{
        android.graphics.Insets safe=insets.getInsets(WindowInsets.Type.systemBars()
          | WindowInsets.Type.displayCutout() | WindowInsets.Type.ime());
        view.setPadding(safe.left,safe.top,safe.right,safe.bottom);
        return WindowInsets.CONSUMED;
      });
      content.requestApplyInsets();
    }
    if(tvPage!=null)MainActivity.applyScreenBars(this,getResources().getConfiguration(),true);
    lib=FamilyLibrary.read(this);
    String command=getIntent().getStringExtra("sharedEditor");
    manage="manage".equals(command)||"options".equals(command);
    if(sharedEditor()&&!manage){
      getWindow().getDecorView().setBackgroundColor(tvPage==null?INK:tvPage.bg);
      if("viewer".equals(command))people(true);
      else if("add".equals(command))edit(-1,"");
      else finish();
      return;
    }
    render();
    int target=getIntent().getIntExtra("target",-1);
    if("options".equals(command)&&target>=0&&target<lib.shows.length())options(target);
    if(getIntent().getBooleanExtra("choose",false)) people(true);
    String share=getIntent().getStringExtra("share");
    if(share!=null) edit(-1,share);
  }

  @Override protected void onResume() {
    super.onResume();
    // A share can add a show while the original library is behind a provider.
    if(artwork==null && (lib.changed(this) || recentChanged || (filter==4 && !manage))) {
      recentChanged=false;
      lib=FamilyLibrary.read(this);
      render();
    }
  }

  int dp(int n) { return Math.round(n*getResources().getDisplayMetrics().density); }
  LinearLayout layout(boolean vertical) {
    LinearLayout l=new LinearLayout(this);
    l.setOrientation(vertical?LinearLayout.VERTICAL:LinearLayout.HORIZONTAL);
    return l;
  }
  ScrollView scroll(LinearLayout content) {
    ScrollView s=new ScrollView(this);
    s.addView(content);
    return s;
  }
  TextView label(LinearLayout row,String value,int size,int color) {
    TextView t=new TextView(this);
    t.setText(value); t.setTextColor(tvPage!=null && color==ICE?tvPage.accent:color); t.setTextSize(size);
    t.setPadding(dp(8),dp(10),dp(8),dp(8)); row.addView(t);
    return t;
  }
  GradientDrawable shape(int color,boolean focus) {
    GradientDrawable d=new GradientDrawable();
    d.setCornerRadius(dp(13)); d.setColor(color);
    if(tvPage!=null && !focus && color==tvPage.panel) {
      // Static tint and rim. No blur pass over moving artwork.
      d.setOrientation(GradientDrawable.Orientation.TL_BR);
      d.setColors(new int[]{tint(color,22,242),tint(color,0,208),tint(color,6,193)});
      d.setStroke(dp(1),0x44ffffff);
    } else d.setStroke(dp(focus?3:1),tvPage==null?(focus?0xff69a9f7:0xff415c7d):(focus?tvPage.accent:0x55ffffff));
    return d;
  }
  static int tint(int c,int light,int alpha){
    return Color.argb(alpha,Math.min(255,Color.red(c)+light),
        Math.min(255,Color.green(c)+light),Math.min(255,Color.blue(c)+light));
  }
  void style(View v,int color) {
    if(tvPage!=null && (color==BLUE || color==0xff172c46))color=tvPage.panel;
    StateListDrawable bg=new StateListDrawable();
    if(tvPage!=null && color==tvPage.accent){
      // Selected labels have black text. Keep a light fill under remote focus.
      bg.addState(new int[]{android.R.attr.state_pressed},shape(tint(tvPage.accent,24,255),true));
      bg.addState(new int[]{android.R.attr.state_focused},shape(0xffffffff,true));
    }
    bg.addState(new int[]{android.R.attr.state_pressed},shape(tvPage==null?0xff336790:tint(tvPage.panel,26,255),true));
    bg.addState(new int[]{android.R.attr.state_focused},shape(tvPage==null?0xff244d78:tint(tvPage.panel,12,255),true));
    bg.addState(new int[]{},shape(color,false)); v.setBackground(bg);
    v.setPadding(dp(10),dp(8),dp(10),dp(8)); v.setFocusable(true);
  }
  void add(LinearLayout parent,View v) {
    LinearLayout.LayoutParams lp=new LinearLayout.LayoutParams(-1,-2);
    if(parent.getOrientation()==LinearLayout.HORIZONTAL) { lp.width=0; lp.weight=1; }
    lp.setMargins(dp(4),dp(4),dp(4),dp(4)); parent.addView(v,lp);
  }
  Button action(LinearLayout parent,String title,Runnable run) {
    Button b=new Button(this); b.setText(title); b.setAllCaps(false);
    b.setTextSize(15); b.setTextColor(Color.WHITE); b.setMinHeight(dp(48));
    b.setOnClickListener(v->run.run()); style(b,BLUE); add(parent,b); return b;
  }
  void note(String message) { Toast.makeText(this,message,Toast.LENGTH_LONG).show(); }
  void put(JSONObject item,String key,Object value) {
    try { item.put(key,value); } catch(JSONException e) { throw new IllegalArgumentException(e); }
  }
  boolean save() {
    boolean ok=lib.save(this);
    if(!ok) { note("Couldn’t save. Check library size or reopen after another edit."); lib=FamilyLibrary.read(this); }
    render(); return ok;
  }

  void sectionTabs(){sectionTabs(body);}
  void sectionTabs(LinearLayout host) {
    HorizontalScrollView scroll=new HorizontalScrollView(this);
    scroll.setHorizontalScrollBarEnabled(false);
    LinearLayout tabs=layout(false);
    scroll.addView(tabs);
    if(host==body)host.addView(scroll);
    else host.addView(scroll,new LinearLayout.LayoutParams(0,-2,1));
    for(int i=0;i<sections.length;i++) {
      if(i==1 && lib.active()==null) continue;
      int choice=i;
      Button tab=action(tabs,sections[i],()->{ filter=choice; render(); });
      LinearLayout.LayoutParams params=(LinearLayout.LayoutParams)tab.getLayoutParams();
      tab.setMinWidth(dp(82)); params.width=ViewGroup.LayoutParams.WRAP_CONTENT; params.weight=0; tab.setLayoutParams(params);
      if(tvPage!=null && !manage) {tvPage.fitButton(tab);tab.setMinimumWidth(0);tab.setMinWidth(dp(tvPage.compact?48:68));}
      if(i==filter) {
        style(tab,tvPage==null?0xff166b78:tvPage.accent);
        if(tvPage!=null){tab.setTextColor(Color.BLACK);tvPage.fitButton(tab);}
        tab.setSelected(true);
        tab.post(()->{ if(tab.isAttachedToWindow()) {
          scroll.scrollTo(Math.max(0,tab.getLeft()-dp(84)),0);
          if(restoredCard==null && !tab.isInTouchMode()) tab.requestFocus();
        }});
      }
    }
  }

  private View undoChip;

  private void clearUndo(){
    if(undoChip!=null && undoChip.getParent() instanceof ViewGroup)
      ((ViewGroup)undoChip.getParent()).removeView(undoChip);
    undoChip=null;
  }

  private void offerUndo(String message,Runnable reverse){
    String revision=lib.previous;
    FrameLayout host=findViewById(android.R.id.content);
    Button chip=new Button(this);
    chip.setText(message+"   ·   Undo");chip.setAllCaps(false);
    chip.setTextColor(Color.WHITE);
    style(chip,BLUE);
    chip.setOnClickListener(v->{
      if(v!=undoChip)return;
      clearUndo();
      if(lib.changed(this)||!Objects.equals(revision,lib.previous)){
        lib=FamilyLibrary.read(this);render();note("Library changed. Reopen Manage.");return;
      }
      reverse.run();
      if(save())note("Change undone");
    });
    undoChip=chip;
    FrameLayout.LayoutParams lp=new FrameLayout.LayoutParams(-2,-2,Gravity.BOTTOM|Gravity.CENTER_HORIZONTAL);
    lp.bottomMargin=dp(8);host.addView(chip,lp);
    Runnable expire=()->{if(undoChip==chip&&!chip.hasFocus()&&!chip.isPressed())clearUndo();};
    chip.setOnFocusChangeListener((v,focused)->{if(!focused)v.postDelayed(expire,5000);});
    chip.postDelayed(expire,5000);
  }

  void moveShow(int from,int to){
    if(from==to || from<0 || to<0 || Math.max(from,to)>=lib.shows.length())return;
    shift(from,to);
    if(save())offerUndo("Show moved",()->shift(to,from));
  }

  private void shift(int from,int to){
    Object moving=lib.shows.opt(from);
    int step=Integer.signum(to-from);
    try{
      for(int i=from;i!=to;i+=step)lib.shows.put(i,lib.shows.get(i+step));
      lib.shows.put(to,moving);
    }catch(JSONException invalid){throw new IllegalStateException(invalid);}
  }

  void render() {
    clearUndo();
    View old=getCurrentFocus();
    focusedShow=old!=null && old.getTag() instanceof String ? (String)old.getTag() : null;
    if(lastTapped==null)targetShelf=shelfNames.get(old);
    if(lastTapped!=null){focusedShow=lastTapped;lastTapped=null;}
    restoredCard=null;
    body=layout(true); body.setBackgroundColor(tvPage==null?INK:tvPage.bg);
    if(tvPage!=null && !manage) {
      if(filter==1 && lib.active()==null)filter=0;
      body.setBackgroundColor(tvPage.bg);
      shelfImages.clear();tvPage.render();shelfImages.clear();return;
    }
    body.setPadding(dp(12),dp(14),dp(12),dp(20));
    ScrollView s=scroll(body); s.setFillViewport(true); s.setBackgroundColor(tvPage==null?INK:tvPage.bg); setContentView(s);
    // The title, viewer picker and shelf must use the same validated snapshot.
    JSONObject activeViewer=lib.active();
    if(activeViewer==null && filter==1) filter=0;
    String viewer=activeViewer==null?"Family":activeViewer.optString("name");
    label(body,"H A L O    /    ENTERTAINMENT",12,ICE).setLetterSpacing(0.08f);
    label(body,manage?"Manage shows":viewer+" · Shows",25,Color.WHITE).setTypeface(Typeface.DEFAULT_BOLD);
    LinearLayout top=layout(false); body.addView(top);
    action(top,viewer+" ▾",()->people(false));
    action(top,"+ Show",()->edit(-1,""));
    action(top,manage?"Done":"Manage",()->{ if(sharedEditor()){finish();return;} manage=!manage; render(); });
    if(!manage && getCallingActivity()!=null && enabled(this))
      action(body,"Netflix TV  ·  Choose a living room profile",this::openTv);
    if(!manage) sectionTabs();
    if(manage) {
      SharedPreferences preferences=getSharedPreferences("family",0);
      CheckBox start=new CheckBox(this);
      start.setTextColor(Color.WHITE); start.setMinHeight(dp(48));
      start.setText("Open Shows when Halo starts");
      start.setChecked(preferences.getBoolean("showsFirst",false));
      start.setOnCheckedChangeListener((v,on)->preferences.edit().putBoolean("showsFirst",on).apply());
      body.addView(start);
      action(body,"Clear recent shows for "+viewer,()->{
        lib.clearRecent(this); note("Recent shows cleared");
      });
      LinearLayout backup=layout(false); body.addView(backup);
      action(backup,"Export",()->document(EXPORT));
      action(backup,"Import",()->document(IMPORT));
      label(body,"Backups contain private names and artwork. Store them somewhere private.",14,ICE);
    }
    if(!manage) {
      String subtitle=filter==4?"Recently opened here · playback stays in the service":
        filter==3?"Shows marked for kids · use provider PINs for parental controls":
        filter==2?"Favourites everyone can see":filter==1?"Shows assigned to you":
        "On this device · check the profile in each streaming app";
      label(body,subtitle,14,ICE);
    }
    int columns=Math.max(1,Math.min(5,(getResources().getConfiguration().screenWidthDp-24)/158));
    LinearLayout row=null;
    int count=0;
    List<Integer> shelf=new ArrayList<>();
    if(manage) { for(int i=0;i<lib.shows.length();i++) shelf.add(i); }
    else shelf=lib.shelf(this,filter);
    for(int i:shelf) {
      JSONObject item=lib.shows.optJSONObject(i);
      if(count++%columns==0) { row=layout(false); body.addView(row); }
      tile(row,item,i);
    }
    if(count==0) label(body,filter==4?"Open a programme in Halo to see it here.":filter==3?"Edit a show and tick Kids to add it here.":"Add a show or share a programme link to Halo.",16,ICE);
    while(count++%columns!=0) add(row,new Space(this));
    if(!manage) {
      label(body,"Continue Watching",21,Color.WHITE);
      label(body,"Resume on this device with the streaming app’s active profile.",14,ICE);
      for(int i=0;i<4;i++) {
        if(i%2==0) { row=layout(false); body.addView(row); }
        String service=ShowLinks.SERVICES[PROVIDER_ORDER[i]];
        String hint=reminder(service);
        action(row,service+(hint.isEmpty()?"":"\n"+hint),()->MainActivity.launchService(this,service));
      }
    }
    action(body,"Halo dashboard",()->{if(tvPage!=null)tvPage.go("launcher");else finish();});
    View target=restoredCard;
    if(target!=null) target.post(()->{
      if(target.isAttachedToWindow() && !target.isInTouchMode()) target.requestFocus();
    });
  }

  String reminder(String service) { return reminder(lib,service); }
  static String reminder(FamilyLibrary lib,String service) {
    JSONObject person=lib.active();
    if(person==null) return "";
    String target=person.optString(service);
    return target.isEmpty()?"Check profile in app":"Check profile · "+target;
  }

  // A show can appear in both shelves. Share its decoded image for one render.
  private final Map<String,Bitmap> shelfImages=new HashMap<>();
  void tile(LinearLayout row,JSONObject item,int index) {
    MainActivity.Programme show=ShowLinks.parse(item.optString("url"),item.optString("title"));
    LinearLayout card=layout(true);
    style(card,0xff172c46); add(row,card);
    boolean shortPane=tvPage!=null && !manage && tvPage.compact;
    int coverHeight=shortPane?dp(70):dp(105);
    if(shortPane)card.setPadding(dp(6),dp(5),dp(6),dp(5));
    card.setTag(show.url);
    if(show.url.equals(focusedShow) && restoredCard==null) restoredCard=card;
    int builtIn=FamilyLibrary.builtIn(show.url);
    if(item.has("art") || builtIn>=0) {
      ImageView image=new ImageView(this);
      String key=item.has("art")?item.optString("art"):"#"+builtIn;
      Bitmap decoded=shelfImages.get(key);
      if(decoded==null){
        if(item.has("art")){
          byte[] bytes=Base64.decode(key,Base64.DEFAULT);
          decoded=BitmapFactory.decodeByteArray(bytes,0,bytes.length);
        }else decoded=Covers.get(this,builtIn);
        if(tvPage!=null&&!manage)shelfImages.put(key,decoded);
      }
      image.setImageBitmap(decoded);
      image.setClipToOutline(true); image.setBackground(shape(tvPage==null?INK:tvPage.bg,false));
      image.setScaleType(ImageView.ScaleType.CENTER_CROP);
      card.addView(image,-1,coverHeight);
    } else {
      int[] colors={0xff92223f,0xff086596,0xff314caa,0xff922862};
      TextView cover=label(card,show.title.substring(0,show.title.offsetByCodePoints(0,1)),34,Color.WHITE);
      cover.setGravity(Gravity.CENTER); cover.setHeight(shortPane?coverHeight:dp(94));
      cover.setBackground(new GradientDrawable(GradientDrawable.Orientation.TL_BR,
        new int[]{colors[Arrays.asList(ShowLinks.SERVICES).indexOf(show.service)],tvPage==null?INK:tvPage.bg}));
    }
    if(FamilyLibrary.automaticArtwork(item,builtIn)) {
      // The image overlays the old fallback without moving the card or focus.
      View fallback=card.getChildAt(0);
      int height=fallback.getLayoutParams().height;
      card.removeViewAt(0);
      FrameLayout stack=new FrameLayout(this);
      stack.addView(fallback,-1,-1);
      ImageView image=new ImageView(this);
      image.setScaleType(ImageView.ScaleType.CENTER_CROP);
      image.setBackground(shape(tvPage==null?INK:tvPage.bg,false)); image.setClipToOutline(true);
      image.setVisibility(View.GONE);
      stack.addView(image,-1,-1);
      card.addView(stack,0,new LinearLayout.LayoutParams(-1,height>0?height:(shortPane?coverHeight:dp(94))));
      ArtworkCache.load(this,show.url,image,artworkFetcher);
    }
    TextView heading=label(card,show.title,17,Color.WHITE);
    heading.setTypeface(Typeface.DEFAULT_BOLD);
    String suffix=FamilyLibrary.kids(item)?"  ·  Kids":"";
    TextView service=label(card,show.service+(manage?"":" · This device")+suffix,13,ICE);
    if(tvPage!=null && !manage){
      heading.setPadding(dp(4),dp(4),dp(4),0);
      service.setPadding(dp(4),dp(1),dp(4),dp(3));
      heading.setMaxLines(shortPane?1:2);
      heading.setEllipsize(android.text.TextUtils.TruncateAt.END);
      service.setText(show.service+suffix);
    }
    MainActivity.Programme[] target={show};
    if(!item.optBoolean("exactLink") && Series.candidate(show)) {
      target[0]=null;
      service.setText(show.service+" · Checking series…"+suffix);
      Series.resolve(this,show,false,artworkFetcher,url->{
        MainActivity.Programme parent=Series.validate(show,url);
        target[0]=parent==null?show:parent;
        if(parent!=null) {
          if(!item.optBoolean("customTitle")) heading.setText(Series.seriesName(show.title));
        }
        service.setText(show.service+(parent==null?" · Original link":" · Series")+suffix);
      });
    }
    JSONArray owners=item.optJSONArray("owners");
    String info=owners.length()==0?"★ Family":"Personal";
    if(manage && owners.length()>0) {
      StringJoiner names=new StringJoiner(", ");
      for(int i=0;i<lib.people.length();i++) {
        JSONObject p=lib.people.optJSONObject(i);
        if(FamilyLibrary.includes(owners,p.optString("id"))) names.add(p.optString("name"));
      }
      info=names.toString();
    }
    if(tvPage==null || manage)label(card,(item.optBoolean("hidden")?"Hidden · ":"")+info,13,ICE);
    if(!manage && lib.active()!=null) {
      TextView hint=label(card,reminder(show.service),shortPane?12:14,Color.WHITE);
      if(shortPane)hint.setPadding(dp(4),0,dp(4),dp(1));
    }
    if(tvPage!=null && !manage)tvPage.fitCard(card,heading,service);
    java.util.function.Consumer<MainActivity.Programme> open=destination->{
      if(MainActivity.tryProgramme(this,destination) || (destination!=show && MainActivity.tryProgramme(this,show)))
        {lib.remember(this,show.url);if(tvPage!=null){lastTapped=show.url;targetShelf=shelfNames.get(card);recentChanged=true;}}
      else {
        note("Search for "+show.title+" in "+show.service+".");
        MainActivity.launchService(this,show.service);
      }
    };
    card.setOnClickListener(v->{
      if(manage) options(index);
      else if(target[0]!=null) open.accept(target[0]);
      else dialogBuilder(this).setTitle("Checking for the series")
          .setMessage("Try the tile again shortly or open the original link now.")
          .setNegativeButton("Cancel",null)
          .setPositiveButton("Open original",(dialog,which)->open.accept(show)).show();
    });
    card.setOnLongClickListener(v->{ options(index); return true; });
    if(manage){
      // In-process drag only. No title, link or artwork on the system clipboard.
      TextView grip=label(card,"⠿  Hold to move",14,tvPage==null?ICE:tvPage.accent);
      grip.setGravity(Gravity.CENTER);grip.setMinHeight(dp(44));
      grip.setOnClickListener(v->options(index));
      grip.setOnLongClickListener(v->v.startDragAndDrop(null,new View.DragShadowBuilder(grip),new ShowDrag(lib,index),0));
      card.setOnDragListener((v,event)->{
        if(!(event.getLocalState() instanceof ShowDrag))return false;
        ShowDrag drag=(ShowDrag)event.getLocalState();
        if(drag.library!=lib || drag.index==index)return false;
        switch(event.getAction()){
          case DragEvent.ACTION_DRAG_ENTERED:v.setForeground(new ColorDrawable(0x4466d5be));break;
          case DragEvent.ACTION_DRAG_EXITED:
          case DragEvent.ACTION_DRAG_ENDED:v.setForeground(null);break;
          case DragEvent.ACTION_DROP:v.setForeground(null);moveShow(drag.index,index);break;
        }
        return true;
      });
    }
  }

  private static final class ShowDrag {
    final FamilyLibrary library;
    final int index;
    ShowDrag(FamilyLibrary library,int index){this.library=library;this.index=index;}
  }

  void options(int index) {
    JSONObject item=lib.shows.optJSONObject(index);
    boolean hidden=item.optBoolean("hidden");
    dialogBuilder(this).setTitle(item.optString("title"))
      .setItems(new String[]{"Edit show",hidden?"Show again":"Hide","Move earlier","Move later","Remove"},
        (d,w)->{
          if(w==0) { edit(index,""); return; }
          if(w==4) {
            dialogBuilder(this).setTitle("Remove from all viewers?")
              .setMessage(item.optString("title")).setNegativeButton("Cancel",null)
              .setPositiveButton("Remove",(dialog,k)->{lib.shows.remove(index); save();}).show();
            return;
          }
          if(w==1){
            put(item,"hidden",!hidden);
            if(save())offerUndo(hidden?"Show restored":"Show hidden",()->put(item,"hidden",hidden));
          }else moveShow(index,index+(w==2?-1:1));
        }).show();
  }
  void openTv() {
    setResult(RESULT_OK,new Intent().putExtra("netflixTv",true));
    finish();
  }
  void people(boolean home) {
    ArrayList<String> choices=new ArrayList<>();
    choices.add("Everyone · shared favourites");
    for(int i=0;i<lib.people.length();i++) choices.add(lib.people.optJSONObject(i).optString("name"));
    choices.add("+ Add family member");
    if(lib.people.length()>0) choices.add("Edit profile names");
    int tv=choices.size();
    if(getCallingActivity()!=null && enabled(this)) choices.add("Netflix TV · Living room");
    dialogBuilder(this).setTitle("Who’s watching?")
      .setItems(choices.toArray(new String[0]),(d,w)->{
        if(w==tv) { openTv(); return; }
        if(w<=lib.people.length()) {
          put(lib.root,"active",w==0?"":lib.people.optJSONObject(w-1).optString("id"));
          filter=0; save(); if(home) finish();
        } else if(w==lib.people.length()+1) profile(null,home);
        else dialogBuilder(this).setTitle("Edit viewer")
          .setItems(choices.subList(1,lib.people.length()+1).toArray(new String[0]),
            (dialog,k)->profile(lib.people.optJSONObject(k),home))
          .setOnCancelListener(dialog->{ if(home) finish(); }).show();
      }).setOnCancelListener(d->{ if(home) finish(); }).show();
  }

  EditText field(LinearLayout form,String name,String value,int max) {
    label(form,name,14,ICE);
    EditText input=new EditText(this);
    input.setSingleLine(); input.setText(value);
    input.setFilters(new android.text.InputFilter[]{new android.text.InputFilter.LengthFilter(max)});
    input.setImportantForAutofill(View.IMPORTANT_FOR_AUTOFILL_NO);
    form.addView(input); return input;
  }
  LinearLayout form() {
    LinearLayout form=layout(true);
    form.setPadding(dp(16),dp(6),dp(16),dp(12));
    return form;
  }
  void profile(JSONObject existing,boolean home) {
    JSONObject p=existing==null?new JSONObject():existing;
    LinearLayout form=form();
    EditText name=field(form,"Halo name",p.optString("name"),40);
    label(form,"Optional profile names on this device. Never enter passwords or PINs.",14,ICE);
    Map<String,EditText> fields=new LinkedHashMap<>();
    for(String service:ShowLinks.SERVICES)
      fields.put(service,field(form,service,p.optString(service),60));
    AlertDialog dialog=dialogBuilder(this).setTitle("Family member").setView(scroll(form))
      .setPositiveButton("Save",null).setNegativeButton("Cancel",null)
      .setOnDismissListener(d->{ if(home) finish(); }).show();
    dialog.getButton(-1).setOnClickListener(v->{
      String n=name.getText().toString().trim();
      if(n.isEmpty()) { name.setError("Enter a name"); return; }
      for(int i=0;i<lib.people.length();i++) {
        JSONObject other=lib.people.optJSONObject(i);
        if(other!=p && n.equalsIgnoreCase(other.optString("name"))) { name.setError("Name already used"); return; }
      }
      if(existing==null) { put(p,"id",UUID.randomUUID().toString()); lib.people.put(p); }
      put(p,"name",n);
      fields.forEach((key,input)->{
        String value=input.getText().toString().trim();
        put(p,key,value.isEmpty()?null:value);
      });
      put(lib.root,"active",p.optString("id"));
      filter=0; save(); dialog.dismiss();
    });
  }

  void edit(int index,String share) {
    String openedVersion=lib.previous;
    JSONObject item=index<0?new JSONObject():lib.shows.optJSONObject(index);
    LinearLayout form=form();
    MainActivity.Programme source=ShowLinks.parse(share,"");
    String suggested=ShowLinks.suggestedTitle(share,source);
    String subject=getIntent().getStringExtra("shareSubject");
    if(source!=null && suggested.isEmpty() && subject!=null)
      suggested=ShowLinks.suggestedTitle(subject+" "+source.url,source);
    EditText title=field(form,"Programme name",item.optString("title",suggested),100);
    EditText link=field(form,"Paste a link or share message · Netflix, BBC iPlayer, Disney+ or Prime Video",
      item.optString("url",source==null?share:source.url),8192);
    link.setInputType(android.text.InputType.TYPE_CLASS_TEXT|android.text.InputType.TYPE_TEXT_VARIATION_URI);
    TextView hint=label(form,"",14,ICE);
    hint.setVisibility(View.GONE);
    hint.setAccessibilityLiveRegion(View.ACCESSIBILITY_LIVE_REGION_POLITE);
    CheckBox exact=new CheckBox(this);
    exact.setText("Open the original link instead of finding the series");
    exact.setTextColor(Color.WHITE);
    exact.setChecked(item.optBoolean("exactLink"));
    exact.setMinHeight(dp(48));
    form.addView(exact);
    class Suggestion {
      int revision;
      String generated=index<0?title.getText().toString():"";
      void update(MainActivity.Programme parsed,String suggestion) {
        int request=++revision;
        hint.setVisibility(View.GONE);
        String current=title.getText().toString();
        if(!current.isEmpty() && !current.equals(generated)) return;
        generated=suggestion;
        title.setText(suggestion);
        if(parsed==null || !suggestion.isEmpty()) return;
        hint.setText("Looking up programme name…");
        hint.setVisibility(View.VISIBLE);
        Series.resolve(FamilyActivity.this,parsed,true,artworkFetcher,name->{
          if(revision!=request || isDestroyed() || isFinishing()) return;
          hint.setVisibility(View.GONE);
          if(!title.getText().toString().isEmpty()) return;
          if(name.isEmpty()) {
            hint.setText("No name found. Enter the programme name above.");
            hint.setVisibility(View.VISIBLE);
          } else {
            generated=name;
            title.setText(name);
            title.setError(null);
          }
        });
      }
    }
    Suggestion names=new Suggestion();
    if(index<0 && source!=null) names.update(source,suggested);
    link.addTextChangedListener(new android.text.TextWatcher() {
      boolean replaced,normalising;
      public void beforeTextChanged(CharSequence s,int start,int count,int after) {}
      public void onTextChanged(CharSequence s,int start,int before,int count) {
        replaced=start==0 && count>1 && count==s.length();
      }
      public void afterTextChanged(android.text.Editable value) {
        if(normalising) return;
        names.revision++;
        hint.setVisibility(View.GONE);
        if(!replaced) return;
        String message=value.toString();
        MainActivity.Programme parsed=ShowLinks.parse(message,"");
        if(parsed==null) return;
        if(!message.equals(parsed.url)) {
          normalising=true;
          value.replace(0,value.length(),parsed.url);
          normalising=false;
        }
        names.update(parsed,ShowLinks.suggestedTitle(message,parsed));
      }
    });
    if(source!=null) label(form,"From "+source.service,14,ICE);
    art=item.optString("art",null);
    automatic=new CheckBox(this);
    automatic.setText("Find artwork from the programme link after saving");
    automatic.setTextColor(Color.WHITE); automatic.setMinHeight(dp(48));
    automatic.setChecked(index<0 || FamilyLibrary.automaticArtwork(item,FamilyLibrary.builtIn(item.optString("url"))));
    automatic.setEnabled(art==null);
    form.addView(automatic);
    artwork=action(form,art==null?"Choose artwork":"Change artwork",()->document(PICK));
    action(form,"Restore default cover",()->{ art=null; automatic.setEnabled(true); automatic.setChecked(false); artwork.setText("Choose artwork"); });
    CheckBox kids=new CheckBox(this); kids.setText("Kids · include in the children’s section");
    kids.setChecked(FamilyLibrary.kids(item)); form.addView(kids);
    label(form,"Leave everyone unticked for a shared family favourite.",14,ICE);
    Map<String,CheckBox> boxes=new LinkedHashMap<>();
    for(int i=0;i<lib.people.length();i++) {
      JSONObject p=lib.people.optJSONObject(i);
      String id=p.optString("id");
      CheckBox box=new CheckBox(this); box.setText(p.optString("name"));
      box.setChecked(index<0?id.equals(lib.root.optString("active")):
        FamilyLibrary.includes(item.optJSONArray("owners"),id));
      boxes.put(id,box); form.addView(box);
    }
    AlertDialog dialog=dialogBuilder(this).setTitle(index<0?"Add show":"Edit show")
      .setView(scroll(form)).setNegativeButton("Cancel",null).setPositiveButton("Save",null)
      .setOnDismissListener(d->{ names.revision++; artwork=null; if(getIntent().hasExtra("share")||"add".equals(getIntent().getStringExtra("sharedEditor"))) finish(); }).show();
    dialog.getButton(-1).setOnClickListener(v->{
      if(lib.changed(this) || !Objects.equals(openedVersion,lib.previous)) {
        note("The library changed. Reopen this editor before saving.");
        lib=FamilyLibrary.read(this); render(); dialog.dismiss(); return;
      }
      String n=title.getText().toString().trim();
      if(n.isEmpty()) { title.setError("Enter the programme name"); return; }
      MainActivity.Programme show=ShowLinks.parse(link.getText().toString(),n);
      if(show==null) {
        link.setError("Paste the full share message or a programme link. For Prime, use Share from the app.");
        link.requestFocus(); return;
      }
      JSONArray owners=new JSONArray();
      boxes.forEach((id,box)->{ if(box.isChecked()) owners.put(id); });
      JSONObject draft=index<0?new JSONObject():lib.shows.optJSONObject(index);
      put(draft,"exactLink",exact.isChecked());
      if(index<0 || !n.equals(item.optString("title"))) put(draft,"customTitle",!n.equals(names.generated));
      put(draft,"kids",kids.isChecked());
      put(draft,"title",n); put(draft,"url",show.url); put(draft,"owners",owners); put(draft,"art",art);
      boolean fetch=art==null && automatic.isChecked();
      put(draft,"autoCover",fetch);
      if(index<0) lib.shows.put(draft);
      if(!save()) return;
      if(fetch) ArtworkCache.load(this,show.url,null,artworkFetcher);
      note("Saved to "+show.service+" favourites in Halo");
      dialog.dismiss();
    });
  }

  void document(int request) {
    Intent intent=new Intent(request==EXPORT?Intent.ACTION_CREATE_DOCUMENT:Intent.ACTION_OPEN_DOCUMENT)
      .addCategory(Intent.CATEGORY_OPENABLE).setType(request==PICK?"image/*":"application/json");
    if(request==EXPORT) intent.putExtra(Intent.EXTRA_TITLE,"Halo-Family.json");
    try { startActivityForResult(intent,request); }
    catch(ActivityNotFoundException e) { note("No file picker installed on this device."); }
  }

  @Override protected void onActivityResult(int request,int result,Intent data) {
    super.onActivityResult(request,result,data);
    if(result!=RESULT_OK || data==null || data.getData()==null) return;
    Uri uri=data.getData();
    if(!"content".equals(uri.getScheme())) return;
    Button editor=artwork;
    String snapshot=lib.root.toString();
    new Thread(()->{
      try {
        if(request==EXPORT) {
          try(OutputStream out=getContentResolver().openOutputStream(uri,"wt")) {
            out.write(snapshot.getBytes(UTF_8));
          }
          runOnUiThread(()->note("Library exported"));
        } else if(request==PICK) {
          BitmapFactory.Options opts=new BitmapFactory.Options(); opts.inJustDecodeBounds=true;
          try(InputStream in=getContentResolver().openInputStream(uri)) { BitmapFactory.decodeStream(in,null,opts); }
          opts.inJustDecodeBounds=false; opts.inSampleSize=1;
          while(Math.max(opts.outWidth,opts.outHeight)/opts.inSampleSize>500) opts.inSampleSize*=2;
          Bitmap bitmap;
          try(InputStream in=getContentResolver().openInputStream(uri)) { bitmap=BitmapFactory.decodeStream(in,null,opts); }
          ByteArrayOutputStream out=new ByteArrayOutputStream();
          if(bitmap==null || !bitmap.compress(Bitmap.CompressFormat.JPEG,82,out)) throw new IOException();
          String image=Base64.encodeToString(out.toByteArray(),Base64.NO_WRAP);
          runOnUiThread(()->{ if(editor!=null && editor==artwork) { art=image; automatic.setChecked(false); automatic.setEnabled(false); artwork.setText("Artwork ready · change"); } });
        } else if(request==IMPORT) {
          ByteArrayOutputStream out=new ByteArrayOutputStream();
          try(InputStream in=getContentResolver().openInputStream(uri)) {
            byte[] buffer=new byte[8192];
            for(int n;(n=in.read(buffer))!=-1;) {
              if(out.size()+n>FamilyLibrary.LIMIT) throw new IOException();
              out.write(buffer,0,n);
            }
          }
          FamilyLibrary restored=new FamilyLibrary(new String(out.toByteArray(),UTF_8));
          runOnUiThread(()->{
            if(isFinishing() || isDestroyed()) return;
            dialogBuilder(this).setTitle("Replace Halo library?")
              .setMessage("Import "+restored.people.length()+" people and "+restored.shows.length()+" shows? Existing entries will be replaced.")
              .setNegativeButton("Cancel",null).setPositiveButton("Replace",(d,w)->{ restored.previous=lib.previous; lib=restored; save(); }).show();
          });
        }
      } catch(Exception e) { runOnUiThread(()->note("Couldn’t use this file. Check the file type and size.")); }
    }).start();
  }
}
