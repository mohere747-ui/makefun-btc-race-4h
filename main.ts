// BTC 1-minute scalp race: single-symbol EMA trend follower.
// Holds long while EMA(5) is above EMA(21), enters on a fresh cross-up and
// exits on a cross-down or at the end. All arithmetic is plain numbers, so two
// runs on the same bars produce identical orders (no clock, no network,
// no randomness: any seed comes from state.hello.seed).
import { BPS, runBars, type Bar, type BarsState, type BuyInput, type SellInput } from './vendor/makefun-bars.ts';

const FAST_BARS = 5;
const SLOW_BARS = 21;
// 1% slippage cap is wide open: a fill refused on slippage is retried next bar.
const MAX_SLIPPAGE_BPS = 100;
// $100 is the smallest allowed buy (fees.min_notional_quote_units).
const MIN_NOTIONAL_RAW = 100_000_000n;

interface State {
  fast: number;
  slow: number;
  fastWarm: number[];
  slowWarm: number[];
  prevGap: number | null;
}

const series = new Map<string, State>();

function step(s: State, close: number): void {
  if (s.fastWarm.length < FAST_BARS) {
    s.fastWarm.push(close);
    s.fast = s.fastWarm.length === 1 ? close : s.fast + (2 / (FAST_BARS + 1)) * (close - s.fast);
  } else {
    s.fast = s.fast + (2 / (FAST_BARS + 1)) * (close - s.fast);
  }
  if (s.slowWarm.length < SLOW_BARS) {
    s.slowWarm.push(close);
    s.slow = s.slowWarm.length === 1 ? close : s.slow + (2 / (SLOW_BARS + 1)) * (close - s.slow);
  } else {
    s.slow = s.slow + (2 / (SLOW_BARS + 1)) * (close - s.slow);
  }
  s.prevGap = s.fast - s.slow;
}

function buy(state: BarsState, symbol: string): BuyInput[] {
  const hello = state.hello;
  const room = hello.caps.max_open_positions - state.positions.size;
  if (room <= 0) return [];
  const equityRaw = state.equity;
  const spend = (equityRaw * 40000000000000000n) / 10000000000000000n; // 40% of equity (raw)
  if (spend < MIN_NOTIONAL_RAW) return [];
  const byWeight = (BigInt(hello.caps.max_weight_bps) * state.equity) / BPS;
  const slice = spend < byWeight ? spend : byWeight;
  if (slice < MIN_NOTIONAL_RAW) return [];
  return [{ side: 'buy', symbol, notional_quote_units: slice, max_slippage_bps: MAX_SLIPPAGE_BPS }];
}

function sell(state: BarsState, symbol: string): SellInput[] {
  const held = state.positions.get(symbol);
  if (held === undefined || held.qty <= 0n) return [];
  return [{ side: 'sell', symbol, qty: held.qty, max_slippage_bps: MAX_SLIPPAGE_BPS }];
}

await runBars({
  onBatch(state, batch) {
    const orders: (BuyInput | SellInput)[] = [];
    const fresh = new Set(batch.bars.map((b) => b.symbol));
    for (const bar of batch.bars) {
      if (!fresh.has(bar.symbol)) continue;
      const s = series.get(bar.symbol)!;
      step(s, Number(bar.c));
      if (s.prevGap === null) continue;
      const now = s.prevGap!;
      if (now > 0 && (s.prevGap === null || s.prevGap <= 0)) {
        orders.push(...buy(state, bar.symbol));
      } else if (now < 0 && s.prevGap !== null && s.prevGap >= 0) {
        orders.push(...sell(state, bar.symbol));
      }
    }
    return orders;
  },
});
