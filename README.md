# Cyber Risk Intelligence

[![Verify decisions](https://github.com/efadder/cyber-risk-intelligence/actions/workflows/verify.yml/badge.svg)](https://github.com/efadder/cyber-risk-intelligence/actions/workflows/verify.yml)
[**Launch the live lab ↗**](https://efadder.github.io/cyber-risk-intelligence/)  ·  [Abrir em português](https://efadder.github.io/cyber-risk-intelligence/#pt)  ·  [Guia em português](GUIA.md)  ·  [Model specification](MODEL.md)  ·  [CRISC mapping](MAPPING.md)

**Would you sign off on a R$121,000 control portfolio if the last recovery drill missed its target and the AI isolation test was out of date?**

[![The evidence-adjusted chance of annual loss above R$750,000 moves from 19.13% to 3.67% in a synthetic retest with unchanged control spend.](assets/decision.svg)](https://efadder.github.io/cyber-risk-intelligence/)

A decision lab by [João Fadder](https://github.com/efadder) for cloud architects, control owners and risk committees. It connects a storage replacement, conflicting payment rights and an AI data disclosure to a single business decision. All data is synthetic. The web app runs entirely in the browser, with no telemetry or credentials.

## Challenge the decision in 90 seconds

1. **Inspect the hold.** The planned exposure looks acceptable. Yet the recovery drill took five hours against a four-hour target, and isolation evidence is 42 days old against a 30-day limit. The lab counts every cost and withholds both benefits.
2. **Select “Simulate new evidence”.** Recovery takes three hours and the isolation test is seven days old. The model credits both controls. This is a change in the estimate, not proof that collecting paperwork reduces real losses.
3. **Open Portfolios.** Two combinations qualify. Would you pay R$20,282 more in modeled total annual cost to reduce breach probability from 3.67% to 2.38% and worst-tail mean loss from R$1,184,303 to R$851,923?
4. **Open Controls & evidence.** Raise the chance of a stress year to 40% and apply. The original selection crosses appetite again. Export the decision, change the assumptions, then replay your file to restore and verify it.

| Synthetic case | Expected annual loss | P(loss > R$750k) | Eligible mixes | Selected mix |
|---|---:|---:|---:|---|
| [Initial review](examples/baseline.json) | R$286,550 | 19.13% | 0 / 32 | Hold |
| [Recovery retested](examples/recovery.json) | R$176,930 | 6.07% | 1 / 32 | Hold |
| [Both retested](examples/retest.json) | R$115,668 | 3.67% | 2 / 32 | Human review |
| [Common shock increased](examples/stress.json) | R$176,530 | 6.43% | 1 / 32 | Hold |

The selected mix stays fixed in this table. An eligible alternative can exist while the chosen one remains on hold. The decision authority stays with the risk owner.

## Verify locally

Download this repository and open [docs/index.html](docs/index.html) in a modern browser. No install or build is needed. For the checks, use Node.js 20+ and optionally Python 3.10+. Both use only standard libraries.

```sh
git clone https://github.com/efadder/cyber-risk-intelligence.git
cd cyber-risk-intelligence
node --test tests/decision.test.js tests/ui.test.js
node cli.js verify examples/decision.json
node cli.js run examples/retest.json > retest-decision.json
node cli.js verify retest-decision.json
python3 tests/oracle.py
```

Expected verification results are `MATCH | HOLD | BRL 407550` and `MATCH | HUMAN REVIEW | BRL 236668`. Try changing only the total in a copy of a decision file. Verification must fail. A match checks consistency, not identity or provenance.

## Review the engineering

| Question | Implementation |
|---|---|
| Why can three events occur together more often than expected? | [Two-regime loss distribution, exact enumeration and expected shortfall](docs/model.js) |
| How do we know the implementation agrees with the math? | [Python oracle](tests/oracle.py) uses fractions, convolution and a second tail formula across 4 × 32 cases and two projections. |
| What could invalidate a decision? | [Boundary, independence, evidence, budget and replay tests](tests/decision.test.js) |
| Does the interface use the same engine? | [UI event tests](tests/ui.test.js) exercise the browser scripts via a lightweight DOM adapter. |
| Can reviewers reproduce the cover chart? | [Run the generator](assets/render.js) with `node assets/render.js > chart.svg`. CI checks for drift. |

The source of truth is [one deterministic model](docs/model.js) used by both the browser and [CLI](cli.js). [Read the assumptions and limits](MODEL.md) before interpreting results. These are illustrative estimates, not evidence of real-world effectiveness or authority to deploy.

## Related experiments

- [Cloud architecture](https://github.com/efadder/security-architecture-library) — why a compliant storage configuration may still require change approval.
- [Identity](https://github.com/efadder/entra-id-security-toolkit) — when eligible privileges can preserve a payment conflict.
- [AI governance](https://github.com/efadder/ai-security-governance) — how a change in evaluation context affects human approval.

These separate experiments motivate the scenarios. This lab does not connect to live tenants or ingest their results.
