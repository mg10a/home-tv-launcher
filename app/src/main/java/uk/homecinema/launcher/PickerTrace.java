package uk.homecinema.launcher;

import java.util.*;
import java.util.regex.Pattern;

/** Only fixed labels, counts and match categories may enter the shareable report. */
final class PickerTrace {
  static final Pattern AUTH=Pattern.compile(
      "\\b(pin|password|passcode|sign[ -]?in|log[ -]?in|unlock|parental controls?|verification|security code|one.time code|email address|payment|credit card)\\b",
      Pattern.CASE_INSENSITIVE);
  static final Pattern PROFILE=Pattern.compile(
      "\\b(profile[s]?|account[s]?|who.s watching|who is watching|who.s using|choose a user|switch user|who.s here)\\b",
      Pattern.CASE_INSENSITIVE);
  static final Pattern PRIVATE=Pattern.compile("(@|://|\\d{4}|[\\r\\n]|[\\p{Cf}])");
  final String wanted;
  int nodes,visible,clickable,buttons,descriptions,texts,profileHints,near,exact,hops=-1;
  boolean sensitive,input,limit,missing,foreign,editControl;
  String source="none",kind="none";
  final PickerScan<Boolean> picker;
  private final List<String> labels=new ArrayList<>();
  private final List<String> hints=new ArrayList<>();
  PickerTrace(String name) { wanted=name.trim(); picker=new PickerScan<>(wanted); }

  void visit(CharSequence text,CharSequence description,boolean enabled,boolean click,
             boolean button,int distance,boolean eligible) {
    visible++;
    if(click) clickable++;
    if(button) buttons++;
    picker.visit(text,description,false,eligible?Boolean.TRUE:null);
    int a=read(text,"text",enabled,click,distance);
    int b=read(description,"description",enabled,click,distance);
    if(Math.max(a,b)==3) exact++;
    else if(Math.max(a,b)>0) near++;
  }

  private int read(CharSequence value,String channel,boolean enabled,boolean click,int distance) {
    if(value==null) return 0;
    String s=value.toString().trim();
    if(s.isEmpty()) return 0;
    if(channel.equals("text")) texts++; else descriptions++;
    if(AUTH.matcher(s).find()) { sensitive=true; return 0; }
    if(s.toLowerCase(Locale.ROOT).matches(".*(edit|remove|delete) profiles?.*")) editControl=true;
    boolean hint=PROFILE.matcher(s).find();
    if(hint) profileHints++;
    int match=wanted.isEmpty()?0:s.equals(wanted)?3:s.equalsIgnoreCase(wanted)?2:
      s.toLowerCase(Locale.ROOT).contains(wanted.toLowerCase(Locale.ROOT))?1:0;
    if(match>0 && (kind.equals("none") || match==3 || (match==2 && kind.equals("embedded")))) {
      source=channel;
      kind=match==3?"exact":match==2?"case difference":"embedded";
      hops=distance;
    }
    if(s.length()<=72 && !PRIVATE.matcher(s).find()) {
      String row="#"+visible+" "+channel+" · "+(enabled?(click?"clickable":
        distance<0?"no button":"button "+distance+" up"):"disabled")+" · "+s;
      if((hint || match>0) && hints.size()<24) hints.add(row);
      else if(labels.size()<32) labels.add(row);
    }
    return match;
  }

  String local() {
    if(sensitive) return "";
    ArrayList<String> rows=new ArrayList<>(hints);
    if(picker.heading || (profileHints>0 && exact>0)) rows.addAll(labels);
    return String.join("\n",rows);
  }

  String summary() {
    if(sensitive) return (input?"Editable or password field":"Protected label")+" · inspection stopped";
    return "nodes "+nodes+", visible "+visible+", text "+texts+", descriptions "+descriptions+
      ", clickable "+clickable+", buttons "+buttons+", profile hints "+profileHints+
      "\nheading "+(picker.heading?"yes":"no")+", exact "+exact+", near "+near+
      ", best "+kind+" ("+source+"), click distance "+(hops<0?"none":hops)+
      "\n4.2.1 rule: "+(limit||missing||foreign?"incomplete":picker.summary())+
      (editControl?" · edit/remove control detected":"")+(limit?" · scan limit":"")+(missing?" · missing child":"")+(foreign?" · other package":"");
  }

  static final class History {
    final List<String> stages=new ArrayList<>();
    String previous="",local="",localKey="";
    int polls,empty,other,seen,changes,manual;
    void add(int seconds,PickerTrace frame) {
      seen++;
      String summary=frame.summary();
      String detail=frame.local();
      if(!detail.isEmpty() && !detail.equals(localKey)) {
        localKey=detail;
        local=seconds+"s\n"+detail;
      }
      if(summary.equals(previous)) return;
      previous=summary;
      changes++;
      if(stages.size()==6) stages.remove(1);
      stages.add(seconds+"s · "+summary);
    }
    String report(String reason,boolean mapped) {
      return "Inspect · "+reason+" · "+(mapped?"mapped":"no mapping")+
        "\nPolls "+polls+", empty "+empty+", outside app "+other+", app "+seen+
        ", click events "+manual+", stages "+changes+"\n"+String.join("\n\n",stages);
    }
  }
}
