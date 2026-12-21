import { describe, expect, it } from 'vitest';
import { computeSessionAnalytics } from '../../engine/analytics';
import { ReplaySession } from '../../types/trading';
import {
  buildMultiSessionCsv,
  buildStatementFilename,
  buildTradeStatementCsv,
  buildTradeStatementMarkdown,
  escapeCsvCell,
} from '../tradeExport';

function makeCompletedSession(): ReplaySession {
  return {
    id: 'sess_test_export',
    name: '2024年随机 · 7天',
    symbol: 'XAUUSD',
    createdAt: 1710000000000,
    updatedAt: 1710003600000,
    status: 'COMPLETED',
    startTime: 1709251200, // 2024-03-01 00:00 UTC
    endTime: 1709856000,
    currentClock: 1709856000,
    initialCapital: 10000,
    walletBalance: 10345.5,
    positionMode: 'HEDGE',
    position: null,
    positions: { LONG: null, SHORT: null },
    openOrders: [],
    trades: [
      {
        id: 't1',
        time: 1709254800,
        action: 'OPEN',
        side: 'LONG',
        positionSide: 'LONG',
        price: 2050.25,
        size: 2,
        fee: 2.05,
        grossPnl: 0,
        realizedPnl: -2.05,
        balanceAfter: 9997.95,
      },
      {
        id: 't2',
        time: 1709265600,
        action: 'TP',
        side: 'SHORT',
        positionSide: 'LONG',
        price: 2225.0,
        size: 2,
        fee: 1.95,
        grossPnl: 349.5,
        realizedPnl: 347.55,
        balanceAfter: 10345.5,
        note: 'TP hit, "breakout"',
      },
    ],
    equityHistory: [
      { time: 1709251200, equity: 10000, balance: 10000, drawdownPct: 0 },
      { time: 1709856000, equity: 10345.5, balance: 10345.5, drawdownPct: 0 },
    ],
    peakEquity: 10345.5,
    maxDrawdownPct: 0.42,
    drawings: [],
    indicators: {
      maList: [],
      showVolume: true,
      showMacd: false,
      showRsi: false,
    },
    layoutMode: 'SINGLE',
    leftTimeframe: '15m',
    rightTimeframe: '1h',
    pinnedTimeframes: ['5m', '15m', '1h', '4h', '1d'],
    calendarEnabled: false,
    notifiedMacroIds: [],
    autoPause: {
      onOrderFill: false,
      onTpSl: true,
      onPriceAlert: true,
      onMacroEvent: false,
    },
  };
}

describe('tradeExport', () => {
  it('escapes commas, quotes, and newlines properly for CSV', () => {
    expect(escapeCsvCell('plain')).toBe('plain');
    expect(escapeCsvCell('a,b')).toBe('"a,b"');
    expect(escapeCsvCell('say "hi"')).toBe('"say ""hi"""');
  });

  it('builds a UTF-8 BOM CSV with asset precision and escaped notes', () => {
    const session = makeCompletedSession();
    const stats = computeSessionAnalytics(session, 2225);
    const csv = buildTradeStatementCsv({
      session,
      stats,
      sessionTitle: 'Gold Breakout Run',
      lang: 'en',
    });

    expect(csv.startsWith('\uFEFF')).toBe(true);
    expect(csv).toContain('Trader Trainer Trade Statement');
    expect(csv).toContain('XAUUSD');
    expect(csv).toContain('2,050.25');
    expect(csv).toContain('"TP hit, ""breakout"""');
    expect(csv).toContain('347.55');
  });

  it('builds localized Chinese Markdown report with AI coaching prompt', () => {
    const session = makeCompletedSession();
    const stats = computeSessionAnalytics(session, 2225);
    const md = buildTradeStatementMarkdown({
      session,
      stats,
      sessionTitle: '黄金突破复盘',
      lang: 'zh',
    });

    expect(md).toContain('# Trader Trainer 复盘交割单 · 黄金突破复盘');
    expect(md).toContain('`XAUUSD`');
    expect(md).toContain('请作为资深交易教练');
    expect(md).toContain('| 2 |');
  });

  it('builds a multi-session ledger CSV and clean filename', () => {
    const session = makeCompletedSession();
    const stats = computeSessionAnalytics(session, 2225);
    const multi = buildMultiSessionCsv(
      [{ session, stats, sessionTitle: 'Run 1', lang: 'en' }],
      'en'
    );
    expect(multi.startsWith('\uFEFF')).toBe(true);
    expect(multi).toContain('Run 1');
    expect(buildStatementFilename(session, stats)).toBe(
      'trader-trainer-xauusd-20240301-plus3.5pct.csv'
    );
  });
});
