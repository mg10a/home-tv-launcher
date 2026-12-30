package uk.homecinema.launcher;

import android.content.Context;
import org.json.*;
import org.junit.Test;
import org.junit.runner.RunWith;
import org.robolectric.*;
import org.robolectric.annotation.Config;
import static org.junit.Assert.*;

@RunWith(RobolectricTestRunner.class)
@Config(sdk=28)
public class FamilyTest {
  @Test public void shareBoundaries() {
    String link="www.netflix.com/title/12345678";
    assertEquals("Camp",ShowLinks.suggestedTitle("Check out Camp on Netflix! "+link,ShowLinks.parse(link,"")));
    assertEquals("",ShowLinks.suggestedTitle(link,ShowLinks.parse(link,"")));
    assertEquals("",ShowLinks.suggestedTitle("One "+link+" two "+link,ShowLinks.parse(link,"")));
    assertNull(ShowLinks.parse("evil."+link,""));
    assertNull(ShowLinks.parse("http://"+link,""));
    assertNull(ShowLinks.parse("www.disneyplus.com.evil.example/browse/entity-123",""));
  }

  @Test public void bbcShareWithoutScheme() {
    String bare="www.bbc.co.uk/iplayer/episode/m002nzps";
    String message="The Traitors, Series 4: Episode 1: "+bare+" via @bbciplayer";
    for(String input:new String[]{bare,message,message.replace(": www",":\nwww"),"https://"+bare+"?ref=test"}) {
      MainActivity.Programme show=ShowLinks.parse(input,"My title");
      assertEquals("https://"+bare,show.url);
      assertEquals("My title",show.title);
    }
    assertEquals("The Traitors S4E1",ShowLinks.suggestedTitle(message,ShowLinks.parse(message,"")));
    for(String bad:new String[]{"http://"+bare,"evil."+bare,"https://example.org/"+bare,
        "www.bbc.co.uk.example.org/iplayer/episode/m002nzps",bare+"/../bad",bare+"x"})
      assertNull(ShowLinks.parse(bad,""));
  }

  @Test public void defaultsAndPrimeIsolation() {
    Context c=RuntimeEnvironment.getApplication();
    FamilyLibrary lib=FamilyLibrary.read(c);
    assertEquals(3,lib.shows.length());
    for(int i=0;i<3;i++) {
      JSONObject item=lib.shows.optJSONObject(i);
      assertTrue(lib.visible(item));
      assertEquals(MainActivity.SHOWS[i].title,item.optString("title"));
    }
    assertEquals(ShowLinks.PRIME+ShowLinks.GTI+"&territory=GB",lib.shows.optJSONObject(1).optString("url"));
    String other="amzn1.dv.gti.01234567-1234-1234-1234-123456789abc";
    MainActivity.Programme parsed=ShowLinks.parse("Watch https://watch.amazon.co.uk/detail?gti="+other+"&ref_=abc","Other");
    assertEquals(ShowLinks.PRIME+other+"&territory=GB",ShowLinks.targets(parsed)[0]);
    assertTrue(lib.shows.optJSONObject(1).optString("url").contains(ShowLinks.GTI));
  }

  @Test public void shares() {
    assertEquals("https://www.netflix.com/title/80026226",
      ShowLinks.parse("See https://www.netflix.com/title/80026226?s=12","A").url);
    assertEquals("BBC iPlayer",ShowLinks.parse("https://www.bbc.co.uk/iplayer/episode/p00tky0j/show","B").service);
    assertEquals("Disney+",ShowLinks.parse("https://www.disneyplus.com/en-gb/browse/entity-123?ref=1","C").service);
    for(String url:new String[]{"http://www.netflix.com/title/80026226","https://netflix.com.bad/title/80026226",
        "https://bad@www.disneyplus.com/series/a/b","https://www.primevideo.com/detail/B012345678",
        "https://www.bbc.co.uk/iplayer/episode/../../wrong"})
      assertNull(ShowLinks.parse(url,""));
  }

  @Test public void roundTrip() throws Exception {
    FamilyLibrary lib=FamilyLibrary.read(RuntimeEnvironment.getApplication());
    String id=java.util.UUID.randomUUID().toString();
    lib.people.put(new JSONObject().put("name","Example").put("id",id).put("Netflix","Other"));
    JSONObject item=lib.shows.getJSONObject(0);
    item.getJSONArray("owners").put(id);
    assertFalse(lib.visible(item));
    lib.root.put("active",id);
    assertTrue(lib.visible(item));
    item.put("hidden",true);
    FamilyLibrary copy=new FamilyLibrary(lib.root.toString());
    assertFalse(copy.visible(copy.shows.getJSONObject(0)));
    assertTrue(copy.visible(copy.shows.getJSONObject(1)));
    assertEquals("Other",copy.active().getString("Netflix"));
  }

  @Test public void competingSharesCannotEraseSavedLibrary() throws Exception {
    Context c=RuntimeEnvironment.getApplication();
    FamilyLibrary first=FamilyLibrary.read(c), second=FamilyLibrary.read(c);
    first.shows.getJSONObject(0).put("hidden",true);
    assertTrue(first.save(c));
    assertTrue(second.changed(c));
    assertFalse(second.save(c));
    assertTrue(FamilyLibrary.read(c).shows.getJSONObject(0).getBoolean("hidden"));
    c.getSharedPreferences("family",0).edit().clear().commit();
  }

  @Test public void libraryOpens() {
    FamilyActivity a=Robolectric.buildActivity(FamilyActivity.class).setup().get();
    assertTrue(a.body.getChildCount()>3);
  }

  @Test public void recentIsPerViewerAndRespectsVisibility() throws Exception {
    Context c=RuntimeEnvironment.getApplication();
    FamilyLibrary lib=FamilyLibrary.read(c);
    String id=java.util.UUID.randomUUID().toString();
    lib.people.put(new JSONObject().put("id",id).put("name","Viewer"));
    assertEquals(java.util.Arrays.asList(2),lib.shelf(c,3));
    JSONObject show=lib.shows.getJSONObject(0);
    show.getJSONArray("owners").put(id);
    lib.root.put("active",id);
    assertEquals(java.util.Arrays.asList(0),lib.shelf(c,1));
    assertEquals(java.util.Arrays.asList(1,2),lib.shelf(c,2));
    lib.remember(c,show.getString("url"));
    lib.remember(c,show.getString("url"));
    assertEquals(java.util.Arrays.asList(0),lib.shelf(c,4));
    lib.root.put("active","");
    assertTrue(lib.shelf(c,4).isEmpty());
    lib.root.put("active",id);
    show.put("hidden",true);
    assertTrue(lib.shelf(c,4).isEmpty());
    lib.clearRecent(c);
    assertEquals(0,lib.recent(c).length());
  }

  @Test public void releaseContainsNoServices() throws Exception {
    Context c=RuntimeEnvironment.getApplication();
    android.content.pm.PackageInfo info=c.getPackageManager().getPackageInfo(c.getPackageName(),
      android.content.pm.PackageManager.GET_SERVICES);
    assertTrue(info.services==null || info.services.length==0);
  }

  @Test public void bundledArtHasAllThreePanels() {
    Context c=RuntimeEnvironment.getApplication();
    for(int i=0;i<3;i++) assertTrue(Covers.get(c,i).getWidth()>Covers.get(c,i).getHeight());
  }
}
