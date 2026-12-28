package uk.homecinema.launcher;

import org.junit.Test;
import static org.junit.Assert.*;

public class PickerTraceTest {
  @Test public void localLabelsNeverEnterReport() {
    PickerTrace f=new PickerTrace("SampleName");
    f.visit("Who’s watching?",null,true,false,false,-1,false);
    f.visit(null,"SampleName",true,false,false,1,true);
    assertTrue(f.local().contains("SampleName"));
    assertTrue(f.summary().contains("one matching button"));
    assertTrue(f.summary().contains("exact (description)"));
    PickerTrace.History h=new PickerTrace.History();
    h.add(1,f); h.add(2,f);
    assertEquals(1,h.stages.size());
    assertFalse(h.report("Done",true).contains("SampleName"));
    assertFalse(h.report("Done",true).contains("watching"));
  }
  @Test public void detectNearMatchesWithoutRelaxingClicks() {
    PickerTrace f=new PickerTrace("SampleName");
    f.visit("Choose a profile",null,true,false,false,-1,false);
    f.visit(null,"Profile: SampleName",true,true,true,0,true);
    assertEquals(1,f.near);
    assertTrue(f.summary().contains("embedded"));
    assertFalse(f.picker.ready());
    f.visit("samplename",null,true,true,true,0,true);
    assertTrue(f.summary().contains("case difference"));
    assertFalse(f.picker.ready());
  }
  @Test public void protectedFrameDoesNotExposeLabels() {
    PickerTrace f=new PickerTrace("Example");
    f.visit("Profile Example",null,true,true,true,0,true);
    f.visit("PIN required",null,true,false,false,-1,false);
    assertTrue(f.sensitive);
    assertEquals("",f.local());
    assertFalse(f.summary().contains("Example"));
  }
  @Test public void identifyEditGuardWithoutCopyingText() {
    PickerTrace f=new PickerTrace("Viewer");
    f.visit("Who's watching?",null,true,false,false,-1,false);
    f.visit(null,"Edit profiles",true,true,true,0,true);
    assertTrue(f.summary().contains("edit/remove control detected"));
    assertFalse(f.summary().contains("Edit profiles"));
    assertFalse(f.picker.ready());
  }
  @Test public void noMappingAndBoundedHistory() {
    PickerTrace.History h=new PickerTrace.History();
    for(int i=0;i<15;i++) {
      PickerTrace f=new PickerTrace("");
      f.nodes=i;
      f.visit("Account person@example.com",null,true,true,true,0,true);
      assertTrue(f.local().isEmpty());
      assertEquals(0,f.exact+f.near);
      h.add(i,f);
    }
    assertEquals(6,h.stages.size());
    assertTrue(h.stages.get(0).startsWith("0s"));
    assertTrue(h.stages.get(5).startsWith("14s"));
  }
}
