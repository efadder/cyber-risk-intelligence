# Decision specification · model 1.0.0

[Run the lab](https://efadder.github.io/cyber-risk-intelligence/) · [Source](docs/model.js) · [Independent check](tests/oracle.py) · [Português](GUIA.md)

## Mandate

A fictional financial services firm is replacing storage, reviewing payment privileges and deploying an AI assistant. The operations director wants a one-year view of aggregate loss. The initial constraint is **at most a 5% chance of losses strictly above R$750,000**, with up to **R$140,000** annual control spend. These numbers are illustrative choices. No industry calibration is implied.

The three event owners are Cloud Operations, Treasury and the Data Office. The control operator produces evidence, an independent reviewer checks it, and the operations director owns the portfolio decision. The lab records simulated assertions. It does not authenticate any of these parties.

## One mixture, eight event combinations

Draw one common regime per year. A stressed year has probability q, initially 15%. Conditional on that regime, three binary events occur independently at most once each. These assumptions permit exact enumeration of 2 × 8 weighted outcomes. There is no random seed.

| Event | Normal | Stress | Fixed loss if it occurs |
|---|---:|---:|---:|
| AZ · unavailable records during storage replacement | 12% | 48% | R$900,000 |
| ID · conflicting rights used for an improper payment | 8% | 34% | R$1,500,000 |
| AI · private data disclosed through retrieval | 10% | 40% | R$650,000 |

For example, P(AZ) = 0.85 × 0.12 + 0.15 × 0.48 = 17.4%. Before treatment, AZ contributes R$156,600 to expected annual loss. Total inherent expected loss is R$429,350.

For a regime z with weight w, the probability mass of subset S is:

```text
w(z) × product over i in S of p(i|z) × product over i outside S of (1 − p(i|z))
```

Add the losses for S. Combine equal loss amounts across regimes. Multiplying unconditional event probabilities would erase co-movement. All three events occur together in 1.0608% of modeled years before controls, versus about 0.30% under independence of the annual marginals.

## Control catalog

| Control | Annual BRL | Target | Relative effect at full efficacy | Example independent test |
|---|---:|---|---|---|
| restore | 38,000 | AZ | Severity −70% | Timed restore and application read-back |
| dual | 52,000 | ID | Probability −80% | Verify a preparer cannot approve the same payment |
| scope | 31,000 | AI | Probability −65% | Check retrieval boundaries on synthetic tenant data |
| pim | 68,000 | All | Probability −35% | Confirm privileged activation expires on schedule |
| contain | 42,000 | ID, AI | Severity −40% | Rehearse isolation and estimate business impact |

Each eligible control multiplies its target by (1 − effect × realization). Realization is a shared sensitivity factor, from 0% to 100%. Two reductions of 80% and 35% leave 13% of the original probability. Savings are not additive. Every selected control incurs its full cost.

**Planned** assumes all selected controls work. **Evidence-adjusted** credits a selected control only if the test passed, is independent, covers the right scope and is between 0 and 30 days old inclusive. Restore also requires observed hours ≤ recovery target. The retest button changes just two fields: recovery from 5h to 3h and isolation evidence age from 42d to 7d in the initial case. It preserves all other user edits. A missing or malformed field fails validation.

## Decision and alternatives

1. Enumerate the 32 subsets, including no controls.
2. Compute expected loss, exceedance probability, and ES95 for each projection. The loss distribution excludes control spend. The chart is a step function P(loss > x). At a repeated loss level, only the mass needed to reach the worst 5% enters the ES95 average.
3. Exclude any portfolio with unresolved selected-control gaps, cost above budget or probability above appetite. Equality at either limit is acceptable. With zero eligible choices the lab returns no recommendation.
4. Sort eligible choices by annual cost (rounded expected loss plus spend), then lower ES95, then spend, then enumeration order. The selected portfolio and the minimum-cost portfolio can differ. Meeting the conditions opens a human review. No change is approved automatically.

### A decision worth challenging

After both retests the cheapest eligible option costs R$236,668 including expected loss. Substituting incident containment for retrieval isolation raises that total to R$256,950 and reduces breach probability from 3.670744% to 2.38%. A committee can explicitly debate the R$20,282 difference. Raise the stressed-year probability to 40% and the original mix exceeds appetite. This is sensitivity analysis, not an empirical prediction.

## Precision, input and replay

All currency is nominal BRL. Inputs use whole numbers. Conditional loss is rounded to the nearest real per event, half up. Aggregates are rounded only at reporting time, so rounded rows may differ by R$1. The JS engine removes floating point noise at 7 fractional digits before rounding currency, and compares exceedance in percentage points to 10 decimal places. Display percentages are shorter. JSON inputs are validated after standard JSON parsing; use unique keys. Evidence age is supplied, not read from a live clock.

The exported record contains inputs, version, selected outcome, distribution, reasoning codes, eligibility count and best candidate. Replay re-evaluates the record with the same version and compares key-sorted JSON. Reordering object properties is harmless. A changed result fails. Anyone could generate a new internally consistent file. This is reproducibility, not authenticity or tamper-proof storage.

The Python oracle uses exact fractions, probability convolution and a quantile formula for expected shortfall. It shares the scenario inputs but separately specifies costs, event rates, efficacy and assurance rules. It validates implementation consistency for the four fixtures. It cannot validate the assumptions themselves.

## Limits and next evidence

This is a synthetic stress test, not a loss forecast or compliance attestation. The fixed severities, independent events within a regime, deterministic control effects and additive losses are simplifications. Repeated events, common vendor failures, changing conditions and double counting would need separate analysis. A binary evidence pass does not demonstrate the size of a control effect. A real deployment needs an approved risk taxonomy, calibrated estimates and confidence bounds, immutable evidence references tied to a resource version, authenticated sign-off, retention rules and independent validation. Use only synthetic inputs here.
