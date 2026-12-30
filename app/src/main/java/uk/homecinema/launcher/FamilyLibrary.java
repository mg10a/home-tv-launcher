package uk.homecinema.launcher;

import android.content.Context;
import android.util.Base64;
import org.json.*;
import java.util.*;

final class FamilyLibrary {
  static final int LIMIT=4*1024*1024;
  String previous;
  final JSONObject root;
  final JSONArray people, shows;

  FamilyLibrary(String json) throws JSONException {
    previous=json;
    root=new JSONObject(json);
    if(root.getInt("format")!=1) throw new JSONException("Unknown version");
    people=root.getJSONArray("people");
    shows=root.getJSONArray("shows");
    Set<String> ids=new HashSet<>();
    for(int i=0;i<people.length();i++) {
      JSONObject p=people.getJSONObject(i);
      UUID.fromString(p.getString("id"));
      if(!ids.add(p.getString("id"))) throw new JSONException("Duplicate viewer");
      check(p.getString("name"));
      for(String s:ShowLinks.SERVICES) if(p.has(s)) check(p.getString(s));
    }
    ids.add("");
    if(!ids.contains(root.getString("active"))) throw new JSONException("Missing viewer");
    for(int i=0;i<shows.length();i++) {
      JSONObject item=shows.getJSONObject(i);
      check(item.getString("title"));
      String url=item.getString("url");
      MainActivity.Programme parsed=ShowLinks.parse(url,"");
      if(parsed==null || !parsed.url.equals(url)) throw new JSONException("Invalid link");
      JSONArray owners=item.getJSONArray("owners");
      for(int k=0;k<owners.length();k++)
        if(!ids.contains(owners.getString(k)) || owners.getString(k).isEmpty())
          throw new JSONException("Missing owner");
      if(item.has("art")) {
        byte[] bytes=Base64.decode(item.getString("art"),Base64.DEFAULT);
        android.graphics.BitmapFactory.Options options=new android.graphics.BitmapFactory.Options();
        options.inJustDecodeBounds=true;
        android.graphics.BitmapFactory.decodeByteArray(bytes,0,bytes.length,options);
        if(options.outWidth<1 || options.outHeight<1 || options.outWidth>512 || options.outHeight>512)
          throw new JSONException("Invalid artwork");
      }
    }
  }

  static void check(String value) throws JSONException {
    if(value.trim().isEmpty() || value.length()>100) throw new JSONException("Invalid name");
  }

  static FamilyLibrary read(Context c) {
    try {
      String json=c.getSharedPreferences("family",0).getString("library",null);
      if(json!=null) return new FamilyLibrary(json);
      FamilyLibrary lib=new FamilyLibrary("{\"format\":1,\"active\":\"\",\"people\":[],\"shows\":[]}");
      lib.previous=null;
      for(MainActivity.Programme p:MainActivity.SHOWS)
        lib.shows.put(new JSONObject().put("title",p.title).put("owners",new JSONArray())
          .put("url",ShowLinks.parse(p.url,p.title).url));
      return lib;
    } catch(JSONException e) { throw new IllegalStateException(e); }
  }

  boolean changed(Context c) {
    return !Objects.equals(previous,c.getSharedPreferences("family",0).getString("library",null));
  }

  boolean save(Context c) {
    if(changed(c)) return false;
    String value=root.toString();
    if(value.getBytes(java.nio.charset.StandardCharsets.UTF_8).length>LIMIT) return false;
    c.getSharedPreferences("family",0).edit().putString("library",value).apply();
    previous=value;
    return true;
  }

  JSONObject active() {
    for(int i=0;i<people.length();i++) {
      JSONObject p=people.optJSONObject(i);
      if(p.optString("id").equals(root.optString("active"))) return p;
    }
    return null;
  }

  static boolean includes(JSONArray owners,String id) {
    for(int i=0;i<owners.length();i++) if(id.equals(owners.optString(i))) return true;
    return false;
  }

  static int builtIn(String url) {
    for(int i=0;i<MainActivity.SHOWS.length;i++) {
      MainActivity.Programme show=MainActivity.SHOWS[i];
      if(ShowLinks.parse(show.url,"").url.equals(url)) return i;
    }
    return -1;
  }

  // Before 4.5.3 only a manual image or a bundled cover distinguished a finished tile.
  static boolean automaticArtwork(JSONObject item,int builtIn) {
    return !item.has("art") && item.optBoolean("autoCover",builtIn<0);
  }

  static boolean kids(JSONObject item) {
    return item.optBoolean("kids",builtIn(item.optString("url"))==2);
  }

  boolean matches(JSONObject item,int filter) {
    if(!visible(item)) return false;
    boolean shared=item.optJSONArray("owners").length()==0;
    return filter==0 || (filter==1 && !shared) || (filter==2 && shared) ||
      (filter==3 && kids(item));
  }

  private String recentKey() { return "recent."+root.optString("active"); }

  JSONArray recent(Context c) {
    try { return new JSONArray(c.getSharedPreferences("family",0).getString(recentKey(),"[]")); }
    catch(JSONException e) { return new JSONArray(); }
  }

  void remember(Context c,String url) {
    JSONArray old=recent(c), next=new JSONArray().put(url);
    for(int i=0;i<old.length() && next.length()<10;i++)
      if(!url.equals(old.optString(i))) next.put(old.optString(i));
    c.getSharedPreferences("family",0).edit().putString(recentKey(),next.toString()).apply();
  }

  void clearRecent(Context c) {
    c.getSharedPreferences("family",0).edit().remove(recentKey()).apply();
  }

  List<Integer> shelf(Context c,int filter) {
    ArrayList<Integer> list=new ArrayList<>();
    if(filter==4) {
      JSONArray history=recent(c);
      for(int n=0;n<history.length();n++) {
        for(int i=0;i<shows.length();i++) {
          JSONObject show=shows.optJSONObject(i);
          if(visible(show) && history.optString(n).equals(show.optString("url"))) {
            list.add(i); break;
          }
        }
      }
    } else {
      for(int i=0;i<shows.length();i++) if(matches(shows.optJSONObject(i),filter)) list.add(i);
    }
    return list;
  }

  boolean visible(JSONObject show) {
    JSONArray owners=show.optJSONArray("owners");
    return !show.optBoolean("hidden") &&
      (owners.length()==0 || includes(owners,root.optString("active")));
  }
}
