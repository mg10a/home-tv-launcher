package uk.homecinema.launcher;

import android.os.Bundle;
import java.lang.ref.WeakReference;
import android.content.Intent;
import android.graphics.Color;
import android.view.*;
import android.widget.*;
import java.util.*;
import org.json.*;

/** Native TV destination. Only appearance choices and app identifiers cross the boundary. */
final class TvPage {
  private final FamilyActivity a;
  final boolean wide, television, phone, compact;
  private final int width;
  private final JSONObject prefs;
  private static final String[] APPS={"Netflix","NOW","BBC iPlayer","Prime Video","Disney+","YouTube","ITVX","Apple TV","JustWatch","Spotify","Sonos","Yoto"};
  static final String CONFIG="tvOptions";
  static final int[][] PALETTES={
    {0xff101b2d,0xff213851,0xff66d5be},
    {0xff0a1930,0xff173961,0xff88caff},
    {0xff211d18,0xff473b27,0xffffd66b},
    {0xff0e221e,0xff204437,0xff96e49f},
    {0xff26161f,0xff502936,0xffff9a99},
    {0xff1a1832,0xff36315b,0xffc7afff}
  };
  // The same optional panel and accent pairs as halo-home.js.
  private static final int[][] BALANCED_PAIRS={
    {0xff164746,0xffffce94},
    {0xff303f69,0xffffe18a},
    {0xff194448,0xffffda7c},
    {0xff384429,0xffffc29b},
    {0xff493052,0xffffae99},
    {0xff174456,0xffdfbdff}
  };
  static int[] palette(JSONObject options){
    int index=options.optInt("theme",0);
    if(!Boolean.TRUE.equals(options.opt("balanced"))||index<0||index>=PALETTES.length)
      return palette(index);
    int[] pair=BALANCED_PAIRS[index];
    return new int[]{PALETTES[index][0],pair[0],pair[1]};
  }
  static int[] palette(int index){
    return PALETTES[index>=0 && index<PALETTES.length?index:0];
  }
  static int[] savedPalette(android.content.Context host){
    try{
      String saved=host.getSharedPreferences("family",0).getString("tvPage","{}");
      return palette(new JSONObject(saved));
    }catch(JSONException|ClassCastException ignored){return palette(0);}
  }
  final int bg,panel,accent;
  TvPage(FamilyActivity activity) {
    a=activity;
    var c=a.getResources().getConfiguration();
    width=c.screenWidthDp;
    television=(c.uiMode & 15)==4;
    // Width alone identifies a rotated handset as a tablet. Keep the device
    // label stable, and independently adapt to short windows and split view.
    phone=!television && (c.smallestScreenWidthDp>0?c.smallestScreenWidthDp:Math.min(width,c.screenHeightDp))<600;
    wide=width>=540 && width>c.screenHeightDp;
    compact=wide && (c.screenHeightDp<500 || (!television && c.screenHeightDp==500));
    JSONObject settings;
    try { settings=new JSONObject(a.getIntent().getStringExtra(CONFIG)); }
    catch(Exception ignored) { settings=new JSONObject(); }
    prefs=settings;
    int[] scheme=palette(prefs);
    bg=scheme[0]; panel=scheme[1]; accent=scheme[2];
  }

  // Only a same-process caller can resolve this short-lived handle. No image,
  // title, account or view hierarchy is serialized into the activity result.
  static final class ReturnFrame extends android.os.Binder {
    final WeakReference<View> content;
    ReturnFrame(View root){content=new WeakReference<>(root);}
  }
  static final String FRAME="halo.return.frame";
  private boolean leaving;
  private boolean landscapeHeader(){return wide && !television && width>=600;}
  private static int mix(int first,int second,float amount){
    return Color.rgb(Math.round(Color.red(first)*(1-amount)+Color.red(second)*amount),
        Math.round(Color.green(first)*(1-amount)+Color.green(second)*amount),
        Math.round(Color.blue(first)*(1-amount)+Color.blue(second)*amount));
  }

  // Match the web rail without replacing the button background or requesting
  // another layout when the user leaves TV. Keep native focus/press feedback.
  private android.graphics.drawable.Drawable glass(boolean selected){
    int base=selected?accent:mix(bg,panel,.72f);
    var fill=new android.graphics.drawable.GradientDrawable(
        selected?android.graphics.drawable.GradientDrawable.Orientation.TOP_BOTTOM:
          android.graphics.drawable.GradientDrawable.Orientation.TL_BR,
        selected?new int[]{mix(base,Color.WHITE,.267f),base,base}:
          new int[]{mix(base,Color.WHITE,.125f),base,mix(base,Color.BLACK,.03f),mix(base,Color.WHITE,.05f)});
    fill.setCornerRadius(a.dp(9));
    return fill;
  }
  private void landscapeTab(Button b,int index){
    var states=new android.graphics.drawable.StateListDrawable();
    states.addState(new int[]{android.R.attr.state_selected,android.R.attr.state_pressed},a.shape(mix(accent,Color.WHITE,.2f),true));
    states.addState(new int[]{android.R.attr.state_selected,android.R.attr.state_focused},a.shape(Color.WHITE,true));
    states.addState(new int[]{android.R.attr.state_pressed},a.shape(mix(panel,accent,.18f),true));
    states.addState(new int[]{android.R.attr.state_focused},a.shape(panel,true));
    states.addState(new int[]{android.R.attr.state_selected},glass(true));
    states.addState(new int[]{},glass(false));
    b.setStateListAnimator(null);
    b.setElevation(0);
    b.setBackground(new android.graphics.drawable.InsetDrawable(states,0,a.dp(4),0,a.dp(4)));
    b.setPadding(a.dp(3),0,a.dp(3),0);
    b.setIncludeFontPadding(false);
    b.setLetterSpacing(0);
    b.setTextSize(compact?12:Math.max(12,Math.min(22,width*.0135f)));
    b.setGravity(Gravity.CENTER);
    b.setTypeface(android.graphics.Typeface.create("sans-serif-medium",android.graphics.Typeface.NORMAL));
    b.setTextColor(new android.content.res.ColorStateList(
        new int[][]{new int[]{android.R.attr.state_selected},new int[]{}},
        new int[]{0xff131313,mix(Color.WHITE,accent,.06f)}));
    if(index==1)b.setTypeface(android.graphics.Typeface.DEFAULT_BOLD);
    var lp=(LinearLayout.LayoutParams)b.getLayoutParams();
    lp.setMargins(index==0?0:a.dp(5),0,0,0);
  }

  private android.animation.ValueAnimator entry;
  private android.graphics.drawable.GradientDrawable marker;
  private void positionMarker(float fraction,int source){
    if(marker==null)return;
    View tv=railView.getChildAt(1),origin=railView.getChildAt(source);
    int x=tv.getLeft()+Math.round(tv.getWidth()*.34f+(origin.getLeft()-tv.getLeft())*(1-fraction));
    int bottom=railView.getHeight()-railView.getPaddingBottom();
    marker.setBounds(x,bottom-a.dp(2),x+Math.round(tv.getWidth()*.32f),bottom);
  }
  private LinearLayout railView;
  private void selectDestination(String destination){
    // Give immediate feedback even when the dashboard renderer is waking up.
    if(railView==null)return;
    int index=switch(destination){case "launcher"->0;case "home"->2;case "family"->3;default->-1;};
    if(index<0)return;
    Button tv=(Button)railView.getChildAt(1), next=(Button)railView.getChildAt(index);
    tv.setSelected(false);next.setSelected(true);
    if(landscapeHeader()){
      // Already styled. Keep the marker at TV, the origin of the web slide.
      tv.setPressed(false);next.setPressed(false);
      tv.setTypeface(android.graphics.Typeface.create("sans-serif-medium",android.graphics.Typeface.NORMAL));
      next.setTypeface(android.graphics.Typeface.DEFAULT_BOLD);
      return;
    }
    a.style(tv,panel);fitButton(tv);
    a.style(next,accent);fitButton(next);
    tv.setPressed(false);next.setPressed(false);
    tv.setTextColor(Color.WHITE);next.setTextColor(Color.BLACK);
    railView.getOverlay().clear();
  }
  void go(String destination) {
    if(leaving)return;
    leaving=true;
    // The web marker starts at TV. Keep that exact pose through the cover,
    // including a quick reversal before the entering animation has finished.
    if(entry!=null)entry.end();
    if(landscapeHeader())positionMarker(1f,1);
    if(!a.manage)selectDestination(destination);
    Intent result=new Intent().putExtra("destination",destination);
    if(!"apps".equals(destination)&&!a.manage){
      ViewGroup content=a.findViewById(android.R.id.content);
      View root=content.getChildAt(0);
      if(root!=null && root.getWidth()>0){
        Bundle extras=new Bundle();
        extras.putBinder(FRAME,new ReturnFrame(root));
        result.putExtras(extras);
      }
    }
    a.setResult(FamilyActivity.RESULT_OK,result);
    a.finish();
    if(!"apps".equals(destination))a.overridePendingTransition(0,0);
  }
  Button button(LinearLayout parent,String name,Runnable tap) {
    Button b=a.action(parent,name,tap);
    b.setTextSize(compact||width<500?13:16);
    b.setMinimumWidth(0); b.setMinWidth(0);
    b.setPadding(a.dp(3),0,a.dp(3),0);
    fitButton(b);
    return b;
  }
  void fitButton(Button b) {
    if(television)return;
    b.setTextSize(compact?12:phone?13:14);
    int hit=a.dp(compact?40:44);
    b.setMinHeight(hit); b.setMinimumHeight(hit);
    b.setBackground(new android.graphics.drawable.InsetDrawable(b.getBackground(),0,a.dp(4),0,a.dp(4)));
    b.setPadding(a.dp(3),a.dp(4),a.dp(3),a.dp(4));
    var lp=(LinearLayout.LayoutParams)b.getLayoutParams();
    lp.setMargins(a.dp(2),0,a.dp(2),0);
    b.setLayoutParams(lp);
  }
  void rail(LinearLayout root) {
    LinearLayout nav=a.layout(false);
    railView=nav;
    root.addView(nav,new LinearLayout.LayoutParams(-1,wide?a.dp(compact?41:television?48:55):-2));
    button(nav,"Home",()->go("launcher"));
    Button tv=button(nav,"TV",()->{a.filter=0; a.render();});
    a.style(tv,accent); tv.setPadding(a.dp(3),0,a.dp(3),0); fitButton(tv); tv.setTextColor(Color.BLACK); tv.setSelected(true);
    button(nav,"Smart Home",()->go("home"));
    button(nav,width<600?"Organiser":"Family Organiser",()->go("family"));
    nav.setBaselineAligned(false);
    if(!television){
      marker=new android.graphics.drawable.GradientDrawable();
      marker.setColor(accent);marker.setCornerRadius(a.dp(2));
      nav.getOverlay().add(marker);
      nav.addOnLayoutChangeListener((v,l,t,r,b,ol,ot,or,ob)->positionMarker(1f,1));
    }
    if(landscapeHeader()){
      // viewport-fit.css and halo-home.css: 6dp sides, 5dp gaps, 42/58dp total.
      int side=a.dp(6)-root.getPaddingLeft();
      nav.setPadding(side,0,side,a.dp(compact?1:4));
      nav.setBackgroundColor(bg);
    }
    for(int i=0;i<nav.getChildCount();i++){
      View item=nav.getChildAt(i);
      if(landscapeHeader())landscapeTab((Button)item,i);
      var params=(LinearLayout.LayoutParams)item.getLayoutParams();
      params.height=LinearLayout.LayoutParams.MATCH_PARENT;
      item.setLayoutParams(params);
    }
  }
  void openApp(String name) {
    JSONArray web=prefs.optJSONArray("web");
    if(web!=null && FamilyLibrary.includes(web,name)) {
      a.setResult(FamilyActivity.RESULT_OK,new Intent().putExtra("webApp",name));
      a.finish();
    } else FamilyActivity.guide(a,name,()->MainActivity.launchService(a,name));
  }
  // Keep the original launcher artwork available offline. No package scan or
  // request to an icon service is needed when switching tabs or rotating.
  private static final android.util.LruCache<String,android.graphics.Bitmap> logos=
    new android.util.LruCache<>(12);
  static final String[] DOMAINS={"netflix.com","nowtv.com","bbc.co.uk","primevideo.com",
    "disneyplus.com","youtube.com","itv.com","tv.apple.com","justwatch.com","spotify.com","sonos.com","yotoplay.com"};
  // The host supplies only display text. No forecast location is written to storage.
  private TextClock clock(String pattern,int size,int color){
    TextClock view=new TextClock(a);
    view.setFormat12Hour(pattern);view.setFormat24Hour(pattern);
    view.setTextSize(size);view.setTextColor(color);
    view.setIncludeFontPadding(false);
    return view;
  }
  void banner(LinearLayout root){
    LinearLayout bar=a.layout(false);
    bar.setGravity(Gravity.CENTER_VERTICAL);
    if(landscapeHeader()){
      bar.setBackground(new android.graphics.drawable.GradientDrawable(
          android.graphics.drawable.GradientDrawable.Orientation.LEFT_RIGHT,
          new int[]{mix(bg,panel,.78f),mix(bg,panel,.35f),bg}));
    }
    bar.setPadding(a.dp(6),a.dp(3),a.dp(6),a.dp(3));
    boolean aligned=width>=600;
    int height=a.getResources().getConfiguration().screenHeightDp;
    float font=compact?10:Math.max(10,Math.min(16,width*.011f));
    float digits=compact?15:Math.max(15,Math.min(24,width*.0165f));
    int row=compact?38:Math.max(38,Math.min(64,Math.round(height*.05f)));
    bar.setBaselineAligned(false);
    if(aligned)bar.setPadding(landscapeHeader()?a.dp(8)-root.getPaddingLeft():a.dp(6),0,a.dp(12)-root.getPaddingRight(),0);
    else if(!wide)bar.setPadding(a.dp(8)-root.getPaddingLeft(),0,a.dp(8)-root.getPaddingRight(),0);

    TextView title=new TextView(a);
    title.setText(television?"On this Chromecast":phone?"On this phone":"On this tablet");
    title.setTextSize(compact?12:14);title.setTextColor(accent);
    LinearLayout dates=a.layout(!wide&&!aligned);
    if(aligned||wide)bar.addView(title,new LinearLayout.LayoutParams(0,-2,1));
    else {
      title.setPadding(a.dp(5),0,0,0);
      title.setGravity(Gravity.CENTER_VERTICAL);
      root.addView(title,new LinearLayout.LayoutParams(-1,a.dp(43)));
    }
    root.addView(bar,new LinearLayout.LayoutParams(-1,aligned?a.dp(row+12):wide?-2:a.dp(38)));
    TextClock time=clock("HH:mm",compact?15:18,Color.WHITE);
    time.setTypeface(android.graphics.Typeface.DEFAULT_BOLD);
    if(aligned)time.setTextSize(digits);
    else if(!wide)time.setTextSize(15);
    dates.addView(time,new LinearLayout.LayoutParams(aligned?a.dp(Math.round(4*font)):-2,-2));
    TextClock date=clock("EEEE d MMMM",compact?10:12,a.tint(bg,195,255));
    if(landscapeHeader()){
      date.setTextColor(mix(Color.WHITE,panel,.21f));
      time.setFontFeatureSettings("tnum");
      title.setTextSize(compact?Math.max(12,Math.min(18,width*.021f)):Math.max(16,Math.min(36,width*.024f)));
      title.setTypeface(android.graphics.Typeface.DEFAULT_BOLD);
      title.setTextColor(mix(Color.WHITE,accent,.06f));
      title.setSingleLine(true);
      title.setEllipsize(android.text.TextUtils.TruncateAt.END);
    }
    if(aligned)date.setTextSize(font);
    else if(!wide)date.setTextSize(10);
    int gap=a.dp(Math.round(.8f*font));
    date.setPadding(aligned||wide?gap:0,0,gap,0);
    dates.setBaselineAligned(false);
    dates.setGravity(Gravity.CENTER_VERTICAL);
    dates.addView(date,new LinearLayout.LayoutParams(aligned?a.dp(Math.round(12.6f*font)):-2,-2));
    if(!aligned&&!wide)bar.addView(dates,new LinearLayout.LayoutParams(0,-2,.36f));
    else bar.addView(dates);
    JSONObject data=prefs.optJSONObject("banner");
    long observed=prefs.optLong("observedAt",0);
    long age=System.currentTimeMillis()-observed;
    String brief=data==null?prefs.optString("temperature",""):data.optString("brief","");
    String sun=data==null?"":data.optString("sun","");
    boolean fresh=age>=0 && age<1800000 && !brief.isEmpty();
    TextView weather=new TextView(a);
    weather.setGravity(Gravity.END|Gravity.CENTER_VERTICAL);
    weather.setTextSize(aligned?font:10);weather.setTextColor(a.tint(bg,183,255));
    weather.setIncludeFontPadding(false);
    if(landscapeHeader())weather.setTextColor(mix(Color.WHITE,panel,.21f));
    if(aligned||wide)weather.setMaxWidth(a.dp(Math.max(180,width*45/100)));
    weather.setText(fresh?brief+(sun.isEmpty()?"":"\n"+sun):"Weather unavailable");
    if(aligned){
      weather.setMaxLines(2);
      weather.setEllipsize(android.text.TextUtils.TruncateAt.END);
      if(fresh&&!sun.isEmpty()){
        android.text.SpannableString lines=new android.text.SpannableString(brief+"\n"+sun);
        lines.setSpan(new android.text.style.RelativeSizeSpan(.9f),brief.length()+1,lines.length(),0);
        weather.setText(lines);
      }
    }
    bar.addView(weather,new LinearLayout.LayoutParams(aligned?a.dp(Math.round(18*font)):wide?-2:0,-2,aligned||wide?0:.64f));
    if(fresh){
      Runnable expire=()->weather.setText("Weather unavailable");
      weather.addOnAttachStateChangeListener(new View.OnAttachStateChangeListener(){
        public void onViewAttachedToWindow(View v){v.postDelayed(expire,Math.max(0,observed+1800000-System.currentTimeMillis()));}
        public void onViewDetachedFromWindow(View v){v.removeCallbacks(expire);}
      });
    }
  }
  void shortcuts(LinearLayout host) {
    Set<String> order=new LinkedHashSet<>();
    JSONArray choices=prefs.optJSONArray("favourites");
    if(choices!=null)for(int i=0;i<choices.length() && order.size()<4;i++) {
      String name=choices.optString(i);
      if(Arrays.asList(APPS).contains(name))order.add(name);
    }
    Collections.addAll(order,APPS);
    int cols=wide && !compact?3:4;
    int position=0;
    LinearLayout row=null;
    for(String name:order){
      if(position++%cols==0){row=a.layout(false);host.addView(row);}
      int slot=Arrays.asList(APPS).indexOf(name);
      ImageButton tile=new ImageButton(a);
      a.style(tile,panel);
      tile.setClipToOutline(true);
      tile.setScaleType(ImageView.ScaleType.FIT_CENTER);
      tile.setPadding(a.dp(3),a.dp(3),a.dp(3),a.dp(3));
      tile.setContentDescription("Open "+name+" on this device");
      tile.setTooltipText(name);
      tile.setOnClickListener(v->openApp(name));
      try{
        android.graphics.Bitmap logo=logos.get(name);
        if(logo==null){
          try(java.io.InputStream in=a.getAssets().open("brands/"+DOMAINS[slot]+".png")){
            logo=android.graphics.BitmapFactory.decodeStream(in);
          }
          if(logo!=null)logos.put(name,logo);
        }
        if(logo==null)throw new java.io.IOException();
        tile.setImageBitmap(logo);
        var lp=new LinearLayout.LayoutParams(0,a.dp(compact?42:phone?42:television?68:60),1);
        lp.setMargins(a.dp(2),a.dp(2),a.dp(2),a.dp(2));
        row.addView(tile,lp);
      }catch(java.io.IOException missing){button(row,name,()->openApp(name));}
    }
    row=a.layout(false);host.addView(row);
    button(row,"Settings",()->go("apps")).setContentDescription("App settings");
    Button remote=button(row,wide?"Netflix TV":"Netflix TV · Living room",a::openTv);
    ((LinearLayout.LayoutParams)remote.getLayoutParams()).weight=wide?1.4f:2;
    a.style(remote,panel); fitButton(remote); remote.setTextColor(accent);
    remote.setContentDescription("Remote control · Living room Chromecast · Netflix TV");
    if(wide){
      TextView hint=a.label(host,"Netflix TV · Living room remote",compact?11:13,accent);
      hint.setPadding(a.dp(4),0,0,0);
    }
  }

  void fitCard(LinearLayout card,TextView title,TextView provider) {
    int gap=a.dp(compact?2:4);
    // Spend the portrait space on the shared header, keeping three rows
    // of artwork and the original paging and button hit areas.
    boolean stacked=!wide&&width<600;
    int margin=compact?a.dp(1):stacked?a.dp(2):gap;
    int inset=compact||stacked?0:gap;
    ((LinearLayout.LayoutParams)card.getLayoutParams()).setMargins(gap,margin,gap,margin);
    card.setPadding(gap,inset,gap,inset);
    View cover=card.getChildAt(0);
    cover.setLayoutParams(new LinearLayout.LayoutParams(-1,a.dp(compact?34:phone?46:64),1));
    title.setTextSize(compact?12:phone?14:16);
    provider.setTextSize(compact?10:phone?11:13);
    for(int i=1;i<card.getChildCount();i++){
      TextView line=(TextView)card.getChildAt(i);
      line.setSingleLine();
      line.setIncludeFontPadding(false);
      line.setEllipsize(android.text.TextUtils.TruncateAt.END);
      line.setPadding(gap,compact?0:a.dp(1),gap,0);
    }
    card.setTooltipText(title.getText());
  }

  private final Map<String,Integer> pages=new HashMap<>();
  void shelf(String title,List<Integer> items,int rows) {
    if(items.isEmpty())return;
    int cols=compact?(width>=720?4:3):wide?Math.max(3,Math.min(6,(width-226)/162)):phone?2:4;
    int size=rows*cols;
    int count=(items.size()+size-1)/size;
    int page=Math.min(count-1,pages.getOrDefault(title,0));
    LinearLayout header=a.layout(false);
    header.setGravity(Gravity.CENTER_VERTICAL);
    a.body.addView(header);
    TextView heading=a.label(header,title+(count>1?"   "+(page+1)+" / "+count:""),compact?14:17,Color.WHITE);
    heading.setPadding(a.dp(5),a.dp(2),0,a.dp(2));
    heading.setLayoutParams(new LinearLayout.LayoutParams(0,-2,1));
    if(count>1)for(int step:new int[]{-1,1}){
      Button turn=button(header,step<0?"‹":"›",()->{
        pages.put(title,Math.floorMod(page+step,count));
        a.render();
        if(!a.body.isInTouchMode()){
          ArrayList<View> buttons=new ArrayList<>();
          a.body.findViewsWithText(buttons,(step<0?"Previous ":"Next ")+title+" page",View.FIND_VIEWS_WITH_CONTENT_DESCRIPTION);
          if(!buttons.isEmpty())buttons.get(0).requestFocus();
        }
      });
      turn.setContentDescription((step<0?"Previous ":"Next ")+title+" page");
      turn.setTextSize(18);
      var lp=(LinearLayout.LayoutParams)turn.getLayoutParams();
      lp.weight=0;lp.width=a.dp(48);if(compact)lp.height=a.dp(36);
    }
    for(int start=page*size; start<Math.min(items.size(),(page+1)*size);start+=cols){
      LinearLayout row=a.layout(false);
      row.setContentDescription(title);
      row.setBaselineAligned(false);
      row.setWeightSum(cols);
      a.body.addView(row,new LinearLayout.LayoutParams(-1,-2,1));
      for(int n=start;n<start+cols;n++){
        if(n>=items.size())break;
        int id=items.get(n);
        a.tile(row,a.lib.shows.optJSONObject(id),id);
        View card=row.getChildAt(row.getChildCount()-1);
        card.getLayoutParams().height=LinearLayout.LayoutParams.MATCH_PARENT;
        a.shelfNames.put(card,title);
        if(title.equals(a.targetShelf) && card.getTag().equals(a.focusedShow))a.restoredCard=card;
      }
    }
  }
  private static int tintedCorner(int base,int panel){
    return Color.rgb((3*Color.red(base)+Color.red(panel))/4,
        (3*Color.green(base)+Color.green(panel))/4,(3*Color.blue(base)+Color.blue(panel))/4);
  }
  void render() {
    // A filter change replaces the entire shelf. Do not retain or animate it.
    if(entry!=null)entry.cancel();
    LinearLayout root=a.layout(true),center=a.layout(false);
    if(!landscapeHeader())root.setBackground(new android.graphics.drawable.GradientDrawable(
        android.graphics.drawable.GradientDrawable.Orientation.TL_BR,new int[]{Boolean.TRUE.equals(prefs.opt("balanced"))?tintedCorner(bg,panel):panel,bg,bg}));
    int pad=a.dp(compact?1:television?10:3);
    if(landscapeHeader()){
      // The web rail is opaque. Start the panel glow below it.
      root.setBackgroundColor(bg);
      root.setPadding(0,pad,0,pad);
      center.setPadding(pad,0,pad,0);
    }else root.setPadding(pad,pad,pad,pad);
    if(wide)rail(root);
    banner(root);
    root.addView(center,new LinearLayout.LayoutParams(-1,0,1));
    if(wide){
      LinearLayout side=a.layout(true);
      shortcuts(side);
      center.addView(a.scroll(side),new LinearLayout.LayoutParams(a.dp(compact?186:214),-1));
    }
    ScrollView vertical=a.scroll(a.body);
    vertical.setFillViewport(true);
    center.addView(vertical,new LinearLayout.LayoutParams(0,-1,1));
    if(!wide)rail(root);
    a.setContentView(root);
    JSONObject transition=prefs.optJSONObject("banner");
    if(!a.enteredTv && transition!=null && !transition.optBoolean("reduced") &&
       android.animation.ValueAnimator.areAnimatorsEnabled()){
      int source=Math.max(0,Math.min(3,transition.optInt("fromIndex",transition.optBoolean("fromRight")?0:2)));
      float offset=transition.optBoolean("fromRight")?0.10f:-0.10f;
      center.addOnLayoutChangeListener(new View.OnLayoutChangeListener(){
        public void onLayoutChange(View v,int l,int t,int r,int b,int ol,int ot,int or,int ob){
          v.removeOnLayoutChangeListener(this);
          v.setTranslationX((r-l)*offset);
          positionMarker(0f,source);
          // Start both layers on one frame, after the initial insets and layout.
          v.postOnAnimation(()->{
            if(!v.isAttachedToWindow()||leaving)return;
            entry=android.animation.ValueAnimator.ofFloat(0f,1f);
            entry.setDuration(185);
            entry.setInterpolator(new android.view.animation.PathInterpolator(.2f,.7f,.25f,1f));
            entry.addUpdateListener(anim->{
              if(!v.isAttachedToWindow()){anim.cancel();return;}
              float progress=anim.getAnimatedFraction();
              v.setTranslationX(v.getWidth()*offset*(1-progress));
              positionMarker(progress,source);
            });
            entry.addListener(new android.animation.AnimatorListenerAdapter(){
              @Override public void onAnimationEnd(android.animation.Animator animation){
                if(entry==animation)entry=null;
              }
            });
            entry.start();
          });
        }
      });
    }
    a.enteredTv=true;
    a.body.setPadding(a.dp(4),0,a.dp(4),0);
    LinearLayout tools=a.layout(false); a.body.addView(tools);
    boolean inline=wide && width>=680;
    LinearLayout top=a.layout(false);
    tools.addView(top,new LinearLayout.LayoutParams(inline?a.dp(compact?216:315):-1,-2));
    Button viewer=button(top,FamilyActivity.viewer(a.lib),()->a.people(false));
    viewer.setMaxLines(1);viewer.setEllipsize(android.text.TextUtils.TruncateAt.END);
    button(top,"+ Show",()->a.edit(-1,""));
    button(top,"Manage",()->{a.manage=true;a.render();});
    if(inline)a.sectionTabs(tools);else a.sectionTabs();
    if(!wide)shortcuts(a.body);
    List<Integer> recent=a.filter==0?a.lib.shelf(a,4):Collections.emptyList();
    int rows=a.getResources().getConfiguration().screenHeightDp>=700?3:2;
    if(!recent.isEmpty()){
      shelf("Recent",recent,1);
      rows--;
    }
    List<Integer> items=a.lib.shelf(a,a.filter);
    shelf(a.filter==0?"All shows":a.sections[a.filter],items,rows);
    if(items.isEmpty())a.label(a.body,a.filter==4?"Open a show here to see it in Recent.":"No shows here yet. Add a show or choose another filter.",16,accent);
    if(!compact){
      TextView note=a.label(a.body,"Playback and resume use the provider’s active profile.",12,accent);
      note.setPadding(a.dp(4),0,0,0);
    }
    if(a.restoredCard!=null) {
      View target=a.restoredCard;
      target.post(()->{if(target.isAttachedToWindow()) {
        if(!target.isInTouchMode())target.requestFocus();
        target.requestRectangleOnScreen(new android.graphics.Rect(0,0,target.getWidth(),target.getHeight()),true);
      }});
    }
  }
}
