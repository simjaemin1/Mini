#!/usr/bin/env python3
"""Summarize the three T1897 arms and verify the clean prefix."""
import argparse
import collections
import json
import subprocess
from pathlib import Path


def load(path):
    return json.loads(path.read_text())


def read_rows(path):
    if not path.exists():
        return []
    with path.open() as source:
        return [json.loads(line) for line in source]


def gate_lines():
    source = Path(__file__).resolve().parents[1] / "sim/economy-sim.js"
    anchors = {
        "foodOpts[0][0]": ("famine", 3),
        "counts.mason || 0) < masonTarget(v)) return 'mason'": ("tools", 1),
    }
    code = source.read_text().splitlines()
    start = next(i for i, line in enumerate(code) if line.startswith("function pickDeficitJob_rational("))
    end = next(i for i in range(start + 1, len(code)) if code[i].startswith("function "))
    lines = {}
    # The preload adds one entry marker before the tools block and two
    # ranking markers before the famine return, then numbers the returns.
    for anchor, (label, inserted_lines) in anchors.items():
        hits = [i + 1 for i in range(start, end) if anchor in code[i] and not code[i].lstrip().startswith("//")]
        assert len(hits) == 1, (anchor, hits)
        lines[hits[0] + inserted_lines] = label
    stone = [i + 2 for i in range(start, end)
             if code[i].lstrip().startswith("if (!T1545_JOB_SCALE && STONE_NET_ON")]
    assert len(stone) == 1 and "return 'forager'" in code[stone[0] - 1]
    lines[stone[0] + 1] = "tools"
    return lines


def completed_day(directory):
    counts = collections.Counter(r["day"] for r in read_rows(directory / "days.jsonl"))
    day = 0
    while counts[day + 1] == 51:
        day += 1
    return day


def crop_snapshot(days, cutoff):
    cells = [[r["name"], *crop[:3]] for r in days if r["day"] == cutoff for crop in r["crops"]]
    source = Path(__file__).resolve().parents[1]
    query = """
const fs = require("fs");
const crops = require("./server/crops");
const day = +process.argv[1];
const rows = JSON.parse(fs.readFileSync(0));
console.log(JSON.stringify(rows.map(([, , crop, planted]) => crops.isReady(crop, planted, day))));
"""
    result = subprocess.run(
        ["node", "-e", query, str(cutoff)], cwd=source, input=json.dumps(cells),
        text=True, capture_output=True, check=True,
    )
    return {tuple(cell): ripe for cell, ripe in zip(cells, json.loads(result.stdout), strict=True)}


def summarize(root, arm, gates, cutoff):
    directory = root / arm
    complete = cutoff == 200
    run = load(directory / f"{arm}.json") if complete else None
    done_path = directory / f"{arm}.done"
    done = load(done_path) if done_path.exists() else {}
    final = load(directory / "final.json") if complete else None
    days = [r for r in read_rows(directory / "days.jsonl") if 1 <= r["day"] <= cutoff]
    names = run["names"] if run else [r["name"] for r in days if r["day"] == 1]
    expected = {(n, d) for n in names for d in range(1, cutoff + 1)}
    assert len(expected) == len(days) == 51 * cutoff
    assert {(r["name"], r["day"]) for r in days} == expected
    if complete:
        assert final["cap"] == "Infinity" and final["day"] == 200 and done["code"] == 0
    harvests = [r for r in read_rows(directory / "harvests.jsonl") if r["day"] <= cutoff]
    assert all(r["tracked"] for r in harvests)
    standing = [r for r in days if r["cells"] and not r["bodyFarmers"]]
    per_village = collections.Counter(r["name"] for r in standing)
    departures = [r for r in read_rows(directory / "departures.jsonl") if 1 <= r["day"] <= cutoff]
    paths = collections.Counter()
    tool_cases = []
    scale_tools = []
    examples = []
    for event in departures:
        trace = event["trace"] or {}
        gate = (trace.get("gates") or [None])[-1]
        route = gates.get(gate, "scale" if "actual" in trace else "other")
        paths[route] += 1
        if route == "tools" or (route == "scale" and event["to"] in {"mason", "forager"}):
            n = trace["population"]
            entry = [event["name"], event["day"], event["to"], trace["tool"] / n, trace["stone"] / n]
            (tool_cases if route == "tools" else scale_tools).append(entry)
        if route == "scale" and (event["standing"] or {}).get("cells"):
            examples.append(event)
    examples.sort(key=lambda r: (
        per_village[r["name"]],
        bool(r["trace"].get("rank")) and r["trace"]["rank"][0][0] == r["to"],
        r["name"] == "농촌14", r["standing"]["cells"],
    ), reverse=True)
    cohorts = collections.Counter()
    plants = final["cohorts"] if final else read_rows(directory / "plants.jsonl")
    if final:
        current = {r["id"]: r["ripe"] for r in final["final"] if r.get("id") is not None}
        harvested = {r["id"] for r in plants if r.get("harvestDay", 201) <= cutoff}
    else:
        snapshot = crop_snapshot(days, cutoff)
        current = {r["id"]: snapshot[key] for r in plants
                   if (key := (r["name"], r["k"], r["c"], r["p"])) in snapshot}
        harvested = {r["id"] for r in harvests}
    for crop in plants:
        crop_id = crop["id"]
        if crop["day"] > cutoff:
            continue
        if crop_id in harvested:
            cohorts["harvested"] += 1
        elif crop_id in current:
            cohorts["ripe" if current[crop_id] else "unripe"] += 1
        else:
            cohorts["missing"] += 1

    by_site = collections.defaultdict(list)
    for r in days:
        by_site[r["name"]].append([r["day"], r["pop"], r["fd"], r["cells"], r["bodyFarmers"]])
    empty = {}
    for i, name in enumerate(names):
        history = sorted(by_site[name])
        had_people = False
        first = run["emptyDay"][i] if run else None
        if not run:
            for date, population, *_ in history:
                if not population and had_people:
                    first = date
                    break
                had_people |= bool(population)
        if first is not None:
            empty[name] = {
                "first": first,
                "days": [row for row in history if abs(row[0] - first) <= 5],
                "populationAtEnd": run["rows"][-1][1][i] if run else history[-1][1],
            }
    starvation_sites = {r["name"]: r["fd"] for r in days if r["day"] == cutoff and r["fd"]}
    starved = load(directory / f"{arm}.fd-deaths.json")["fdDeadTot"] if run else sum(starvation_sites.values())
    checkpoints = [d for d in (50, 100, 150, 200) if d <= cutoff]
    return {
        "seconds": done.get("sec"), "completeThrough": cutoff, "coverage": len(days), "bareVillageDays": len(standing),
        "affectedVillages": per_village, "bareCellDays": sum(r["cells"] for r in standing),
        "allCellDays": sum(r["cells"] for r in days), "cohorts": cohorts,
        "bodyCounts": {d: sum(r["bodyFarmers"] for r in days if r["day"] == d) for d in checkpoints},
        "econCounts": {d: sum(r["econFarmers"] for r in days if r["day"] == d) for d in checkpoints},
        "departures": len(departures), "paths": paths, "toolCases": tool_cases,
        "scaleMasonForager": scale_tools,
        "starved": starved, "starvationSites": starvation_sites,
        "emptyAtEnd": run["empty"] if run else sum(x["populationAtEnd"] == 0 for x in empty.values()), "emptied": empty, "example": examples[0] if examples else None,
    }


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("output", type=Path)
    parser.add_argument("--arms", nargs="+", choices=("a", "b", "c"), default=("a", "b", "c"))
    window = parser.add_mutually_exclusive_group()
    window.add_argument("--through-common", action="store_true",
                        help="Use the last complete common daily observation after a time limit")
    window.add_argument("--through", type=int, default=200,
                        help="Compare through a separately confirmed day inside the time limit")
    args = parser.parse_args()
    root = args.output
    coverage = {arm: completed_day(root / arm) for arm in args.arms}
    cutoff = min(200, *coverage.values()) if args.through_common else args.through
    assert 1 <= cutoff <= min(200, *coverage.values()), (cutoff, coverage)
    result = {arm: summarize(root, arm, gate_lines(), cutoff) for arm in args.arms}
    result["availableDays"] = coverage
    clean_path = root / "a-clean" / "a-clean.json"
    if clean_path.exists():
        baseline_dir = root / "a" if (root / "a" / "a.json").exists() else root / "a-trace"
        baseline_file = baseline_dir / "a.json"
        if not baseline_file.exists():
            print(json.dumps(result, ensure_ascii=False, indent=2))
            return
        baseline = load(baseline_file)
        clean = load(clean_path)
        assert baseline["names"] == clean["names"]
        assert baseline["rows"][:clean["days"]] == clean["rows"]
        probed_fd = load(baseline_dir / "a.fd-deaths.json")["rows"]
        clean_fd = load(root / "a-clean" / "a-clean.fd-deaths.json")["rows"]
        assert probed_fd[:clean["days"]] == clean_fd
        result["traceControl"] = {"sameRows": clean["days"], "sameStarvationRows": len(clean_fd)}
    print(json.dumps(result, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
