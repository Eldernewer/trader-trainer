import { ReplaySession, TradeRecord } from '../types/trading';
import { computeAccountEquity, getActivePositions } from './matchingEngine';

export interface SessionAnalytics {
  finalEquity: number;
  netPnl: number;
  returnPct: number;
  maxDrawdownPct: number;
  totalExecutions: number;
  closedTradeCount: number;
  winCount: number;
  lossCount: number;
  winRatePct: number;
  avgWin: number;
  avgLoss: number;
  payoffRatio: number; // avgWin / |avgLoss|
  profitFactor: number; // grossWins / |grossLosses|
  totalFees: number;
}

const CLOSING_ACTIONS = new Set(['PARTIAL_CLOSE', 'CLOSE', 'REVERSE', 'TP', 'SL', 'LIQUIDATION']);

export function computeSessionAnalytics(
  session: ReplaySession,
  markPrice: number
): SessionAnalytics {
  const finalEquity = computeAccountEquity(session, markPrice);
  const netPnl = finalEquity - session.initialCapital;
  const returnPct = session.initialCapital > 0 ? (netPnl / session.initialCapital) * 100 : 0;

  let totalFees = 0;
  const closedTrades: TradeRecord[] = [];

  for (const t of session.trades) {
    totalFees += t.fee;
    if (CLOSING_ACTIONS.has(t.action)) {
      closedTrades.push(t);
    }
  }

  let winCount = 0;
  let lossCount = 0;
  let sumWins = 0;
  let sumLossesAbs = 0;

  for (const ct of closedTrades) {
    if (ct.realizedPnl > 0) {
      winCount++;
      sumWins += ct.realizedPnl;
    } else if (ct.realizedPnl < 0) {
      lossCount++;
      sumLossesAbs += Math.abs(ct.realizedPnl);
    }
  }

  const closedTradeCount = closedTrades.length;
  const winRatePct = closedTradeCount > 0 ? (winCount / closedTradeCount) * 100 : 0;
  const avgWin = winCount > 0 ? sumWins / winCount : 0;
  const avgLoss = lossCount > 0 ? sumLossesAbs / lossCount : 0;
  const payoffRatio = avgLoss > 0 ? avgWin / avgLoss : avgWin > 0 ? Infinity : 0;
  const profitFactor = sumLossesAbs > 0 ? sumWins / sumLossesAbs : sumWins > 0 ? Infinity : 0;

  return {
    finalEquity,
    netPnl,
    returnPct,
    maxDrawdownPct: session.maxDrawdownPct,
    totalExecutions: session.trades.length,
    closedTradeCount,
    winCount,
    lossCount,
    winRatePct,
    avgWin,
    avgLoss,
    payoffRatio,
    profitFactor,
    totalFees,
  };
}

/**
 * Computes analytics for a saved archive without needing live 1m kline data loaded.
 * Uses the latest recorded equity history point (matching the archive table readout).
 */
export function computeArchiveAnalytics(session: ReplaySession): SessionAnalytics {
  const approxMark =
    session.trades[session.trades.length - 1]?.price ??
    getActivePositions(session)[0]?.entryPrice ??
    0;
  const base = computeSessionAnalytics(session, approxMark);
  const lastEq =
    session.equityHistory[session.equityHistory.length - 1]?.equity ??
    session.walletBalance;
  const netPnl = lastEq - session.initialCapital;
  const returnPct =
    session.initialCapital > 0 ? (netPnl / session.initialCapital) * 100 : 0;

  return {
    ...base,
    finalEquity: lastEq,
    netPnl,
    returnPct,
  };
}
