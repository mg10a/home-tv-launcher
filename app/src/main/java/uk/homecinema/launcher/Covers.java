package uk.homecinema.launcher;

import android.content.Context;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;

/** The bundled illustration has three panoramic panels, in SHOWS order. */
final class Covers {
  private static final Bitmap[] images=new Bitmap[3];
  static synchronized Bitmap get(Context context,int index) {
    if(images[index]==null) {
      Bitmap source=BitmapFactory.decodeResource(context.getResources(),R.drawable.family_covers);
      int height=source.getHeight()/3;
      for(int i=0;i<images.length;i++)
        images[i]=Bitmap.createBitmap(source,0,i*height+6,source.getWidth(),height-12);
      source.recycle();
    }
    return images[index];
  }
}
