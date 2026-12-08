package com.orynexa.karadugum;

import android.app.Activity;
import android.content.Context;
import android.content.SharedPreferences;
import android.os.SystemClock;
import android.provider.Settings;
import android.webkit.WebView;
import com.google.android.play.core.review.ReviewInfo;
import com.google.android.play.core.review.ReviewManager;
import com.google.android.play.core.review.ReviewManagerFactory;
import java.util.function.BooleanSupplier;
import java.util.function.Supplier;

/** Main-thread adapter for the official, quota-controlled Play In-App Review API. */
final class PlayReviewController {
    private final Activity activity;
    private final Supplier<WebView> web;
    private final BooleanSupplier nativeSafe;
    private final SharedPreferences preferences;
    private boolean inFlight;
    PlayReviewController(Activity activity, Supplier<WebView> web, BooleanSupplier nativeSafe) {
        this.activity = activity;
        this.web = web;
        this.nativeSafe = nativeSafe;
        preferences = activity.getSharedPreferences("kd_review_v1", Context.MODE_PRIVATE);
    }
    private ReviewGate load() {
        return new ReviewGate(preferences.getString("levels", ""), preferences.getInt("countAtAttempt", 0),
            preferences.getLong("lastAttempt", 0L), preferences.getLong("lastElapsed", 0L), preferences.getInt("lastBoot", -1), preferences.getLong("verifiedWait", 0L));
    }
    private boolean persist(ReviewGate state) {
        // One small atomic record; failure must never permit a second prompt.
        return preferences.edit().putString("levels", state.levels()).putInt("countAtAttempt", state.attemptedCount())
            .putLong("lastAttempt", state.lastAttempt()).putLong("lastElapsed", state.lastElapsed())
            .putInt("lastBoot", state.lastBoot()).putLong("verifiedWait", state.verifiedWait()).commit();
    }
    private int bootCount() {
        try { return Settings.Global.getInt(activity.getContentResolver(), Settings.Global.BOOT_COUNT, -1); }
        catch (RuntimeException ignored) { return -1; }
    }
    void recordNewLevel(int level) {
        try {
            ReviewGate state = load();
            if (state.record(level)) {
                state.checkpoint(SystemClock.elapsedRealtime(), bootCount(), true);
                persist(state);
            }
        } catch (RuntimeException ignored) { /* fail closed, never alter game progress */ }
    }
    private boolean safe() {
        return !activity.isFinishing() && !activity.isDestroyed() && nativeSafe.getAsBoolean() && web.get() != null;
    }
    private boolean eligible() {
        try {
            ReviewGate state = load();
            long elapsed = SystemClock.elapsedRealtime();
            int boot = bootCount();
            if (state.checkpoint(elapsed, boot, false) && !persist(state)) return false;
            return state.eligible(System.currentTimeMillis(), elapsed, boot);
        }
        catch (RuntimeException ignored) { return false; }
    }
    private void probe(Runnable onSafe) {
        if (!safe()) { inFlight = false; return; }
        WebView current = web.get();
        try {
            current.evaluateJavascript("Boolean(window.kdReview && window.kdReview.canPresent())", result -> {
                if (current != web.get() || !safe() || !"true".equals(result)) { inFlight = false; return; }
                onSafe.run();
            });
        } catch (RuntimeException ignored) { inFlight = false; }
    }
    void maybeRequest() {
        if (inFlight || !safe() || !eligible()) return;
        inFlight = true;
        probe(this::request);
    }
    private void request() {
        try {
            if (!safe()) { inFlight = false; return; }
            ReviewGate state = load();
            long now = System.currentTimeMillis(), elapsed = SystemClock.elapsedRealtime();
            int boot = bootCount();
            if (!state.eligible(now, elapsed, boot)) { inFlight = false; return; }
            // Reserve the cooldown BEFORE asking Play, including quota suppression or API failure.
            state.markAttempt(now, elapsed, boot);
            if (!persist(state)) { inFlight = false; return; }
            ReviewManager manager = ReviewManagerFactory.create(activity);
            manager.requestReviewFlow().addOnCompleteListener(task -> {
                if (!task.isSuccessful() || !safe()) { inFlight = false; return; }
                ReviewInfo info = task.getResult();
                if (info == null) { inFlight = false; return; }
                // A modal/ad may have opened while the asynchronous SDK request was pending.
                probe(() -> launch(manager, info));
            });
        } catch (RuntimeException ignored) { inFlight = false; }
    }
    private void launch(ReviewManager manager, ReviewInfo info) {
        if (!safe()) { inFlight = false; return; }
        try {
            manager.launchReviewFlow(activity, info).addOnCompleteListener(task -> {
                // Play intentionally does not disclose whether a dialog or rating was submitted.
                inFlight = false;
            });
        } catch (RuntimeException ignored) { inFlight = false; }
    }
}
