package uk.homecinema.launcher;

import org.junit.Test;
import org.junit.runner.RunWith;
import org.robolectric.*;
import org.robolectric.annotation.Config;
import static org.junit.Assert.*;

@RunWith(RobolectricTestRunner.class)
@Config(sdk=28)
public class FamilyJourneyTest {
  @Test public void installedFooterKeepsTheWebRevisionIndependent() {
    String script=MainActivity.footerScript();
    assertTrue(script.contains("Halo v"+BuildConfig.VERSION_NAME));
    assertTrue(script.contains("label.dataset.webVersion"));
    assertFalse(script.contains("Web v"+BuildConfig.VERSION_NAME));
  }

  @Test public void tvBannerIncludesDateAndSunAndExpiresOldWeather() throws Exception {
    for(boolean stale:new boolean[]{false,true}){
      var forecast=new org.json.JSONObject().put("brief","Example 8° · Cloudy · 30% rain")
        .put("sun","🌅 08:00  🌇 16:00");
      var options=new org.json.JSONObject().put("banner",forecast)
        .put("observedAt",System.currentTimeMillis()-(stale?3600000:0));
      var intent=new android.content.Intent().putExtra(TvPage.CONFIG,options.toString());
      try(var controller=Robolectric.buildActivity(FamilyActivity.class,intent).setup()){
        FamilyActivity a=controller.get();
        var host=a.layout(true);
        a.tvPage.banner(host);
        // Narrow portrait has a separate device title above the banner.
        var bar=(android.widget.LinearLayout)host.getChildAt(host.getChildCount()-1);
        var dates=(android.widget.LinearLayout)bar.getChildAt(bar.getChildCount()-2);
        var time=(android.widget.TextClock)dates.getChildAt(dates.getChildCount()-2);
        var date=(android.widget.TextClock)dates.getChildAt(dates.getChildCount()-1);
        assertEquals("HH:mm",time.getFormat24Hour().toString());
        assertEquals("EEEE d MMMM",date.getFormat24Hour().toString());
        var weather=(android.widget.TextView)bar.getChildAt(bar.getChildCount()-1);
        assertEquals(stale?"Weather unavailable":"Example 8° · Cloudy · 30% rain\n🌅 08:00  🌇 16:00",weather.getText().toString());
      }
    }
  }

  @Test public void slowDashboardShowsRetryAndKeepsSettings() throws Exception {
    try(var controller=Robolectric.buildActivity(MainActivity.class).setup()){
      var activity=controller.get();
      var content=(android.view.ViewGroup)activity.findViewById(android.R.id.content);
      var panel=(android.widget.LinearLayout)content.getChildAt(content.getChildCount()-1);
      var retry=(android.widget.Button)panel.getChildAt(2);
      assertEquals(android.view.View.GONE,retry.getVisibility());
      activity.getSharedPreferences("family",0).edit().putString("fixture","keep").apply();
      Shadows.shadowOf(android.os.Looper.getMainLooper()).idleFor(java.time.Duration.ofSeconds(7));
      // A slow page can still be healthy. Show the stage first, then offer
      // manual recovery once the idle threshold is reached.
      assertEquals(android.view.View.GONE,retry.getVisibility());
      assertTrue(((android.widget.TextView)panel.getChildAt(1)).getText().toString().contains("Waiting for the dashboard page"));
      Shadows.shadowOf(android.os.Looper.getMainLooper()).idleFor(java.time.Duration.ofSeconds(3));
      assertEquals(android.view.View.VISIBLE,retry.getVisibility());
      retry.performClick();
      assertEquals(android.view.View.GONE,retry.getVisibility());
      assertEquals("keep",activity.getSharedPreferences("family",0).getString("fixture",""));
    }
  }

  @Test public void existingPlaceholderLoadsOnceWithoutEditingLibrary() throws Exception {
    try(var controller=Robolectric.buildActivity(FamilyActivity.class).setup()) {
      FamilyActivity a=controller.get();
      String url=ShowLinks.parse("https://www.netflix.com/title/19872654","").url;
      var legacy=new org.json.JSONObject().put("url",url).put("title","Fixture")
          .put("owners",new org.json.JSONArray());
      a.lib.shows.put(legacy);
      assertTrue(a.lib.save(a));
      String snapshot=a.lib.previous;
      a.lib=FamilyLibrary.read(a);
      var started=new java.util.concurrent.CountDownLatch(1);
      var requests=new java.util.concurrent.atomic.AtomicInteger();
      a.artworkFetcher=(uri,provider,image)->{
        if(uri.getPath().equals("/title/19872654")) {
          requests.incrementAndGet();
          started.countDown();
        }
        return new byte[0];
      };
      a.render();
      a.render();
      assertTrue(started.await(4,java.util.concurrent.TimeUnit.SECONDS));
      assertEquals(1,requests.get());
      assertFalse(a.lib.changed(a));
      assertEquals(snapshot,a.lib.root.toString());
      assertEquals(snapshot,a.getSharedPreferences("family",0).getString("library",null));
    }
  }

  @Test public void respectBundledManualAndDisabledArtwork() throws Exception {
    var item=new org.json.JSONObject();
    assertTrue(FamilyLibrary.automaticArtwork(item,-1));
    assertFalse(FamilyLibrary.automaticArtwork(item,0));
    item.put("autoCover",false);
    assertFalse(FamilyLibrary.automaticArtwork(item,-1));
    item.put("autoCover",true);
    assertTrue(FamilyLibrary.automaticArtwork(item,0));
    item.put("art","custom");
    assertFalse(FamilyLibrary.automaticArtwork(item,-1));
  }

  @Test public void netflixIdAndPublicNameFallback() throws Exception {
    try(var controller=Robolectric.buildActivity(FamilyActivity.class).setup()) {
      FamilyActivity a=controller.get();
      a.artworkFetcher=(uri,provider,image)->"<meta property='og:title' content='Watch Coast &amp; Sea | Netflix'>".getBytes();
      a.edit(-1,"");
      var dialog=org.robolectric.shadows.ShadowAlertDialog.getLatestAlertDialog();
      var fields=new java.util.ArrayList<android.widget.EditText>();
      collectFields(dialog.getWindow().getDecorView(),fields);
      fields.get(1).setText("https://www.netflix.com/gb/title/80026226?s=a&clip=81183838");
      assertEquals(MainActivity.SHOWS[2].title,fields.get(0).getText().toString());
      assertEquals("https://www.netflix.com/gb/title/80026226",fields.get(1).getText().toString());
      fields.get(1).setText("https://www.netflix.com/title/19872651?s=a");
      for(int i=0;i<100 && fields.get(0).length()==0;i++) {
        Thread.sleep(20);
        Shadows.shadowOf(android.os.Looper.getMainLooper()).idle();
      }
      assertEquals("Coast & Sea",fields.get(0).getText().toString());
      fields.get(1).setText("https://www.netflix.com/title/19872652");
      fields.get(0).setText("Custom");
      Shadows.shadowOf(android.os.Looper.getMainLooper()).idle();
      assertEquals("Custom",fields.get(0).getText().toString());
      dialog.cancel();
    }
  }

  @Test public void existingEpisodeUsesSeriesWithoutRewritingItsLink() throws Exception {
    try(var controller=Robolectric.buildActivity(FamilyActivity.class).setup()) {
      FamilyActivity a=controller.get();
      a.artworkFetcher=(uri,provider,image)->new byte[0];
      String url="https://www.bbc.co.uk/iplayer/episode/p00xf4z2";
      var item=new org.json.JSONObject().put("url",url).put("title","Monarch of the Glen S2E5")
          .put("owners",new org.json.JSONArray()).put("autoCover",false);
      a.lib.shows.put(item);
      assertTrue(a.lib.save(a));
      String before=a.lib.previous;
      a.render();
      a.body.findViewWithTag(url).performClick();
      assertEquals(MainActivity.SHOWS[0].url,Shadows.shadowOf(a).getNextStartedActivity().getDataString());
      assertEquals(before,a.lib.root.toString());
      item.put("exactLink",true);
      a.render();
      a.body.findViewWithTag(url).performClick();
      assertEquals(url,Shadows.shadowOf(a).getNextStartedActivity().getDataString());
    }
  }

  @Test public void seriesMustBeUnambiguousAndSameProvider() {
    var bbc=ShowLinks.parse("www.bbc.co.uk/iplayer/episode/p1234567","A Show S1E2");
    String link="<a href='/iplayer/episodes/p7654321/a-show'>Episodes</a>";
    assertEquals(Series.BBC+"p7654321/a-show",Series.parent(bbc,link));
    assertEquals("",Series.parent(bbc,link+link.replace("7654321","7654322")));
    assertEquals("",Series.parent(bbc,link.replace("a-show","another")));
    var netflix=ShowLinks.parse("https://www.netflix.com/watch/12345678","");
    String ld="<script type='application/ld+json'>{\"@type\":\"TVEpisode\",\"partOfSeries\":{\"url\":\"/title/98765432\"}}</script>";
    assertEquals("https://www.netflix.com/title/98765432",Series.parent(netflix,ld));
    assertEquals("",Series.parent(netflix,ld.replace("/title/","https://example.org/title/")));
    assertEquals("",Series.parent(netflix,""));
    assertEquals("",Series.parent(netflix,ld.replace("partOfSeries","related")));
    var disney=ShowLinks.parse("https://www.disneyplus.com/play/test","");
    assertEquals("https://www.disneyplus.com/series/demo/id",Series.parent(disney,ld.replace("/title/98765432","/series/demo/id")));
    var prime=ShowLinks.parse(ShowLinks.PRIME+ShowLinks.GTI,"");
    assertEquals(ShowLinks.GTI,android.net.Uri.parse(prime.url).getQueryParameter("gti"));
    assertFalse(Series.candidate(prime));
  }

  private static void collectFields(android.view.View v,java.util.List<android.widget.EditText> fields) {
    if(v instanceof android.widget.EditText field) fields.add(field);
    if(v instanceof android.view.ViewGroup group)
      for(int i=0;i<group.getChildCount();i++) collectFields(group.getChildAt(i),fields);
  }

  @Test public void iPlayerPasteAndShareKeepEditableTitleAndSaveCleanLink() throws Exception {
    String url="www.bbc.co.uk/iplayer/episode/m002nzps";
    String message="The Traitors, Series 4: Episode 1: "+url+" via @bbciplayer";
    try(var controller=Robolectric.buildActivity(FamilyActivity.class).setup()) {
      FamilyActivity a=controller.get();
      a.artworkFetcher=(uri,provider,image)->new byte[0];
      for(boolean shared:new boolean[]{true,false}) {
        a.edit(-1,shared?message:"");
        var dialog=org.robolectric.shadows.ShadowAlertDialog.getLatestAlertDialog();
        var fields=new java.util.ArrayList<android.widget.EditText>();
        collectFields(dialog.getWindow().getDecorView(),fields);
        var title=fields.get(0);
        var link=fields.get(1);
        if(!shared) link.getText().replace(0,0,message);
        assertEquals("The Traitors S4E1",title.getText().toString());
        assertEquals("https://"+url,link.getText().toString());
        if(shared) { dialog.cancel(); continue; }
        title.setText("My own name");
        link.setText(message);
        assertEquals("My own name",title.getText().toString());
        dialog.getButton(-1).performClick();
        var shows=FamilyLibrary.read(a).shows;
        var last=shows.getJSONObject(shows.length()-1);
        assertTrue(last.getBoolean("autoCover"));
        assertFalse(last.has("art"));
        assertEquals("My own name",last.getString("title"));
        assertEquals("https://"+url,last.getString("url"));
      }
    }
  }

  @Test public void providerSharesWorkInBothEditorRoutes() throws Exception {
    String[][] examples={
      {"I think you’d like “Night Train” on Netflix!\nhttps://www.netflix.com/gb/title/12345678?s=1",
        "Night Train","https://www.netflix.com/gb/title/12345678"},
      {"Hey I’m watching Clarkson's Farm – Season 1. Check it out now on Prime Video!\nhttps://watch.amazon.co.uk/detail?gti="+ShowLinks.GTI+"&ref_=atv_dp_share_seas&r=web",
        "Clarkson's Farm – Season 1",ShowLinks.PRIME+ShowLinks.GTI+"&territory=GB"},
      {"Watch River: Part II on Disney+! www.disneyplus.com/browse/entity-123?ref=1",
        "River: Part II","https://www.disneyplus.com/browse/entity-123"}
    };
    try(var controller=Robolectric.buildActivity(FamilyActivity.class).setup()) {
      FamilyActivity a=controller.get();
      a.artworkFetcher=(uri,provider,image)->new byte[0];
      for(String[] example:examples) for(boolean share:new boolean[]{true,false}) {
        a.edit(-1,share?example[0]:"");
        var dialog=org.robolectric.shadows.ShadowAlertDialog.getLatestAlertDialog();
        var fields=new java.util.ArrayList<android.widget.EditText>();
        collectFields(dialog.getWindow().getDecorView(),fields);
        if(!share) fields.get(1).getText().append(example[0]);
        assertEquals(example[1],fields.get(0).getText().toString());
        assertEquals(example[2],fields.get(1).getText().toString());
        if(share) {dialog.cancel();continue;}
        fields.get(0).setText("Custom");
        fields.get(1).setText(example[0]);
        dialog.getButton(-1).performClick();
        var shows=FamilyLibrary.read(a).shows;
        var last=shows.getJSONObject(shows.length()-1);
        assertTrue(last.getBoolean("autoCover"));
        assertFalse(last.has("art"));
        assertEquals("Custom",last.getString("title"));
        assertEquals(example[2],last.getString("url"));
      }
    }
  }

  @Test public void footerUsesInstalledVersion() throws Exception {
    android.content.Context app=RuntimeEnvironment.getApplication();
    String version=app.getPackageManager().getPackageInfo(app.getPackageName(),0).versionName;
    String script=MainActivity.footerScript();
    assertEquals(version,BuildConfig.VERSION_NAME);
    assertTrue(script.contains(" v"+version+"\""));
    assertEquals("uk.homecinema.launcher.stable.family",app.getPackageName());
    assertTrue(FamilyActivity.enabled(app));
    assertTrue(script.contains("Halo v"+version));
  }

  @Test public void existingFamilyLibraryAndPreferencesSurviveLaunch() throws Exception {
    android.content.Context app=RuntimeEnvironment.getApplication();
    String id=java.util.UUID.randomUUID().toString();
    FamilyLibrary old=FamilyLibrary.read(app);
    old.people.put(new org.json.JSONObject().put("id",id).put("name","Test viewer"));
    old.root.put("active",id);
    old.shows.getJSONObject(0).put("title","Saved programme");
    String json=old.root.toString();
    var prefs=app.getSharedPreferences("family",0);
    prefs.edit().putString("library",json).putBoolean("showsFirst",true).commit();
    var before=prefs.getAll();
    try (var controller=Robolectric.buildActivity(FamilyActivity.class).setup()) {
      FamilyActivity a=controller.get();
      a.artworkFetcher=(uri,provider,image)->new byte[0];
      assertEquals("Test viewer",a.lib.active().getString("name"));
      assertEquals("Saved programme",a.lib.shows.getJSONObject(0).getString("title"));
      a.render();
    }
    assertEquals(before,prefs.getAll());
  }

  @Test public void backLeavesManagementOnSameShelf() {
    try (var controller=Robolectric.buildActivity(FamilyActivity.class).setup()) {
      FamilyActivity a=controller.get();
      a.artworkFetcher=(uri,provider,image)->new byte[0];
      a.filter=3;
      a.manage=true;
      a.render();
      a.onBackPressed();
      assertFalse(a.isFinishing());
      assertFalse(a.manage);
      assertEquals(3,a.filter);
      assertTrue(a.body.getChildCount()>0);
    }
  }

  @Test public void viewerButtonFollowsRenderedSnapshotWithoutReloadingStorage() throws Exception {
    try (var controller=Robolectric.buildActivity(FamilyActivity.class).setup()) {
      FamilyActivity a=controller.get();
      a.artworkFetcher=(uri,provider,image)->new byte[0];
      String id=java.util.UUID.randomUUID().toString();
      a.lib.people.put(new org.json.JSONObject().put("id",id).put("name","Test viewer"));
      a.lib.root.put("active",id);
      for(int i=0;i<5;i++){
        a.filter=i;
        a.render();
        android.view.ViewGroup top=(android.view.ViewGroup)a.body.getChildAt(2);
        assertEquals("Test viewer ▾",((android.widget.Button)top.getChildAt(0)).getText().toString());
      }
      assertEquals("Family ▾",FamilyActivity.viewer(a));
    }
  }
}
