# From CRISC topics to testable decisions

This independent educational project takes inspiration from the [public ISACA CRISC outline](https://www.isaca.org/credentialing/crisc/crisc-exam-content-outline). The scenario design, economics, tests and acceptance thresholds are original illustrative choices. There is no ISACA endorsement or reproduction of exam questions. The four domains are represented selectively. This is not a complete certification curriculum.

| Domain | Decision question | Evidence in the lab | Try to falsify it |
|---|---|---|---|
| 1 · Governance | Can the operator's own assertion support a risk decision? | Risk owner, scenario owners, appetite, budget and independent-review flag | After retest, clear independent review for dual approval. Its cost remains and the benefit is withdrawn. |
| 2 · Risk assessment | What happens when adverse events share a common cause? | [Conditional scenario rates and loss model](MODEL.md), register, survival curve, annual loss and ES95 | Compare [retest](examples/retest.json) with [stress](examples/stress.json). Only the common-regime probability changes. |
| 3 · Risk response and reporting | Which treatment clears the constraints, and what should the owner review? | All 32 options, reasons for holds, costs, eligible alternatives and a replayable [decision](examples/decision.json) | Set annual budget to zero in the initial case. Confirm no eligible option is invented. |
| 4 · Technology and security | Does a technically passing control apply to this change and meet recovery objectives? | Recovery target, scope check, freshness and independent retesting for cloud, identity and AI controls | Compare four versus five hours with the target held at four. Change scope on the seven-day isolation test. |

## What the owner sees

- **Risk indicator:** annual probability of aggregate loss above the selected threshold.
- **Control indicators:** observed recovery time against target and age of evidence against the 30-day limit.
- **Response:** an itemized hold or referral to the risk owner. The eligible portfolio with lowest expected cost is presented separately from the current selection.
- **Validation:** the [test suite](tests/decision.test.js) exercises thresholds and counterexamples. The [oracle](tests/oracle.py) checks the implementation with a separate algorithm.

## Out of scope

The model does not implement enterprise risk acceptance, signed attestations, vendor due diligence, legal assessments, workforce training, live evidence collection or change execution. A genuine risk owner can reject an economically optimal portfolio for reasons outside the model. Record that rationale separately.
