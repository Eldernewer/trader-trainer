import { describe, expect, it } from 'vitest';
import {
  classifyEnvironment,
  formatDwellDuration,
  normalizeReferrerHost,
} from '../../data/telemetryService';

describe('telemetry helpers', () => {
  it('classifies production domain vs preview/localhost cleanly', () => {
    expect(classifyEnvironment('tradertrainer.app')).toBe('prod');
    expect(classifyEnvironment('www.tradertrainer.app')).toBe('prod');
    expect(classifyEnvironment('trader-trainer-git-dev-swen.vercel.app')).toBe('preview');
    expect(classifyEnvironment('localhost')).toBe('preview');
  });

  it('normalizes external referrers and ignores same-host navigation', () => {
    expect(normalizeReferrerHost('', 'tradertrainer.app')).toBe('direct');
    expect(normalizeReferrerHost('https://tradertrainer.app/zh', 'tradertrainer.app')).toBe(
      'direct'
    );
    expect(normalizeReferrerHost('https://t.co/abc123', 'tradertrainer.app')).toBe('x.com');
    expect(normalizeReferrerHost('https://www.github.com/swen-chan/trader-trainer', 'tradertrainer.app')).toBe(
      'github.com'
    );
  });

  it('formats active dwell durations in zh and en', () => {
    expect(formatDwellDuration(42, 'en')).toBe('42s');
    expect(formatDwellDuration(42, 'zh')).toBe('42秒');
    expect(formatDwellDuration(275, 'en')).toBe('4m 35s');
    expect(formatDwellDuration(275, 'zh')).toBe('4分35秒');
    expect(formatDwellDuration(3900, 'en')).toBe('1h 5m');
    expect(formatDwellDuration(3900, 'zh')).toBe('1小时5分');
  });
});
