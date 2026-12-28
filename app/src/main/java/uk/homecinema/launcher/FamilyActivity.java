package uk.homecinema.launcher;

import android.app.*;
import android.content.*;
import android.graphics.*;
import android.graphics.drawable.*;
import android.net.Uri;
import android.os.Bundle;
import android.util.Base64;
import android.view.*;
import android.widget.*;
import org.json.*;
import java.io.*;
import java.util.*;
import static java.nio.charset.StandardCharsets.UTF_8;

public final class FamilyActivity extends Activity {
  static boolean enabled(Context c) { return c.getPackageName().endsWith(".family"); }
  static String viewer(Context c) {
    JSONObject p=FamilyLibrary.read(c).active();
    return p==null ? "Family ▾" : p.optString("name")+" ▾";
  }

  static void guide(Activity a,String service,Runnable open) {
    if(!enabled(a) || !Arrays.asList(ShowLinks.SERVICES).contains(service)) { open.run(); return; }
    JSONObject p=FamilyLibrary.read(a).active();
    if(p==null) { open.run(); return; }
    String name=p.optString(service);
    String hint=name.isEmpty() ? "No profile mapped. Check the active profile in "+service+"."
      : "Use “"+name+"” in "+service+".";
    new AlertDialog.Builder(a).setTitle(p.optString("name")+"  ·  "+service)
      .setMessage(hint+"\n\nIf enabled, Halo can try a visible picker. Verify the profile before playing.")
      .setPositiveButton("Open",(d,w)->open.run()).setNegativeButton("Cancel",null).show();
  }

  FamilyLibrary lib;
  LinearLayout body;
  boolean manage;
  String art;
  Button artwork;
  static final int PICK=1, EXPORT=2, IMPORT=3;
  static final int INK=0xff0c192d, BLUE=0xff243b59, ICE=0xffa6dfff;

  @Override public void onCreate(Bundle state) {
    super.onCreate(state);
    getWindow().setStatusBarColor(INK);
    getWindow().setNavigationBarColor(INK);
    lib=FamilyLibrary.read(this);
    render();
    if(getIntent().getBooleanExtra("choose",false)) people(true);
    String share=getIntent().getStringExtra("share");
    if(share!=null) edit(-1,share);
  }

  @Override protected void onResume() {
    super.onResume();
    ProfileService.cancel();
    if(panel!=null && panel.isShowing()) updatePanel();
    // A share can add a show while the original library is behind a provider.
    if(artwork==null && lib.changed(this)) {
      lib=FamilyLibrary.read(this);
      render();
    }
  }

  AlertDialog panel;
  LinearLayout details;

  void diagnostics() {
    details=form();
    panel=new AlertDialog.Builder(this).setTitle("Profile diagnostics")
      .setView(scroll(details)).setNegativeButton("Close",null).show();
    updatePanel();
  }

  void showReport() {
    StringBuilder safe=new StringBuilder("Halo 4.2.2 · Android API "+android.os.Build.VERSION.SDK_INT);
    SharedPreferences prefs=ProfileService.prefs(this);
    for(int i=0;i<4;i++) {
      String result=prefs.getString("result"+i,"");
      if(!result.isEmpty()) safe.append("\n\n").append(ShowLinks.SERVICES[i]).append("\n").append(result);
    }
    LinearLayout content=form();
    label(content,safe.toString(),15,Color.WHITE).setTextIsSelectable(true);
    new AlertDialog.Builder(this).setTitle("Report without names")
      .setView(scroll(content)).setNegativeButton("Close",null)
      .setPositiveButton("Copy report",(d,w)->{
        ClipboardManager clipboard=(ClipboardManager)getSystemService(CLIPBOARD_SERVICE);
        clipboard.setPrimaryClip(ClipData.newPlainText("Halo diagnostics",safe.toString()));
        note("Report copied");
      }).show();
  }

  void localView(int i) {
    String value=ProfileService.localLabels[i];
    if(value==null) { note("No labels available. Try Inspect again."); return; }
    LinearLayout content=form();
    label(content,"Private · may show profile names. This view is excluded from Copy report.",14,ICE);
    label(content,value,15,Color.WHITE);
    AlertDialog dialog=new AlertDialog.Builder(this).setTitle("Last relevant labels")
      .setView(scroll(content)).setNegativeButton("Close",null).create();
    dialog.getWindow().addFlags(WindowManager.LayoutParams.FLAG_SECURE);
    dialog.show();
    Runnable close=dialog::dismiss;
    content.postDelayed(close,60000);
    dialog.setOnDismissListener(d->content.removeCallbacks(close));
  }

  void askInspect(int i) {
    if(ProfileService.running==null) { note("Enable Halo profile picker 4.2.2 in Accessibility first."); return; }
    new AlertDialog.Builder(this).setTitle("Inspect "+ShowLinks.SERVICES[i]+"?")
      .setMessage("Read visible labels and button information for up to 25 seconds without clicking. Open the profile chooser yourself if needed. Avoid sign-in and PIN screens.\n\nSome profile labels may include names. They stay in memory for up to five minutes. The report keeps counts and match results until cleared.")
      .setPositiveButton("Inspect",(d,w)->{
        ProfileService.inspectApp(this,i);
        updatePanel();
      }).setNegativeButton("Cancel",null).show();
  }

  void updatePanel() {
    details.removeAllViews();
    SharedPreferences prefs=ProfileService.prefs(this);
    JSONObject person=FamilyLibrary.read(this).active();
    label(details,(ProfileService.running==null?"Disconnected":"Connected")+"  ·  "+
      (person==null?"Choose a viewer first":person.optString("name")),18,ICE);
    label(details,"Enable Halo profile picker 4.2.2 in Android settings. This grants broad screen access. After a Halo launch the picker checks the selected app for up to 12 seconds. Detect only never clicks. Auto-select tries one exact profile button. Always verify before playing.",14,Color.WHITE);
    label(details,"Inspect runs once, even with the mode Off. It never clicks. Open the profile list, wait a few seconds and return here. Keep Disney+ off if unused. Modes apply to all viewers. Revoke access in Android settings.",14,ICE);
    action(details,"Android accessibility settings",()->{
      try { startActivity(new Intent(android.provider.Settings.ACTION_ACCESSIBILITY_SETTINGS)); }
      catch(ActivityNotFoundException e) { note("Open Accessibility in device settings."); }
    });
    action(details,"Review and copy report",this::showReport);
    for(int k:new int[]{0,3,1,2}) {
      final int i=k;
      String service=ShowLinks.SERVICES[i];
      String target=person==null?"":person.optString(service);
      label(details,service+"  ·  "+(target.isEmpty()?"No mapping":target),17,Color.WHITE);
      long stamp=prefs.getLong("time"+i,0);
      String report=stamp==0?"No test yet":java.text.DateFormat.getDateTimeInstance(
        java.text.DateFormat.SHORT,java.text.DateFormat.MEDIUM).format(new java.util.Date(stamp))+
        "  ·  "+prefs.getString("result"+i,"");
      label(details,report.split("\\n",2)[0],14,ICE);
      LinearLayout tests=layout(false); details.addView(tests);
      action(tests,"Inspect",()->askInspect(i));
      if(stamp!=0) action(tests,"Details",()->{
        LinearLayout box=form();
        label(box,report,15,Color.WHITE);
        new AlertDialog.Builder(this).setTitle(service).setView(scroll(box)).setNegativeButton("Close",null).show();
      });
      if(ProfileService.localLabels[i]!=null) action(tests,"Private labels",()->localView(i));
      LinearLayout row=layout(false); details.addView(row);
      int mode=prefs.getInt("mode"+i,0);
      action(row,ProfileService.MODES[mode]+" ▾",()->new AlertDialog.Builder(this)
        .setTitle(service).setSingleChoiceItems(ProfileService.MODES,mode,(dialog,which)->{
          dialog.dismiss();
          Runnable choose=()->{ prefs.edit().putInt("mode"+i,which).apply(); updatePanel(); };
          if(which!=2) choose.run();
          else new AlertDialog.Builder(this).setTitle("Allow one profile click?")
            .setMessage("For each "+service+" launch from Halo, try the current viewer’s exact name on a recognised picker. Applies to all viewers. This cannot verify the result or replace parental controls.")
            .setNegativeButton("Cancel",null).setPositiveButton("Allow", (d,w)->choose.run()).show();
        }).show());
      action(row,"Test mode",()->{
        if(target.isEmpty()) { note("Choose a viewer and set their "+service+" name first."); return; }
        if(mode==0 || ProfileService.running==null) { note("Enable the service and choose Detect only or Auto-select."); return; }
        MainActivity.launchService(this,service);
        updatePanel();
      });
    }
    action(details,"Clear results",()->{
      SharedPreferences.Editor editor=prefs.edit();
      for(int k=0;k<4;k++) { ProfileService.clearLocal(k); editor.remove("time"+k).remove("result"+k); }
      editor.apply(); updatePanel();
    });
  }

  int dp(int n) { return Math.round(n*getResources().getDisplayMetrics().density); }
  LinearLayout layout(boolean vertical) {
    LinearLayout l=new LinearLayout(this);
    l.setOrientation(vertical?LinearLayout.VERTICAL:LinearLayout.HORIZONTAL);
    return l;
  }
  ScrollView scroll(LinearLayout content) {
    ScrollView s=new ScrollView(this);
    s.addView(content);
    return s;
  }
  TextView label(LinearLayout row,String value,int size,int color) {
    TextView t=new TextView(this);
    t.setText(value); t.setTextColor(color); t.setTextSize(size);
    t.setPadding(dp(8),dp(10),dp(8),dp(8)); row.addView(t);
    return t;
  }
  GradientDrawable shape(int color,boolean focus) {
    GradientDrawable d=new GradientDrawable();
    d.setCornerRadius(dp(13)); d.setColor(color);
    d.setStroke(dp(focus?3:1),focus?ICE:0xff415c7d);
    return d;
  }
  void style(View v,int color) {
    StateListDrawable bg=new StateListDrawable();
    bg.addState(new int[]{android.R.attr.state_pressed},shape(0xff336790,true));
    bg.addState(new int[]{android.R.attr.state_focused},shape(0xff244d78,true));
    bg.addState(new int[]{},shape(color,false)); v.setBackground(bg);
    v.setPadding(dp(10),dp(8),dp(10),dp(8)); v.setFocusable(true);
  }
  void add(LinearLayout parent,View v) {
    LinearLayout.LayoutParams lp=new LinearLayout.LayoutParams(-1,-2);
    if(parent.getOrientation()==LinearLayout.HORIZONTAL) { lp.width=0; lp.weight=1; }
    lp.setMargins(dp(4),dp(4),dp(4),dp(4)); parent.addView(v,lp);
  }
  Button action(LinearLayout parent,String title,Runnable run) {
    Button b=new Button(this); b.setText(title); b.setAllCaps(false);
    b.setTextSize(15); b.setTextColor(Color.WHITE); b.setMinHeight(dp(48));
    b.setOnClickListener(v->run.run()); style(b,BLUE); add(parent,b); return b;
  }
  void note(String message) { Toast.makeText(this,message,Toast.LENGTH_LONG).show(); }
  void put(JSONObject item,String key,Object value) {
    try { item.put(key,value); } catch(JSONException e) { throw new IllegalArgumentException(e); }
  }
  boolean save() {
    boolean ok=lib.save(this);
    if(!ok) { note("Couldn’t save. Check library size or reopen after another edit."); lib=FamilyLibrary.read(this); }
    render(); return ok;
  }

  void render() {
    body=layout(true); body.setBackgroundColor(INK);
    body.setPadding(dp(12),dp(14),dp(12),dp(20));
    ScrollView s=scroll(body); s.setFillViewport(true); s.setBackgroundColor(INK); setContentView(s);
    LinearLayout top=layout(false); body.addView(top);
    action(top,viewer(this),()->people(false));
    action(top,"+ Show",()->edit(-1,""));
    action(top,manage?"Done":"Manage",()->{ manage=!manage; render(); });
    if(enabled(this)) action(body,"Profile diagnostics",this::diagnostics);
    label(body,manage?"All programmes":"Favourite shows",24,Color.WHITE).setTypeface(Typeface.DEFAULT_BOLD);
    if(manage) {
      LinearLayout backup=layout(false); body.addView(backup);
      action(backup,"Export",()->document(EXPORT));
      action(backup,"Import",()->document(IMPORT));
      label(body,"Backups contain private names and artwork. Store them somewhere private.",14,ICE);
    }
    if(!manage && lib.active()!=null)
      label(body,"Check the active profile before playing. Halo can only select from a visible picker.",14,ICE);
    int columns=Math.max(1,Math.min(5,(getResources().getConfiguration().screenWidthDp-24)/170));
    LinearLayout row=null;
    int count=0;
    for(int i=0;i<lib.shows.length();i++) {
      JSONObject item=lib.shows.optJSONObject(i);
      if(!manage && !lib.visible(item)) continue;
      if(count++%columns==0) { row=layout(false); body.addView(row); }
      tile(row,item,i);
    }
    if(count==0) label(body,"Add a show or share a programme link to Halo Family.",16,ICE);
    while(count++%columns!=0) add(row,new Space(this));
    if(!manage) {
      label(body,"Continue Watching",21,Color.WHITE);
      label(body,"Open the service to resume with its active profile.",14,ICE);
      for(int i=0;i<4;i++) {
        if(i%2==0) { row=layout(false); body.addView(row); }
        String service=ShowLinks.SERVICES[i];
        String hint=reminder(service);
        action(row,service+(hint.isEmpty()?"":"\n"+hint),()->MainActivity.launchService(this,service));
      }
    }
    action(body,"Back to Halo",this::finish);
  }

  String reminder(String service) {
    JSONObject person=lib.active();
    if(person==null) return "";
    String target=person.optString(service);
    return target.isEmpty()?"Check profile in app":"Check profile · "+target;
  }

  void tile(LinearLayout row,JSONObject item,int index) {
    MainActivity.Programme show=ShowLinks.parse(item.optString("url"),item.optString("title"));
    LinearLayout card=layout(true);
    style(card,0xff172c46); add(row,card);
    if(item.has("art")) {
      ImageView image=new ImageView(this);
      byte[] bytes=Base64.decode(item.optString("art"),Base64.DEFAULT);
      image.setImageBitmap(BitmapFactory.decodeByteArray(bytes,0,bytes.length));
      image.setScaleType(ImageView.ScaleType.CENTER_CROP);
      card.addView(image,-1,dp(94));
    } else {
      int[] colors={0xff92223f,0xff086596,0xff314caa,0xff922862};
      TextView cover=label(card,show.title.substring(0,show.title.offsetByCodePoints(0,1)),34,Color.WHITE);
      cover.setGravity(Gravity.CENTER); cover.setHeight(dp(94));
      cover.setBackground(new GradientDrawable(GradientDrawable.Orientation.TL_BR,
        new int[]{colors[Arrays.asList(ShowLinks.SERVICES).indexOf(show.service)],INK}));
    }
    label(card,show.title,17,Color.WHITE).setTypeface(Typeface.DEFAULT_BOLD);
    label(card,show.service,13,ICE);
    JSONArray owners=item.optJSONArray("owners");
    String info=owners.length()==0?"★ Family":"Personal";
    if(manage && owners.length()>0) {
      StringJoiner names=new StringJoiner(", ");
      for(int i=0;i<lib.people.length();i++) {
        JSONObject p=lib.people.optJSONObject(i);
        if(FamilyLibrary.includes(owners,p.optString("id"))) names.add(p.optString("name"));
      }
      info=names.toString();
    }
    label(card,(item.optBoolean("hidden")?"Hidden · ":"")+info,13,ICE);
    if(!manage && lib.active()!=null) label(card,reminder(show.service),14,Color.WHITE);
    card.setOnClickListener(v->{
      if(manage) options(index);
      else {
        if(!MainActivity.tryProgramme(this,show)) {
          note("Search for "+show.title+" in "+show.service+".");
          MainActivity.launchService(this,show.service);
        }
      }
    });
    card.setOnLongClickListener(v->{ options(index); return true; });
  }

  void options(int index) {
    JSONObject item=lib.shows.optJSONObject(index);
    boolean hidden=item.optBoolean("hidden");
    new AlertDialog.Builder(this).setTitle(item.optString("title"))
      .setItems(new String[]{"Edit show",hidden?"Show again":"Hide","Move earlier","Move later","Remove"},
        (d,w)->{
          if(w==0) { edit(index,""); return; }
          if(w==4) {
            new AlertDialog.Builder(this).setTitle("Remove from all viewers?")
              .setMessage(item.optString("title")).setNegativeButton("Cancel",null)
              .setPositiveButton("Remove",(dialog,k)->{lib.shows.remove(index); save();}).show();
            return;
          }
          if(w==1) put(item,"hidden",!hidden);
          else {
            int next=index+(w==2?-1:1);
            if(next<0 || next>=lib.shows.length()) return;
            try { lib.shows.put(index,lib.shows.get(next)); lib.shows.put(next,item); }
            catch(JSONException e) { throw new IllegalStateException(e); }
          }
          save();
        }).show();
  }
  void people(boolean home) {
    ArrayList<String> choices=new ArrayList<>();
    choices.add("Everyone · shared favourites");
    for(int i=0;i<lib.people.length();i++) choices.add(lib.people.optJSONObject(i).optString("name"));
    choices.add("+ Add family member");
    if(lib.people.length()>0) choices.add("Edit profile names");
    new AlertDialog.Builder(this).setTitle("Who’s watching?")
      .setItems(choices.toArray(new String[0]),(d,w)->{
        if(w<=lib.people.length()) {
          put(lib.root,"active",w==0?"":lib.people.optJSONObject(w-1).optString("id"));
          save(); if(home) finish();
        } else if(w==lib.people.length()+1) profile(null,home);
        else new AlertDialog.Builder(this).setTitle("Edit viewer")
          .setItems(choices.subList(1,lib.people.length()+1).toArray(new String[0]),
            (dialog,k)->profile(lib.people.optJSONObject(k),home))
          .setOnCancelListener(dialog->{ if(home) finish(); }).show();
      }).setOnCancelListener(d->{ if(home) finish(); }).show();
  }

  EditText field(LinearLayout form,String name,String value,int max) {
    label(form,name,14,ICE);
    EditText input=new EditText(this);
    input.setSingleLine(); input.setText(value);
    input.setFilters(new android.text.InputFilter[]{new android.text.InputFilter.LengthFilter(max)});
    input.setImportantForAutofill(View.IMPORTANT_FOR_AUTOFILL_NO);
    form.addView(input); return input;
  }
  LinearLayout form() {
    LinearLayout form=layout(true);
    form.setPadding(dp(16),dp(6),dp(16),dp(12));
    return form;
  }
  void profile(JSONObject existing,boolean home) {
    JSONObject p=existing==null?new JSONObject():existing;
    LinearLayout form=form();
    EditText name=field(form,"Halo name",p.optString("name"),40);
    label(form,"Optional profile names on this device. Never enter passwords or PINs.",14,ICE);
    Map<String,EditText> fields=new LinkedHashMap<>();
    for(String service:ShowLinks.SERVICES)
      fields.put(service,field(form,service,p.optString(service),60));
    AlertDialog dialog=new AlertDialog.Builder(this).setTitle("Family member").setView(scroll(form))
      .setPositiveButton("Save",null).setNegativeButton("Cancel",null)
      .setOnDismissListener(d->{ if(home) finish(); }).show();
    dialog.getButton(-1).setOnClickListener(v->{
      String n=name.getText().toString().trim();
      if(n.isEmpty()) { name.setError("Enter a name"); return; }
      for(int i=0;i<lib.people.length();i++) {
        JSONObject other=lib.people.optJSONObject(i);
        if(other!=p && n.equalsIgnoreCase(other.optString("name"))) { name.setError("Name already used"); return; }
      }
      if(existing==null) { put(p,"id",UUID.randomUUID().toString()); lib.people.put(p); }
      put(p,"name",n);
      fields.forEach((key,input)->{
        String value=input.getText().toString().trim();
        put(p,key,value.isEmpty()?null:value);
      });
      put(lib.root,"active",p.optString("id"));
      save(); dialog.dismiss();
    });
  }

  void edit(int index,String share) {
    JSONObject item=index<0?new JSONObject():lib.shows.optJSONObject(index);
    LinearLayout form=form();
    EditText title=field(form,"Programme name",item.optString("title"),100);
    EditText link=field(form,"Netflix, BBC iPlayer, Disney+ or Prime Video link",
      item.optString("url",share),8192);
    link.setInputType(android.text.InputType.TYPE_CLASS_TEXT|android.text.InputType.TYPE_TEXT_VARIATION_URI);
    MainActivity.Programme source=ShowLinks.parse(share,"");
    if(source!=null) label(form,"From "+source.service,14,ICE);
    art=item.optString("art",null);
    artwork=action(form,art==null?"Choose artwork":"Change artwork",()->document(PICK));
    action(form,"Use title initials",()->{ art=null; artwork.setText("Choose artwork"); });
    label(form,"Leave everyone unticked for a shared family favourite.",14,ICE);
    Map<String,CheckBox> boxes=new LinkedHashMap<>();
    for(int i=0;i<lib.people.length();i++) {
      JSONObject p=lib.people.optJSONObject(i);
      String id=p.optString("id");
      CheckBox box=new CheckBox(this); box.setText(p.optString("name"));
      box.setChecked(index<0?id.equals(lib.root.optString("active")):
        FamilyLibrary.includes(item.optJSONArray("owners"),id));
      boxes.put(id,box); form.addView(box);
    }
    AlertDialog dialog=new AlertDialog.Builder(this).setTitle(index<0?"Add show":"Edit show")
      .setView(scroll(form)).setNegativeButton("Cancel",null).setPositiveButton("Save",null)
      .setOnDismissListener(d->{ artwork=null; if(getIntent().hasExtra("share")) finish(); }).show();
    dialog.getButton(-1).setOnClickListener(v->{
      if(lib.changed(this)) {
        note("The library changed. Reopen this editor before saving.");
        lib=FamilyLibrary.read(this); render(); dialog.dismiss(); return;
      }
      String n=title.getText().toString().trim();
      if(n.isEmpty()) { title.setError("Enter the programme name"); return; }
      MainActivity.Programme show=ShowLinks.parse(link.getText().toString(),n);
      if(show==null) {
        link.setError("Use a full programme link. For Prime, use Share with a gti from the app.");
        link.requestFocus(); return;
      }
      JSONArray owners=new JSONArray();
      boxes.forEach((id,box)->{ if(box.isChecked()) owners.put(id); });
      put(item,"title",n); put(item,"url",show.url); put(item,"owners",owners); put(item,"art",art);
      if(index<0) lib.shows.put(item);
      if(save()) note("Saved to "+show.service+" favourites in Halo");
      dialog.dismiss();
    });
  }

  void document(int request) {
    Intent intent=new Intent(request==EXPORT?Intent.ACTION_CREATE_DOCUMENT:Intent.ACTION_OPEN_DOCUMENT)
      .addCategory(Intent.CATEGORY_OPENABLE).setType(request==PICK?"image/*":"application/json");
    if(request==EXPORT) intent.putExtra(Intent.EXTRA_TITLE,"Halo-Family.json");
    try { startActivityForResult(intent,request); }
    catch(ActivityNotFoundException e) { note("No file picker installed on this device."); }
  }

  @Override protected void onActivityResult(int request,int result,Intent data) {
    super.onActivityResult(request,result,data);
    if(result!=RESULT_OK || data==null || data.getData()==null) return;
    Uri uri=data.getData();
    if(!"content".equals(uri.getScheme())) return;
    String snapshot=lib.root.toString();
    new Thread(()->{
      try {
        if(request==EXPORT) {
          try(OutputStream out=getContentResolver().openOutputStream(uri,"wt")) {
            out.write(snapshot.getBytes(UTF_8));
          }
          runOnUiThread(()->note("Library exported"));
        } else if(request==PICK) {
          BitmapFactory.Options opts=new BitmapFactory.Options(); opts.inJustDecodeBounds=true;
          try(InputStream in=getContentResolver().openInputStream(uri)) { BitmapFactory.decodeStream(in,null,opts); }
          opts.inJustDecodeBounds=false; opts.inSampleSize=1;
          while(Math.max(opts.outWidth,opts.outHeight)/opts.inSampleSize>500) opts.inSampleSize*=2;
          Bitmap bitmap;
          try(InputStream in=getContentResolver().openInputStream(uri)) { bitmap=BitmapFactory.decodeStream(in,null,opts); }
          ByteArrayOutputStream out=new ByteArrayOutputStream();
          if(bitmap==null || !bitmap.compress(Bitmap.CompressFormat.JPEG,82,out)) throw new IOException();
          String image=Base64.encodeToString(out.toByteArray(),Base64.NO_WRAP);
          runOnUiThread(()->{ if(artwork!=null) { art=image; artwork.setText("Artwork ready · change"); } });
        } else if(request==IMPORT) {
          ByteArrayOutputStream out=new ByteArrayOutputStream();
          try(InputStream in=getContentResolver().openInputStream(uri)) {
            byte[] buffer=new byte[8192];
            for(int n;(n=in.read(buffer))!=-1;) {
              if(out.size()+n>FamilyLibrary.LIMIT) throw new IOException();
              out.write(buffer,0,n);
            }
          }
          FamilyLibrary restored=new FamilyLibrary(new String(out.toByteArray(),UTF_8));
          runOnUiThread(()->{
            if(isFinishing() || isDestroyed()) return;
            new AlertDialog.Builder(this).setTitle("Replace Halo Family library?")
              .setMessage("Import "+restored.people.length()+" people and "+restored.shows.length()+" shows? Existing entries will be replaced.")
              .setNegativeButton("Cancel",null).setPositiveButton("Replace",(d,w)->{ restored.previous=lib.previous; lib=restored; save(); }).show();
          });
        }
      } catch(Exception e) { runOnUiThread(()->note("Couldn’t use this file. Check the file type and size.")); }
    }).start();
  }
}
