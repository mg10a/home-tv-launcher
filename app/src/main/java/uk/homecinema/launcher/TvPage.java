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
  private final boolean wide, television;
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
    wide=width>=760 && width>c.screenHeightDp;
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
    b.setTextSize(width<500?13:16);
    b.setMinimumWidth(0); b.setMinWidth(0);
    b.setPadding(a.dp(3),0,a.dp(3),0);
    return b;
  }
  void rail(LinearLayout root) {
    LinearLayout nav=a.layout(false);
    root.addView(nav);
    button(nav,"Home",()->go("launcher"));
    Button tv=button(nav,"TV",()->{a.filter=0; a.render();});
    a.style(tv,accent); tv.setTextColor(Color.BLACK); tv.setSelected(true);
    button(nav,"Smart Home",()->go("home"));
    button(nav,width<600?"Organiser":"Family Organiser",()->go("family"));
  }
  void openApp(String name) {
    JSONArray web=prefs.optJSONArray("web");
    if(web!=null && FamilyLibrary.includes(web,name)) {
      a.setResult(FamilyActivity.RESULT_OK,new Intent().putExtra("webApp",name));
      a.finish();
    } else FamilyActivity.guide(a,name,()->MainActivity.launchService(a,name));
  }
  void shortcuts(LinearLayout host) {
    a.label(host,television?"On this Chromecast":width<600?"On this phone":"On this tablet",15,accent);
    LinearLayout row=wide?host:a.layout(false);
    if(!wide)host.addView(row);
    Set<String> favourites=new LinkedHashSet<>();
    JSONArray choices=prefs.optJSONArray("favourites");
    if(choices!=null)for(int i=0;i<choices.length() && favourites.size()<4;i++) {
      String name=choices.optString(i);
      if(Arrays.asList(APPS).contains(name))favourites.add(name);
    }
    for(String name:APPS)if(favourites.size()<4)favourites.add(name);
    for(String name:favourites) {
      String shortName=!wide && width<600?name.replace("BBC ","").replace("Prime Video","Prime").replace("Apple TV","Apple"):name;
      button(row,shortName,()->openApp(name)).setContentDescription("Open "+name+" on this device");
    }
    if(!wide){row=a.layout(false);host.addView(row);}
    button(row,"More apps",()->new AlertDialog.Builder(a).setTitle("Open on this device")
      .setItems(APPS,(dialog,i)->openApp(APPS[i])).setNegativeButton("Cancel",null).show());
    button(row,"App settings",()->go("apps"));
    Button remote=button(row,wide?"Living room remote\nNetflix TV":"Netflix TV\nLiving room",a::openTv);
    a.style(remote,0xff503329); remote.setTextColor(0xffffd08a);
    remote.setContentDescription("Remote control · Living room Chromecast · Netflix TV");
  }
  void shelf(String title,List<Integer> items) {
    if(items.isEmpty())return;
    a.label(a.body,title,20,Color.WHITE);
    HorizontalScrollView strip=new HorizontalScrollView(a);
    strip.setClipToPadding(false);
    strip.setContentDescription(title);
    LinearLayout row=a.layout(false);
    strip.addView(row); a.body.addView(strip);
    int available=width-(wide?236:0)-32;
    int size=Math.max(151,available/Math.max(2,Math.min(5,available/180))-9);
    for(int id:items) {
      a.tile(row,a.lib.shows.optJSONObject(id),id);
      View card=row.getChildAt(row.getChildCount()-1);
      a.shelfNames.put(card,title);
      if(title.equals(a.targetShelf) && card.getTag().equals(a.focusedShow))a.restoredCard=card;
      LinearLayout.LayoutParams lp=(LinearLayout.LayoutParams)card.getLayoutParams();
      lp.weight=0; lp.width=a.dp(size); card.setLayoutParams(lp);
    }
  }
  void render() {
    LinearLayout root=a.layout(true),center=a.layout(false);
    root.setBackgroundColor(bg);
    int pad=a.dp(television?18:6);
    root.setPadding(pad,pad,pad,pad);
    if(wide)rail(root);
    root.addView(center,new LinearLayout.LayoutParams(-1,0,1));
    if(wide){
      LinearLayout side=a.layout(true);
      shortcuts(side);
      center.addView(a.scroll(side),new LinearLayout.LayoutParams(a.dp(214),-1));
    }
    ScrollView vertical=a.scroll(a.body);
    center.addView(vertical,new LinearLayout.LayoutParams(0,-1,1));
    if(!wide)rail(root);
    a.setContentView(root);
    a.body.setPadding(a.dp(4),0,a.dp(4),a.dp(12));
    LinearLayout top=a.layout(false); a.body.addView(top);
    button(top,FamilyActivity.viewer(a),()->a.people(false));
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
