#!/usr/bin/env python3
"""Summarize the ten slowest observed browser tasks in a PERF_TRACE=1 audit directory."""
import argparse
import gzip
import json
from pathlib import Path
from statistics import median


def read_events(path):
    # Chromium emits one event per line, so a whole 2,000-move trace need not fit in memory.
    decoder = json.JSONDecoder()
    with gzip.open(path, "rt", encoding="utf-8") as stream:
        for line in stream:
            line = line.strip().rstrip(",")
            if line.startswith("{") and '"pid"' in line and '"ph"' in line:
                event, _ = decoder.raw_decode(line)
                if "name" in event:
                    yield event


def summarize(directory):
    path = directory / "soak-trace.json.gz"
    meta = json.loads((directory / "trace-meta.json").read_text())
    marks = {e["name"]: e for e in read_events(path) if e["name"].startswith("kd-soak-")}
    anchor = marks["kd-soak-start"]
    gc = [(marks[f"kd-soak-gc-begin-{i}"]["ts"], marks[f"kd-soak-gc-end-{i}"]["ts"]) for i in range(4)]
    # PerformanceEntry is in milliseconds since the page time origin. CDP uses microseconds.
    origin = anchor["ts"] - 1000 * meta["anchor"]
    samples = sorted(meta["tasks"], key=lambda entry: -entry["duration"])
    peaks = [{"startMs": sample["start"], "durationMs": sample["duration"], "events": []} for sample in samples[:10]]
    for event in read_events(path):
        if (event["pid"], event["tid"]) != (anchor["pid"], anchor["tid"]) or event.get("dur", 0) < 400:
            continue
        for peak in peaks:
            start = origin + peak["startMs"] * 1000
            end = start + 1000 * peak["durationMs"]
            if start - 3000 <= event["ts"] <= end + 1000:
                peak["events"].append(event)

    for peak in peaks:
        start = origin + peak["startMs"] * 1000
        end = start + 1000 * peak["durationMs"]
        events = peak.pop("events")
        candidates = [event for event in events if event["name"].endswith("RunTask")]
        if not candidates:
            raise ValueError("Trace does not cover an observed long task")
        enclosing = min(candidates, key=lambda e: abs(e["ts"]-start) + abs(e["dur"]-1000*peak["durationMs"]))
        peak["matchedTaskMs"] = round(enclosing["dur"] / 1000, 2)
        peak["matchStartErrorMs"] = round((enclosing["ts"] - start) / 1000, 2)
        peak["overlapsForcedGC"] = any(start <= b and a <= end for a, b in gc)
        nested = [e for e in events if e is not enclosing and
                  enclosing["ts"] <= e["ts"] < enclosing["ts"] + enclosing["dur"]]
        peak["inclusiveChildren"] = []
        for event in sorted(nested, key=lambda e: -e["dur"])[:15]:
            data = event.get("args", {}).get("data", {})
            peak["inclusiveChildren"].append({
                "event": event["name"], "durationMs": round(event["dur"] / 1000, 2),
                "file": data.get("url", "").split("?")[0].split("/")[-1], "line": data.get("lineNumber"),
                "function": data.get("functionName")
            })

    durations = sorted(entry["duration"] for entry in samples)
    return {
        "count": len(samples), "medianMs": median(durations) if durations else 0,
        "p95Ms": durations[int(.95 * len(durations))] if durations else 0,
        "gcWindowMs": [round((end - start) / 1000, 2) for start, end in gc],
        "peaks": peaks,
        "note": "Child timings are inclusive and can overlap. Overlap with a forced GC is not proof of causation."
    }


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("audit_directory", type=Path)
    args = parser.parse_args()
    print(json.dumps(summarize(args.audit_directory), indent=2))
