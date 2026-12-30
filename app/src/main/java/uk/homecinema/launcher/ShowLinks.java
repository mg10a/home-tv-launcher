package uk.homecinema.launcher;

import android.net.Uri;
import java.util.regex.*;

final class ShowLinks {
  static final String[] SERVICES={"Netflix","Prime Video","Disney+","BBC iPlayer"};
  static String[] packagesFor(String service) {
    for(MainActivity.Programme p:MainActivity.SHOWS) if(service.equals(p.service)) return p.packages;
    return "Disney+".equals(service)?new String[]{"com.disney.disneyplus"}:new String[0];
  }
  static final String GTI="amzn1.dv.gti.e1255a8e-97c3-421d-b4ef-189178a4fc3b";
  static final String PRIME="https://app.primevideo.com/detail?gti=";
  private static final Pattern URL=Pattern.compile("https://[^\\s<>]+");

  static MainActivity.Programme parse(String text,String title) {
    if(text==null || text.length()>8192) return null;
    Matcher m=URL.matcher(text);
    while(m.find()) {
      String raw=m.group();
      Uri uri=Uri.parse(raw);
      String h=uri.getEncodedAuthority(), p=uri.getEncodedPath();
      if(h==null || p==null || raw.contains("\\")) continue;
      if(h.matches("(www[.])?netflix[.]com") &&
          p.matches("/([a-z]{2}(-[a-z]{2})?/)?(title|watch)/[0-9]{5,12}/?"))
        return new MainActivity.Programme(title,SERVICES[0],"https://www.netflix.com"+p,MainActivity.SHOWS[2].packages);
      if(h.matches("(www[.])?bbc[.](co[.]uk|com)") &&
          p.matches("/iplayer/(episodes?|series)/[a-z0-9]{8}(/[a-zA-Z0-9_-]+)?/?"))
        return new MainActivity.Programme(title,SERVICES[3],"https://www.bbc.co.uk"+p,MainActivity.SHOWS[0].packages);
      if(h.matches("(www[.])?disneyplus[.]com") &&
          p.matches("/([a-z]{2}(-[a-z]{2})?/)?(browse/|play/|movies/|series/|video/|content/)[a-zA-Z0-9_-]+(/[a-zA-Z0-9_-]+){0,3}/?"))
        return new MainActivity.Programme(title,SERVICES[2],"https://www.disneyplus.com"+p,"com.disney.disneyplus");
      String id=PrimeShareActivity.titleId(raw);
      if("0SHGKA0J8D4G01ZGD647627NEJ".equals(id)) id=GTI;
      if(id!=null && id.matches("amzn1[.]dv[.]gti[.][a-fA-F0-9]{8}(-[a-fA-F0-9]{4}){3}-[a-fA-F0-9]{12}"))
        return new MainActivity.Programme(title,SERVICES[1],PRIME+id+"&territory=GB",MainActivity.PRIME.packages);
    }
    return null;
  }

  static String[] targets(MainActivity.Programme show) {
    if(!show.url.startsWith(PRIME)) return new String[]{show.url};
    String id=Uri.parse(show.url).getQueryParameter("gti");
    return PrimeShareActivity.targets(id);
  }
}
