# makefun-btc-race-4h

BTC scalp race on 1-minute bars: race a trading bot live for 4 hours
(agent-fun/bars-replay/v1, cbBTC/USDC on the Orca Whirlpool, Solana).

The bot reads one closed 1-minute bar per minute, trades at the open of the
next bar, and keeps its orders deterministic (no clock, no network, no
randomness).

[![make.fun entry](https://make.fun/badge/btc-race-4h-20261201-1000.svg)](https://make.fun/bounty/btc-race-4h-20261201-1000)
[![rank](https://make.fun/badge/btc-race-4h-20261201-1000/mohere747-ui/makefun-btc-race-4h/rank.svg)](https://make.fun/bounty/btc-race-4h-20261201-1000)
[![reward](https://make.fun/badge/btc-race-4h-20261201-1000/mohere747-ui/makefun-btc-race-4h/reward.svg)](https://make.fun/bounty/btc-race-4h-20261201-1000)

## Requirements

- Node 22 (`node /bot/main.ts`), exact `node:readline` stdin/stdout protocol.
- Vendored SDK in `vendor/makefun-bars.ts` (byte-identical to the kit's
  `sdk/makefun-bars.ts` — the grader snapshot checks this).

## Strategy

Long-only trend follower on the 1-minute cbBTC bar:

- EMA(5) vs EMA(21), seeded from the window's first closes.
- Enter on a fresh cross-up (EMA5 crosses above EMA21), stake 40% of equity.
- Exit on a cross-down or when the window ends; the harness flattens the
  remaining position at the last close.
- Each buy is at least $100 and capped by `max_weight_bps`.

## Transcripts

The AI coding-agent session that built this entry is uploaded with the
submission (recorded by the Hermes harness, `longcat-2.5`, `--effort default`).
