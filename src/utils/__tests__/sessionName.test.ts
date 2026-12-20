import { describe, expect, it } from 'vitest';
import { localizeSessionName } from '../sessionName';

describe('localizeSessionName (bidirectional ZH <-> EN default session names)', () => {
  it('translates Chinese auto-generated random session names to English', () => {
    expect(localizeSessionName('GOLD · 全历史随机 · 2023-05-12 (7天)', 'en')).toBe(
      'GOLD · Random · 2023-05-12 (7D)'
    );
    expect(localizeSessionName('BTC · 2024年随机 · 2024-03-01 (14天)', 'en')).toBe(
      'BTC · 2024 Random · 2024-03-01 (14D)'
    );
    expect(localizeSessionName('2024年随机 · 7天', 'en')).toBe('2024 Random · 7D');
  });

  it('translates English auto-generated random session names to Chinese', () => {
    expect(localizeSessionName('GOLD · Random · 2023-05-12 (7D)', 'zh')).toBe(
      'GOLD · 全历史随机 · 2023-05-12 (7天)'
    );
    expect(localizeSessionName('BTC · 2024 Random · 2024-03-01 (14D)', 'zh')).toBe(
      'BTC · 2024年随机 · 2024-03-01 (14天)'
    );
  });

  it('localizes known Historic Campaign titles while preserving custom user-renamed titles', () => {
    expect(localizeSessionName('2020 · 312 全球流动性危机', 'en', '2020_312_crash')).toBe(
      '2020 · March 12 Liquidity Crash'
    );
    expect(localizeSessionName('2020 · March 12 Liquidity Crash', 'zh', '2020_312_crash')).toBe(
      '2020 · 312 全球流动性危机'
    );
    expect(localizeSessionName('My Epic Gold Short', 'zh', '2020_312_crash')).toBe(
      'My Epic Gold Short'
    );
  });
});
