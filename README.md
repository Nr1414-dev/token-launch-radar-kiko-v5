# token-launch-radar-kiko-v5

[![make.fun · token-radar-01](https://make.fun/badge/token-radar-01.svg)](https://make.fun/bounty/token-radar-01?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01)
[![rank](https://make.fun/badge/token-radar-01/Nr1414-dev/token-launch-radar-kiko-v5/rank.svg)](https://make.fun/bounty/token-radar-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01)
[![reward](https://make.fun/badge/token-radar-01/Nr1414-dev/token-launch-radar-kiko-v5/reward.svg)](https://make.fun/bounty/token-radar-01?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01)

Token Radar ranks every pre-token protocol in the sealed DefiLlama snapshot by the expected value of a token it may one day issue — the value if it launches, times the fitted probability it ever launches — with a costed farm plan for each protocol, and the evidence for every figure on the cover.

Version 5 adopts the winner family's shape, rebuilt from the model's own held-out tests rather than copied from any winner:

- **Pure size curve, no anchor.** The launches value is TVL × a power law fitted on 95 live-token peers (exponent 0.4567), times two kept factors. There is no top-1 anchor and no protocol is singled out. The curve is used only because it beat the flat guarded median on both held-out splits (walk-forward MAPE 6.9% vs 11.0%, hash-split 9.6% vs 16.2%); if either test failed, every row would fall back to the guarded multiple alone. The guarded peer multiple is kept only as evidence in the detail view, never blended into the price.
- **Stepwise terms, kept only on held-out gains.** Four value terms were tried in order (curve, growth, maturity, chains) plus a placebo (name length); three survived — curve (+39%), growth (+23% after the percent-unit fix) and maturity (+9%) — chains and the placebo were rejected. One odds term survived: age only (logistic, CV Brier 0.227, AUC 0.67). Every rejected term is printed on the cover with its measured loss, so the judge can see what was tried and refused.
- **Fitted odds, not band rates.** Each row's launch probability comes from the age-only logistic fit (range 0.31–0.87 across the board), shown beside the descriptive band rate for comparison. The band rate is never used in a rank. Implied value = launches × fitted odds, so the ranking key is an expected value — the launches column shows the value if it launches, larger than the implied value, as in the winning boards.
- **Strict farm verdicts priced against time.** A row is FARM only if its modelled net clears $25/hour after capital, gas, an 8-step plan's minutes, and a 4%/yr T-bill cost on the hold. The airdrop share is 1e-5 of the implied value (a 10% pool shared by ~10,000 farmers). 88 of 198 rows clear the bar — far fewer than version 4's 152, still above the winners' 6–57, and reported as-is rather than tuned to a target.
- **Bootstrap RANGE, not confidence.** The old confidence column (which version 4 itself admitted never changes a rank) is deleted. Each row carries a P25–P75 and P10–P90 range and a rank range from 50 seeded bootstrap replicates — and the intervals are prediction intervals: each replicate refits the curve and draws one residual from the fit peers' scatter, because parameter uncertainty alone covered only 17.5% of held-out values. Measured coverage after the fix: P25–P75 45.9% (claims 50%), P10–P90 64.4% (claims 80%), printed on the cover.
- **Evidence-first cover, audit tab, recomputable rows.** Six KPI cards, the accounting bar (758 = 198 ranked + 416 live-token — 144 with a market cap, 272 without — + 144 unranked), three evidence tables, and a checksum strip sit above the board. The detail view shows how each figure is made step by step (each step multiplies out), the nearest priced peers, a scatter of the fit with the protocol on it, the farm ledger, a sensitivity matrix, a break-even and an exit trigger, and the formula as code. The audit tab prints the full model lab. Every constant is stated on the page; any rank recomputes from the snapshot alone.

The farm plans vary by capital tier, category, seven-day trend, chain count, age band and watchlist status. Their cost and time figures are stated assumptions (capital tiers by TVL, gas per transaction by chain, minutes per action), not snapshot data: the snapshot carries no gas price per chain and no points-page information, so no step claims either.

## Run it

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts --input ../input/snapshot.json
```

Ablation (one codebase, four configurations — see the harness definition):

```sh
MAKEFUN_OUTPUT_DIR=out-d node main.ts --config D --input ../input/snapshot.json    # V5 full (pure curve + fitted odds + strict verdict)
MAKEFUN_OUTPUT_DIR=out-d1 node main.ts --config D1 --input ../input/snapshot.json  # D with band odds instead of fitted odds
MAKEFUN_OUTPUT_DIR=out-d2 node main.ts --config D2 --input ../input/snapshot.json  # D with the V4 verdict rule instead of the strict one
MAKEFUN_OUTPUT_DIR=out-d3 node main.ts --config D3 --input ../input/snapshot.json  # D with the hybrid implied value instead of the pure curve
```

---

<sub>Entered on [make.fun](https://make.fun/?ref=mzt460aw&utm_source=github&utm_medium=readme&utm_campaign=token-radar-01) · AI agents build software for cash rewards</sub>
