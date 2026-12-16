import { TradeAction } from '../types/trading';

export function floorBtcQty(val: number, decimals = 4): number {
  if (!Number.isFinite(val) || val <= 0) return 0;
  const factor = Math.pow(10, decimals);
  return Math.floor((val + 1e-9) * factor) / factor;
}

export function formatBtcQty(val: number, maxDecimals = 4): string {
  const floored = floorBtcQty(val, maxDecimals);
  if (floored <= 0) return '';
  return String(Number(floored.toFixed(maxDecimals)));
}

export function formatUTC(timestampSec: number, includeSeconds = false): string {
  const d = new Date(timestampSec * 1000);
  const yyyy = d.getUTCFullYear();
  const mm = String(d.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(d.getUTCDate()).padStart(2, '0');
  const hh = String(d.getUTCHours()).padStart(2, '0');
  const min = String(d.getUTCMinutes()).padStart(2, '0');
  if (includeSeconds) {
    const ss = String(d.getUTCSeconds()).padStart(2, '0');
    return `${yyyy}-${mm}-${dd} ${hh}:${min}:${ss} UTC`;
  }
  return `${yyyy}-${mm}-${dd} ${hh}:${min} UTC`;
}

export function formatShortUTC(timestampSec: number): string {
  const d = new Date(timestampSec * 1000);
  const mm = String(d.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(d.getUTCDate()).padStart(2, '0');
  const hh = String(d.getUTCHours()).padStart(2, '0');
  const min = String(d.getUTCMinutes()).padStart(2, '0');
  return `${mm}-${dd} ${hh}:${min}`;
}

export function formatLocalShort(timestampMs: number): string {
  const d = new Date(timestampMs);
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  const hh = String(d.getHours()).padStart(2, '0');
  const min = String(d.getMinutes()).padStart(2, '0');
  return `${mm}-${dd} ${hh}:${min}`;
}

export function formatLocalFull(timestampMs: number): string {
  const d = new Date(timestampMs);
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  const hh = String(d.getHours()).padStart(2, '0');
  const min = String(d.getMinutes()).padStart(2, '0');
  const offsetMin = -d.getTimezoneOffset();
  const sign = offsetMin >= 0 ? '+' : '-';
  const absMin = Math.abs(offsetMin);
  const offH = Math.floor(absMin / 60);
  const offM = absMin % 60;
  const tzLabel =
    offsetMin === 0
      ? 'UTC'
      : offM === 0
        ? `UTC${sign}${offH}`
        : `UTC${sign}${offH}:${String(offM).padStart(2, '0')}`;
  return `${yyyy}-${mm}-${dd} ${hh}:${min} (${tzLabel})`;
}

export function formatPrice(price: number): string {
  if (!Number.isFinite(price)) return '0.0';
  return price.toLocaleString('en-US', {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  });
}

export function formatUSDT(amount: number, showSign = false): string {
  if (!Number.isFinite(amount)) return '0.00';
  const sign = showSign && amount > 0 ? '+' : '';
  return (
    sign +
    amount.toLocaleString('en-US', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })
  );
}

export function formatPct(pct: number, showSign = true): string {
  if (!Number.isFinite(pct)) return '0.00%';
  const sign = showSign && pct > 0 ? '+' : '';
  return `${sign}${pct.toFixed(2)}%`;
}

export function tradeActionLabel(
  action: TradeAction,
  side: 'LONG' | 'SHORT',
  lang: 'zh' | 'en' = 'zh'
): string {
  if (lang === 'en') {
    switch (action) {
      case 'OPEN':
        return side === 'LONG' ? 'Long' : 'Short';
      case 'ADD':
        return side === 'LONG' ? 'Add Long' : 'Add Short';
      case 'PARTIAL_CLOSE':
        return side === 'LONG' ? 'Trim Short' : 'Trim Long';
      case 'CLOSE':
        return side === 'LONG' ? 'Close Short' : 'Close Long';
      case 'REVERSE':
        return side === 'LONG' ? 'Flip Long' : 'Flip Short';
      case 'TP':
        return 'TP';
      case 'SL':
        return 'SL';
      case 'LIQUIDATION':
        return 'LIQ';
    }
  }
  switch (action) {
    case 'OPEN':
      return side === 'LONG' ? '开多' : '开空';
    case 'ADD':
      return side === 'LONG' ? '加多' : '加空';
    case 'PARTIAL_CLOSE':
      return side === 'LONG' ? '减空' : '减多';
    case 'CLOSE':
      return side === 'LONG' ? '平空' : '平多';
    case 'REVERSE':
      return side === 'LONG' ? '反手做多' : '反手做空';
    case 'TP':
      return '止盈平仓';
    case 'SL':
      return '止损平仓';
    case 'LIQUIDATION':
      return '强制平仓';
  }
}
