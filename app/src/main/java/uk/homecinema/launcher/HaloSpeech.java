package uk.homecinema.launcher;

import android.Manifest;
import android.speech.tts.TextToSpeech;
import android.speech.tts.UtteranceProgressListener;
import android.speech.tts.Voice;
import android.app.Activity;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.speech.RecognitionListener;
import android.speech.RecognizerIntent;
import android.speech.SpeechRecognizer;
import android.webkit.JavascriptInterface;
import android.webkit.WebView;
import java.util.ArrayList;
import java.util.UUID;
import java.util.function.BooleanSupplier;
import org.json.JSONObject;

/** One foreground utterance. No network recognizer, wake service or retained audio. */
public final class HaloSpeech {
    static final int REQUEST = 4731;
    private final Activity host;
    private final BooleanSupplier trusted;
    private final Handler main = new Handler(Looper.getMainLooper());
    private WebView page;
    private String ticket;
    private SpeechRecognizer recognizer;
    private boolean pending;
    private final Runnable timeout = () -> finish("", "timeout");

    HaloSpeech(Activity host, BooleanSupplier trusted) {
        this.host = host;
        this.trusted = trusted;
    }

    void attach(WebView view) {
        if (!trusted.getAsBoolean()) return;
        if (page != view || ticket == null) ticket = UUID.randomUUID().toString();
        page = view;
        // Only the trusted main document receives the capability, never child frames.
        view.evaluateJavascript("window.haloVoiceAttach?.("+JSONObject.quote(ticket)+")", null);
    }

    private boolean available(String key) {
        return page != null && ticket != null && ticket.equals(key) && trusted.getAsBoolean()
                && page.isShown() && host.hasWindowFocus() && !host.isFinishing();
    }

    @JavascriptInterface public void listen(String key) {
        main.post(() -> {
            if (!available(key) || pending || recognizer != null) return;
            try {
                if (Build.VERSION.SDK_INT < 31 || !SpeechRecognizer.isOnDeviceRecognitionAvailable(host)) {
                    finish("", "unsupported");
                    return;
                }
                if (host.checkSelfPermission(Manifest.permission.RECORD_AUDIO) != PackageManager.PERMISSION_GRANTED) {
                    pending = true;
                    host.requestPermissions(new String[]{Manifest.permission.RECORD_AUDIO}, REQUEST);
                    return;
                }
                SpeechRecognizer active = SpeechRecognizer.createOnDeviceSpeechRecognizer(host);
                recognizer = active;
                active.setRecognitionListener(new RecognitionListener() {
                    @Override public void onResults(Bundle data) {
                        if (active != recognizer) return;
                        ArrayList<String> results = data == null ? null :
                                data.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION);
                        if (results == null || results.isEmpty() || results.get(0) == null) finish("", "retry");
                        else finish(results.get(0), "ok");
                    }
                    @Override public void onError(int error) {
                        if (active == recognizer) finish("", error == 12 || error == 13 ? "language" : "retry");
                    }
                    public void onReadyForSpeech(Bundle b) { if (active == recognizer) stage(ticket, "ready"); }
                    public void onBeginningOfSpeech() {}
                    public void onEndOfSpeech() { if (active == recognizer) stage(ticket, "end"); }
                    public void onRmsChanged(float rms) {}
                    public void onBufferReceived(byte[] bytes) {}
                    public void onPartialResults(Bundle b) {}
                    public void onEvent(int type, Bundle b) {}
                });
                Intent intent = new Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH)
                        .putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM)
                        .putExtra(RecognizerIntent.EXTRA_LANGUAGE, "en-GB")
                        .putExtra(RecognizerIntent.EXTRA_MAX_RESULTS, 1);
                main.postDelayed(timeout, 14000);
                active.startListening(intent);
            } catch (RuntimeException unavailable) {
                finish("", "unsupported");
            }
        });
    }

    // Permission grants never start a recording. Require another explicit tap.
    void permissionResult(boolean granted) {
        if (pending) finish("", granted ? "granted" : "denied");
    }

    @JavascriptInterface public void cancel(String key) {
        main.post(() -> { if (ticket != null && ticket.equals(key)) stop(); });
    }

    private void stage(String key, String name) {
        if (available(key)) page.evaluateJavascript("window.haloVoiceStage?.("
                + JSONObject.quote(key) + "," + JSONObject.quote(name) + ")", null);
    }

    private void finish(String text, String status) {
        stop();
        if (page == null || ticket == null || !trusted.getAsBoolean()) return;
        String value = text.length() <= 500 ? text : "";
        page.evaluateJavascript("window.haloVoiceResult?.("+JSONObject.quote(ticket)+","
                +JSONObject.quote(value)+","+JSONObject.quote(status)+")", null);
    }

    // Short, local replies only. Never fall back to a network voice.
    private TextToSpeech speaker;
    private int generation;

    private void quiet() {
        generation++;
        TextToSpeech old = speaker;
        speaker = null;
        if (old != null) {
            try { old.stop(); old.shutdown(); } catch (RuntimeException ignored) {}
        }
    }

    private void spoken(int turn, String key, boolean ok) {
        main.post(() -> {
            if (generation != turn) return;
            quiet();
            if (available(key)) page.evaluateJavascript("window.haloSpoken?.("
                    + JSONObject.quote(key) + "," + ok + ")", null);
        });
    }

    @JavascriptInterface public void say(String key, String words) {
        main.post(() -> {
            if (!available(key) || recognizer != null || words == null || words.length() > 350) return;
            quiet();
            int turn = generation;
            try {
                speaker = new TextToSpeech(host, status -> main.post(() -> {
                    if (generation != turn) return;
                    try {
                        if (status == TextToSpeech.SUCCESS && available(key)) {
                            Voice chosen = null;
                            for (Voice v : speaker.getVoices()) {
                                if (v.isNetworkConnectionRequired() || !"en".equals(v.getLocale().getLanguage())
                                        || v.getFeatures().contains("notInstalled")) continue;
                                chosen = v;
                                if ("GB".equals(v.getLocale().getCountry())) break;
                            }
                            if (chosen != null && speaker.setVoice(chosen) == TextToSpeech.SUCCESS
                                    && chosen.equals(speaker.getVoice())) {
                                speaker.setOnUtteranceProgressListener(new UtteranceProgressListener() {
                                    public void onStart(String id) {
                                        main.post(() -> { if (generation == turn) stage(key, "play"); });
                                    }
                                    public void onDone(String id) { spoken(turn, key, true); }
                                    public void onError(String id) { spoken(turn, key, false); }
                                });
                                if (speaker.speak(words, TextToSpeech.QUEUE_FLUSH, null, "local")
                                        == TextToSpeech.SUCCESS) return;
                            }
                        }
                    } catch (RuntimeException ignored) {}
                    spoken(turn, key, false);
                }));
            } catch (RuntimeException ignored) { spoken(turn, key, false); }
        });
    }

    void pause() {
        quiet();
        if (recognizer != null) finish("", "retry");
    }

    void stop() {
        quiet();
        pending = false;
        main.removeCallbacks(timeout);
        SpeechRecognizer old = recognizer;
        recognizer = null;
        if (old != null) {
            try { old.cancel(); } catch (RuntimeException ignored) {}
            try { old.destroy(); } catch (RuntimeException ignored) {}
        }
    }

    void detach() {
        ticket = null;
        page = null;
        stop();
    }
}
