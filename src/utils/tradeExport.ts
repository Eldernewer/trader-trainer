import { formatAssetPrice, getAssetSpec } from '../data/assets';
import { SessionAnalytics } from '../engine/analytics';
import { ReplaySession, TradeRecord } from '../types/trading';
import { formatPct, formatUSDT, formatUTC, tradeActionLabel } from './format';

export interface TradeStatementPayload {
  session: ReplaySession;
  stats: SessionAnalytics;
  sessionTitle: string;
  lang: 'zh' | 'en';
}

export function escapeCsvCell(value: string | number | undefined | null): string {
  const str = value === null || value === undefined ? '' : String(value);
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function resolvePositionSlot(trade: TradeRecord): 'LONG' | 'SHORT' {
  if (trade.positionSide) return trade.positionSide;
  const isClose =
    trade.action === 'CLOSE' ||
    trade.action === 'PARTIAL_CLOSE' ||
    trade.action === 'TP' ||
    trade.action === 'SL' ||
    trade.action === 'LIQUIDATION';
  if (isClose) {
    return trade.side === 'SHORT' ? 'LONG' : 'SHORT';
  }
  return trade.side;
}

/**
 * Generates an Excel/Numbers-friendly UTF-8 BOM CSV trade statement for a settled session.
 */
export function buildTradeStatementCsv(payload: TradeStatementPayload): string {
  const { session, stats, sessionTitle, lang } = payload;
  const isZh = lang === 'zh';
  const spec = getAssetSpec(session.symbol);
  const fmtPrice = (v: number) => formatAssetPrice(v, session.symbol);

  const lines: string[][] = [
    [isZh ? 'Trader Trainer 模拟交易交割单' : 'Trader Trainer Trade Statement'],
    [isZh ? '训练场次' : 'Session', sessionTitle],
    [isZh ? '品种' : 'Symbol', `${spec.symbol} (${isZh ? spec.nameZh : spec.nameEn})`],
    [
      isZh ? '行情区间 (UTC)' : 'Market Window (UTC)',
      `${formatUTC(session.startTime)} ~ ${formatUTC(session.endTime)}`,
    ],
    [
      isZh ? '持仓模式' : 'Position Mode',
      session.positionMode === 'ONE_WAY'
        ? isZh
          ? '单向持仓'
          : 'One-Way'
        : isZh
          ? '双向持仓'
          : 'Hedge',
    ],
    [
      isZh ? '初始资金 (USDT)' : 'Initial Capital (USDT)',
      session.initialCapital.toFixed(2),
      isZh ? '结算净值 (USDT)' : 'Final Equity (USDT)',
      stats.finalEquity.toFixed(2),
    ],
    [
      isZh ? '净盈亏 (USDT)' : 'Net PnL (USDT)',
      stats.netPnl.toFixed(2),
      isZh ? '收益率' : 'Return',
      formatPct(stats.returnPct),
    ],
    [
      isZh ? '胜率' : 'Win Rate',
      `${stats.winRatePct.toFixed(1)}% (${stats.winCount}W/${stats.lossCount}L)`,
      isZh ? '盈亏比' : 'Payoff Ratio',
      Number.isFinite(stats.payoffRatio) ? `${stats.payoffRatio.toFixed(2)}:1` : 'INF',
    ],
    [
      isZh ? '最大回撤' : 'Max Drawdown',
      `-${stats.maxDrawdownPct.toFixed(2)}%`,
      isZh ? '累计手续费 (USDT)' : 'Total Fees (USDT)',
      stats.totalFees.toFixed(2),
    ],
    [],
    isZh
      ? [
          '序号',
          '时间 (UTC)',
          '操作',
          '成交方向',
          '归属仓位',
          `成交价 (${spec.quoteUnit})`,
          `数量 (${spec.baseUnit})`,
          '手续费 (USDT)',
          '毛盈亏 (USDT)',
          '净盈亏 (USDT)',
          '成交后余额 (USDT)',
          '备注',
        ]
      : [
          '#',
          'Time (UTC)',
          'Action',
          'Side',
          'Position',
          `Price (${spec.quoteUnit})`,
          `Size (${spec.baseUnit})`,
          'Fee (USDT)',
          'Gross PnL (USDT)',
          'Net PnL (USDT)',
          'Balance After (USDT)',
          'Note',
        ],
  ];

  session.trades.forEach((t, idx) => {
    const slot = resolvePositionSlot(t);
    lines.push([
      String(idx + 1),
      formatUTC(t.time),
      tradeActionLabel(t.action, t.side, lang),
      t.side === 'LONG' ? (isZh ? '买入/多' : 'BUY/LONG') : isZh ? '卖出/空' : 'SELL/SHORT',
      slot === 'LONG' ? (isZh ? '多仓' : 'LONG') : isZh ? '空仓' : 'SHORT',
      fmtPrice(t.price),
      String(t.size),
      t.fee.toFixed(4),
      t.grossPnl.toFixed(2),
      t.realizedPnl.toFixed(2),
      t.balanceAfter.toFixed(2),
      t.note ?? '',
    ]);
  });

  return '\uFEFF' + lines.map((row) => row.map(escapeCsvCell).join(',')).join('\r\n');
}

/**
 * Generates a combined UTF-8 BOM CSV ledger across multiple settled local archive sessions.
 */
export function buildMultiSessionCsv(
  items: TradeStatementPayload[],
  lang: 'zh' | 'en'
): string {
  const isZh = lang === 'zh';
  const rows: string[][] = [
    isZh
      ? [
          '存档名称',
          '品种',
          '收益率',
          '时间 (UTC)',
          '操作',
          '成交方向',
          '归属仓位',
          '成交价',
          '数量',
          '手续费 (USDT)',
          '毛盈亏 (USDT)',
          '净盈亏 (USDT)',
          '成交后余额 (USDT)',
          '备注',
        ]
      : [
          'Session',
          'Symbol',
          'Session Return',
          'Time (UTC)',
          'Action',
          'Side',
          'Position',
          'Price',
          'Size',
          'Fee (USDT)',
          'Gross PnL (USDT)',
          'Net PnL (USDT)',
          'Balance After (USDT)',
          'Note',
        ],
  ];

  for (const item of items) {
    const spec = getAssetSpec(item.session.symbol);
    const fmtPrice = (v: number) => formatAssetPrice(v, item.session.symbol);
    for (const t of item.session.trades) {
      const slot = resolvePositionSlot(t);
      rows.push([
        item.sessionTitle,
        spec.symbol,
        formatPct(item.stats.returnPct),
        formatUTC(t.time),
        tradeActionLabel(t.action, t.side, lang),
        t.side === 'LONG' ? (isZh ? '买入/多' : 'BUY/LONG') : isZh ? '卖出/空' : 'SELL/SHORT',
        slot === 'LONG' ? (isZh ? '多仓' : 'LONG') : isZh ? '空仓' : 'SHORT',
        fmtPrice(t.price),
        String(t.size),
        t.fee.toFixed(4),
        t.grossPnl.toFixed(2),
        t.realizedPnl.toFixed(2),
        t.balanceAfter.toFixed(2),
        t.note ?? '',
      ]);
    }
  }

  return '\uFEFF' + rows.map((row) => row.map(escapeCsvCell).join(',')).join('\r\n');
}

/**
 * Generates a structured Markdown trade statement tailored for pasting into ChatGPT / Gemini / Claude.
 */
export function buildTradeStatementMarkdown(payload: TradeStatementPayload): string {
  const { session, stats, sessionTitle, lang } = payload;
  const isZh = lang === 'zh';
  const spec = getAssetSpec(session.symbol);
  const fmtPrice = (v: number) => formatAssetPrice(v, session.symbol);
  const payoffText = Number.isFinite(stats.payoffRatio)
    ? `${stats.payoffRatio.toFixed(2)} : 1`
    : '∞';

  const headerLines = isZh
    ? [
        `# Trader Trainer 复盘交割单 · ${sessionTitle}`,
        '',
        `- **品种**：\`${spec.symbol}\`（${spec.nameZh}）`,
        `- **行情区间 (UTC)**：${formatUTC(session.startTime)} ~ ${formatUTC(session.endTime)}`,
        `- **收益表现**：初始 \`${formatUSDT(session.initialCapital)} USDT\` → 结算 \`${formatUSDT(stats.finalEquity)} USDT\`（净盈亏 \`${formatUSDT(stats.netPnl, true)} USDT\`，收益率 **${formatPct(stats.returnPct)}**）`,
        `- **风控指标**：最大回撤 \`-${stats.maxDrawdownPct.toFixed(2)}%\` · 胜率 \`${stats.winRatePct.toFixed(1)}%\`（${stats.winCount}胜 / ${stats.lossCount}负）· 盈亏比 \`${payoffText}\` · 手续费 \`${formatUSDT(stats.totalFees)} USDT\``,
        '',
        '## 逐笔成交明细',
        '',
        `| # | 时间 (UTC) | 操作 | 成交价 | 数量 (${spec.baseUnit}) | 手续费 | 净盈亏 (USDT) | 成交后余额 |`,
        `| --- | --- | --- | ---: | ---: | ---: | ---: | ---: |`,
      ]
    : [
        `# Trader Trainer Trade Statement · ${sessionTitle}`,
        '',
        `- **Symbol**: \`${spec.symbol}\` (${spec.nameEn})`,
        `- **Market Window (UTC)**: ${formatUTC(session.startTime)} ~ ${formatUTC(session.endTime)}`,
        `- **Performance**: Initial \`${formatUSDT(session.initialCapital)} USDT\` → Final \`${formatUSDT(stats.finalEquity)} USDT\` (Net PnL \`${formatUSDT(stats.netPnl, true)} USDT\`, Return **${formatPct(stats.returnPct)}**)`,
        `- **Risk Metrics**: Max Drawdown \`-${stats.maxDrawdownPct.toFixed(2)}%\` · Win Rate \`${stats.winRatePct.toFixed(1)}%\` (${stats.winCount}W / ${stats.lossCount}L) · Payoff \`${payoffText}\` · Total Fees \`${formatUSDT(stats.totalFees)} USDT\``,
        '',
        '## Execution Log',
        '',
        `| # | Time (UTC) | Action | Price | Size (${spec.baseUnit}) | Fee | Net PnL (USDT) | Balance After |`,
        `| --- | --- | --- | ---: | ---: | ---: | ---: | ---: |`,
      ];

  const tradeLines = session.trades.map((t, idx) => {
    const actionText = tradeActionLabel(t.action, t.side, lang);
    return `| ${idx + 1} | ${formatUTC(t.time)} | ${actionText} | ${fmtPrice(t.price)} | ${t.size} | ${formatUSDT(t.fee)} | ${formatUSDT(t.realizedPnl, true)} | ${formatUSDT(t.balanceAfter)} |`;
  });

  const promptFooter = isZh
    ? [
        '',
        '---',
        '请作为资深交易教练，结合以上交割单帮我复盘：',
        '1. 盈利单与亏损单的持仓节奏、盈亏比及止损纪律存在哪些问题？',
        '2. 是否出现频繁交易、扛单、逆势加仓或过早止盈的行为模式？',
        '3. 给我 3 条下一局训练最具体、可执行的改进动作。',
      ]
    : [
        '',
        '---',
        'Act as a senior trading coach and review this statement:',
        '1. What patterns stand out in my win/loss sizing, stop-loss discipline, and payoff ratio?',
        '2. Do you see signs of overtrading, holding losers too long, revenge entries, or cutting winners early?',
        '3. Give me 3 concrete, actionable rules to focus on in my next practice session.',
      ];

  return [...headerLines, ...tradeLines, ...promptFooter].join('\n');
}

export function buildStatementFilename(session: ReplaySession, stats: SessionAnalytics): string {
  const symSlug = getAssetSpec(session.symbol).symbol.toLowerCase();
  const pctTag = `${stats.returnPct >= 0 ? 'plus' : 'minus'}${Math.abs(stats.returnPct).toFixed(1)}pct`;
  const d = new Date(session.startTime * 1000);
  const ymd = `${d.getUTCFullYear()}${String(d.getUTCMonth() + 1).padStart(2, '0')}${String(d.getUTCDate()).padStart(2, '0')}`;
  return `trader-trainer-${symSlug}-${ymd}-${pctTag}.csv`;
}

export function downloadTextFile(content: string, filename: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
