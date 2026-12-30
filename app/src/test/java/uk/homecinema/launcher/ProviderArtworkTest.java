package uk.homecinema.launcher;

import android.graphics.Bitmap;
import java.io.*;
import java.net.URI;
import java.util.concurrent.atomic.AtomicInteger;
import org.junit.Test;
import org.junit.runner.RunWith;
import org.robolectric.*;
import org.robolectric.annotation.Config;
import static java.nio.charset.StandardCharsets.UTF_8;
import static org.junit.Assert.*;

@RunWith(RobolectricTestRunner.class)
@Config(sdk=28)
public class ProviderArtworkTest {
  @Test public void metadataAndCacheForEveryProvider() throws Exception {
    File root=java.nio.file.Files.createTempDirectory("halo-art").toFile();
    String[][] examples={
      {"https://www.netflix.com/watch/12345678","occ-0-1.nflxso.net"},
      {ShowLinks.PRIME+ShowLinks.GTI+"&territory=GB","m.media-amazon.com"},
      {"https://www.disneyplus.com/browse/entity-test","prod-ripcut-delivery.disney-plus.net"},
      {"https://www.bbc.co.uk/iplayer/episode/m002nzps","ichef.bbci.co.uk"}
    };
    ByteArrayOutputStream out=new ByteArrayOutputStream();
    assertTrue(Bitmap.createBitmap(480,270,Bitmap.Config.ARGB_8888).compress(Bitmap.CompressFormat.PNG,90,out));
    for(String[] pair:examples) {
      AtomicInteger calls=new AtomicInteger();
      ProviderArtwork.Fetch mock=(u,i,image)->{
        calls.incrementAndGet();
        assertTrue(ProviderArtwork.allowed(u,i,image));
        if(image) {
          assertEquals(pair[1],u.getHost());
          assertEquals("a=1&b=2",u.getQuery());
          return out.toByteArray();
        }
        assertFalse(u.getPath().contains("/watch/"));
        return ("<meta name='twitter:image' content='https://invalid.example/image.jpg'>"+
          "<META content=\"https://"+pair[1]+"/poster.jpg?a=1&amp;b=2\" property='og:image'/>").getBytes(UTF_8);
      };
      assertNotNull(ArtworkCache.read(root,pair[0],mock));
      assertNotNull(ArtworkCache.read(root,pair[0],mock));
      assertEquals(2,calls.get());
    }
  }

  @Test public void rejectUnsafeDestinationsAndMissingPreviews() throws Exception {
    URI page=URI.create("https://www.netflix.com/title/12345678");
    for(String value:new String[]{"http://www.netflix.com/a","https://www.netflix.com:88/a",
        "https://x@www.netflix.com/a","https://netflix.com.example.org/a","https://127.0.0.1/a",
        "https://m.media-amazon.com/a","https://notnetflix.com/a"}) {
      assertFalse(ProviderArtwork.allowed(URI.create(value),0,false));
      assertNull(ProviderArtwork.preview(page,0,"<meta property='og:image' content='"+value+"'>"));
    }
    assertNull(ProviderArtwork.lookup(page.toString(),(uri,i,image)->"no cover".getBytes(UTF_8)));
    assertNull(ProviderArtwork.lookup(page+"?token=drop",(uri,i,image)->{throw new AssertionError();}));
    assertEquals("https://a.nflxso.net/a.jpg",ProviderArtwork.preview(page,0,
      "<meta name='twitter:image' content='//a.nflxso.net/a.jpg'>").toString());
    assertThrows(IOException.class,()->ProviderArtwork.read(new ByteArrayInputStream(new byte[50]),20,true));
    assertEquals(20,ProviderArtwork.read(new ByteArrayInputStream(new byte[50]),20,false).length);
  }
}
