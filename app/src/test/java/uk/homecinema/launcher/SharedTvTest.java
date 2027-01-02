package uk.homecinema.launcher;

import android.content.*;
import java.util.*;
import org.json.*;
import org.junit.*;
import org.junit.runner.RunWith;
import org.robolectric.*;
import org.robolectric.annotation.Config;
import static org.junit.Assert.*;

@RunWith(RobolectricTestRunner.class)
@Config(sdk=28)
public class SharedTvTest {
  private Context context;
  private FamilyLibrary lib;
  private final Map<String,Integer> ids=new HashMap<>();
  private final String person=UUID.randomUUID().toString();
  @Before public void setup() throws Exception{
    context=RuntimeEnvironment.getApplication();
    context.getSharedPreferences("family",0).edit().clear().commit();
    lib=FamilyLibrary.read(context);
    lib.people.put(new JSONObject().put("id",person).put("name","Test viewer"));
    lib.shows.getJSONObject(0).put("owners",new JSONArray().put(person));
    lib.shows.getJSONObject(1).put("hidden",true);
    lib.shows.getJSONObject(2).put("kids",true);
  }
  private JSONObject page(int filter) throws Exception {
    ids.clear();
    return SharedTv.page(lib,context,new JSONObject().put("request",3).put("filter",filter)
        .put("cols",4).put("rows",2),ids);
  }
  @Test public void visibleOnlyAndEphemeral() throws Exception {
    String before=lib.root.toString();
    JSONObject data=page(1);
    assertEquals(0,data.getInt("filter"));
    assertEquals(Collections.singleton(2),new HashSet<>(ids.values()));
    String first=ids.keySet().iterator().next();
    lib.root.put("active",person);
    assertEquals("Test viewer ▾",page(1).getString("viewer"));
    assertEquals(Collections.singleton(0),new HashSet<>(ids.values()));
    assertFalse(ids.containsKey(first));
    for(int kind:new int[]{0,1,2,3,4}){
      String output=page(kind).toString();
      assertFalse(output.contains(person));
      assertFalse(output.contains("https:"));
      assertFalse(output.contains("owners"));
      assertFalse(ids.containsValue(1));
      if(kind==2||kind==3)assertEquals(Collections.singleton(2),new HashSet<>(ids.values()));
    }
    lib.root.put("active","");
    assertEquals(before,lib.root.toString());
  }
  @Test public void recentsFollowViewerAndExcludeHiddenShows() throws Exception {
    lib.root.put("active",person);
    for(int i=0;i<3;i++)lib.remember(context,lib.shows.getJSONObject(i).getString("url"));
    JSONArray both=page(0).getJSONArray("shelves");
    assertEquals(2,both.length());
    assertEquals(4,both.getJSONObject(0).getInt("kind"));
    assertEquals(2,both.getJSONObject(0).getJSONArray("items").length());
    lib.root.put("active","");
    assertEquals(1,page(0).getJSONArray("shelves").length());
    page(4);assertTrue(ids.isEmpty());
  }
  @Test public void paginationBoundsAndLastPage() throws Exception {
    for(int i=0;i<100;i++)lib.shows.put(lib.shows.getJSONObject(2));
    JSONObject query=new JSONObject().put("request",1).put("rows",999).put("cols",999);
    SharedTv.page(lib,context,query,ids);
    assertEquals(18,ids.size());
    ids.clear();
    JSONObject last=SharedTv.page(lib,context,query.put("page",1000),ids)
      .getJSONArray("shelves").getJSONObject(0);
    assertEquals(5,last.getInt("page"));
    assertEquals(11,ids.size());
  }
  @Test public void managementReturnsDirectlyToWebView(){
    Intent intent=new Intent().putExtra(TvPage.CONFIG,"{}").putExtra("sharedEditor","manage");
    var host=Robolectric.buildActivity(FamilyActivity.class,intent).setup();
    assertTrue(host.get().manage);
    host.get().onBackPressed();
    assertTrue(host.get().isFinishing());
    host.pause().stop().destroy();
  }
}
