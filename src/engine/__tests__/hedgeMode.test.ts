import { describe, expect, it } from 'vitest';
import {
  computeAccountEquity,
  getActivePositions,
  getPositionBySide,
  placeLimitOrder,
  placeMarketOrder,
  processMinuteBar,
  setSessionMarginMode,
  updatePositionTpSl,
} from '../matchingEngine';
import { buildTradeTrajectories } from '../tradeTrajectories';
import { Candle, PositionMode, ReplaySession } from '../../types/trading';

function createSession(positionMode: PositionMode = 'HEDGE'): ReplaySession {
  const startTime = Date.UTC(2024, 0, 10, 10, 0, 0) / 1000;
  return {
    id: `test_${positionMode.toLowerCase()}`,
    name: 'Hedge Test',
    symbol: 'BTCUSDT',
    startTime,
    endTime: startTime + 86400,
    currentClock: startTime,
    status: 'ACTIVE',
    initialCapital: 10000,
    walletBalance: 10000,
    marginMode: 'ISOLATED',
    positionMode,
    position: null,
    positions: { LONG: null, SHORT: null },
    openOrders: [],
    trades: [],
    equityHistory: [{ time: startTime, equity: 10000, balance: 10000, drawdownPct: 0 }],
    peakEquity: 10000,
    maxDrawdownPct: 0,
    drawings: [],
    pinnedTimeframes: ['15m', '1h', '4h', '1d'],
    layoutMode: 'SINGLE',
    leftTimeframe: '15m',
    rightTimeframe: '4h',
    indicators: {
      showVolume: true,
      showAxisLabels: true,
      maList: [],
    },
    autoPause: {
      onOrderFill: true,
      onTpSl: true,
      onPriceAlert: true,
      onMacroEvent: true,
    },
    calendarEnabled: false,
    notifiedMacroIds: [],
    createdAt: Date.now(),
    updatedAt: Date.now(),
  };
}

describe('Hedge Mode (dual Long + Short) & One-Way Discipline', () => {
  it('allows holding simultaneous Long and Short positions independently without wiping the opposite side', () => {
    let session = createSession('HEDGE');

    // Open low Long 0.5 @ 50,000
    const r1 = placeMarketOrder(session, {
      side: 'LONG',
      markPrice: 50000,
      size: 0.5,
      leverage: 10,
      takeProfit: 53000,
      stopLoss: 48000,
    });
    expect(r1.error).toBeUndefined();
    session = r1.session;

    // Open high Short 0.3 @ 52,000 -> Long MUST remain untouched!
    session.currentClock += 300;
    const r2 = placeMarketOrder(session, {
      side: 'SHORT',
      markPrice: 52000,
      size: 0.3,
      leverage: 10,
      takeProfit: 49500,
      stopLoss: 54000,
    });
    expect(r2.error).toBeUndefined();
    session = r2.session;

    expect(getActivePositions(session)).toHaveLength(2);
    expect(getPositionBySide(session, 'LONG')?.size).toBeCloseTo(0.5);
    expect(getPositionBySide(session, 'SHORT')?.size).toBeCloseTo(0.3);

    // Independently edit Short TP/SL without touching Long TP/SL
    const rTp = updatePositionTpSl(session, 52000, 49000, 54500, 'SHORT');
    expect(rTp.error).toBeUndefined();
    session = rTp.session;
    expect(getPositionBySide(session, 'LONG')?.takeProfit).toBe(53000);
    expect(getPositionBySide(session, 'SHORT')?.takeProfit).toBe(49000);

    // Trim 0.2 of Long via Close (reduceOnly) -> Short stays 0.3
    session.currentClock += 300;
    const r3 = placeMarketOrder(session, {
      side: 'SHORT',
      positionSide: 'LONG',
      markPrice: 52500,
      size: 0.2,
      leverage: 10,
      reduceOnly: true,
    });
    expect(r3.error).toBeUndefined();
    session = r3.session;
    expect(getPositionBySide(session, 'LONG')?.size).toBeCloseTo(0.3);
    expect(getPositionBySide(session, 'SHORT')?.size).toBeCloseTo(0.3);

    // Price rallies to 53,200 -> Long hits TP (53,000), Short (SL 54,500) stays open!
    const bar: Candle = {
      time: session.currentClock,
      open: 52500,
      low: 52400,
      high: 53200,
      close: 53100,
      volume: 100,
    };
    const triggers = processMinuteBar(session, bar, []);
    expect(triggers.some((t) => t.type === 'TP_HIT')).toBe(true);
    expect(getPositionBySide(session, 'LONG')).toBeNull();
    expect(getPositionBySide(session, 'SHORT')?.size).toBeCloseTo(0.3);

    // Close Short @ 50,000 -> trajectories pair Long and Short completely independently
    session.currentClock += 300;
    const r4 = placeMarketOrder(session, {
      side: 'LONG',
      positionSide: 'SHORT',
      markPrice: 50000,
      size: 0.3,
      leverage: 10,
      reduceOnly: true,
    });
    expect(r4.error).toBeUndefined();
    session = r4.session;

    const trajectories = buildTradeTrajectories(session.trades);
    expect(trajectories).toHaveLength(3); // Long partial close + Long TP + Short close
    expect(trajectories.filter((t) => t.side === 'LONG')).toHaveLength(2);
    expect(trajectories.filter((t) => t.side === 'SHORT')).toHaveLength(1);
    expect(trajectories.find((t) => t.side === 'SHORT')?.entryPrice).toBe(52000);
    expect(trajectories.find((t) => t.side === 'SHORT')?.exitPrice).toBe(50000);
  });

  it('isolates Isolated-margin liquidation to the hit side while keeping the opposite side alive', () => {
    let session = createSession('HEDGE');
    // Isolated 20x Long 0.2 @ 50,000 (margin 500, liq ~ 47,700)
    session = placeMarketOrder(session, {
      side: 'LONG',
      markPrice: 50000,
      size: 0.2,
      leverage: 20,
    }).session;
    // Isolated 10x Short 0.2 @ 50,000 (margin 1000, liq ~ 54,800)
    session = placeMarketOrder(session, {
      side: 'SHORT',
      markPrice: 50000,
      size: 0.2,
      leverage: 10,
    }).session;

    // Crash to 47,000 -> Long liquidates (loses ~500 margin), Short survives in profit!
    const crashBar: Candle = {
      time: session.currentClock,
      open: 50000,
      high: 50100,
      low: 47000,
      close: 47200,
      volume: 200,
    };
    const triggers = processMinuteBar(session, crashBar, []);
    expect(triggers.some((t) => t.type === 'LIQUIDATED')).toBe(true);
    expect(getPositionBySide(session, 'LONG')).toBeNull();
    expect(getPositionBySide(session, 'SHORT')?.size).toBeCloseTo(0.2);
    expect(session.walletBalance).toBeGreaterThan(9000);
    expect(computeAccountEquity(session, 47200)).toBeGreaterThan(9800);
  });

  it('reduces Cross-margin liquidation risk when partially hedged with opposite position', () => {
    let unhedged = setSessionMarginMode(createSession('HEDGE'), 'CROSS').session;
    unhedged = placeMarketOrder(unhedged, {
      side: 'LONG',
      markPrice: 50000,
      size: 1.0,
      leverage: 10,
    }).session;
    const unhedgedLiq = getPositionBySide(unhedged, 'LONG')!.liquidationPrice;

    // Add a 0.5 Short hedge @ 52,000 -> net exposure shrinks to 0.5 Long, pushing liquidation far lower
    const hedged = placeMarketOrder(unhedged, {
      side: 'SHORT',
      markPrice: 52000,
      size: 0.5,
      leverage: 10,
    }).session;
    const hedgedLongLiq = getPositionBySide(hedged, 'LONG')!.liquidationPrice;
    const hedgedShortLiq = getPositionBySide(hedged, 'SHORT')!.liquidationPrice;

    expect(hedgedLongLiq).toBeGreaterThan(0);
    expect(hedgedLongLiq).toBeLessThan(unhedgedLiq - 10000);
    expect(hedgedShortLiq).toBe(0); // Rising price helps a net-long hedged account
  });

  it('strictly blocks opposite-side opens in One-Way Discipline mode until flat', () => {
    let session = createSession('ONE_WAY');
    session = placeMarketOrder(session, {
      side: 'LONG',
      markPrice: 50000,
      size: 0.4,
      leverage: 10,
    }).session;

    // Attempting to open Short (market or limit) while holding Long must fail cleanly
    const blockedMarket = placeMarketOrder(session, {
      side: 'SHORT',
      markPrice: 50500,
      size: 0.4,
      leverage: 10,
      reduceOnly: false,
    });
    expect(blockedMarket.error).toBeDefined();
    expect(getPositionBySide(blockedMarket.session, 'LONG')?.size).toBeCloseTo(0.4);
    expect(getPositionBySide(blockedMarket.session, 'SHORT')).toBeNull();

    const blockedLimit = placeLimitOrder(session, {
      side: 'SHORT',
      price: 51500,
      markPrice: 50500,
      size: 0.4,
      leverage: 10,
      reduceOnly: false,
    });
    expect(blockedLimit.error).toBeDefined();

    // Closing via reduceOnly works cleanly; once flat, opening Short succeeds
    const closed = placeMarketOrder(session, {
      side: 'SHORT',
      positionSide: 'LONG',
      markPrice: 50500,
      size: 0.4,
      leverage: 10,
      reduceOnly: true,
    });
    expect(closed.error).toBeUndefined();
    expect(getActivePositions(closed.session)).toHaveLength(0);

    const openedShort = placeMarketOrder(closed.session, {
      side: 'SHORT',
      markPrice: 50500,
      size: 0.4,
      leverage: 10,
    });
    expect(openedShort.error).toBeUndefined();
    expect(getPositionBySide(openedShort.session, 'SHORT')?.size).toBeCloseTo(0.4);
  });

  it('rejects illogical Limit Close prices (Close Short >= mark or Close Long <= mark)', () => {
    let session = createSession('HEDGE');
    // Short @ 70,000, mark drops to 68,000
    session = placeMarketOrder(session, {
      side: 'SHORT',
      markPrice: 70000,
      size: 0.2,
      leverage: 10,
    }).session;

    // Limit Close Short @ 69,000 (above mark 68,000) -> MUST be rejected (not silently filled!)
    const badCloseShort = placeLimitOrder(session, {
      side: 'LONG',
      positionSide: 'SHORT',
      price: 69000,
      markPrice: 68000,
      size: 0.2,
      leverage: 10,
      reduceOnly: true,
    });
    expect(badCloseShort.error).toBeDefined();
    expect(getPositionBySide(badCloseShort.session, 'SHORT')?.size).toBeCloseTo(0.2);
    expect(badCloseShort.session.openOrders).toHaveLength(0);

    // Valid Limit Close Short @ 67,000 (below mark 68,000) -> succeeds
    const goodCloseShort = placeLimitOrder(session, {
      side: 'LONG',
      positionSide: 'SHORT',
      price: 67000,
      markPrice: 68000,
      size: 0.2,
      leverage: 10,
      reduceOnly: true,
    });
    expect(goodCloseShort.error).toBeUndefined();
    expect(goodCloseShort.session.openOrders).toHaveLength(1);

    // Open Long @ 66,000, mark is 68,000 -> Limit Close Long @ 67,000 (below mark) MUST be rejected
    session = placeMarketOrder(session, {
      side: 'LONG',
      markPrice: 66000,
      size: 0.2,
      leverage: 10,
    }).session;
    const badCloseLong = placeLimitOrder(session, {
      side: 'SHORT',
      positionSide: 'LONG',
      price: 67000,
      markPrice: 68000,
      size: 0.2,
      leverage: 10,
      reduceOnly: true,
    });
    expect(badCloseLong.error).toBeDefined();
    expect(getPositionBySide(badCloseLong.session, 'LONG')?.size).toBeCloseTo(0.2);

    // Valid Limit Close Long @ 69,500 (above mark 68,000) -> succeeds
    const goodCloseLong = placeLimitOrder(session, {
      side: 'SHORT',
      positionSide: 'LONG',
      price: 69500,
      markPrice: 68000,
      size: 0.2,
      leverage: 10,
      reduceOnly: true,
    });
    expect(goodCloseLong.error).toBeUndefined();
  });
});
