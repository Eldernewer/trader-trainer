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

interface ActiveSlot {
  size: number;
  avgPrice: number;
  openTime: number;
}

function opposite(side: OrderSide): OrderSide {
  return side === 'LONG' ? 'SHORT' : 'LONG';
}

/**
 * Pairs chronological TradeRecords into Entry -> Exit trajectory segments for
 * visual post-trade review on the chart. Supports Hedge Mode (independent Long
 * and Short positions held simultaneously), staggered adds, partial reduces,
 * and legacy One-Way REVERSE records.
 */
export function buildTradeTrajectories(
  trades: TradeRecord[],
  upToClock?: number
): TradeTrajectory[] {
  const ordered = [...trades]
    .filter((t) => (upToClock === undefined ? true : t.time <= upToClock))
    .sort((a, b) => a.time - b.time);

  const trajectories: TradeTrajectory[] = [];
  const active: Record<OrderSide, ActiveSlot | null> = {
    LONG: null,
    SHORT: null,
  };

  for (const t of ordered) {
    if (t.action === 'OPEN') {
      const posSide: OrderSide = t.positionSide ?? t.side;
      active[posSide] = {
        size: t.size,
        avgPrice: t.price,
        openTime: t.time,
      };
      continue;
    }

    if (t.action === 'ADD') {
      const posSide: OrderSide = t.positionSide ?? t.side;
      const slot = active[posSide];
      if (slot && slot.size > 0) {
        const nextSize = slot.size + t.size;
        slot.avgPrice = (slot.avgPrice * slot.size + t.price * t.size) / nextSize;
        slot.size = nextSize;
      } else {
        active[posSide] = {
          size: t.size,
          avgPrice: t.price,
          openTime: t.time,
        };
      }
      continue;
    }

    // Closing fills: PARTIAL_CLOSE, CLOSE, REVERSE, TP, SL, LIQUIDATION
    const closedSide: OrderSide = t.positionSide ?? opposite(t.side);
    const slot = active[closedSide];
    if (slot && slot.openTime > 0 && slot.avgPrice > 0) {
      const closedSize = t.action === 'REVERSE' ? Math.min(slot.size, t.size) : t.size;
      const movePct =
        closedSide === 'LONG'
          ? ((t.price - slot.avgPrice) / slot.avgPrice) * 100
          : ((slot.avgPrice - t.price) / slot.avgPrice) * 100;

      trajectories.push({
        id: `traj_${t.id}`,
        side: closedSide,
        action: t.action,
        entryTime: slot.openTime,
        entryPrice: slot.avgPrice,
        exitTime: t.time,
        exitPrice: t.price,
        size: closedSize,
        netPnl: t.realizedPnl,
        returnPct: movePct,
      });

      if (t.action === 'PARTIAL_CLOSE') {
        slot.size = Math.max(0, slot.size - t.size);
        if (slot.size <= 1e-8) {
          active[closedSide] = null;
        }
      } else if (t.action === 'REVERSE') {
        const leftover = Math.max(0, t.size - slot.size);
        active[closedSide] = null;
        if (leftover > 1e-8) {
          active[opposite(closedSide)] = {
            size: leftover,
            avgPrice: t.price,
            openTime: t.time,
          };
        }
      } else {
        active[closedSide] = null;
      }
    }
  }

  return trajectories;
}
