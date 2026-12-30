package uk.homecinema.launcher;

import android.content.Context;
import android.content.SharedPreferences;
import android.os.*;
import android.text.Html;
import android.util.LruCache;
import java.io.*;
import java.net.URI;
import java.util.*;
import java.util.concurrent.*;
import java.util.function.Consumer;
import java.util.regex.*;
import org.json.*;
import static java.nio.charset.StandardCharsets.UTF_8;

/** Resolve a launch destination without changing the saved link, artwork key or recent history. */
final class Series {
  static final String BBC="https://www.bbc.co.uk/iplayer/episodes/";
  static final String TRAITORS=BBC+"p0db9b2t/the-traitors";
  static String known(MainActivity.Programme p) {
    if(p.url.matches("https://www\\.bbc\\.co\\.uk/iplayer/episode/p00xf4z2(/.*)?")) return MainActivity.SHOWS[0].url;
    if(p.url.matches("https://www\\.bbc\\.co\\.uk/iplayer/episode/m002nzps(/.*)?")) return TRAITORS;
    return "";
  }

  static String localName(MainActivity.Programme p) {
    if(p.url.matches("https://www\\.netflix\\.com/([a-z]{2}(-[a-z]{2})?/)?title/80026226/?"))
      return MainActivity.SHOWS[2].title;
    if(p.url.equals(ShowLinks.PRIME+ShowLinks.GTI+"&territory=GB")) return MainActivity.PRIME.title;
    String parent=known(p);
    if(parent.equals(TRAITORS) || p.url.equals(TRAITORS)) return "The Traitors";
    if(!parent.isEmpty() || p.url.equals(MainActivity.SHOWS[0].url)) return MainActivity.SHOWS[0].title;
    return "";
  }

  static boolean candidate(MainActivity.Programme p) {
    return p.url.contains("/iplayer/episode/") || p.url.contains("/watch/") ||
      p.url.matches("https://www\\.disneyplus\\.com/(?:[a-z]{2}(?:-[a-z]{2})?/)?(?:play|video|content|browse)/.*")
      || (p.url.startsWith(ShowLinks.PRIME) && !p.url.equals(ShowLinks.PRIME+ShowLinks.GTI+"&territory=GB"));
  }

  static String seriesName(String name) {
    return name.replaceFirst("(?i)\\s+(?:S\\d{1,3}E\\d{1,4}|[–-]\\s*Season \\d{1,3})$","");
  }

  static MainActivity.Programme validate(MainActivity.Programme p,String raw) {
    if(raw.isEmpty() || raw.length()>2048 || raw.matches("(?s).*\\s.*")) return null;
    URI u;
    try { u=URI.create(p.url).resolve(raw); } catch(IllegalArgumentException e) { return null; }
    int provider=Arrays.asList(ShowLinks.SERVICES).indexOf(p.service);
    if(!ProviderArtwork.allowed(u,provider,false)) return null;
    MainActivity.Programme dest=ShowLinks.parse(u.toString(),p.title);
    if(dest==null || !dest.service.equals(p.service) || dest.url.equals(p.url)) return null;
    if(dest.url.startsWith(BBC) || dest.url.startsWith(ShowLinks.PRIME)
        || dest.url.contains("/title/") || dest.url.contains("/series/") || dest.url.contains("/browse/")) return dest;
    return null;
  }

  private static final Pattern LD=Pattern.compile("(?is)<script\\b[^>]{0,512}application/ld\\+json[^>]{0,128}>(.*?)</script>");
  private static final Pattern BBC_LINK=Pattern.compile("href=[\"']((?:https://www\\.bbc\\.co\\.uk)?/iplayer/episodes/[a-z0-9]{8}/([a-zA-Z0-9_-]+))[/#?\"']");
  static String parent(MainActivity.Programme p,String html) {
    Set<String> matches=new HashSet<>();
    Matcher scripts=LD.matcher(html);
    while(scripts.find()) {
      try {
        String json=scripts.group(1);
        if(!json.contains("partOfSeries") || json.length()>65536) continue;
        int containers=0;
        for(int i=0;i<json.length();i++) if(json.charAt(i)=='{' || json.charAt(i)=='[') containers++;
        if(containers>100) continue;
        JSONObject episode=new JSONObject(json);
        if(!episode.optString("@type").matches("TVEpisode|TVSeason|Episode")) continue;
        JSONObject series=episode.optJSONObject("partOfSeries");
        if(series==null) continue;
        MainActivity.Programme result=validate(p,series.optString("url",series.optString("@id","")));
        if(result!=null) matches.add(result.url);
      } catch(JSONException ignored) {}
    }
    if(matches.isEmpty() && p.url.contains("/iplayer/episode/")) {
      String slug=seriesName(p.title).toLowerCase(Locale.ROOT).replace("'","").replace("’","")
          .replaceAll("[^a-z0-9]+","-").replaceAll("^-|-$","");
      Matcher links=BBC_LINK.matcher(html);
      while(links.find()) if(slug.equals(links.group(2))) {
        MainActivity.Programme result=validate(p,links.group(1));
        if(result!=null) matches.add(result.url);
      }
    }
    return matches.size()==1?matches.iterator().next():"";
  }

  static String title(String html) {
    Matcher tags=ProviderArtwork.META.matcher(html);
    String name="";
    while(tags.find()) {
      Matcher attr=ProviderArtwork.ATTR.matcher(tags.group(1));
      String key="",value="";
      while(attr.find()) {
        String field=attr.group(2)==null?attr.group(3):attr.group(2);
        if("content".equalsIgnoreCase(attr.group(1))) value=field;
        else key=field;
      }
      if("og:title".equalsIgnoreCase(key)) { name=value; break; }
    }
    if(name.isEmpty()) {
      Matcher tag=Pattern.compile("(?is)<title>([^<>]{1,250})</title>").matcher(html);
      if(tag.find()) name=tag.group(1);
    }
    if(name.length()>300 || name.contains("<")) return "";
    name=Html.fromHtml(name,0).toString().trim().replaceAll("\\s+"," ")
        .replaceFirst("(?i)^BBC iPlayer - ","").replaceFirst("(?i)^Prime Video: ","");
    if(name.matches("(?i).*\\s[|–-]\\sNetflix.*")) name=name.replaceFirst("(?i)^Watch ","");
    name=name.replaceFirst("(?i)\\s+[|–-]\\s+(?:Netflix(?: Official Site)?|Disney\\+|Prime Video|BBC iPlayer)$","").trim();
    if(name.length()>100 || name.matches("(?i)(Netflix|Disney\\+|Prime Video|BBC iPlayer|Sign in|Log in|Access denied|Page not found|.*https?://.*)")) return "";
    return name;
  }

  // Share the public HTML with the cover lookup. Never cache image bodies here.
  private static final LruCache<String,byte[]> pages=new LruCache<String,byte[]>(2*1024*1024) {
    protected int sizeOf(String key,byte[] bytes) { return Math.max(1024,bytes.length); }
  };
  private static final LruCache<String,Long> freshUntil=new LruCache<>(128);
  private static final Object[] locks={new Object(),new Object(),new Object(),new Object()};
  static byte[] page(URI uri,int provider,ProviderArtwork.Fetch fetch) throws IOException {
    if(!ProviderArtwork.allowed(uri,provider,false)) throw new IOException("Unknown host");
    if(fetch!=NETWORK) return fetch.get(uri,provider,false);
    String key=uri.toString();
    synchronized(locks[key.hashCode()&3]) {
      byte[] bytes=pages.get(key);
      Long expires=freshUntil.get(key);
      if(bytes==null || expires==null || expires<=SystemClock.elapsedRealtime()) {
        bytes=fetch.get(uri,provider,false);
        pages.put(key,bytes);
        freshUntil.put(key,SystemClock.elapsedRealtime()+300000L);
      }
      return bytes;
    }
  }
  static final ProviderArtwork.Fetch NETWORK=ProviderArtwork::fetch;
  private static final ThreadPoolExecutor pool=new ThreadPoolExecutor(1,1,15,TimeUnit.SECONDS,new ArrayBlockingQueue<>(64));
  // A new paste must not queue behind a whole shelf of slow episode pages.
  private static final ThreadPoolExecutor names=new ThreadPoolExecutor(1,1,15,TimeUnit.SECONDS,new ArrayBlockingQueue<>(4));
  static { pool.allowCoreThreadTimeOut(true); names.allowCoreThreadTimeOut(true); }
  private static final Handler ui=new Handler(Looper.getMainLooper());
  private static final LruCache<String,Long> failures=new LruCache<>(128);
  static void resolve(Context context,MainActivity.Programme p,boolean forName,ProviderArtwork.Fetch fetch,Consumer<String> done) {
    String local=forName?localName(p):known(p);
    if(!local.isEmpty()) { done.accept(local); return; }
    Context app=context.getApplicationContext();
    String key=(forName?"name:":"series:")+p.url+(forName?"":"\n"+p.title);
    try {
      (forName?names:pool).execute(()->{
        String answer="";
        try {
          SharedPreferences cache=app.getSharedPreferences("seriesLinks",0);
          String id=UUID.nameUUIDFromBytes(key.getBytes(UTF_8)).toString();
          String cached=forName?"":cache.getString(id,"");
          Long retry=failures.get(key);
          MainActivity.Programme saved=validate(p,cached);
          if(saved!=null) answer=saved.url;
          else if(retry==null || retry<=SystemClock.elapsedRealtime()) {
            failures.remove(key);
            int provider=Arrays.asList(ShowLinks.SERVICES).indexOf(p.service);
            URI uri=ProviderArtwork.pageUri(p.url,provider);
            String html=new String(page(uri,provider,fetch),UTF_8);
            answer=forName?title(html):parent(p,html);
            if(!forName && !answer.isEmpty()) {
              SharedPreferences.Editor edit=cache.edit();
              Map<String,?> entries=cache.getAll();
              if(entries.size()>=100) edit.remove(entries.keySet().iterator().next());
              edit.putString(id,answer).apply();
            }
          }
        } catch(IOException | RuntimeException ignored) {}
        if(answer.isEmpty() && failures.get(key)==null) failures.put(key,SystemClock.elapsedRealtime()+300000L);
        String result=answer;
        ui.post(()->done.accept(result));
      });
    } catch(RejectedExecutionException full) { done.accept(""); }
  }
}
