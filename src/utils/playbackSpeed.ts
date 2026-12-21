export const SPEED_STOPS = [1, 5, 15, 60] as const;

/** 3 equal visual segments (0..100, 100..200, 200..300) across the 4 stops */
export const SPEED_SLIDER_MAX = 300;
const SEGMENT_SPAN = SPEED_SLIDER_MAX / (SPEED_STOPS.length - 1);

/**
 * Maps a slider position in [0, 300] to integer minutes-per-real-second in [1, 60].
 * Anchor stops sit at 0 (1m), 100 (5m), 200 (15m), 300 (60m), with linear interpolation inside each segment.
 */
export function sliderPosToSpeed(pos: number): number {
  const clamped = Math.max(0, Math.min(SPEED_SLIDER_MAX, pos));
  const segCount = SPEED_STOPS.length - 1;
  if (clamped >= SPEED_SLIDER_MAX) {
    return SPEED_STOPS[segCount];
  }
  const segIdx = Math.min(segCount - 1, Math.floor(clamped / SEGMENT_SPAN));
  const localT = (clamped - segIdx * SEGMENT_SPAN) / SEGMENT_SPAN;
  const startVal = SPEED_STOPS[segIdx];
  const endVal = SPEED_STOPS[segIdx + 1];
  return Math.max(1, Math.min(60, Math.round(startVal + (endVal - startVal) * localT)));
}

/**
 * Inverse mapping from speed (1..60 m/s) to slider position in [0, 300].
 */
export function speedToSliderPos(speed: number): number {
  const s = Math.max(SPEED_STOPS[0], Math.min(SPEED_STOPS[SPEED_STOPS.length - 1], speed));
  const segCount = SPEED_STOPS.length - 1;
  for (let i = 0; i < segCount; i++) {
    const startVal = SPEED_STOPS[i];
    const endVal = SPEED_STOPS[i + 1];
    if (s <= endVal) {
      const localT = (s - startVal) / (endVal - startVal);
      return Math.round((i + localT) * SEGMENT_SPAN);
    }
  }
  return SPEED_SLIDER_MAX;
}

export function formatPlaybackSpeed(speed: number): string {
  const s = Math.max(1, Math.min(60, Math.round(speed)));
  return s === 60 ? '1s=1h' : `1s=${s}m`;
}

/**
 * Computes timer interval and fractional bars-per-tick while capping UI refresh cadence at 20Hz (50ms).
 * - 1..20 m/s: advances 1 minute per tick at interval round(1000 / speed) ms
 * - 21..60 m/s: fixed 50ms tick with fractional carry (1.05..3.0 minutes per tick)
 */
export function computePlaybackSchedule(speed: number): {
  intervalMs: number;
  barsPerTickFloat: number;
} {
  const s = Math.max(1, Math.min(60, Math.round(speed)));
  if (s <= 20) {
    return {
      intervalMs: Math.round(1000 / s),
      barsPerTickFloat: 1,
    };
  }
  return {
    intervalMs: 50,
    barsPerTickFloat: s / 20,
  };
}
