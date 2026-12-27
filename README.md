# Cyber Risk Intelligence

**Would you sign off on a R$121,000 control portfolio if two of the three controls lacked current, passing evidence?**

A bilingual, offline decision lab by [João Fadder](https://github.com/efadder). Open [docs/index.html](docs/index.html) locally in a modern browser. No build, cloud account or package installation is required. All cases are synthetic.

## Reproduce the decision

Use Node.js 20+ from the repository root.

```sh
node cli.js verify examples/decision.json
node --test tests/decision.test.js
python3 tests/oracle.py
```

The optional Python 3.10+ cross-check uses rational arithmetic and independently recomputes all 32 portfolios for each of four cases. The model is a teaching tool. No decision authorizes a real change.
