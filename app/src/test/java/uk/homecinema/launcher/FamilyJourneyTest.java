package uk.homecinema.launcher;

import org.junit.Test;
import org.junit.runner.RunWith;
import org.robolectric.*;
import org.robolectric.annotation.Config;
import static org.junit.Assert.*;

@RunWith(RobolectricTestRunner.class)
@Config(sdk=28)
public class FamilyJourneyTest {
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
        assertEquals("My own name",last.getString("title"));
        assertEquals("https://"+url,last.getString("url"));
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
