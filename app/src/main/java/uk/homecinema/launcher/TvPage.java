package uk.homecinema.launcher;

import android.app.AlertDialog;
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
    compact=wide && c.screenHeightDp<500;
    JSONObject settings;
    try { settings=new JSONObject(a.getIntent().getStringExtra(CONFIG)); }
    catch(Exception ignored) { settings=new JSONObject(); }
    prefs=settings;
    int index=prefs.optInt("theme",0);
    int[] scheme=PALETTES[index>=0 && index<PALETTES.length?index:0];
    bg=scheme[0]; panel=scheme[1]; accent=scheme[2];
  }

  void go(String destination) {
    a.setResult(FamilyActivity.RESULT_OK,new Intent().putExtra("destination",destination));
    a.finish();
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
    if(!compact)return;
    b.setTextSize(13);
    b.setMinHeight(a.dp(40)); b.setMinimumHeight(a.dp(40));
    b.setPadding(a.dp(3),a.dp(2),a.dp(3),a.dp(2));
    var lp=(LinearLayout.LayoutParams)b.getLayoutParams();
    lp.setMargins(a.dp(2),a.dp(2),a.dp(2),a.dp(2));
    b.setLayoutParams(lp);
  }
  void rail(LinearLayout root) {
    LinearLayout nav=a.layout(false);
    root.addView(nav);
    button(nav,"Home",()->go("launcher"));
    Button tv=button(nav,"TV",()->{a.filter=0; a.render();});
    a.style(tv,accent); tv.setPadding(a.dp(3),0,a.dp(3),0); fitButton(tv); tv.setTextColor(Color.BLACK); tv.setSelected(true);
    button(nav,"Smart Home",()->go("home"));
    button(nav,width<600?"Organiser":"Family Organiser",()->go("family"));
    nav.setBaselineAligned(false);
    for(int i=0;i<nav.getChildCount();i++){
      View item=nav.getChildAt(i);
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
  void shortcuts(LinearLayout host) {
    TextView title=a.label(host,television?"On this Chromecast":phone?"On this phone":"On this tablet",compact?13:15,accent);
    if(compact)title.setPadding(a.dp(5),a.dp(3),0,a.dp(3));
    LinearLayout row=wide?host:a.layout(false);
    if(!wide)host.addView(row);
    Set<String> favourites=new LinkedHashSet<>();
    JSONArray choices=prefs.optJSONArray("favourites");
    if(choices!=null)for(int i=0;i<choices.length() && favourites.size()<4;i++) {
      String name=choices.optString(i);
      if(Arrays.asList(APPS).contains(name))favourites.add(name);
    }
    for(String name:APPS)if(favourites.size()<4)favourites.add(name);
    int position=0;
    for(String name:favourites) {
      if(compact && position++%2==0){row=a.layout(false);host.addView(row);}
      String shortName=(compact||(!wide && width<600))?name.replace("BBC ","").replace("Prime Video","Prime").replace("Apple TV","Apple"):name;
      button(row,shortName,()->openApp(name)).setContentDescription("Open "+name+" on this device");
    }
    if(!wide||compact){row=a.layout(false);host.addView(row);}
    button(row,"More apps",()->new AlertDialog.Builder(a).setTitle("Open on this device")
      .setItems(APPS,(dialog,i)->openApp(APPS[i])).setNegativeButton("Cancel",null).show());
    button(row,compact?"Settings":"App settings",()->go("apps")).setContentDescription("App settings");
    if(compact)row=host;
    Button remote=button(row,compact?"Netflix TV · Living room":wide?"Living room remote\nNetflix TV":"Netflix TV\nLiving room",a::openTv);
    a.style(remote,0xff503329); fitButton(remote); remote.setTextColor(0xffffd08a);
    remote.setContentDescription("Remote control · Living room Chromecast · Netflix TV");
  }
  static int columnsFor(int available,int target) {
    return Math.max(1,Math.min(5,available/target));
  }
  void shelf(String title,List<Integer> items) {
    if(items.isEmpty())return;
    TextView heading=a.label(a.body,title,compact?16:20,Color.WHITE);
    if(compact)heading.setPadding(a.dp(5),a.dp(2),0,a.dp(2));
    LinearLayout row=a.layout(false);
    // Size integral columns from the actual pane after bars, cutouts, rail and
    // padding. Measuring again also handles inset changes without rotation.
    HorizontalScrollView strip=new HorizontalScrollView(a) {
      @Override protected void onMeasure(int w,int h) {
        int area=MeasureSpec.getSize(w)-getPaddingLeft()-getPaddingRight();
        if(area>0) {
          int columns=columnsFor(area,a.dp(compact?146:television?205:170));
          for(int i=0;i<row.getChildCount();i++){
            View child=row.getChildAt(i);
            var lp=(LinearLayout.LayoutParams)child.getLayoutParams();
            int size=Math.max(1,area/columns-lp.leftMargin-lp.rightMargin);
            if(lp.width!=size){lp.width=size;child.forceLayout();row.forceLayout();}
          }
        }
        super.onMeasure(w,h);
      }
    };
    strip.setClipToPadding(false);
    strip.setContentDescription(title);
    strip.addView(row); a.body.addView(strip);

    for(int id:items) {
      a.tile(row,a.lib.shows.optJSONObject(id),id);
      View card=row.getChildAt(row.getChildCount()-1);
      a.shelfNames.put(card,title);
      if(title.equals(a.targetShelf) && card.getTag().equals(a.focusedShow))a.restoredCard=card;
      LinearLayout.LayoutParams lp=(LinearLayout.LayoutParams)card.getLayoutParams();
      lp.weight=0; lp.width=a.dp(160); card.setLayoutParams(lp);
    }
  }
  void render() {
    LinearLayout root=a.layout(true),center=a.layout(false);
    root.setBackgroundColor(bg);
    int pad=a.dp(compact?3:television?18:6);
    root.setPadding(pad,pad,pad,pad);
    if(wide)rail(root);
    root.addView(center,new LinearLayout.LayoutParams(-1,0,1));
    if(wide){
      LinearLayout side=a.layout(true);
      shortcuts(side);
      center.addView(a.scroll(side),new LinearLayout.LayoutParams(a.dp(compact?172:214),-1));
    }
    ScrollView vertical=a.scroll(a.body);
    center.addView(vertical,new LinearLayout.LayoutParams(0,-1,1));
    if(!wide)rail(root);
    a.setContentView(root);
    a.body.setPadding(a.dp(4),0,a.dp(4),a.dp(12));
    LinearLayout top=a.layout(false); a.body.addView(top);
    Button viewer=button(top,FamilyActivity.viewer(a),()->a.people(false));
    viewer.setSingleLine();viewer.setEllipsize(android.text.TextUtils.TruncateAt.END);
    button(top,"+ Show",()->a.edit(-1,""));
    button(top,"Manage",()->{a.manage=true;a.render();});
    if(!wide && width<600)shortcuts(a.body);
    a.sectionTabs();
    if(a.filter==0)shelf("Recent",a.lib.shelf(a,4));
    List<Integer> items=a.lib.shelf(a,a.filter);
    shelf(a.filter==0?"All shows":a.sections[a.filter],items);
    if(items.isEmpty())a.label(a.body,a.filter==4?"Open a show here to see it in Recent.":"No shows here yet. Add a show or choose another filter.",16,accent);
    if(!wide && width>=600)shortcuts(a.body);
    a.label(a.body,"Playback and resume use the provider’s active profile.",14,accent);
    if(a.restoredCard!=null) {
      View target=a.restoredCard;
      target.post(()->{if(target.isAttachedToWindow()) {
        if(!target.isInTouchMode())target.requestFocus();
        target.requestRectangleOnScreen(new android.graphics.Rect(0,0,target.getWidth(),target.getHeight()),true);
      }});
    }
  }
}
