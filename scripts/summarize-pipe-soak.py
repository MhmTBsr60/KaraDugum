#!/usr/bin/env python3
"""Attribute renderer phases and main-thread work for one tests/pipe-soak-profile.cjs run."""
import argparse
from bisect import bisect_left, bisect_right
from collections import defaultdict
import gzip
import json
import math
from pathlib import Path
import statistics


def distribution(values):
    """Use the nearest-rank percentile on unrounded durations (milliseconds)."""
    if not values:
        return {"n": 0, "sumMs": 0, "p50": 0, "p95": 0, "p99": 0, "max": 0}
    v = sorted(values)
    def percentile(p):
        return round(v[math.ceil(len(v) * p) - 1], 3)
    return {"n": len(v), "sumMs": round(sum(v), 3), "p50": round(statistics.median(v), 3),
            "p95": percentile(.95), "p99": percentile(.99), "max": round(v[-1], 3)}


class Intervals:
    """Disjoint interval union; indexed intersection sums avoid a trace-wide Cartesian join."""
    def __init__(self, pairs):
        self.starts, self.ends = [], []
        for start, end in sorted(pairs):
            if self.ends and self.ends[-1] >= start:
                self.ends[-1] = max(self.ends[-1], end)
            else:
                self.starts.append(start)
                self.ends.append(end)

    def intersections(self, start, end):
        first = bisect_right(self.ends, start)
        last = bisect_left(self.starts, end)
        for i in range(first, last):
            yield max(start, self.starts[i]), min(end, self.ends[i])

    def overlap(self, start, end):
        return sum(b-a for a,b in self.intersections(start,end))


def trace_events(path, required=None):
    decoder = json.JSONDecoder()
    with gzip.open(path, "rt", encoding="utf-8") as stream:
        for line in stream:
            if required and required not in line:
                continue
            if line.startswith('{"args"') or (line.startswith('{') and '"pid"' in line and '"ph"' in line):
                event, _ = decoder.raw_decode(line)
                if "name" in event:
                    yield event


def summarize(directory):
    phases = defaultdict(list)
    frames, intervals = [], []
    with (directory/"phases.ndjson").open() as source:
        for line in source:
            block = json.loads(line)
            frames += block["frames"]
            # Ignore cross-sub-batch controller/I/O gaps, not slow frames within a batch.
            intervals += block["frames"][1:]
            for name, values in block["times"].items():
                phases[name].extend(zip(values[::2], values[1::2]))
    report = json.loads((directory/"report.json").read_text())
    meta = json.loads((directory/"trace-meta.json").read_text())
    path = directory/"soak-trace.json.gz"
    marks = {e["name"]: e for e in trace_events(path, "kd-soak-") if e["name"].startswith("kd-soak-")}
    anchor = marks["kd-soak-start"]
    origin = anchor["ts"]/1000 - meta["anchor"]
    target = (anchor["pid"], anchor["tid"])
    end = min(marks["kd-soak-end"]["ts"], anchor["ts"] + report["durationMs"] * 1000)
    measured = [e for e in meta["tasks"] if anchor["ts"] <= (origin+e["start"])*1000 < end]
    tasks, task_starts, task_sources, layout, style, callbacks = [], [], [], [], [], []
    categories = {"Layout", "PrePaint", "UpdateLayoutTree", "Paint", "Layerize", "FireAnimationFrame",
                  "FunctionCall", "EventDispatch", "MinorGC", "MajorGC", "HitTest", "RunMicrotasks"}
    top = sorted(measured, key=lambda e: -e["duration"])[:8]
    nested = [[] for _ in top]
    for e in trace_events(path):
        if ((e["pid"], e["tid"]) != target or "dur" not in e or
                not anchor["ts"] <= e["ts"] < end):
            continue
        name = e["name"]
        start, duration = e["ts"]/1000-origin, e["dur"]/1000
        if name.endswith("RunTask"):
            tasks.append(duration)
            task_starts.append(start)
            task_sources.append((e.get("tdur"), e.get("args", {}).get("src_func")))
        elif name == "Layout":
            layout.append((start, start+duration))
        elif name == "UpdateLayoutTree":
            style.append((start, start+duration))
        elif name == "FunctionCall":
            callbacks.append((start, start+duration))
        if duration < .5 or (name not in categories and not name.endswith("RunTask")):
            continue
        for i, peak in enumerate(top):
            if peak["start"]-1 <= start < peak["start"]+peak["duration"]+1:
                data = e.get("args", {}).get("data", {})
                nested[i].append({"event": name, "startMs": round(start, 3), "ms": round(duration, 3),
                                  "function": data.get("functionName"), "source": data.get("url", "").split("/")[-1],
                                  "line": data.get("lineNumber")})
    phase_time = {key: distribution([end-start for start, end in pairs]) for key, pairs in phases.items()}
    for key in ["textureHit","textureMiss","geometry","refreshSegments","planEnergy","rebuildSettled","drawSettled","drawStoneReflections","rebuildStoneStencil","drawChannel","drawCrest","drawRing","paintSettled","render","energyRaf","dispatch"]:
        phase_time.setdefault(key, distribution([]))
    texture = Intervals(phases["textureHit"] + phases["textureMiss"])
    for label, phase in [("planExcludingTexture", "planEnergy"), ("drawChannelExcludingTexture", "drawChannel")]:
        phase_time[label] = distribution([max(0, end-start-texture.overlap(start,end)) for start,end in phases[phase]])
    indexed = {key: Intervals(pairs) for key, pairs in phases.items()}
    indexed["anyFunctionCall"] = Intervals(callbacks)
    def layout_charge(pairs):
        return {"total": distribution([end-start for start,end in pairs]),
                "overlapMs": {key: round(sum(intervals.overlap(start,end) for start,end in pairs),3)
                              for key,intervals in indexed.items()}}
    gc = [(marks[f"kd-soak-gc-begin-{i}"]["ts"]/1000-origin, marks[f"kd-soak-gc-end-{i}"]["ts"]/1000-origin)
          for i in range(4)]
    renderer_peaks = []
    indexed_layout, indexed_style, indexed_gc = Intervals(layout), Intervals(style), Intervals(gc)
    outside_gc = [duration for duration,start in zip(tasks, task_starts)
                  if not indexed_gc.overlap(start, start+duration)]
    def attributed_interval(start, stop):
        charged = {k: round(r.overlap(start, stop), 3) for k, r in indexed.items()}
        for label, name in [("planExcludingTexture", "planEnergy"), ("drawChannelExcludingTexture", "drawChannel")]:
            charged[label] = round(sum(max(0, b-a-texture.overlap(a,b)) for a,b in
                                       indexed[name].intersections(start,stop)), 3) if name in indexed else 0
        return {
            "startMs": round(start, 3), "durationMs": round(stop-start, 3),
            "layoutMs": round(indexed_layout.overlap(start, stop), 3),
            "styleMs": round(indexed_style.overlap(start, stop), 3),
            "forcedGcOverlapMs": round(indexed_gc.overlap(start, stop), 3),
            "phaseOverlapMs": charged,
        }
    for i in sorted(range(len(tasks)), key=lambda i: tasks[i], reverse=True)[:8]:
        start, duration = task_starts[i], tasks[i]
        peak = attributed_interval(start, start+duration)
        thread_us, posted_by = task_sources[i]
        peak["threadMs"] = thread_us/1000 if thread_us is not None else None
        peak["postedBy"] = posted_by
        renderer_peaks.append(peak)
    peak_raf = attributed_interval(*max(phases["energyRaf"], key=lambda i: i[1]-i[0]))
    peaks = []
    for peak, events in zip(top,nested):
        start, stop = peak["start"], peak["start"] + peak["duration"]
        peaks.append({
            **peak, "forcedGcOverlapMs": round(Intervals(gc).overlap(start,stop),3),
            "phaseOverlapMs": {k: round(r.overlap(start,stop),3) for k,r in indexed.items()},
            "inclusiveChildren": sorted(events,key=lambda e:-e["ms"])[:12]
        })
    return {"profile":report["profile"],"source":report["source"],"durationMs":round(report["durationMs"],2),
            "passed":report["passed"],"dispatches":report["completed"],"device":report["device"],
            "input": report["inputSequenceSha256"],"finalState":report["finalBoardSha256"],
            "warmupClicks": report["warmupClicks"],"watchdogMs":report["watchdogMs"],
            "taskPopulation":"All renderer-main RunTask events starting between the soak start and the final post-checkpoint observation. Includes browser and audit callbacks.",
            "mainThreadTasks":{**distribution(tasks), "over50Ms":sum(t > 50.0 for t in tasks)},"outsideForcedGc":{**distribution(outside_gc), "over50Ms":sum(t > 50.0 for t in outside_gc)},
            "observedLongTasks":distribution([e["duration"] for e in measured]),
            "frameIntervals":distribution(intervals),"allDispatchFrames":distribution(frames),"phases":phase_time,
            "layout":layout_charge(layout),"styleRecalculation":layout_charge(style),"longestTasks":peaks,"allTaskPeaks":renderer_peaks,
            "peakEnergyRaf":peak_raf,
            "note":"Phase durations are wall time and can nest; planExcludingTexture and drawChannelExcludingTexture remove nested texture time. Layout and style overlap are charged only once within each named phase. Browser GPU-thread costs are not included."}


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("directory", type=Path)
    print(json.dumps(summarize(parser.parse_args().directory), indent=2))
