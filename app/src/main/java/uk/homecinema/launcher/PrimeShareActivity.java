package uk.homecinema.launcher;

import android.app.Activity;
import android.app.AlertDialog;
import android.content.Context;
import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;
import android.widget.Toast;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

public final class PrimeShareActivity extends Activity {
  private static final String SEASON_ONE="amzn1.dv.gti.e1255a8e-97c3-421d-b4ef-189178a4fc3b";
  private static final String KEY="clarksonTitle";
  private static final Pattern URL=Pattern.compile("https://[^\\s<>]+");
  private static final Pattern ID=Pattern.compile(
    "amzn1[.]dv[.]gti[.][a-fA-F0-9-]{36}|[A-Z0-9]{26}|B[A-Z0-9]{9}");

  // Only keep the public title ID. Never launch the incoming URL or store tracking parameters.
  static String titleId(String text) {
    if(text==null || text.length()>8192) return null;
    Matcher matches=URL.matcher(text);
    while(matches.find()) {
      Uri uri=Uri.parse(matches.group());
      String host=uri.getHost();
      if(!("app.primevideo.com".equals(host) || "www.primevideo.com".equals(host)
          || "primevideo.com".equals(host) || "watch.amazon.co.uk".equals(host)
          || "watch.amazon.com".equals(host) || "www.amazon.co.uk".equals(host)
          || "www.amazon.com".equals(host)) || uri.getUserInfo()!=null || uri.getPort()!=-1) continue;
      String id=uri.getQueryParameter("gti");
      if(id==null) id=uri.getQueryParameter("asin");
      if(id==null && uri.getPath()!=null && uri.getPath().matches(".*/(detail|dp)/[^/]+/?"))
        id=uri.getLastPathSegment();
      if(id!=null && ID.matcher(id).matches()) return id;
    }
    return null;
  }

  static String[] links(Context context,String web) {
    String id=context.getSharedPreferences("shows",MODE_PRIVATE)
      .getString(KEY,Uri.parse(web).getLastPathSegment());
    // The retail page ID is not a GTI. Correct both the default and older saved links.
    if("0SHGKA0J8D4G01ZGD647627NEJ".equals(id)) id=SEASON_ONE;
    return targets(id);
  }

  static String[] targets(String id) {
    String detail="/detail?gti="+id+"&territory=GB";
    return new String[]{"https://app.primevideo.com"+detail,
      "https://watch.amazon.co.uk"+detail,"https://watch.amazon.com"+detail,
      "https://www.primevideo.com/detail/"+id};
  }

  @Override protected void onCreate(Bundle state) {
    super.onCreate(state);
    Intent input=getIntent();
    if(FamilyActivity.enabled(this)) {
      if(Intent.ACTION_SEND.equals(input.getAction()) && "text/plain".equals(input.getType())) {
        CharSequence value=input.getCharSequenceExtra(Intent.EXTRA_TEXT);
        if(value!=null && value.length()<=8192) {
          Intent editor=new Intent(this,FamilyActivity.class).putExtra("share",value.toString());
          CharSequence subject=input.getCharSequenceExtra(Intent.EXTRA_SUBJECT);
          if(subject==null) subject=input.getCharSequenceExtra(Intent.EXTRA_TITLE);
          if(subject!=null && subject.length()<=256) editor.putExtra("shareSubject",subject.toString());
          startActivity(editor);
        }
      }
      finish();
      return;
    }
    String id=Intent.ACTION_SEND.equals(input.getAction()) && "text/plain".equals(input.getType())
      ? titleId(input.getStringExtra(Intent.EXTRA_TEXT)) : null;
    if(id==null) {
      Toast.makeText(this,"Open Clarkson’s Farm in Prime Video and share the programme link.",Toast.LENGTH_LONG).show();
      finish(); return;
    }
    new AlertDialog.Builder(this).setTitle("Update Clarkson’s Farm?")
      .setMessage("Use this Prime Video link for the Clarkson’s Farm shortcut on this device?")
      .setPositiveButton("Save and open",(dialog,which)->{
        getSharedPreferences("shows",MODE_PRIVATE).edit().putString(KEY,id).apply();
        if(!MainActivity.tryProgramme(this,MainActivity.PRIME))
          Toast.makeText(this,"Link saved, but Prime Video could not open it.",Toast.LENGTH_LONG).show();
      })
      .setNegativeButton("Cancel",null).setOnDismissListener(dialog->finish()).show();
  }
}
