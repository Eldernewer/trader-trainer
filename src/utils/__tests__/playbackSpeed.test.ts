import { describe, expect, it } from 'vitest';
import {
  SPEED_SLIDER_MAX,
  SPEED_STOPS,
  computePlaybackSchedule,
  formatPlaybackSpeed,
  sliderPosToSpeed,
  speedToSliderPos,
} from '../playbackSpeed';

describe('playbackSpeed piecewise slider math', () => {
  it('maps the 4 anchor stops accurately in both directions', () => {
    expect(SPEED_STOPS).toEqual([1, 5, 15, 60]);
    expect(sliderPosToSpeed(0)).toBe(1);
    expect(sliderPosToSpeed(100)).toBe(5);
    expect(sliderPosToSpeed(200)).toBe(15);
    expect(sliderPosToSpeed(300)).toBe(60);

    expect(speedToSliderPos(1)).toBe(0);
    expect(speedToSliderPos(5)).toBe(100);
    expect(speedToSliderPos(15)).toBe(200);
    expect(speedToSliderPos(60)).toBe(SPEED_SLIDER_MAX);
  });

  it('interpolates linearly inside each segment', () => {
    // Segment 1: 1m -> 5m (every 25 slider units = +1m)
    expect(sliderPosToSpeed(25)).toBe(2);
    expect(sliderPosToSpeed(50)).toBe(3);
    expect(sliderPosToSpeed(75)).toBe(4);

    // Segment 2: 5m -> 15m (every 10 slider units = +1m)
    expect(sliderPosToSpeed(150)).toBe(10);

    // Segment 3: 15m -> 60m (midpoint = 37.5 -> 38)
    expect(sliderPosToSpeed(250)).toBe(38);
  });

  it('round-trips every integer speed 1..60 cleanly', () => {
    for (let s = 1; s <= 60; s++) {
      expect(sliderPosToSpeed(speedToSliderPos(s))).toBe(s);
    }
  });

  it('caps playback timer frequency at 20Hz (>= 50ms) and preserves exact average rate', () => {
    expect(computePlaybackSchedule(1)).toEqual({ intervalMs: 1000, barsPerTickFloat: 1 });
    expect(computePlaybackSchedule(5)).toEqual({ intervalMs: 200, barsPerTickFloat: 1 });
    expect(computePlaybackSchedule(20)).toEqual({ intervalMs: 50, barsPerTickFloat: 1 });
    expect(computePlaybackSchedule(30)).toEqual({ intervalMs: 50, barsPerTickFloat: 1.5 });
    expect(computePlaybackSchedule(60)).toEqual({ intervalMs: 50, barsPerTickFloat: 3 });

    for (let s = 1; s <= 60; s++) {
      const sched = computePlaybackSchedule(s);
      expect(sched.intervalMs).toBeGreaterThanOrEqual(50);
      const effectiveRate = (1000 / sched.intervalMs) * sched.barsPerTickFloat;
      expect(Math.abs(effectiveRate - s)).toBeLessThan(0.35);
    }
  });

  it('formats speed labels cleanly', () => {
    expect(formatPlaybackSpeed(1)).toBe('1s=1m');
    expect(formatPlaybackSpeed(12)).toBe('1s=12m');
    expect(formatPlaybackSpeed(60)).toBe('1s=1h');
  });
});
