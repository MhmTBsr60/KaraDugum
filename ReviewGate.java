package com.orynexa.karadugum;

import java.util.BitSet;

/** Installation-local review eligibility; no player identity, rating, or economy data. */
final class ReviewGate {
    static final int FIRST_REQUEST_LEVELS = 15;
    static final long COOLDOWN_MS = 60L * 24 * 60 * 60 * 1000;
    private final BitSet wins = new BitSet(301);
    private int attemptedCount;
    private long lastAttempt, lastElapsed, verifiedWait;
    private int lastBoot;

    ReviewGate(String stored, int attemptedCount, long lastAttempt, long lastElapsed, int lastBoot, long verifiedWait) {
        if (!stored.isEmpty()) {
            for (String part : stored.split(",", -1)) {
                int level = Integer.parseInt(part);
                if (level < 1 || level > 300 || wins.get(level)) throw new IllegalArgumentException("review levels");
                wins.set(level);
            }
        }
        if (attemptedCount < 0 || attemptedCount > wins.cardinality() || lastAttempt < 0 || lastElapsed < 0
            || verifiedWait < 0 || verifiedWait > COOLDOWN_MS
            || (lastAttempt == 0 && (attemptedCount != 0 || verifiedWait != 0)) || (lastAttempt > 0 && attemptedCount < FIRST_REQUEST_LEVELS))
            throw new IllegalArgumentException("review history");
        this.attemptedCount = attemptedCount;
        this.lastAttempt = lastAttempt;
        this.lastElapsed = lastElapsed;
        this.lastBoot = lastBoot;
        this.verifiedWait = verifiedWait;
    }
    boolean record(int level) {
        if (level < 1 || level > 300 || wins.get(level)) return false;
        wins.set(level);
        return true;
    }
    int count() { return wins.cardinality(); }
    boolean eligible(long now, long elapsed, int boot) {
        if (count() < FIRST_REQUEST_LEVELS || count() <= attemptedCount || now <= 0 || elapsed < 0) return false;
        if (lastAttempt == 0) return true;
        if (now < lastAttempt || now - lastAttempt < COOLDOWN_MS) return false;
        // Do not trust a forward wall-clock jump, even across reboot. Count only
        // observed monotonic time. Unobserved time before a reboot is conservatively lost.
        return verifiedWait + delta(elapsed, boot) >= COOLDOWN_MS;
    }
    void markAttempt(long now, long elapsed, int boot) {
        if (!eligible(now, elapsed, boot)) throw new IllegalStateException("review not eligible");
        attemptedCount = count(); lastAttempt = now; lastElapsed = elapsed; lastBoot = boot; verifiedWait = 0;
    }
    private long delta(long elapsed, int boot) {
        if (elapsed < 0) return 0;
        long increment;
        if (boot >= 0 && lastBoot >= 0 && boot != lastBoot) increment = elapsed;
        else increment = elapsed >= lastElapsed ? elapsed - lastElapsed : 0;
        return Math.min(COOLDOWN_MS, increment);
    }
    // Checkpoint existing writes or occasional safe-screen visits; never poll.
    boolean checkpoint(long elapsed, int boot, boolean force) {
        if (lastAttempt == 0 || elapsed < 0 || verifiedWait == COOLDOWN_MS) return false;
        long increment = delta(elapsed, boot);
        if (!force && boot == lastBoot && elapsed >= lastElapsed && increment < 24L * 60 * 60 * 1000) return false;
        verifiedWait = Math.min(COOLDOWN_MS, verifiedWait + increment);
        lastElapsed = elapsed; lastBoot = boot;
        return true;
    }
    String levels() {
        StringBuilder out = new StringBuilder();
        for (int i = wins.nextSetBit(1); i >= 0; i = wins.nextSetBit(i + 1)) {
            if (out.length() != 0) out.append(',');
            out.append(i);
        }
        return out.toString();
    }
    int attemptedCount() { return attemptedCount; }
    long lastAttempt() { return lastAttempt; }
    long lastElapsed() { return lastElapsed; }
    int lastBoot() { return lastBoot; }
    long verifiedWait() { return verifiedWait; }
}
