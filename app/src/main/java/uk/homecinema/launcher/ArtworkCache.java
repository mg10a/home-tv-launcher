package uk.homecinema.launcher;

import android.content.Context;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.os.Handler;
import android.os.Looper;
import android.util.LruCache;
import android.view.View;
import android.widget.ImageView;
import java.io.*;
import java.lang.ref.WeakReference;
import java.util.*;
import java.util.concurrent.*;
import static java.nio.charset.StandardCharsets.UTF_8;

/** Main-thread subscriptions, bounded background reads and app-private thumbnails. */
final class ArtworkCache {
  private static final Handler MAIN=new Handler(Looper.getMainLooper());
  private static final ThreadPoolExecutor POOL=new ThreadPoolExecutor(2,2,20,TimeUnit.SECONDS,
      new ArrayBlockingQueue<>(64));
  static { POOL.allowCoreThreadTimeOut(true); }
  private static final Map<String,List<WeakReference<ImageView>>> pending=new HashMap<>();
  private static final LruCache<String,Long> failures=new LruCache<>(128);
  private static final LruCache<String,Bitmap> memory=new LruCache<String,Bitmap>(4*1024*1024) {
    @Override protected int sizeOf(String key,Bitmap image) { return image.getByteCount(); }
  };

  static void load(Context context,String url,ImageView view,ProviderArtwork.Fetch fetcher) {
    Bitmap hit=memory.get(url);
    if(hit!=null) { show(view,hit); return; }
    Long retry=failures.get(url);
    if(retry!=null && android.os.SystemClock.elapsedRealtime()<retry) return;
    List<WeakReference<ImageView>> waiting=pending.get(url);
    boolean start=waiting==null;
    if(start) { waiting=new ArrayList<>(); pending.put(url,waiting); }
    if(view!=null) waiting.add(new WeakReference<>(view));
    if(!start) return;
    Context app=context.getApplicationContext();
    try {
      POOL.execute(()->{
        Bitmap result=null;
        try { result=read(app.getCacheDir(),url,fetcher); }
        catch(IOException | RuntimeException ignored) { /* Leave the fallback in place. */ }
        Bitmap image=result;
        MAIN.post(()->{
          List<WeakReference<ImageView>> targets=pending.remove(url);
          if(image==null) { failures.put(url,android.os.SystemClock.elapsedRealtime()+300000L); return; }
          memory.put(url,image);
          failures.remove(url);
          for(WeakReference<ImageView> ref:targets) show(ref.get(),image);
        });
      });
    } catch(RejectedExecutionException full) { pending.remove(url); }
  }

  private static void show(ImageView view,Bitmap image) {
    if(view==null) return;
    view.setImageBitmap(image);
    view.setVisibility(View.VISIBLE);
  }

  static Bitmap read(File root,String url,ProviderArtwork.Fetch fetcher) throws IOException {
    File dir=new File(root,"programme-covers");
    File file=new File(dir,UUID.nameUUIDFromBytes(url.getBytes(UTF_8))+".jpg");
    long now=System.currentTimeMillis();
    if(file.isFile() && now-file.lastModified()<30L*86400000) {
      Bitmap cached=BitmapFactory.decodeFile(file.getPath());
      if(cached!=null) return cached;
    }
    Bitmap bitmap=ProviderArtwork.lookup(url,fetcher);
    if(bitmap==null || (!dir.isDirectory() && !dir.mkdirs() && !dir.isDirectory())) return bitmap;
    try {
      File temp=File.createTempFile("cover",".tmp",dir);
      try {
        try(FileOutputStream out=new FileOutputStream(temp)) {
          if(!bitmap.compress(Bitmap.CompressFormat.JPEG,82,out)) return bitmap;
        }
        temp.renameTo(file);
      } finally { temp.delete(); }
      File[] files=dir.listFiles((d,name)->name.endsWith(".jpg"));
      if(files!=null && files.length>80) {
        Arrays.sort(files,Comparator.comparingLong(File::lastModified));
        for(int i=0;i<files.length-80;i++) files[i].delete();
      }
    } catch(IOException ignored) { /* A full disk need not hide a downloaded cover. */ }
    return bitmap;
  }
}
