import { Candle, TIMEFRAME_SECONDS, Timeframe } from '../types/trading';

const MONDAY_EPOCH_OFFSET = 259200; // 3 days in seconds (1970-01-01 was Thursday)

/**
 * Computes the UTC open timestamp bucket for any timeframe.
 * Weekly candles align to Monday 00:00:00 UTC (matching Binance 1w klines).
 */
export function getBucketTime(timestampSec: number, tf: Timeframe): number {
  const sec = TIMEFRAME_SECONDS[tf];
  if (tf === '1w') {
    return Math.floor((timestampSec + MONDAY_EPOCH_OFFSET) / sec) * sec - MONDAY_EPOCH_OFFSET;
  }
  return Math.floor(timestampSec / sec) * sec;
}

/**
 * Binary search upper bound: returns index of first candle with candle.time >= targetTime.
 */
export function lowerBoundTime(candles: Candle[], targetTime: number): number {
  let lo = 0;
  let hi = candles.length;
  while (lo < hi) {
    const mid = (lo + hi) >>> 1;
    if (candles[mid].time < targetTime) {
      lo = mid + 1;
    } else {
      hi = mid;
    }
  }
  return lo;
}

/**
 * Zero-lookahead multi-timeframe aggregator.
 *
 * All 1m candles with `m1.time < currentClock` have completed (since a 1m bar at T covers [T, T+60s)).
 * Higher-timeframe bars overlapping the 1m stream are dynamically aggregated ONLY from completed 1m bars,
 * strictly preventing any lookahead leak on 4h / 1d / 1w charts.
 */
export function buildTimeframeSeries(
  tf: Timeframe,
  preWarmBars: Candle[],
  minuteBars: Candle[],
  currentClock: number
): Candle[] {
  const endIdx = lowerBoundTime(minuteBars, currentClock);
  if (minuteBars.length === 0 || endIdx === 0) {
    // Only return pre-warm bars strictly closed before currentClock
    const tfSec = TIMEFRAME_SECONDS[tf];
    return preWarmBars.filter((b) => b.time + tfSec <= currentClock);
  }

  const firstMinuteTime = minuteBars[0].time;
  const firstStreamBucket = getBucketTime(firstMinuteTime, tf);

  // Keep pre-warm bars strictly before the bucket where our 1m stream takes over
  const prefixCutoff = lowerBoundTime(preWarmBars, firstStreamBucket);
  const result: Candle[] = preWarmBars.slice(0, prefixCutoff);

  let currentBar: Candle | null = null;

  for (let i = 0; i < endIdx; i++) {
    const m = minuteBars[i];
    const bucket = getBucketTime(m.time, tf);

    if (!currentBar || currentBar.time !== bucket) {
      if (currentBar) {
        result.push(currentBar);
      }
      currentBar = {
        time: bucket,
        open: m.open,
        high: m.high,
        low: m.low,
        close: m.close,
        volume: m.volume,
      };
    } else {
      if (m.high > currentBar.high) currentBar.high = m.high;
      if (m.low < currentBar.low) currentBar.low = m.low;
      currentBar.close = m.close;
      currentBar.volume += m.volume;
    }
  }

  if (currentBar) {
    result.push(currentBar);
  }

  return result;
}

export function getCurrentMarkPrice(
  minuteBars: Candle[],
  preWarm5m: Candle[],
  currentClock: number
): number {
  const idx = lowerBoundTime(minuteBars, currentClock);
  if (idx > 0) {
    return minuteBars[idx - 1].close;
  }
  const pIdx = lowerBoundTime(preWarm5m, currentClock);
  if (pIdx > 0) {
    return preWarm5m[pIdx - 1].close;
  }
  return minuteBars[0]?.open ?? 0;
}

export interface LinePoint {
  time: number;
  value: number;
}

export function calculateMA(candles: Candle[], period: number): LinePoint[] {
  if (period <= 0 || candles.length < period) return [];
  const out: LinePoint[] = [];
  let sum = 0;
  for (let i = 0; i < candles.length; i++) {
    sum += candles[i].close;
    if (i >= period) {
      sum -= candles[i - period].close;
    }
    if (i >= period - 1) {
      out.push({
        time: candles[i].time,
        value: sum / period,
      });
    }
  }
  return out;
}

export function calculateEMA(candles: Candle[], period: number): LinePoint[] {
  if (period <= 0 || candles.length < period) return [];
  const out: LinePoint[] = [];
  const k = 2 / (period + 1);
  let sum = 0;
  for (let i = 0; i < period; i++) {
    sum += candles[i].close;
  }
  let ema = sum / period;
  out.push({ time: candles[period - 1].time, value: ema });

  for (let i = period; i < candles.length; i++) {
    ema = candles[i].close * k + ema * (1 - k);
    out.push({ time: candles[i].time, value: ema });
  }
  return out;
}
