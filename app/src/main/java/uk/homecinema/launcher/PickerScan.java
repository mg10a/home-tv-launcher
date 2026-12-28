package uk.homecinema.launcher;

import java.util.*;
import java.util.regex.Pattern;

// Scans one visible window. No node text is returned to diagnostics.
final class PickerScan<T> {
  private static final Pattern TITLE=Pattern.compile(
    "(who['’]s watching|who is watching|who['’]s watching today|who['’]s using (iplayer|bbc iplayer)|"+
    "(choose|select|pick|switch) (a |your |an )?(profile|account)|switch profiles)[?]?",
    Pattern.CASE_INSENSITIVE);
  private static final Pattern STOP=Pattern.compile(
    "\\b(pin|password|passcode|sign in|log in|unlock|parental control[s]?|verification|security code|"+
    "exit kids|leave kids|edit profiles?|delete profile|remove profile|forgot pin)\\b",Pattern.CASE_INSENSITIVE);
  private static final Pattern CONTROL=Pattern.compile(
    "((add|create|manage|edit|delete|remove|switch|change|select|choose|new)\\b.*|cancel|continue|ok|done|back|guest mode|[0-9]+)",
    Pattern.CASE_INSENSITIVE);
  final String wanted;
  boolean heading,blocked,incomplete;
  int labels,matches;
  T target;
  PickerScan(String name) { wanted=name.trim(); }

  void visit(CharSequence text,CharSequence description,boolean sensitive,T action) {
    if(sensitive) { blocked=true; return; }
    boolean found=false;
    for(CharSequence value:new CharSequence[]{text,description}) {
      if(value==null) continue;
      String s=value.toString().trim();
      if(s.isEmpty()) continue;
      labels++;
      String normal=s.replaceAll("\\s+"," ");
      if(STOP.matcher(normal).find()) blocked=true;
      if(TITLE.matcher(normal).matches()) heading=true;
      else if(s.equals(wanted) && !CONTROL.matcher(normal).matches()) found=true;
    }
    if(found) { matches++; target=action; }
  }

  boolean ready() {
    return !blocked && !incomplete && heading && matches==1 && target!=null;
  }

  String summary() {
    if(blocked) return "Protected or editing screen · stopped";
    if(incomplete) return "Incomplete screen · skipped";
    if(labels==0) return "No readable labels";
    return (heading?"Picker found":"No recognised picker")+" · "+
      (matches==0?"no exact name":matches>1?"ambiguous name":target==null?"name found, no button":"one matching button");
  }
}
