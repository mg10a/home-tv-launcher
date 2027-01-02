package uk.homecinema.launcher;

import android.content.Intent;
import org.junit.Test;
import org.junit.runner.RunWith;
import org.robolectric.*;
import org.robolectric.annotation.Config;
import static org.junit.Assert.*;

@RunWith(RobolectricTestRunner.class)
@Config(sdk=28)
@org.robolectric.annotation.GraphicsMode(org.robolectric.annotation.GraphicsMode.Mode.NATIVE)
public class TvPageTest {
  @Test public void startupReadsOnlyTheExistingPaletteAndHandlesInvalidValues(){
    android.content.Context host=RuntimeEnvironment.getApplication();
    var prefs=host.getSharedPreferences("family",0);
    for(int i=0;i<TvPage.PALETTES.length;i++){
      String json="{\"theme\":"+i+"}";
      prefs.edit().putString("tvPage",json).commit();
      assertArrayEquals(TvPage.PALETTES[i],TvPage.savedPalette(host));
      assertEquals(json,prefs.getString("tvPage",""));
    }
    prefs.edit().putString("tvPage","invalid").commit();
    assertArrayEquals(TvPage.PALETTES[0],TvPage.savedPalette(host));
  }

  @Test public void balancedStartupAndTvAgreeAndOriginalIsUnchanged() throws Exception {
    var host=RuntimeEnvironment.getApplication();
    var prefs=host.getSharedPreferences("family",0);
    for(int i=0;i<TvPage.PALETTES.length;i++){
      var options=new org.json.JSONObject().put("theme",i).put("balanced",true);
      int[] original=TvPage.PALETTES[i].clone();
      prefs.edit().putString("tvPage",options.toString()).commit();
      int[] saved=TvPage.savedPalette(host);
      assertEquals(original[0],saved[0]);
      assertNotEquals(original[1],saved[1]);
      assertNotEquals(original[2],saved[2]);
      var intent=new Intent(host,FamilyActivity.class).putExtra(TvPage.CONFIG,options.toString());
      try(var controller=Robolectric.buildActivity(FamilyActivity.class,intent).setup()){
        TvPage tv=controller.get().tvPage;
        assertArrayEquals(saved,new int[]{tv.bg,tv.panel,tv.accent});
      }
      assertArrayEquals(original,TvPage.palette(options.put("balanced",false)));
      assertArrayEquals(original,TvPage.palette(options.put("balanced","true")));
    }
    prefs.edit().remove("tvPage").commit();
  }

  @Test public void moveUndoAndStaleUndo() throws Exception {
    Intent intent=new Intent(RuntimeEnvironment.getApplication(),FamilyActivity.class);
    intent.putExtra(TvPage.CONFIG,"{}");
    try(var controller=Robolectric.buildActivity(FamilyActivity.class,intent).setup()){
      FamilyActivity a=controller.get();
      a.artworkFetcher=(uri,provider,image)->new byte[0];
      a.manage=true;a.render();
      String original=a.lib.shows.toString();
      String first=a.lib.shows.getJSONObject(0).getString("url");
      a.moveShow(0,2);
      assertEquals(first,FamilyLibrary.read(a).shows.getJSONObject(2).getString("url"));
      android.view.ViewGroup root=a.findViewById(android.R.id.content);
      assertTrue(root.getChildAt(1).performClick());
      assertEquals(original,FamilyLibrary.read(a).shows.toString());
      a.moveShow(0,1);
      FamilyLibrary other=FamilyLibrary.read(a);
      other.shows.getJSONObject(0).put("title","New edit");
      assertTrue(other.save(a));
      assertTrue(root.getChildAt(1).performClick());
      assertEquals("New edit",FamilyLibrary.read(a).shows.getJSONObject(0).getString("title"));
    }
  }

  @Test public void opensNativeShelfAndBackKeepsLibrary() {
    Intent intent=new Intent(RuntimeEnvironment.getApplication(),FamilyActivity.class);
    intent.putExtra(TvPage.CONFIG,"{\"theme\":2,\"favourites\":[\"NOW\",\"NOW\"]}");
    try(var controller=Robolectric.buildActivity(FamilyActivity.class,intent).setup()){
      FamilyActivity a=controller.get();
      String original=a.lib.previous;
      assertEquals(0xffffd66b,a.tvPage.accent);
      assertTrue(a.body.getChildCount()>2);
      a.manage=true;a.render();a.onBackPressed();
      assertFalse(a.manage);
      assertFalse(a.isFinishing());
      // Manage just recreated the native page. Measure it before exiting,
      // as Android does before the next physical Back press.
      var root=((android.view.ViewGroup)a.findViewById(android.R.id.content)).getChildAt(0);
      root.measure(android.view.View.MeasureSpec.makeMeasureSpec(720,android.view.View.MeasureSpec.EXACTLY),
                   android.view.View.MeasureSpec.makeMeasureSpec(1560,android.view.View.MeasureSpec.EXACTLY));
      root.layout(0,0,720,1560);
      a.onBackPressed();
      assertTrue(a.isFinishing());
      assertEquals(original,a.lib.previous);
      Intent result=Shadows.shadowOf(a).getResultIntent();
      assertEquals("launcher",result.getStringExtra("destination"));
      assertTrue(result.getExtras().getBinder(TvPage.FRAME) instanceof TvPage.ReturnFrame);
    }
  }

  @Test public void smartHomeReturnKeepsFirstDestinationAndThemedDialog(){
    Intent intent=new Intent(RuntimeEnvironment.getApplication(),FamilyActivity.class);
    intent.putExtra(TvPage.CONFIG,"{\"theme\":2}");
    try(var controller=Robolectric.buildActivity(FamilyActivity.class,intent).setup()){
      FamilyActivity a=controller.get();
      var dialog=FamilyActivity.dialogBuilder(a).setPositiveButton("Done",null).show();
      assertEquals(a.tvPage.accent,dialog.getButton(-1).getCurrentTextColor());
      dialog.dismiss();
      a.tvPage.go("home");
      a.tvPage.go("launcher");
      Intent result=Shadows.shadowOf(a).getResultIntent();
      assertEquals("home",result.getStringExtra("destination"));
      TvPage.ReturnFrame frame=(TvPage.ReturnFrame)result.getExtras().getBinder(TvPage.FRAME);
      assertNotNull(frame.content.get());
    }
  }

  @Test @Config(qualifiers="w960dp-h540dp-land")
  public void recentAndInvalidPaletteAreSafe() {
    Intent intent=new Intent(RuntimeEnvironment.getApplication(),FamilyActivity.class);
    intent.putExtra(TvPage.CONFIG,"{\"theme\":99}").putExtra("recent",true);
    try(var controller=Robolectric.buildActivity(FamilyActivity.class,intent).setup()){
      FamilyActivity a=controller.get();
      assertEquals(4,a.filter);
      assertEquals(0xff66d5be,a.tvPage.accent);
      a.onConfigurationChanged(a.getResources().getConfiguration());
      assertEquals(4,a.filter);
    }
  }

  private int logos(android.view.View view){
    if(view instanceof android.widget.ImageButton){
      assertNotNull(((android.widget.ImageButton)view).getDrawable());
      return 1;
    }
    int total=0;
    if(view instanceof android.view.ViewGroup g)
      for(int i=0;i<g.getChildCount();i++)total+=logos(g.getChildAt(i));
    return total;
  }

  private void checkWindow(boolean phone,boolean wide,boolean compact,int width,int height) {
    Intent intent=new Intent(RuntimeEnvironment.getApplication(),FamilyActivity.class);
    intent.putExtra(TvPage.CONFIG,"{\"banner\":{\"brief\":\"☁ Example · 4° · Drizzle · 71% rain\",\"sun\":\"🌅 08:23　🌇 16:02\"},\"observedAt\":"+System.currentTimeMillis()+"}");
    try(var controller=Robolectric.buildActivity(FamilyActivity.class,intent).setup()){
      FamilyActivity a=controller.get();
      assertEquals(phone,a.tvPage.phone);
      assertEquals(wide,a.tvPage.wide);
      assertEquals(compact,a.tvPage.compact);
      a.lib.remember(a,a.lib.shows.optJSONObject(0).optString("url"));
      for(int i=0;i<15;i++)a.lib.shows.put(a.lib.shows.optJSONObject(0));
      a.render();
      android.view.View root=((android.view.ViewGroup)a.findViewById(android.R.id.content)).getChildAt(0);
      int exact=android.view.View.MeasureSpec.EXACTLY;
      root.measure(android.view.View.MeasureSpec.makeMeasureSpec(a.dp(width),exact),
        android.view.View.MeasureSpec.makeMeasureSpec(a.dp(height),exact));
      root.layout(0,0,a.dp(width),a.dp(height));
      android.view.ViewGroup layout=(android.view.ViewGroup)root;
      android.view.ViewGroup nav=(android.view.ViewGroup)layout.getChildAt(wide?0:layout.getChildCount()-1);
      if(compact&&width>=600){
        android.view.ViewGroup bar=(android.view.ViewGroup)layout.getChildAt(1);
        android.view.ViewGroup dates=(android.view.ViewGroup)bar.getChildAt(1);
        assertEquals(a.dp(67),bar.getTop()+bar.getHeight()/2,2);
        assertEquals(a.dp(width-358),bar.getLeft()+dates.getLeft(),3);
        assertEquals(a.dp(180),bar.getChildAt(2).getWidth());
      }
      if(wide && !a.tvPage.television && width>=600){
        // Compare actual laid-out bounds, including windows narrower than the display.
        int edge=a.dp(6),gap=a.dp(5);
        assertEquals(edge,nav.getLeft()+nav.getChildAt(0).getLeft());
        assertEquals(a.dp(width)-edge,nav.getLeft()+nav.getChildAt(3).getRight());
        for(int i=0;i<4;i++){
          var tab=(android.widget.Button)nav.getChildAt(i);
          if(i>0)assertEquals(gap,tab.getLeft()-nav.getChildAt(i-1).getRight());
          assertEquals(a.dp(compact?40:51),tab.getHeight());
          assertEquals(a.dp(compact?1:3),nav.getTop()+tab.getTop());
          assertEquals(i==1,tab.isSelected());
          assertEquals(i==1,tab.getTypeface().isBold());
          assertEquals(0f,tab.getLetterSpacing(),0f);
        }
        var bar=(android.view.ViewGroup)layout.getChildAt(1);
        assertEquals(a.dp(compact?42:58),bar.getTop());
        assertEquals(a.dp(width-12),bar.getLeft()+bar.getChildAt(2).getRight());
        var date=(android.widget.TextView)((android.view.ViewGroup)bar.getChildAt(1)).getChildAt(1);
        assertEquals(date.getCurrentTextColor(),((android.widget.TextView)bar.getChildAt(2)).getCurrentTextColor());
      }
      assertEquals(4,nav.getChildCount());
      assertTrue(nav.getHeight()>=a.dp(40));
      for(int i=1;i<4;i++){
        assertTrue(Math.abs(nav.getChildAt(0).getWidth()-nav.getChildAt(i).getWidth())<=1);
        assertEquals(nav.getChildAt(0).getHeight(),nav.getChildAt(i).getHeight());
      }
      assertEquals(12,logos(root));
      android.widget.ScrollView viewport=(android.widget.ScrollView)a.body.getParent();
      int shelves=0;
      for(int i=0;i<a.body.getChildCount();i++){
        android.view.View v=a.body.getChildAt(i);
        if(v.getContentDescription()==null)continue;
        if(!java.util.Arrays.asList("Recent","All shows").contains(v.getContentDescription().toString()))continue;
        shelves++;
        android.view.ViewGroup row=(android.view.ViewGroup)v;
        if("Recent".contentEquals(v.getContentDescription()))assertEquals(1,row.getChildCount());
        else assertTrue(row.getChildCount()>=2);
        assertTrue("Artwork height "+((android.view.ViewGroup)row.getChildAt(0)).getChildAt(0).getHeight(),
          ((android.view.ViewGroup)row.getChildAt(0)).getChildAt(0).getHeight()>=a.dp(34));
        assertTrue(row.getChildAt(0).getWidth()>=a.dp(102));
        assertTrue("Shelf "+shelves+" ends at "+row.getBottom()+" viewport "+viewport.getHeight(),
          row.getBottom()<=viewport.getHeight());
      }
      assertTrue(shelves>=2);
      if(compact){
        android.widget.ScrollView rail=(android.widget.ScrollView)((android.view.ViewGroup)
          ((android.view.ViewGroup)root).getChildAt(2)).getChildAt(0);
        assertTrue(rail.getChildAt(0).getHeight()<=rail.getHeight());
        assertTrue(nav.getHeight()<=a.dp(42));
        android.widget.HorizontalScrollView tabs=(android.widget.HorizontalScrollView)
          ((android.view.ViewGroup)a.body.getChildAt(0)).getChildAt(1);
        assertTrue(tabs.getChildAt(0).getWidth()<=tabs.getWidth());
      }
      java.util.ArrayList<android.view.View> next=new java.util.ArrayList<>();
      root.findViewsWithText(next,"Next All shows page",android.view.View.FIND_VIEWS_WITH_CONTENT_DESCRIPTION);
      assertEquals(1,next.size());
      assertTrue(next.get(0).performClick());
    }
  }
  @Test @Config(qualifiers="sw360dp-w780dp-h360dp-land-xhdpi")
  public void landscapeReturnShowsDestinationWithoutMovingHitAreas(){
    var intent=new Intent(RuntimeEnvironment.getApplication(),FamilyActivity.class)
        .putExtra(TvPage.CONFIG,"{\"balanced\":true,\"theme\":3,\"banner\":{\"reduced\":true}}");
    try(var controller=Robolectric.buildActivity(FamilyActivity.class,intent).setup()){
      FamilyActivity a=controller.get();
      var root=(android.view.ViewGroup)((android.view.ViewGroup)a.findViewById(android.R.id.content)).getChildAt(0);
      int exact=android.view.View.MeasureSpec.EXACTLY;
      root.measure(android.view.View.MeasureSpec.makeMeasureSpec(1560,exact),
          android.view.View.MeasureSpec.makeMeasureSpec(720,exact));
      root.layout(0,0,1560,720);
      var nav=(android.view.ViewGroup)root.getChildAt(0);
      var tv=(android.widget.Button)nav.getChildAt(1);
      var smart=(android.widget.Button)nav.getChildAt(2);
      var original=smart.getBackground();
      assertEquals(0f,root.getChildAt(2).getTranslationX(),0f);
      assertEquals(12,nav.getChildAt(0).getLeft());
      assertEquals(1548,nav.getChildAt(3).getRight());
      assertEquals(10,smart.getLeft()-tv.getRight());
      a.tvPage.go("home");
      assertSame(original,smart.getBackground());
      assertTrue(smart.isSelected());
      assertEquals(0xff131313,smart.getCurrentTextColor());
      assertFalse(tv.isSelected());
      assertTrue(smart.getTypeface().isBold());
      assertFalse(tv.getTypeface().isBold());
    }
  }

  @Test @Config(qualifiers="sw360dp-w780dp-h360dp-land-mdpi")
  public void phoneWithCutoutAndButtons(){checkWindow(true,true,true,695,324);}
  @Test @Config(qualifiers="sw360dp-w360dp-h780dp-port-mdpi")
  public void phonePortrait(){checkWindow(true,false,false,360,740);}
  @Test @Config(qualifiers="sw800dp-w1280dp-h800dp-land-mdpi")
  public void tabletLandscape(){checkWindow(false,true,false,1200,752);}
  @Test @Config(qualifiers="sw800dp-w800dp-h1280dp-port-mdpi")
  public void tabletPortrait(){checkWindow(false,false,false,800,1232);}
  @Test @Config(qualifiers="sw540dp-w960dp-h540dp-land-television-mdpi")
  public void tvLandscape(){checkWindow(false,true,false,960,540);}
  @Test @Config(qualifiers="sw540dp-w540dp-h960dp-port-television-mdpi")
  public void tvPortraitFallback(){checkWindow(false,false,false,540,960);}
}
