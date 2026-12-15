import React, { useState } from 'react';
import {
  Clock,
  Dices,
  Flame,
  FolderOpen,
  Play,
  Trash2,
  TrendingUp,
  Trophy,
} from 'lucide-react';
import { SCENARIO_PRESETS } from '../data/scenarios';
import {
  ReplaySession,
  ScenarioPreset,
  Timeframe,
} from '../types/trading';
import { formatPct, formatUSDT, formatUTC } from '../utils/format';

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

const YEAR_OPTIONS: { value: YearChoice; label: string; hint?: string }[] = [
  { value: 'ALL', label: '全部年份随机', hint: '2019–2026' },
  { value: '2019', label: '2019', hint: '筑底复苏' },
  { value: '2020', label: '2020', hint: '减半牛起' },
  { value: '2021', label: '2021', hint: '宽幅牛市' },
  { value: '2022', label: '2022', hint: '加息熊市' },
  { value: '2023', label: '2023', hint: '震荡修复' },
  { value: '2024', label: '2024', hint: 'ETF与新高' },
  { value: '2025', label: '2025', hint: '机构周期' },
  { value: '2026', label: '2026', hint: '最新行情' },
];

const DURATION_OPTIONS = [
  { days: 3, label: '3 天', desc: '短线密集推演' },
  { days: 7, label: '7 天', desc: '标准一周训练' },
  { days: 14, label: '14 天', desc: '波段节奏把握' },
  { days: 30, label: '30 天', desc: '完整月度周期' },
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

function pickRandomWindow(yearChoice: YearChoice, durationDays: number): { start: string; end: string } {
  const latestCapMs = Date.UTC(2026, 11, 10); // 2026-12-10 UTC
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
    <div className="launcher-page">
      <header className="launcher-topbar">
        <div className="brand-block">
          <div className="brand-icon">
            <TrendingUp size={20} />
          </div>
          <div>
            <h1>Trader Trainer</h1>
            <p>历史行情动态模拟盘与实盘盘感训练终端</p>
          </div>
        </div>
        <div className="brand-tags">
          <span className="pill-badge">BTCUSDT 永续</span>
          <span className="pill-badge">初始本金 10,000 USDT</span>
          <button
            type="button"
            className="launcher-lb-btn"
            onClick={onOpenLeaderboard}
          >
            <Trophy size={14} /> 全网排行榜
          </button>
        </div>
      </header>

      <main className="launcher-grid">
        {/* Left: Minimal, Distraction-Free Session Launcher */}
        <section className="launcher-card">
          <div className="launch-mode-switcher two-cols">
            <button
              type="button"
              className={`launch-mode-tab ${launchMode === 'RANDOM' ? 'active' : ''}`}
              onClick={() => setLaunchMode('RANDOM')}
            >
              <Dices size={17} />
              <div>
                <strong>随机行情训练</strong>
                <small>选年份与天数，系统随机抽取真实行情开练</small>
              </div>
            </button>

            <button
              type="button"
              className={`launch-mode-tab ${launchMode === 'SCENARIO' ? 'active' : ''}`}
              onClick={() => setLaunchMode('SCENARIO')}
            >
              <Flame size={17} />
              <div>
                <strong>经典极端战役</strong>
                <small>直达历史著名暴跌、逼空与政策拐点名场面</small>
              </div>
            </button>
          </div>

          <form onSubmit={handleEnter} className="setup-form clean-launch-form">
            {launchMode === 'RANDOM' ? (
              <>
                <div className="clean-step-block">
                  <div className="clean-step-label">1. 选择年份区间</div>
                  <div className="year-select-grid">
                    {YEAR_OPTIONS.map((y) => (
                      <button
                        type="button"
                        key={y.value}
                        className={`year-option-card ${selectedYear === y.value ? 'active' : ''} ${
                          y.value === 'ALL' ? 'span-all' : ''
                        }`}
                        onClick={() => setSelectedYear(y.value)}
                      >
                        <strong>{y.label}</strong>
                        {y.hint && <small>{y.hint}</small>}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="clean-step-block">
                  <div className="clean-step-label">2. 选择训练跨度</div>
                  <div className="duration-select-grid">
                    {DURATION_OPTIONS.map((opt) => (
                      <button
                        type="button"
                        key={opt.days}
                        className={`duration-option-card ${durationDays === opt.days ? 'active' : ''}`}
                        onClick={() => setDurationDays(opt.days)}
                      >
                        <strong>{opt.label}</strong>
                        <small>{opt.desc}</small>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="clean-entry-hint">
                  进入后将自动分配 <b>10,000 USDT</b> 模拟本金；K 线周期、均线与财经日历均可在盘内随时按需调整。
                </div>
              </>
            ) : (
              <div className="mode-stage-box scenario-clean-box">
                <div className="preset-list">
                  {SCENARIO_PRESETS.map((p) => (
                    <button
                      type="button"
                      key={p.id}
                      className={`preset-item ${selectedPreset.id === p.id ? 'selected' : ''}`}
                      onClick={() => setSelectedPreset(p)}
                    >
                      <div className="preset-item-top">
                        <strong>{p.title}</strong>
                        <span className="preset-tag">{p.tag}</span>
                      </div>
                      <div className="preset-dates">
                        {p.startDate} 至 {p.endDate}
                      </div>
                      <div className="preset-desc">{p.summary}</div>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {isLoading ? (
              <div className="loading-progress-box">
                <div className="loading-progress-header">
                  <span>{loadingMsg}</span>
                  <span>{loadingPct}%</span>
                </div>
                <div className="loading-bar-track">
                  <div className="loading-bar-fill" style={{ width: `${loadingPct}%` }} />
                </div>
              </div>
            ) : (
              <button type="submit" className="start-replay-btn">
                <Play size={16} />
                加载历史数据并进入模拟盘
              </button>
            )}
          </form>
        </section>

        {/* Right: Saved Local Sessions */}
        <aside className="launcher-card sessions-sidebar">
          <div className="card-section-title">
            <FolderOpen size={16} />
            <h2>本地训练存档 ({savedSessions.length})</h2>
          </div>

          {savedSessions.length === 0 ? (
            <div className="empty-sessions">
              <Clock size={28} />
              <p>暂无本地训练记录</p>
              <span>进入模拟盘后，你的进度、持仓、委托与画线会自动保存在本地，复盘结束时可自定义存档备注名。</span>
            </div>
          ) : (
            <div className="session-list">
              {savedSessions.map((s) => {
                const totalSpan = Math.max(1, s.endTime - s.startTime);
                const progressPct = Math.min(
                  100,
                  Math.max(0, ((s.currentClock - s.startTime) / totalSpan) * 100)
                );
                const lastEq =
                  s.equityHistory[s.equityHistory.length - 1]?.equity ?? s.walletBalance;
                const retPct =
                  s.initialCapital > 0 ? ((lastEq - s.initialCapital) / s.initialCapital) * 100 : 0;

                return (
                  <div key={s.id} className="saved-session-card">
                    <div className="saved-card-top">
                      <div>
                        <h3>{s.name}</h3>
                        <span className="saved-time-range">
                          当前时钟：{formatUTC(s.currentClock)}
                        </span>
                      </div>
                      <span
                        className={`status-tag ${s.status === 'COMPLETED' ? 'done' : 'active'}`}
                      >
                        {s.status === 'COMPLETED' ? '已结算' : '进行中'}
                      </span>
                    </div>

                    <div className="saved-progress-track">
                      <div
                        className="saved-progress-fill"
                        style={{ width: `${progressPct.toFixed(1)}%` }}
                      />
                    </div>

                    <div className="saved-metrics-row">
                      <div>
                        <small>当前净值</small>
                        <strong>{formatUSDT(lastEq)}</strong>
                      </div>
                      <div>
                        <small>收益率</small>
                        <strong className={retPct >= 0 ? 'text-up' : 'text-down'}>
                          {formatPct(retPct)}
                        </strong>
                      </div>
                      <div>
                        <small>成交笔数</small>
                        <strong>{s.trades.length}</strong>
                      </div>
                    </div>

                    <div className="saved-actions-row">
                      <button
                        className="resume-btn"
                        disabled={isLoading}
                        onClick={() => onResumeSession(s)}
                      >
                        {s.status === 'COMPLETED' ? '回看图表与复盘报告' : '继续本局训练'}
                      </button>
                      <button
                        className="icon-delete-btn"
                        title="删除存档"
                        onClick={() => onDeleteSession(s.id)}
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </aside>
      </main>
    </div>
  );
};
