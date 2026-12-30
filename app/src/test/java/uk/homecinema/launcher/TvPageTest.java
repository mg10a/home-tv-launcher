package uk.homecinema.launcher;

import android.content.Intent;
import org.junit.Test;
import org.junit.runner.RunWith;
import org.robolectric.*;
import org.robolectric.annotation.Config;
import static org.junit.Assert.*;

@RunWith(RobolectricTestRunner.class)
@Config(sdk=28)
public class TvPageTest {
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
      a.onBackPressed();
      assertTrue(a.isFinishing());
      assertEquals(original,a.lib.previous);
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
}
