import { describe, expect, it } from 'vitest';
import { Candle } from '../../types/trading';
import {
  constrainAngle45,
  formatMeasureDuration,
  resolveEffectiveMagnetMode,
  snapPriceToCandleOHLC,
} from '../chartInteraction';

const sampleCandles: Candle[] = [
  { time: 1700000000, open: 100, high: 110, low: 90, close: 105, volume: 10 },
  { time: 1700000900, open: 105, high: 120, low: 100, close: 115, volume: 12 },
];

// Simple linear mapping: price 120 -> y=0, price 90 -> y=300 (10px per price unit)
const priceToY = (p: number) => (120 - p) * 10;

describe('resolveEffectiveMagnetMode', () => {
  it('returns base mode when modifier key is not pressed', () => {
    expect(resolveEffectiveMagnetMode('OFF', false)).toBe('OFF');
    expect(resolveEffectiveMagnetMode('WEAK', false)).toBe('WEAK');
    expect(resolveEffectiveMagnetMode('STRONG', false)).toBe('STRONG');
  });

  it('temporarily inverts magnet mode when Cmd/Ctrl is held', () => {
    expect(resolveEffectiveMagnetMode('OFF', true)).toBe('WEAK');
    expect(resolveEffectiveMagnetMode('WEAK', true)).toBe('OFF');
    expect(resolveEffectiveMagnetMode('STRONG', true)).toBe('OFF');
  });
});

describe('snapPriceToCandleOHLC', () => {
  it('returns null when magnet mode is OFF or barIndex is out of range', () => {
    expect(
      snapPriceToCandleOHLC({
        candles: sampleCandles,
        barIndex: 0,
        rawY: priceToY(110),
        barX: 50,
        mode: 'OFF',
        priceToY,
      })
    ).toBeNull();

    expect(
      snapPriceToCandleOHLC({
        candles: sampleCandles,
        barIndex: 5,
        rawY: priceToY(110),
        barX: 50,
        mode: 'STRONG',
        priceToY,
      })
    ).toBeNull();
  });

  it('snaps within threshold in WEAK mode and ignores distant cursor', () => {
    // High is 110 -> y = 100. rawY = 112 is 12px away (<= 15px) -> snaps to High
    const hit = snapPriceToCandleOHLC({
      candles: sampleCandles,
      barIndex: 0,
      rawY: 112,
      barX: 80,
      mode: 'WEAK',
      priceToY,
      weakThresholdPx: 15,
    });
    expect(hit).toEqual({
      price: 110,
      y: 100,
      x: 80,
      candleIndex: 0,
      candleTime: 1700000000,
      ohlc: 'H',
    });

    // rawY = 70 is 30px away from High (100) -> no snap in WEAK mode
    const miss = snapPriceToCandleOHLC({
      candles: sampleCandles,
      barIndex: 0,
      rawY: 70,
      barX: 80,
      mode: 'WEAK',
      priceToY,
      weakThresholdPx: 15,
    });
    expect(miss).toBeNull();
  });

  it('always snaps to nearest OHLC in STRONG mode regardless of distance', () => {
    const hit = snapPriceToCandleOHLC({
      candles: sampleCandles,
      barIndex: 0,
      rawY: 400, // 100px below Low (y=300)
      barX: 80,
      mode: 'STRONG',
      priceToY,
    });
    expect(hit?.ohlc).toBe('L');
    expect(hit?.price).toBe(90);
    expect(hit?.y).toBe(300);
  });

  it('prefers High/Low wick when open/close equals high/low', () => {
    const flatTop: Candle[] = [
      { time: 1700000000, open: 100, high: 110, low: 95, close: 110, volume: 5 },
    ];
    const hit = snapPriceToCandleOHLC({
      candles: flatTop,
      barIndex: 0,
      rawY: priceToY(110),
      barX: 40,
      mode: 'WEAK',
      priceToY,
    });
    expect(hit?.ohlc).toBe('H');
  });
});

describe('constrainAngle45', () => {
  it('locks near-horizontal drags to exact 0 degrees', () => {
    const res = constrainAngle45({ x: 100, y: 200 }, { x: 240, y: 212 });
    expect(res).toEqual({ x: 240, y: 200, angleDeg: 0 });
  });

  it('locks diagonal drags to exact 45 degrees', () => {
    const res = constrainAngle45({ x: 100, y: 200 }, { x: 200, y: 120 });
    expect(res.angleDeg).toBe(45);
    expect(Math.abs(res.x - 100)).toBeCloseTo(Math.abs(res.y - 200), 6);
    expect(res.x).toBeGreaterThan(100);
    expect(res.y).toBeLessThan(200);
  });

  it('locks near-vertical drags to exact 90 degrees', () => {
    const res = constrainAngle45({ x: 100, y: 200 }, { x: 108, y: 50 });
    expect(res).toEqual({ x: 100, y: 50, angleDeg: 90 });
  });
});

describe('formatMeasureDuration', () => {
  it('formats minutes, hours, and days cleanly in both languages', () => {
    expect(formatMeasureDuration(900, 'en')).toBe('15m');
    expect(formatMeasureDuration(900, 'zh')).toBe('15分');
    expect(formatMeasureDuration(5400, 'en')).toBe('1h 30m');
    expect(formatMeasureDuration(5400, 'zh')).toBe('1小时30分');
    expect(formatMeasureDuration(86400 * 2 + 3600 * 5, 'en')).toBe('2d 5h');
    expect(formatMeasureDuration(86400 * 2 + 3600 * 5, 'zh')).toBe('2天5小时');
  });
});
