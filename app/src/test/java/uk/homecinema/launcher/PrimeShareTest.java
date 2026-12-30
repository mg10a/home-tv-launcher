package uk.homecinema.launcher;
import android.content.Context;
import org.junit.Test;
import org.junit.runner.RunWith;
import org.robolectric.RobolectricTestRunner;
import org.robolectric.RuntimeEnvironment;
import org.robolectric.annotation.Config;
import static org.junit.Assert.*;

@RunWith(RobolectricTestRunner.class)
@Config(sdk=28)
public class PrimeShareTest {
  @Test public void seasonOneUsesSameGtiAsAmazonShare() {
    String shared="Hey I’m watching Clarkson's Farm – Season 1. Check it out now on Prime Video!\n"
      +"https://watch.amazon.co.uk/detail?gti=amzn1.dv.gti.e1255a8e-97c3-421d-b4ef-189178a4fc3b&ref_=atv_dp_share_seas&r=web";
    Context c=RuntimeEnvironment.getApplication();
    android.content.SharedPreferences prefs=c.getSharedPreferences("shows",0);
    prefs.edit().clear().commit();
    String expected="https://app.primevideo.com/detail?gti="+PrimeShareActivity.titleId(shared)+"&territory=GB";
    assertEquals(expected,PrimeShareActivity.links(c,MainActivity.PRIME.url)[0]);
    prefs.edit().putString("clarksonTitle","0SHGKA0J8D4G01ZGD647627NEJ").commit();
    assertEquals(expected,PrimeShareActivity.links(c,MainActivity.PRIME.url)[0]);
  }
  @Test public void sharedTitleReplacesWebIdAndDropsTracking() {
    String gti="amzn1.dv.gti.12345678-1234-1234-1234-123456789abc";
    String id=PrimeShareActivity.titleId("Watch now https://watch.amazon.co.uk/detail?gti="+gti+"&ref_=share");
    assertEquals(gti,id);
    Context c=RuntimeEnvironment.getApplication();
    c.getSharedPreferences("shows",0).edit().putString("clarksonTitle",id).commit();
    assertEquals("https://app.primevideo.com/detail?gti="+gti+"&territory=GB",
      PrimeShareActivity.links(c,MainActivity.PRIME.url)[0]);
  }
  @Test public void acceptTitleOnlyFromRecognisedDomains() {
    assertEquals("0SHGKA0J8D4G01ZGD647627NEJ",PrimeShareActivity.titleId(MainActivity.PRIME.url));
    assertNull(PrimeShareActivity.titleId("https://app.primevideo.com.example.org/detail?gti=B012345678"));
    assertNull(PrimeShareActivity.titleId("https://watch.amazon.co.uk/detail?gti=B012345678%26action%3Dwatch"));
  }
}
