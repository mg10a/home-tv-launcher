package uk.homecinema.launcher;

import org.junit.Test;
import org.junit.runner.RunWith;
import org.robolectric.*;
import org.robolectric.annotation.Config;
import static org.junit.Assert.*;

@RunWith(RobolectricTestRunner.class)
@Config(sdk=28)
public class FamilyJourneyTest {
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
}
