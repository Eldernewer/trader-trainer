import React, { useMemo, useState } from 'react';
import { ArrowRight, ArrowUpRight, Trash2 } from 'lucide-react';
import { loadSavedUsername } from '../data/leaderboardService';
import { SCENARIO_PRESETS } from '../data/scenarios';
import { computeArchiveAnalytics } from '../engine/analytics';
import {
  ReplaySession,
  ScenarioPreset,
  Timeframe,
} from '../types/trading';
import { formatPct, formatUSDT, formatUTC } from '../utils/format';
import { BrandLogo } from './BrandLogo';
import { ShareResultButton } from './ShareResultButton';

interface SessionLauncherProps {
  savedSessions: ReplaySession[];
  isLoading: boolean;
  loadingPct: number;
  loadingMsg: string;
  onStartNewSession: (config: {
    name: string;
    scenarioId?: string;
    startDate: string;
    endDate: string;
    initialCapital: number;
    pinnedTimeframes: Timeframe[];
    calendarEnabled: boolean;
  }) => void;
  onResumeSession: (session: ReplaySession) => void;
  onDeleteSession: (id: string) => void;
  onOpenLeaderboard: () => void;
}

type LaunchMode = 'RANDOM' | 'SCENARIO';
type YearChoice = 'ALL' | '2019' | '2020' | '2021' | '2022' | '2023' | '2024' | '2025' | '2026';

const YEAR_OPTIONS: { value: YearChoice; label: string; sub: string }[] = [
  { value: 'ALL', label: 'ALL', sub: '全部随机' },
  { value: '2019', label: '2019', sub: '筑底' },
  { value: '2020', label: '2020', sub: '减半' },
  { value: '2021', label: '2021', sub: '牛市' },
  { value: '2022', label: '2022', sub: '加息' },
  { value: '2023', label: '2023', sub: '修复' },
  { value: '2024', label: '2024', sub: 'ETF' },
  { value: '2025', label: '2025', sub: '机构' },
  { value: '2026', label: '2026', sub: '最新' },
];

const DURATION_OPTIONS = [
  { days: 3, code: '3D', label: '3 天 · 短线节奏' },
  { days: 7, code: '7D', label: '7 天 · 标准一周' },
  { days: 14, code: '14D', label: '14 天 · 波段推演' },
  { days: 30, code: '30D', label: '30 天 · 月度周期' },
];

const DEFAULT_CAPITAL = 10000;
const DEFAULT_PINNED_TIMEFRAMES: Timeframe[] = ['5m', '15m', '1h', '4h', '1d'];

function formatDateYMD(ms: number): string {
  const d = new Date(ms);
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, '0');
  const day = String(d.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function pickRandomWindow(
  yearChoice: YearChoice,
  durationDays: number
): { start: string; end: string } {
  const latestCapMs = Date.UTC(2026, 11, 10);
  const minMs =
    yearChoice === 'ALL'
      ? Date.UTC(2019, 0, 1)
      : Date.UTC(Number(yearChoice), 0, 1);
  const rawMaxMs =
    yearChoice === 'ALL'
      ? latestCapMs
      : Math.min(latestCapMs, Date.UTC(Number(yearChoice), 11, 31));

  const maxStartMs = Math.max(minMs, rawMaxMs - (durationDays - 1) * 86400 * 1000);
  const spanDays = Math.max(1, Math.floor((maxStartMs - minMs) / 86400000));
  const offsetDays = Math.floor(Math.random() * (spanDays + 1));

  const startMs = minMs + offsetDays * 86400 * 1000;
  const endMs = startMs + (durationDays - 1) * 86400 * 1000;
  return {
    start: formatDateYMD(startMs),
    end: formatDateYMD(endMs),
  };
}

export const SessionLauncher: React.FC<SessionLauncherProps> = ({
  savedSessions,
  isLoading,
  loadingPct,
  loadingMsg,
  onStartNewSession,
  onResumeSession,
  onDeleteSession,
  onOpenLeaderboard,
}) => {
  const [launchMode, setLaunchMode] = useState<LaunchMode>('RANDOM');
  const [selectedYear, setSelectedYear] = useState<YearChoice>('ALL');
  const [durationDays, setDurationDays] = useState<number>(7);
  const [selectedPreset, setSelectedPreset] = useState<ScenarioPreset>(SCENARIO_PRESETS[5]);
  const savedUsername = useMemo(() => loadSavedUsername(), []);

  const handleEnter = (e: React.FormEvent) => {
    e.preventDefault();
    if (launchMode === 'RANDOM') {
      const picked = pickRandomWindow(selectedYear, durationDays);
      const yearLabel = selectedYear === 'ALL' ? '全历史随机' : `${selectedYear}年随机`;
      onStartNewSession({
        name: `${yearLabel} · ${picked.start} (${durationDays}天)`,
        startDate: picked.start,
        endDate: picked.end,
        initialCapital: DEFAULT_CAPITAL,
        pinnedTimeframes: DEFAULT_PINNED_TIMEFRAMES,
        calendarEnabled: false,
      });
    } else {
      onStartNewSession({
        name: selectedPreset.title,
        scenarioId: selectedPreset.id,
        startDate: selectedPreset.startDate,
        endDate: selectedPreset.endDate,
        initialCapital: DEFAULT_CAPITAL,
        pinnedTimeframes: DEFAULT_PINNED_TIMEFRAMES,
        calendarEnabled: false,
      });
    }
  };

  return (
    <div className="swiss-launcher">
      {/* Minimal Architectural Header */}
      <header className="swiss-header">
        <div className="swiss-header-inner">
          <BrandLogo size={26} />
          <div className="swiss-header-meta">
            <span className="mono-spec">BTCUSDT-PERP</span>
            <span className="meta-dot" />
            <span className="mono-spec">1M ENGINE</span>
          </div>
          <button
            type="button"
            className="swiss-nav-btn"
            onClick={onOpenLeaderboard}
          >
            <span>全网排行榜</span>
            <ArrowUpRight size={14} />
          </button>
        </div>
      </header>

      <main className="swiss-main">
        {/* Editorial Hero */}
        <section className="swiss-hero">
          <div className="swiss-eyebrow">
            <span className="signal-square" />
            MARKET REPLAY WORKBENCH / 2019 — 2026
          </div>
          <h1>在真实历史行情里，打磨盘感与执行力。</h1>
          <p>
            基于 1 分钟级真实历史明细动态合成多周期走势。零未来函数，默认配置 10,000 USDT 模拟账户，随时进入实盘推演。
          </p>
        </section>

        {/* Precision Instrument Deck (Hairline Border, Zero Nested Card Clutter) */}
        <section className="swiss-deck">
          <div className="swiss-mode-bar">
            <button
              type="button"
              className={`swiss-mode-tab ${launchMode === 'RANDOM' ? 'active' : ''}`}
              onClick={() => setLaunchMode('RANDOM')}
            >
              <span className="tab-index">01</span>
              <span>随机行情训练</span>
            </button>
            <button
              type="button"
              className={`swiss-mode-tab ${launchMode === 'SCENARIO' ? 'active' : ''}`}
              onClick={() => setLaunchMode('SCENARIO')}
            >
              <span className="tab-index">02</span>
              <span>经典极端战役 ({SCENARIO_PRESETS.length})</span>
            </button>
          </div>

          <form onSubmit={handleEnter} className="swiss-deck-body">
            {launchMode === 'RANDOM' ? (
              <div className="swiss-controls-stack">
                {/* Year Ruler */}
                <div className="swiss-ruler-group">
                  <div className="swiss-ruler-header">
                    <span className="ruler-label">YEAR RANGE / 年份区间</span>
                    <span className="ruler-current">
                      {selectedYear === 'ALL' ? '2019 — 2026 RANDOM' : `${selectedYear} FULL YEAR`}
                    </span>
                  </div>
                  <div className="swiss-year-ruler">
                    {YEAR_OPTIONS.map((y) => (
                      <button
                        type="button"
                        key={y.value}
                        className={`swiss-ruler-cell ${selectedYear === y.value ? 'active' : ''}`}
                        onClick={() => setSelectedYear(y.value)}
                      >
                        <span className="cell-main">{y.label}</span>
                        <span className="cell-sub">{y.sub}</span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Duration Ruler */}
                <div className="swiss-ruler-group">
                  <div className="swiss-ruler-header">
                    <span className="ruler-label">SESSION SPAN / 训练跨度</span>
                    <span className="ruler-current">{durationDays} DAYS</span>
                  </div>
                  <div className="swiss-duration-ruler">
                    {DURATION_OPTIONS.map((opt) => (
                      <button
                        type="button"
                        key={opt.days}
                        className={`swiss-ruler-cell dur ${durationDays === opt.days ? 'active' : ''}`}
                        onClick={() => setDurationDays(opt.days)}
                      >
                        <span className="cell-main">{opt.code}</span>
                        <span className="cell-sub">{opt.label}</span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              <div className="swiss-scenario-grid">
                {SCENARIO_PRESETS.map((p, idx) => (
                  <button
                    type="button"
                    key={p.id}
                    className={`swiss-scenario-cell ${selectedPreset.id === p.id ? 'active' : ''}`}
                    onClick={() => setSelectedPreset(p)}
                  >
                    <div className="sc-top">
                      <span className="sc-num">{String(idx + 1).padStart(2, '0')}</span>
                      <span className="sc-date">
                        {p.startDate} → {p.endDate}
                      </span>
                      <span className="sc-tag">{p.tag}</span>
                    </div>
                    <strong className="sc-title">{p.title}</strong>
                    <p className="sc-summary">{p.summary}</p>
                  </button>
                ))}
              </div>
            )}

            {/* Deck Action Footer */}
            <div className="swiss-deck-footer">
              <div className="deck-footer-specs">
                <span>10,000 USDT</span>
                <span className="meta-dot" />
                <span>5m · 15m · 1h · 4h · 1d · 1w</span>
                <span className="meta-dot" />
                <span>盘内自由切换周期与均线</span>
              </div>

              {isLoading ? (
                <div className="swiss-loading-inline">
                  <div className="swiss-loading-meta">
                    <span>{loadingMsg}</span>
                    <span>{loadingPct}%</span>
                  </div>
                  <div className="swiss-loading-track">
                    <div className="swiss-loading-fill" style={{ width: `${loadingPct}%` }} />
                  </div>
                </div>
              ) : (
                <button type="submit" className="swiss-primary-cta">
                  <span>加载历史数据并进入模拟盘</span>
                  <ArrowRight size={15} />
                </button>
              )}
            </div>
          </form>
        </section>

        {/* Bottom Local Archives — Clean Editorial Table */}
        <section className="swiss-archives">
          <div className="swiss-archives-header">
            <span className="ruler-label">LOCAL ARCHIVES / 本地训练存档</span>
            <span className="ruler-current">{savedSessions.length} RECORDS</span>
          </div>

          {savedSessions.length === 0 ? (
            <div className="swiss-archives-empty">
              暂无本地记录。进入模拟盘后进度会自动保存在当前浏览器中，复盘结算时可自定义命名或提交至全网排行榜。
            </div>
          ) : (
            <div className="swiss-archives-table-wrap">
              <table className="swiss-archives-table">
                <thead>
                  <tr>
                    <th>存档名称</th>
                    <th>状态</th>
                    <th>当前时钟</th>
                    <th>进度</th>
                    <th>净值 (USDT)</th>
                    <th>收益率</th>
                    <th>成交</th>
                    <th style={{ textAlign: 'right' }}>操作</th>
                  </tr>
                </thead>
                <tbody>
                  {savedSessions.map((s) => {
                    const totalSpan = Math.max(1, s.endTime - s.startTime);
                    const progressPct = Math.min(
                      100,
                      Math.max(0, ((s.currentClock - s.startTime) / totalSpan) * 100)
                    );
                    const archiveStats = computeArchiveAnalytics(s);
                    const lastEq = archiveStats.finalEquity;
                    const retPct = archiveStats.returnPct;

                    return (
                      <tr key={s.id}>
                        <td className="arch-name">{s.name}</td>
                        <td>
                          <span
                            className={`arch-status ${
                              s.status === 'COMPLETED' ? 'done' : 'live'
                            }`}
                          >
                            {s.status === 'COMPLETED' ? '已结算' : '进行中'}
                          </span>
                        </td>
                        <td className="mono-cell">{formatUTC(s.currentClock)}</td>
                        <td className="mono-cell">{progressPct.toFixed(0)}%</td>
                        <td className="mono-cell">{formatUSDT(lastEq)}</td>
                        <td
                          className={`mono-cell ${retPct >= 0 ? 'text-up' : 'text-down'}`}
                        >
                          {formatPct(retPct)}
                        </td>
                        <td className="mono-cell">{s.trades.length}</td>
                        <td className="arch-actions">
                          <button
                            type="button"
                            className="arch-open-btn"
                            disabled={isLoading}
                            onClick={() => onResumeSession(s)}
                          >
                            {s.status === 'COMPLETED' ? '复盘' : '继续'}
                          </button>
                          <ShareResultButton
                            session={s}
                            stats={archiveStats}
                            sessionTitle={s.name}
                            username={savedUsername || undefined}
                            variant="table"
                            title="分享此存档战绩"
                          />
                          <button
                            type="button"
                            className="arch-del-btn"
                            title="删除存档"
                            onClick={() => onDeleteSession(s.id)}
                          >
                            <Trash2 size={13} />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </main>
    </div>
  );
};
