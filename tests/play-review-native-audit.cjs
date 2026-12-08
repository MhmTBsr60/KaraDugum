'use strict';
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),assert=require('node:assert/strict'),{execFileSync}=require('node:child_process');
const root=path.resolve(__dirname,'..'),tmp=fs.mkdtempSync(path.join(os.tmpdir(),'kd-play-review-')),files=[];
function write(name,text){const f=path.join(tmp,name);fs.mkdirSync(path.dirname(f),{recursive:true});fs.writeFileSync(f,text);files.push(f)}
write('android/content/Context.java','package android.content; public class Context { public static final int MODE_PRIVATE=0; }');
write('android/content/SharedPreferences.java',`package android.content; import java.util.*; public class SharedPreferences {
 public final Map<String,Object> data=new HashMap<>(); public boolean allow=true;
 public String getString(String k,String d){return (String)data.getOrDefault(k,d);} public int getInt(String k,int d){return (Integer)data.getOrDefault(k,d);} public long getLong(String k,long d){return (Long)data.getOrDefault(k,d);}
 public Editor edit(){return new Editor();} public class Editor { final Map<String,Object> staged=new HashMap<>(); public Editor putString(String k,String v){staged.put(k,v);return this;} public Editor putInt(String k,int v){staged.put(k,v);return this;} public Editor putLong(String k,long v){staged.put(k,v);return this;} public boolean commit(){if(!allow)return false;data.putAll(staged);return true;} }
}`);
write('android/app/Activity.java',`package android.app; import android.content.*; public class Activity extends Context { public boolean finishing,destroyed; public final SharedPreferences prefs=new SharedPreferences(); public SharedPreferences getSharedPreferences(String name,int mode){return prefs;} public Object getContentResolver(){return null;} public boolean isFinishing(){return finishing;} public boolean isDestroyed(){return destroyed;} }`);
write('android/os/SystemClock.java','package android.os; public class SystemClock { public static long elapsed=100; public static long elapsedRealtime(){return elapsed;} }');
write('android/provider/Settings.java','package android.provider; public class Settings {public static class Global {public static final String BOOT_COUNT="boot_count"; public static int boot=1; public static int getInt(Object resolver,String name,int d){return boot;}}}');
write('android/webkit/WebView.java',`package android.webkit; import java.util.function.Consumer; public class WebView { public Consumer<String> callback; public int probes; public void evaluateJavascript(String code,Consumer<String> c){if(!code.contains("kdReview.canPresent"))throw new AssertionError(code);callback=c;probes++;} public void answer(boolean value){Consumer<String> c=callback;callback=null;c.accept(String.valueOf(value));} }`);
write('com/google/android/play/core/review/ReviewInfo.java','package com.google.android.play.core.review; public class ReviewInfo {}');
write('com/google/android/play/core/review/FakeTask.java',`package com.google.android.play.core.review; import java.util.function.Consumer; public class FakeTask<T>{Consumer<FakeTask<T>> listener; boolean ok; T value; public FakeTask<T> addOnCompleteListener(Consumer<FakeTask<T>> c){listener=c;return this;} public boolean isSuccessful(){return ok;} public T getResult(){return value;} public void finish(boolean ok,T value){this.ok=ok;this.value=value;listener.accept(this);} }`);
write('com/google/android/play/core/review/ReviewManager.java',`package com.google.android.play.core.review; import android.app.Activity; public class ReviewManager {public int requests,launches; public Runnable beforeRequest; public FakeTask<ReviewInfo> request; public FakeTask<Void> launch; public FakeTask<ReviewInfo> requestReviewFlow(){if(beforeRequest!=null)beforeRequest.run();requests++;return request=new FakeTask<>();} public FakeTask<Void> launchReviewFlow(Activity a,ReviewInfo info){launches++;return launch=new FakeTask<>();}}`);
write('com/google/android/play/core/review/ReviewManagerFactory.java','package com.google.android.play.core.review; import android.app.Activity; public class ReviewManagerFactory {public static final ReviewManager manager=new ReviewManager(); public static ReviewManager create(Activity a){return manager;}}');
write('com/orynexa/karadugum/ReviewAudit.java',`package com.orynexa.karadugum;
import android.app.Activity; import android.webkit.WebView; import android.os.SystemClock; import android.provider.Settings; import com.google.android.play.core.review.*;
public class ReviewAudit {
 static int checks; static void check(boolean ok){checks++;if(!ok)throw new AssertionError("check "+checks);}
 public static void main(String[] args) {
  long t=1800000000000L,c=ReviewGate.COOLDOWN_MS; ReviewGate gate=new ReviewGate("",0,0,0,-1,0);
  for(int i=1;i<=14;i++)check(gate.record(i)); check(!gate.eligible(t,10,1)); check(!gate.record(1)); check(!gate.record(0)); check(!gate.record(301));
  check(gate.record(15));check(gate.eligible(t,10,1));gate.markAttempt(t,10,1);check(!gate.eligible(t+c,10+c,1));
  check(gate.record(16));check(!gate.eligible(t+c-1,10+c,1));check(!gate.eligible(t+c,10+c-1,1));check(!gate.eligible(t-1,10+c,1));
  check(gate.eligible(t+c,10+c,1)); check(!gate.eligible(t+c,0,2));check(!gate.eligible(t+c-1,0,2));check(!gate.eligible(t+c,0,-1));check(gate.eligible(t+c,10+c,-1));
  check(gate.checkpoint(10+c/2,1,true));check(!gate.eligible(t+c,0,2));check(gate.eligible(t+c,c/2,2));check(gate.checkpoint(c/2,2,true));check(gate.verifiedWait()==c);check(gate.eligible(t+c,0,3));
  ReviewGate persisted=new ReviewGate(gate.levels(),gate.attemptedCount(),gate.lastAttempt(),gate.lastElapsed(),gate.lastBoot(),gate.verifiedWait());check(persisted.count()==16);check(!persisted.eligible(t+c-1,10+c,1));
  try{new ReviewGate("1,1",0,0,0,-1,0);throw new AssertionError();}catch(IllegalArgumentException expected){checks++;}
  Activity a=new Activity();WebView w=new WebView();boolean[] safe={true};ReviewManager m=ReviewManagerFactory.manager;
  PlayReviewController controller=new PlayReviewController(a,()->w,()->safe[0]);
  for(int i=1;i<=14;i++)controller.recordNewLevel(i);controller.maybeRequest();check(w.probes==0);
  controller.recordNewLevel(15);controller.recordNewLevel(15);safe[0]=false;controller.maybeRequest();check(w.probes==0);
  safe[0]=true;controller.maybeRequest();controller.maybeRequest();check(w.probes==1);w.answer(false);check(m.requests==0);
  controller.maybeRequest();a.prefs.allow=false;w.answer(true);check(m.requests==0);a.prefs.allow=true;
  m.beforeRequest=()->check(a.prefs.getLong("lastAttempt",0)>0);
  controller.maybeRequest();w.answer(true);check(m.requests==1);controller.maybeRequest();check(m.requests==1);
  safe[0]=false;m.request.finish(true,new ReviewInfo());check(m.launches==0);
  safe[0]=true;controller.recordNewLevel(16);controller.maybeRequest();check(m.requests==1);
  // Simulate a new boot more than 60 days later, with durable history and a further unique completion.
  a.prefs.data.put("lastAttempt",System.currentTimeMillis()-c-1000);Settings.Global.boot=2;SystemClock.elapsed=c+1000;
  PlayReviewController reopened=new PlayReviewController(a,()->w,()->safe[0]);reopened.maybeRequest();w.answer(true);check(m.requests==2);
  m.request.finish(true,new ReviewInfo());check(w.callback!=null);w.answer(false);check(m.launches==0);
  a.prefs.data.put("lastAttempt",System.currentTimeMillis()-c-1000);Settings.Global.boot=3;SystemClock.elapsed=c+1000;reopened.recordNewLevel(17);
  reopened.maybeRequest();w.answer(true);m.request.finish(true,new ReviewInfo());w.answer(true);check(m.launches==1);m.launch.finish(true,null);reopened.maybeRequest();check(m.launches==1);
  a.prefs.data.put("lastAttempt",System.currentTimeMillis()-c-1000);Settings.Global.boot=4;SystemClock.elapsed=c+1000;reopened.recordNewLevel(18);reopened.maybeRequest();w.answer(true);m.request.finish(false,null);check(m.launches==1);
  reopened.maybeRequest();check(m.requests==4);
  System.out.println("PASS: "+checks+" native gate/async SDK model assertions (not real Play UI)");
 }
}`);
files.push(path.join(root,'ReviewGate.java'),path.join(root,'PlayReviewController.java'));
try{const args=['-d',tmp,...files];try{execFileSync('javac',args,{stdio:'inherit'})}catch(e){if(e.code!=='ENOENT')throw e;execFileSync('java',['com.sun.tools.javac.Main',...args],{stdio:'inherit'})}
execFileSync('java',['-cp',tmp,'com.orynexa.karadugum.ReviewAudit'],{stdio:'inherit'});
const native=fs.readFileSync(path.join(root,'MainActivity.java'),'utf8');assert.match(native,/audienceAnswered && audience\.band\(\) == AudiencePolicy\.Band\.ADULT/);assert.match(native,/uiFeedbackForeground && view != null && view\.hasWindowFocus\(\)/);assert.match(native,/!audienceOptionsBusy\(\)/);assert.match(native,/market:\/\/details\?id=com\.orynexa\.karadugum/);assert.match(native,/https:\/\/play\.google\.com\/store\/apps\/details\?id=com\.orynexa\.karadugum/);
}finally{fs.rmSync(tmp,{recursive:true,force:true})}
