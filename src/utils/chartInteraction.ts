import { Candle } from '../types/trading';

export type MagnetMode = 'OFF' | 'WEAK' | 'STRONG';

export type OhlcField = 'O' | 'H' | 'L' | 'C';

export interface MagnetSnapResult {
  price: number;
  y: number;
  x: number;
  candleIndex: number;
  candleTime: number;
  ohlc: OhlcField;
}

export interface AngleLockResult {
  x: number;
  y: number;
  /** Snapped absolute angle relative to horizontal: 0, 45, or 90 */
  angleDeg: 0 | 45 | 90;
}

/**
 * Temporarily inverts magnet mode while Cmd (macOS) or Ctrl (Win/Linux) is held:
 * - OFF -> WEAK (quick temporary snap)
 * - WEAK / STRONG -> OFF (quick temporary free placement)
 */
export function resolveEffectiveMagnetMode(
  baseMode: MagnetMode,
  modifierHeld: boolean
): MagnetMode {
  if (!modifierHeld) return baseMode;
  return baseMode === 'OFF' ? 'WEAK' : 'OFF';
}

/**
 * Snaps a cursor Y pixel coordinate to the nearest O/H/L/C price of the candle at `barIndex`.
 * - OFF: never snaps
 * - WEAK: snaps if within `weakThresholdPx` (default 15px) of any OHLC price
 * - STRONG: always snaps to the closest OHLC price of that candle
 * Tie-breaker prefers High/Low wicks over Open/Close bodies.
 */
export function snapPriceToCandleOHLC(params: {
  candles: Candle[];
  barIndex: number;
  rawY: number;
  barX: number;
  mode: MagnetMode;
  priceToY: (price: number) => number | null;
  weakThresholdPx?: number;
}): MagnetSnapResult | null {
  const { candles, barIndex, rawY, barX, mode, priceToY, weakThresholdPx = 15 } = params;
  if (mode === 'OFF') return null;
  if (barIndex < 0 || barIndex >= candles.length) return null;

  const candle = candles[barIndex];
  // Check H/L first so exact ties prefer candle extremes (wicks)
  const candidates: { ohlc: OhlcField; price: number }[] = [
    { ohlc: 'H', price: candle.high },
    { ohlc: 'L', price: candle.low },
    { ohlc: 'C', price: candle.close },
    { ohlc: 'O', price: candle.open },
  ];

  let best: { ohlc: OhlcField; price: number; y: number; dist: number } | null = null;
  for (const c of candidates) {
    const y = priceToY(c.price);
    if (y === null || !Number.isFinite(y)) continue;
    const dist = Math.abs(rawY - y);
    if (!best || dist < best.dist - 1e-6) {
      best = { ohlc: c.ohlc, price: c.price, y, dist };
    }
  }

  if (!best) return null;
  if (mode === 'WEAK' && best.dist > weakThresholdPx) {
    return null;
  }

  return {
    price: best.price,
    y: best.y,
    x: barX,
    candleIndex: barIndex,
    candleTime: candle.time,
    ohlc: best.ohlc,
  };
}

/**
 * Snaps a screen-space vector from `anchor` to `target` to the nearest 45-degree increment
 * (0° horizontal, ±45° diagonal, or 90° vertical) when holding Shift.
 */
export function constrainAngle45(
  anchor: { x: number; y: number },
  target: { x: number; y: number }
): AngleLockResult {
  const dx = target.x - anchor.x;
  const dy = target.y - anchor.y;
  const dist = Math.hypot(dx, dy);
  if (dist < 1) {
    return { x: target.x, y: target.y, angleDeg: 0 };
  }

  const rawAngle = Math.atan2(dy, dx);
  const sector = Math.round(rawAngle / (Math.PI / 4));
  const normSector = ((sector % 8) + 8) % 8;

  // Horizontal (0° or 180°)
  if (normSector === 0 || normSector === 4) {
    return { x: target.x, y: anchor.y, angleDeg: 0 };
  }

  // Vertical (90° or 270°)
  if (normSector === 2 || normSector === 6) {
    return { x: anchor.x, y: target.y, angleDeg: 90 };
  }

  // Diagonal (±45° or ±135°): orthogonal projection onto the nearest 45° ray
  const sx = normSector === 1 || normSector === 7 ? 1 : -1;
  const sy = normSector === 1 || normSector === 3 ? 1 : -1;
  const span = Math.max(0, (dx * sx + dy * sy) / 2);
  return {
    x: anchor.x + sx * span,
    y: anchor.y + sy * span,
    angleDeg: 45,
  };
}

/**
 * Formats an elapsed duration in seconds for the Measure Ruler card.
 */
export function formatMeasureDuration(seconds: number, lang: 'zh' | 'en'): string {
  const absSec = Math.max(0, Math.round(Math.abs(seconds)));
  if (absSec < 60) {
    return lang === 'zh' ? `${absSec}秒` : `${absSec}s`;
  }
  const totalMins = Math.round(absSec / 60);
  if (totalMins < 60) {
    return lang === 'zh' ? `${totalMins}分` : `${totalMins}m`;
  }
  const totalHours = Math.floor(totalMins / 60);
  const remMins = totalMins % 60;
  if (totalHours < 24) {
    if (remMins === 0) {
      return lang === 'zh' ? `${totalHours}小时` : `${totalHours}h`;
    }
    return lang === 'zh' ? `${totalHours}小时${remMins}分` : `${totalHours}h ${remMins}m`;
  }
  const days = Math.floor(totalHours / 24);
  const remHours = totalHours % 24;
  if (remHours === 0) {
    return lang === 'zh' ? `${days}天` : `${days}d`;
  }
  return lang === 'zh' ? `${days}天${remHours}小时` : `${days}d ${remHours}h`;
}
