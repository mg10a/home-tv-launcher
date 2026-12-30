package uk.homecinema.launcher;

import org.junit.Test;
import org.junit.runner.RunWith;
import org.robolectric.*;
import org.robolectric.annotation.Config;
import static org.junit.Assert.*;

@RunWith(RobolectricTestRunner.class)
@Config(sdk=28)
public class FamilyJourneyTest {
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
      assertEquals("Test viewer",a.lib.active().getString("name"));
      assertEquals("Saved programme",a.lib.shows.getJSONObject(0).getString("title"));
      a.render();
    }
    assertEquals(before,prefs.getAll());
  }

  @Test public void backLeavesManagementOnSameShelf() {
    try (var controller=Robolectric.buildActivity(FamilyActivity.class).setup()) {
      FamilyActivity a=controller.get();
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
