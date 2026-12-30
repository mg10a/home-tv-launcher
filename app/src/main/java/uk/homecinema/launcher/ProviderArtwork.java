package uk.homecinema.launcher;

import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import java.io.*;
import java.net.*;
import java.util.*;
import java.util.regex.*;
import javax.net.ssl.HttpsURLConnection;
import static java.nio.charset.StandardCharsets.UTF_8;

/** Public previews only. No WebView, JavaScript, household session or third-party search. */
final class ProviderArtwork {
  interface Fetch { byte[] get(URI uri, int provider, boolean image) throws IOException; }
  private static final String[][] PAGES={
    {"www.netflix.com","netflix.com"},
    {"app.primevideo.com","www.primevideo.com","primevideo.com","watch.amazon.co.uk","watch.amazon.com","www.amazon.co.uk","www.amazon.com"},
    {"www.disneyplus.com","disneyplus.com"},
    {"www.bbc.co.uk","bbc.co.uk","www.bbc.com","bbc.com"}
  };
  private static final String[][] IMAGES={
    {"nflximg.net","nflximg.com","nflxso.net","netflix.com","netflix.net"},
    {"media-amazon.com","ssl-images-amazon.com","images-amazon.com","primevideo.com"},
    {"disney-plus.net","disneyplus.com","dssedge.com","disney.com","disney.go.com","disney-plus.com","bamgrid.com"},
    {"bbci.co.uk","bbc.co.uk","bbc.com"}
  };
  static boolean allowed(URI u,int provider,boolean image) {
    if(provider<0 || provider>=PAGES.length || !"https".equalsIgnoreCase(u.getScheme()) ||
        u.getHost()==null || u.getRawUserInfo()!=null || u.getPort()!=-1 || u.toString().length()>4096) return false;
    String host=u.getHost().toLowerCase(Locale.ROOT);
    for(String domain:(image?IMAGES:PAGES)[provider])
      if(host.equals(domain) || (image && host.endsWith("."+domain))) return true;
    return false;
  }

  static byte[] read(InputStream in,int max,boolean image) throws IOException {
    ByteArrayOutputStream out=new ByteArrayOutputStream();
    byte[] buf=new byte[8192];
    while(out.size()<max) {
      int n=in.read(buf,0,Math.min(buf.length,max-out.size()));
      if(n<0) return out.toByteArray();
      out.write(buf,0,n);
    }
    if(image && in.read()!=-1) throw new IOException("Image too large");
    return out.toByteArray();
  }

  static byte[] fetch(URI url,int provider,boolean image) throws IOException {
    for(int redirects=0;redirects<=3 && allowed(url,provider,image);redirects++) {
      HttpsURLConnection c=(HttpsURLConnection)url.toURL().openConnection();
      try {
        c.setInstanceFollowRedirects(false);
        c.setUseCaches(false);
        c.setConnectTimeout(3500);
        c.setReadTimeout(4500);
        c.setRequestProperty("Accept",image?"image/jpeg, image/png, image/webp":"text/html");
        int status=c.getResponseCode();
        if(status==301 || status==302 || status==303 || status==307 || status==308) {
          String location=c.getHeaderField("Location");
          if(location==null) break;
          url=url.resolve(location);
          continue;
        }
        String type=c.getContentType();
        if(status!=200 || type==null || !type.toLowerCase(Locale.ROOT).startsWith(image?"image/":"text/html"))
          break;
        try(InputStream in=c.getInputStream()) {
          return read(in,image?3*1024*1024:512*1024,image);
        }
      } finally { c.disconnect(); }
    }
    throw new IOException("Preview unavailable");
  }

  static final Pattern META=Pattern.compile("(?i)<meta\\s+([^<>]{1,8192})>");
  static final Pattern ATTR=Pattern.compile(
      "(?i)\\b(property|name|content)\\s*=\\s*(?:\"([^\"]*)\"|'([^']*)')");
  static URI preview(URI page,int provider,String html) {
    Matcher tags=META.matcher(html);
    URI fallback=null;
    while(tags.find()) {
      Matcher attr=ATTR.matcher(tags.group(1));
      String key="",value="";
      while(attr.find()) {
        String field=attr.group(2)==null?attr.group(3):attr.group(2);
        if("content".equalsIgnoreCase(attr.group(1))) value=field;
        else key=field.toLowerCase(Locale.ROOT);
      }
      if(!key.matches("og:image(:url|:secure_url)?|twitter:image(:src)?") || value.isEmpty()) continue;
      try {
        URI u=page.resolve(value.trim().replace("&amp;","&").replace("&#38;","&"));
        if(!allowed(u,provider,true) || u.getPath().toLowerCase(Locale.ROOT).matches(".*[/_-](logo|favicon|placeholder)[._-].*")) continue;
        if(key.startsWith("og:")) return u;
        fallback=u;
      } catch(IllegalArgumentException ignored) {}
    }
    return fallback;
  }

  static Bitmap thumbnail(byte[] bytes) throws IOException {
    BitmapFactory.Options o=new BitmapFactory.Options();
    o.inJustDecodeBounds=true;
    BitmapFactory.decodeByteArray(bytes,0,bytes.length,o);
    if(o.outWidth<120 || o.outHeight<80 || o.outWidth>8192 || o.outHeight>8192 ||
        (long)o.outWidth*o.outHeight>24000000) throw new IOException("Invalid preview");
    o.inJustDecodeBounds=false;
    o.inSampleSize=1;
    while(Math.max(o.outWidth,o.outHeight)/o.inSampleSize>640) o.inSampleSize*=2;
    Bitmap b=BitmapFactory.decodeByteArray(bytes,0,bytes.length,o);
    if(b==null) throw new IOException("Unreadable preview");
    return b;
  }

  static URI pageUri(String url,int provider) {
    if(provider==0) url=url.replace("/watch/","/title/");
    if(provider==1) url=url.replace("https://app.primevideo.com/","https://www.primevideo.com/");
    return URI.create(url);
  }

  static Bitmap lookup(String url,Fetch fetcher) throws IOException {
    MainActivity.Programme show=ShowLinks.parse(url,"");
    if(show==null || !url.equals(show.url)) return null;
    int provider=Arrays.asList(ShowLinks.SERVICES).indexOf(show.service);
    URI page=pageUri(url,provider);
    if(!allowed(page,provider,false)) return null;
    URI image=preview(page,provider,new String(Series.page(page,provider,fetcher),UTF_8));
    return image==null?null:thumbnail(fetcher.get(image,provider,true));
  }
}
