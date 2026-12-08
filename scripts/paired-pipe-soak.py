#!/usr/bin/env python3
r"""Repeat the Level 152 paired benchmark on two immutable game source directories.

Example (run after installing the repository's Playwright dependency & Chromium):
  python3 scripts/paired-pipe-soak.py --base ../base --candidate . \
      --output /tmp/kd-paired --chromium /usr/bin/chromium --cpus 2,3,4

Only rebuild summaries from retained raw artifacts:
  python3 scripts/paired-pipe-soak.py --output /tmp/kd-paired --summary-only

No game builds, deployment or external services are involved. --cpus uses Linux taskset.
Browser runs are sequential. Each run resets after 40 warm-up clicks, dispatches 4 × 500
real game DOM click events and forces full GC after each group of 500. The timeout is
20 s per 100 clicks. Both source trees must remain unchanged for the entire comparison.
"""
import argparse
import csv
import hashlib
import json
import os
from pathlib import Path
import statistics
import subprocess
import sys

REPO = Path(__file__).resolve().parents[1]
RUNNER = REPO / "tests" / "pipe-soak-profile.cjs"
ANALYZER = REPO / "scripts" / "summarize-pipe-soak.py"
ORDER = [
    ("base", "normal", 1), ("base", "low", 1), ("base", "low", 2), ("candidate", "normal", 1),
    ("candidate", "low", 1), ("candidate", "low", 2), ("candidate", "normal", 2), ("base", "normal", 2),
    ("base", "normal", 3), ("base", "low", 3), ("candidate", "normal", 3), ("candidate", "low", 3),
]
PHASES = {
    "dispatch": "dispatch", "energyRaf": "energyRaf", "draw": "render",
    "settledDraw": "drawSettled", "settledBakeOrDirect": "paintSettled",
    "stone": "drawStoneReflections", "stoneMask": "rebuildStoneStencil",
    "geometry": "geometry", "segments": "refreshSegments", "settledRebuild": "rebuildSettled",
    "plan": "planEnergy", "planNet": "planExcludingTexture", "drawChannelNet": "drawChannelExcludingTexture",
    "textureHitMs": "textureHit", "textureMissMs": "textureMiss",
}
HASHES = ("inputHash", "stateHash", "initialHash")


def json_read(path):
    return json.loads(path.read_text())


def source_matches(report, tree):
    return all(hashlib.sha256((tree / name).read_bytes()).hexdigest() == digest
               for name, digest in report["source"].items())


def run_browser(variant, profile, folder, args):
    tree = getattr(args, variant)
    if (folder / "report.json").exists():
        previous = json_read(folder / "report.json")
        if not previous.get("passed") or not source_matches(previous, tree):
            raise RuntimeError(f"Failed or different source in {folder}; retain it and choose a fresh output directory")
        return
    if folder.exists():
        raise RuntimeError(f"Incomplete run in {folder}; retain it and choose a fresh output directory")
    env = {**os.environ, "KD_PERF_ROOT": str(tree), "PERF_OUT": str(folder), "PIPE_PROFILE": profile}
    if args.chromium:
        env["CHROMIUM_PATH"] = args.chromium
    command = ["node", str(RUNNER)]
    if args.cpus:
        command = ["taskset", "-c", args.cpus, *command]
    print(f"Running {folder.name}", flush=True)
    with folder.with_suffix(".log").open("w") as log:
        subprocess.run(command, env=env, cwd=REPO, stdout=log, stderr=subprocess.STDOUT, check=True)


def analyze(folder):
    target = folder / "analysis.json"
    if target.exists() and target.stat().st_mtime >= max(ANALYZER.stat().st_mtime,
                                                          (folder / "report.json").stat().st_mtime):
        data = json_read(target)
        if data.get("allTaskPeaks") and "threadMs" in data["allTaskPeaks"][0]:
            return data
    tmp = target.with_suffix(".tmp")
    with tmp.open("w") as output:
        subprocess.run([sys.executable, str(ANALYZER), str(folder)], check=True, stdout=output)
    tmp.replace(target)
    return json_read(target)


def metrics(folder):
    if not (folder / "report.json").is_file():
        raise RuntimeError(f"Missing finished run in {folder}")
    report = json_read(folder / "report.json")
    if not (report.get("passed") and report["reloadPreserved"] and report["completed"] == 2000):
        raise RuntimeError(f"Incomplete workload or failed reload in {folder}")
    analysis = analyze(folder)
    tasks, long = analysis["mainThreadTasks"], analysis["observedLongTasks"]
    frames, layout, phases = analysis["frameIntervals"], analysis["layout"], analysis["phases"]
    return {
        "seconds": round(analysis["durationMs"] / 1000, 3),
        "taskCount": tasks["n"], "p95Task": tasks["p95"], "p99Task": tasks["p99"],
        "maxTask": tasks["max"], "taskOver50Ms": tasks["over50Ms"],
        "maxOutsideForcedGc": analysis["outsideForcedGc"]["max"],
        "longCount": long["n"], "p95Long": long["p95"], "p99Long": long["p99"], "longMax": long["max"],
        "p50Frame": frames["p50"], "p95Frame": frames["p95"], "p99Frame": frames["p99"], "maxFrame": frames["max"],
        **{label: round(phases[name]["sumMs"] / report["completed"], 4) for label, name in PHASES.items()},
        "textureHits": phases["textureHit"]["n"], "textureMisses": phases["textureMiss"]["n"],
        "layoutMs": layout["total"]["sumMs"], "layoutInsideJsMs": layout["overlapMs"]["anyFunctionCall"],
        "layoutInsideEnergyMs": layout["overlapMs"].get("energyRaf", 0), "geometryCalls": phases["geometry"]["n"],
        "inputHash": analysis["input"], "stateHash": analysis["finalState"],
        "initialHash": hashlib.sha256(json.dumps(report["initial"], sort_keys=True, separators=(",", ":")).encode()).hexdigest(),
    }


def aggregate(output):
    rows = []
    for variant, profile, trial in ORDER:
        folder = output / f"{variant}-{profile}-{trial}"
        rows.append({"variant": variant, "profile": profile, "round": trial, **metrics(folder)})
    same = all(len({row[key] for row in rows}) == 1 for key in HASHES)
    if not same:
        raise RuntimeError("Initial board, input sequence or final state changed between runs")
    keys = [key for key in rows[0] if key not in ("variant", "profile", "round", *HASHES)]
    profiles = {}
    for profile in ("normal", "low"):
        profiles[profile] = {}
        for variant in ("base", "candidate"):
            selected = [row for row in rows if row["profile"] == profile and row["variant"] == variant]
            medians = {key: round(statistics.median(row[key] for row in selected), 3) for key in keys}
            profiles[profile][variant] = {"runs": selected, "median": medians}
    result = {
        "order": ORDER, "profiles": profiles, "allCompletedRunsIdenticalInputsAndStates": same,
        "method": {
            "workload": "40 warm-up DOM clicks; game reset and 2.4 s settling; 2,000 level-152 clicks in 100-click sub-batches with a 20 s watchdog and forced GC after each 500.",
            "profiles": {"normal": "360×800 DPR2 / 4x throttling / 8 reported cores and GB",
                         "low": "320×568 DPR1 / 6x throttling / 2 reported cores and GB"},
            "aggregate": "Median of three independent runs per configuration. All CDP main-thread RunTasks, nearest-rank p95/p99, >50.0 ms before rounding. PerformanceObserver long tasks are listed separately.",
            "frames": "Inter-rAF callback wall-time intervals within each 100-click sub-batch; not physical display presentation times.",
            "phases": "Milliseconds per click; nested phases cannot be added. planNet and drawChannelNet subtract texture time. Hits/misses count actual map lookups, excluding reuse of resolved segment textures.",
            "layout": "CDP Layout events, and their wall-time overlaps with JavaScript FunctionCall and measured energy rAF.",
        },
    }
    (output / "comparison.json").write_text(json.dumps(result, indent=2, ensure_ascii=False))
    with (output / "runs.csv").open("w", newline="") as stream:
        writer = csv.DictWriter(stream, fieldnames=list(rows[0]))
        writer.writeheader()
        writer.writerows(rows)
    return result


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--base", type=Path)
    parser.add_argument("--candidate", type=Path)
    parser.add_argument("--output", type=Path, required=True)
    parser.add_argument("--chromium", help="Chromium executable; defaults to CHROMIUM_PATH or Playwright's installed Chromium")
    parser.add_argument("--cpus", help="Optional taskset CPU list used for all the browser runs")
    parser.add_argument("--summary-only", action="store_true")
    args = parser.parse_args()
    args.output = args.output.resolve()
    if not args.summary_only:
        if not args.base or not args.candidate:
            parser.error("--base and --candidate are required when collecting traces")
        args.base, args.candidate = args.base.resolve(), args.candidate.resolve()
        args.output.mkdir(parents=True, exist_ok=True)
        for variant, profile, trial in ORDER:
            run_browser(variant, profile, args.output / f"{variant}-{profile}-{trial}", args)
    aggregate(args.output)
    print(args.output / "runs.csv")
    print(args.output / "comparison.json")


if __name__ == "__main__":
    main()
