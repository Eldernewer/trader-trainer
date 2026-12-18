import { OrderSide, TradeAction, TradeRecord } from '../types/trading';

export interface TradeTrajectory {
  id: string;
  side: OrderSide;
  action: TradeAction;
  entryTime: number;
  entryPrice: number;
  exitTime: number;
  exitPrice: number;
  size: number;
  netPnl: number;
  returnPct: number;
}

/**
 * Pairs chronological TradeRecords into Entry -> Exit trajectory segments for
 * visual post-trade review on the chart (supports staggered adds & partial reduces).
 */
export function buildTradeTrajectories(
  trades: TradeRecord[],
  upToClock?: number
): TradeTrajectory[] {
  const ordered = [...trades]
    .filter((t) => (upToClock === undefined ? true : t.time <= upToClock))
    .sort((a, b) => a.time - b.time);

  const trajectories: TradeTrajectory[] = [];

  let activeSide: OrderSide | null = null;
  let activeSize = 0;
  let activeAvgPrice = 0;
  let activeOpenTime = 0;

  for (const t of ordered) {
    if (t.action === 'OPEN') {
      activeSide = t.side;
      activeSize = t.size;
      activeAvgPrice = t.price;
      activeOpenTime = t.time;
      continue;
    }

    if (t.action === 'ADD') {
      if (activeSide && activeSize > 0) {
        const nextSize = activeSize + t.size;
        activeAvgPrice = (activeAvgPrice * activeSize + t.price * t.size) / nextSize;
        activeSize = nextSize;
      } else {
        activeSide = t.side;
        activeSize = t.size;
        activeAvgPrice = t.price;
        activeOpenTime = t.time;
      }
      continue;
    }

    // Closing fills: PARTIAL_CLOSE, CLOSE, REVERSE, TP, SL, LIQUIDATION
    if (activeSide && activeOpenTime > 0 && activeAvgPrice > 0) {
      const netPnl = t.realizedPnl;
      const movePct =
        activeSide === 'LONG'
          ? ((t.price - activeAvgPrice) / activeAvgPrice) * 100
          : ((activeAvgPrice - t.price) / activeAvgPrice) * 100;

      trajectories.push({
        id: `traj_${t.id}`,
        side: activeSide,
        action: t.action,
        entryTime: activeOpenTime,
        entryPrice: activeAvgPrice,
        exitTime: t.time,
        exitPrice: t.price,
        size: t.size,
        netPnl,
        returnPct: movePct,
      });

      if (t.action === 'PARTIAL_CLOSE') {
        activeSize = Math.max(0, activeSize - t.size);
        if (activeSize <= 1e-8) {
          activeSide = null;
          activeSize = 0;
          activeAvgPrice = 0;
          activeOpenTime = 0;
        }
      } else {
        activeSide = null;
        activeSize = 0;
        activeAvgPrice = 0;
        activeOpenTime = 0;
      }
    }
  }

  return trajectories;
}
