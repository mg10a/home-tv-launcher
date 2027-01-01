package uk.homecinema.launcher;

import static org.junit.Assert.*;
import android.content.res.AssetManager;
import android.webkit.WebResourceResponse;
import org.junit.Test;
import org.junit.runner.RunWith;
import org.robolectric.RobolectricTestRunner;
import org.robolectric.RuntimeEnvironment;
import org.robolectric.annotation.Config;

@RunWith(RobolectricTestRunner.class)
@Config(sdk=28)
public class DashboardAssetsTest {
    private static final String ROOT="https://mg10a.github.io/home-tv-launcher/";
    @Test public void retryRequiresAStallOrAnOverallDeadline(){
        assertFalse(MainActivity.offerRetry(6000,6000));
        assertTrue(MainActivity.offerRetry(9000,9000));
        assertFalse(MainActivity.offerRetry(9000,500));
        assertFalse(MainActivity.offerRetry(15000,5900));
        assertTrue(MainActivity.offerRetry(15000,6000));
        assertTrue(MainActivity.offerRetry(16000,1));
    }
    @Test public void exactStaticUrlsOnly() throws Exception {
        AssetManager assets=RuntimeEnvironment.getApplication().getAssets();
        String[] files=assets.list("halo-static");
        assertNotNull(files);
        assertTrue(files.length>0);
        for(String file:files){
            int pos=file.lastIndexOf('.');
            String url=ROOT+file.substring(0,pos)+"?v="+file.substring(pos+1);
            WebResourceResponse response=MainActivity.packagedResource(assets,url);
            assertNotNull(file,response);
            assertEquals(file.contains(".css.")?"text/css":"application/javascript",response.getMimeType());
            try(var stream=response.getData()){assertTrue(stream.read()>=0);}
            assertNull(MainActivity.packagedResource(assets,url+"-future"));
            assertNull(MainActivity.packagedResource(assets,url+"&extra=1"));
            assertNull(MainActivity.packagedResource(assets,url.replace("https:","http:")));
            assertNull(MainActivity.packagedResource(assets,url.replace("mg10a.","other.")));
        }
        for(String path:new String[]{"","index.html","?v=4.7.0","sw.js","../ha-auth.js?v=4","api/websocket","api/eufy_viewer/playback/test"})
            assertNull(MainActivity.packagedResource(assets,ROOT+path));
    }
}
