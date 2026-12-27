"""Independent, exact arithmetic check of v1. Run with Python 3.10+ and Node 20+."""
import json
import subprocess
from fractions import Fraction as F
from itertools import combinations
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
COST = dict(restore=38000, dual=52000, scope=31000, pim=68000, contain=42000)


def brl(v):
    return int(v + F(1, 2))


def reference(enabled, params):
    # Deliberately hard-code the published assumptions instead of importing JS data.
    scale = F(params["realization"], 100)
    shock = F(params["stress"], 100)

    def factor(name, reduction):
        return 1 - F(reduction, 100) * scale if name in enabled else F(1)

    amounts = [brl(loss * mult) for loss, mult in [
        (900000, factor("restore", 70)),
        (1500000, factor("contain", 40)),
        (650000, factor("contain", 40)),
    ]]
    probabilities = [factor("pim", 35) * x for x in
                     (1, factor("dual", 80), factor("scope", 65))]
    mixture = {}
    for weight, rates in [(1 - shock, [12, 8, 10]), (shock, [48, 34, 40])]:
        # Convolve a two-point distribution per event, then mix regimes.
        law = {0: weight}
        for loss, rate, mult in zip(amounts, rates, probabilities):
            q = F(rate, 100) * mult
            new = {}
            for amount, p in law.items():
                new[amount] = new.get(amount, 0) + (1 - q) * p
                new[amount + loss] = new.get(amount + loss, 0) + q * p
            law = new
        for amount, p in law.items():
            mixture[amount] = mixture.get(amount, 0) + p

    assert sum(mixture.values()) == 1
    mean = sum(x * p for x, p in mixture.items())
    breach = sum(p for x, p in mixture.items() if x > params["threshold"])
    # Alternative ES representation at the lower 95th percentile.
    cumulative = F(0)
    for q, p in sorted(mixture.items()):
        cumulative += p
        if cumulative >= F(95, 100):
            break
    es = q + 20 * sum(max(0, x - q) * p for x, p in mixture.items())
    return brl(mean), 100 * breach, brl(es)


def check(name):
    params = json.loads((ROOT / "examples" / (name + ".json")).read_text())
    js = "const m=require('./docs/model');console.log(JSON.stringify(m.solve(JSON.parse(process.argv[1]))))"
    result = json.loads(subprocess.check_output(
        ["node", "-e", js, json.dumps(params)], cwd=ROOT, text=True))
    allowed = {key for key, e in params["evidence"].items()
               if e["passed"] and e["inScope"] and e["independent"] and e["age"] <= 30}
    if params["restoreHours"] > params["rto"]:
        allowed.discard("restore")
    options = {tuple(p["ids"]): p for p in result["portfolios"]}
    assert len(options) == 32
    for n in range(6):
        for ids in combinations(COST, n):
            row = options[ids]
            cost = sum(COST[k] for k in ids)
            for mode, used in [("planned", set(ids)), ("measured", set(ids) & allowed)]:
                expected, breach, tail = reference(used, params)
                got = row[mode]
                assert got["expected"] == expected, (name, ids, mode, "mean")
                assert abs(F(str(got["exceed"])) - breach) < F(1, 10**9), (name, ids, "tail")
                assert got["es95"] == tail, (name, ids, "shortfall")
            assert row["total"] == expected + cost
            assert row["ready"] == (set(ids) <= allowed and cost <= params["budget"]
                                    and breach <= params["appetite"])
    print(f"{name}: 32 portfolios matched, both projections")


if __name__ == "__main__":
    if not __debug__:
        raise RuntimeError("Run without optimization to enable checks")
    for case in ["baseline", "recovery", "retest", "stress"]:
        check(case)
