package uk.homecinema.launcher;

import android.app.AlertDialog;
import android.graphics.Bitmap;
import android.net.Uri;
import android.util.Base64;
import android.webkit.*;
import android.widget.*;
import java.io.*;
import java.util.*;
import java.util.concurrent.*;
import org.json.*;

/** One top-level document owns this port. No general-purpose link or file API. */
final class SharedTv {
  private final MainActivity host;
  private final WebMessagePort port;
  private final ThreadPoolExecutor worker=new ThreadPoolExecutor(0,1,10,TimeUnit.SECONDS,
      new ArrayBlockingQueue<>(48));
  private final Map<String,Tile> visible=new HashMap<>();
  private volatile int generation;
  private FamilyLibrary snapshot;
  private FamilyLibrary cached; // worker only
  private boolean logosSent;
  private int request;
  private boolean closed;

  SharedTv(MainActivity activity,WebView web,String nonce,boolean first) {
    host=activity;
    WebMessagePort[] pair=web.createWebMessageChannel();
    port=pair[0];
    port.setWebMessageCallback(new WebMessagePort.WebMessageCallback(){
      @Override public void onMessage(WebMessagePort p,WebMessage message){
        String raw=message.getData();
        if(!valid()||raw==null||raw.length()>512)return;
        try{ receive(new JSONObject(raw)); }catch(JSONException ignored){}
      }
    });
    web.postWebMessage(new WebMessage(nonce+(first?":first":""),new WebMessagePort[]{pair[1]}),
        Uri.parse("https://mg10a.github.io"));
  }

  private boolean valid(){return !closed && host.currentTv(this);}
  void close(){
    closed=true;
    invalidate();
    worker.shutdownNow();
    port.close();
  }
  private void invalidate(){
    generation++;
    visible.clear();
    worker.getQueue().clear();
    snapshot=null;
  }
  private boolean edited;
  private volatile String lastPlayed;
  void resume(){
    if(valid() && snapshot!=null && (snapshot.changed(host)||played||edited)){
      boolean changed=snapshot.changed(host);
      edited=false;played=false;
      invalidate();
      try{send(new JSONObject().put("refresh",true).put("viewerChanged",changed));}
      catch(JSONException ignored){}
    }
  }
  private boolean played;
  private void send(JSONObject data){
    if(valid())port.postMessage(new WebMessage(data.toString()));
  }
  private void receive(JSONObject m) throws JSONException {
    String cmd=m.getString("cmd");
    if(cmd.equals("page")){
      invalidate();
      request=m.getInt("request");
      int g=generation;
      worker.execute(()->prepare(m,g));
      return;
    }
    if(cmd.equals("leave")){invalidate();return;}
    if(!host.hasWindowFocus())return;
    if(cmd.equals("native")){host.tvEditor("native",-1);return;}
    if(cmd.equals("manage")||cmd.equals("add")||cmd.equals("viewer")){
      edited=true;host.tvEditor(cmd,-1);return;
    }
    if(snapshot==null||snapshot.changed(host)){resume();return;}
    Tile tile=visible.get(m.optString("key"));
    if(tile==null)return;
    if(cmd.equals("options")){edited=true;host.tvEditor(cmd,tile.index);}
    if(cmd.equals("play"))tile.launch();
  }

  static int clamp(int n,int min,int max){return Math.min(max,Math.max(min,n));}
  static JSONObject page(FamilyLibrary lib,android.content.Context c,JSONObject input,
                         Map<String,Integer> ids) throws JSONException {
    int filter=clamp(input.optInt("filter"),0,4);
    if(filter==1&&lib.active()==null)filter=0;
    int cols=clamp(input.optInt("cols"),2,6), rows=clamp(input.optInt("rows"),2,3);
    JSONArray shelves=new JSONArray();
    for(int kind:filter==0?new int[]{4,0}:new int[]{filter}){
      List<Integer> indexes=lib.shelf(c,kind);
      if(kind==4&&filter==0&&indexes.isEmpty())continue;
      int size=cols*(kind==4&&filter==0?1:rows);
      int count=Math.max(1,(indexes.size()+size-1)/size);
      int number=clamp(input.optInt(kind==4?"recent":"page"),0,count-1);
      JSONArray items=new JSONArray();
      for(int i=number*size;i<Math.min((number+1)*size,indexes.size());i++){
        int index=indexes.get(i);
        JSONObject item=lib.shows.getJSONObject(index);
        MainActivity.Programme show=ShowLinks.parse(item.getString("url"),item.getString("title"));
        String key=UUID.randomUUID().toString();
        ids.put(key,index);
        JSONObject row=new JSONObject().put("key",key).put("title",show.title)
          .put("service",show.service).put("kids",FamilyLibrary.kids(item));
        if(lib.active()!=null)row.put("hint",FamilyActivity.reminder(lib,show.service));
        items.put(row);
      }
      shelves.put(new JSONObject().put("kind",kind).put("items",items).put("page",number).put("count",count));
      if(filter==0&&kind==4)rows--;
    }
    return new JSONObject().put("filter",filter).put("viewer",FamilyActivity.viewer(lib))
      .put("personal",lib.active()!=null).put("shelves",shelves).put("request",input.getInt("request"));
  }

  private void prepare(JSONObject input,int g){
    try{
      if(cached==null||cached.changed(host))cached=FamilyLibrary.read(host);
      FamilyLibrary lib=cached;
      Map<String,Integer> ids=new LinkedHashMap<>();
      JSONObject data=page(lib,host,input,ids);
      if(lastPlayed!=null){
        JSONArray shelves=data.getJSONArray("shelves");
        for(int n=0;n<shelves.length();n++){
          JSONArray items=shelves.getJSONObject(n).getJSONArray("items");
          for(int k=0;k<items.length();k++){
            JSONObject row=items.getJSONObject(k);
            int i=ids.get(row.getString("key"));
            if(lastPlayed.equals(lib.shows.getJSONObject(i).getString("url")))row.put("restore",true);
          }
        }
      }
      host.runOnUiThread(()->{
        if(!valid()||generation!=g)return;
        if(lib.changed(host)){send(new JSONObject(Collections.singletonMap("refresh",true)));return;}
        snapshot=lib;lastPlayed=null;
        send(data);
        for(var entry:ids.entrySet()){
          Tile tile=new Tile(entry.getKey(),entry.getValue());
          visible.put(tile.key,tile);
          tile.load(g);
        }
        if(!logosSent)worker.execute(()->logos(g));
      });
    }catch(RuntimeException|JSONException e){
      host.runOnUiThread(()->{if(generation==g)send(new JSONObject(Collections.singletonMap("failed",true)));});
    }
  }

  private void logos(int g){
    JSONObject logos=new JSONObject();
    for(int i=0;i<TvPage.APPS.length&&generation==g;i++){
      try(InputStream in=host.getAssets().open("brands/"+TvPage.DOMAINS[i]+".png")){
        ByteArrayOutputStream out=new ByteArrayOutputStream();
        byte[] buf=new byte[8192];
        for(int n;(n=in.read(buf))!=-1;)out.write(buf,0,n);
        logos.put(TvPage.APPS[i],Base64.encodeToString(out.toByteArray(),Base64.NO_WRAP));
      }catch(IOException|JSONException ignored){}
    }
    host.runOnUiThread(()->{
      if(generation!=g)return;
      logosSent=true;
      send(new JSONObject(Collections.singletonMap("logos",logos)));
    });
  }

  private final class Tile {
    final String key;
    final int index;
    final JSONObject item;
    final MainActivity.Programme show;
    MainActivity.Programme target;
    ImageView receiver; // strong only while this page is current
    Tile(String id,int i){
      key=id;index=i;
      item=snapshot.shows.optJSONObject(i);
      target=show=ShowLinks.parse(item.optString("url"),item.optString("title"));
    }
    void load(int g){
      int built=FamilyLibrary.builtIn(show.url);
      if(item.has("art")){
        String art=item.optString("art").replace("\n","").replace("\r","");
        update(g,"art","data:image/jpeg;base64,"+art);
      }else if(built>=0)image(g,()->Covers.get(host,built));
      if(FamilyLibrary.automaticArtwork(item,built)){
        receiver=new ImageView(host){
          @Override public void setImageBitmap(Bitmap bitmap){
            if(g==generation&&bitmap!=null)image(g,()->bitmap);
          }
        };
        ArtworkCache.load(host,show.url,receiver,Series.NETWORK);
      }
      if(!item.optBoolean("exactLink")&&Series.candidate(show)){
        target=null;
        update(g,"status","Checking series…");
        Series.resolve(host,show,false,Series.NETWORK,url->{
          if(g!=generation)return;
          MainActivity.Programme parent=Series.validate(show,url);
          target=parent==null?show:parent;
          if(parent!=null&&!item.optBoolean("customTitle"))update(g,"title",Series.seriesName(show.title));
          update(g,"status",parent==null?"Original link":"Series");
        });
      }
    }
    void image(int g,java.util.function.Supplier<Bitmap> source){
      worker.execute(()->{
        if(g!=generation)return;
        ByteArrayOutputStream out=new ByteArrayOutputStream();
        Bitmap bitmap=source.get();
        if(bitmap==null||!bitmap.compress(Bitmap.CompressFormat.JPEG,85,out))return;
        String data="data:image/jpeg;base64,"+Base64.encodeToString(out.toByteArray(),Base64.NO_WRAP);
        host.runOnUiThread(()->update(g,"art",data));
      });
    }
    void update(int g,String field,String value){
      if(g!=generation)return;
      try{send(new JSONObject().put("key",key).put(field,value).put("request",request));}
      catch(JSONException ignored){}
    }
    void launch(){
      if(target!=null){open(target);return;}
      new AlertDialog.Builder(host).setTitle("Checking for the series")
        .setMessage("Try the tile again shortly or open the original link now.")
        .setNegativeButton("Cancel",null)
        .setPositiveButton("Open original",(d,w)->open(show)).show();
    }
    void open(MainActivity.Programme destination){
      if(!valid()||visible.get(key)!=this||snapshot.changed(host))return;
      if(MainActivity.tryProgramme(host,destination)||(destination!=show&&MainActivity.tryProgramme(host,show))){
        snapshot.remember(host,show.url);played=true;lastPlayed=show.url;
      }else{
        Toast.makeText(host,"Search for "+show.title+" in "+show.service+".",Toast.LENGTH_LONG).show();
        MainActivity.launchService(host,show.service);
      }
    }
  }
}
