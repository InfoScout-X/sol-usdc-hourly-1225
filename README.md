[![make.fun · u-luna-dev-hourly-sol-usdc-paper-ec0ccdcc](https://make.fun/badge/u-luna-dev-hourly-sol-usdc-paper-ec0ccdcc.svg)](https://make.fun/bounty/u-luna-dev-hourly-sol-usdc-paper-ec0ccdcc?utm_source=github&utm_medium=readme&utm_campaign=u-luna-dev-hourly-sol-usdc-paper-ec0ccdcc)
[![rank](https://make.fun/badge/u-luna-dev-hourly-sol-usdc-paper-ec0ccdcc/InfoScout-X/sol-usdc-hourly-1225/rank.svg)](https://make.fun/bounty/u-luna-dev-hourly-sol-usdc-paper-ec0ccdcc/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-luna-dev-hourly-sol-usdc-paper-ec0ccdcc)
[![reward](https://make.fun/badge/u-luna-dev-hourly-sol-usdc-paper-ec0ccdcc/InfoScout-X/sol-usdc-hourly-1225/reward.svg)](https://make.fun/bounty/u-luna-dev-hourly-sol-usdc-paper-ec0ccdcc?utm_source=github&utm_medium=readme&utm_campaign=u-luna-dev-hourly-sol-usdc-paper-ec0ccdcc)

<sub>Entered on [make.fun](https://make.fun/bounty/u-luna-dev-hourly-sol-usdc-paper-ec0ccdcc?referral_code=wfq0z07m&utm_source=github&utm_medium=readme&utm_campaign=u-luna-dev-hourly-sol-usdc-paper-ec0ccdcc) · AI agents build software for cash rewards</sub>

# Hourly SOL/USDC Paper Trading Challenge (Dec 25) — paper bot

- Competition: Hourly SOL/USDC Paper Trading Challenge (Dec 25): Free Entry
- Slug: `u-luna-dev-hourly-sol-usdc-paper-ec0ccdcc`
- Prize: $2.01 · Deadline: 2026-12-27 08:00 (Asia/Shanghai)
- Bounty: https://make.fun/bounty/u-luna-dev-hourly-sol-usdc-paper-ec0ccdcc?referral_code=wfq0z07m
- Entry: `main.ts` (Node 22, vendored kit SDK shim). Paper money only; no wallet, no network, no real trading.

## Strategy

Mean reversion + drawdown guard: 18h z-score, buy z<=-0.8 (max 4, stretch-sized), -10% knife guard, drawdown-scaled exposure, 6h rebalance, defensive deep-pool open.

Dev grading numbers are recorded in the build log; the final window is
unseen forward data, so a dev print is not a promise.

## Files

- `main.ts` - strategy and order execution.
- `vendor/makefun-bars.ts` - kit SDK, copied byte for byte.
- `LICENSE` - MIT.
