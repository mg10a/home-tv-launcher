package uk.homecinema.launcher;

import android.content.*;
import android.content.pm.*;
import org.junit.Test;
import org.junit.runner.RunWith;
import org.robolectric.*;
import org.robolectric.annotation.Config;
import static org.junit.Assert.*;

@RunWith(RobolectricTestRunner.class)
@Config(sdk=28)
public class PickerTest {
  private PickerScan<String> picker() {
    PickerScan<String> scan=new PickerScan<>("Example");
    scan.visit("Who’s watching?",null,false,null);
    scan.visit(null,"Example",false,"button");
    return scan;
  }
  @Test public void exactLabelOnlyAndNoStoredNames() {
    PickerScan<String> scan=picker();
    assertTrue(scan.ready());
    assertFalse(scan.summary().contains("Example"));
    scan.visit("Example",null,false,"another");
    assertFalse(scan.ready());
    assertTrue(scan.summary().contains("ambiguous"));
  }
  @Test public void failClosed() {
    for(String s:new String[]{"Enter your PIN","Password","Edit profile","Exit Kids","Sign in","Unlock"}) {
      PickerScan<String> scan=picker();
      scan.visit(s,null,false,null);
      assertFalse(scan.ready());
    }
    PickerScan<String> scan=picker();
    scan.visit(null,null,true,null);
    assertFalse(scan.ready());
    scan=picker(); scan.incomplete=true;
    assertFalse(scan.ready());
  }
  @Test public void noSubstringsOrUnrecognisedScreens() {
    PickerScan<String> scan=new PickerScan<>("Example");
    scan.visit("Example",null,false,"button");
    assertFalse(scan.ready());
    scan=new PickerScan<>("Example");
    scan.visit("Choose a profile",null,false,null);
    scan.visit("Example Kids",null,false,"button");
    scan.visit("example",null,false,"button");
    assertFalse(scan.ready());
    scan.visit("Example",null,false,null);
    assertFalse(scan.ready());
  }
  @Test public void providerMappingAndOffByDefault() {
    Context c=RuntimeEnvironment.getApplication();
    for(int i=0;i<4;i++) {
      String service=ShowLinks.SERVICES[i];
      assertEquals(i,ProfileService.index(service));
      ProfileService.launched(c,service,ProfileService.PACKAGES[i]);
      assertFalse(ProfileService.prefs(c).contains("result"+i));
    }
    assertEquals(-1,ProfileService.index("YouTube"));
  }
  @Test public void serviceOnlyInFamilyAndProtectedByAndroid() throws Exception {
    Context c=RuntimeEnvironment.getApplication();
    try {
      ServiceInfo service=c.getPackageManager().getServiceInfo(new ComponentName(c,ProfileService.class),0);
      assertTrue(FamilyActivity.enabled(c));
      assertEquals("android.permission.BIND_ACCESSIBILITY_SERVICE",service.permission);
    } catch(PackageManager.NameNotFoundException e) { assertFalse(FamilyActivity.enabled(c)); }
  }
  @Test public void diagnosticsPanelOpens() {
    FamilyActivity a=Robolectric.buildActivity(FamilyActivity.class).setup().get();
    a.diagnostics();
    assertTrue(a.panel.isShowing());
    assertTrue(a.details.getChildCount()>=16);
    a.panel.dismiss();
  }
}
