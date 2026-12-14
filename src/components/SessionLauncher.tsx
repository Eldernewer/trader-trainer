import React, { useState } from 'react';
import {
  Calendar,
  Clock,
  FolderOpen,
  Layers,
  Play,
  Sliders,
  Trash2,
  TrendingUp,
} from 'lucide-react';
import { SCENARIO_PRESETS } from '../data/scenarios';
import {
  ALL_TIMEFRAMES,
  ReplaySession,
  ScenarioPreset,
  TIMEFRAME_LABELS,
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
}

export const SessionLauncher: React.FC<SessionLauncherProps> = ({
  savedSessions,
  isLoading,
  loadingPct,
  loadingMsg,
  onStartNewSession,
  onResumeSession,
  onDeleteSession,
}) => {
  const defaultPreset = SCENARIO_PRESETS[2]; // 2022 FTX week
  const [selectedPresetId, setSelectedPresetId] = useState<string | undefined>(defaultPreset.id);
  const [name, setName] = useState<string>(defaultPreset.title);
  const [startDate, setStartDate] = useState<string>(defaultPreset.startDate);
  const [endDate, setEndDate] = useState<string>(defaultPreset.endDate);
  const [initialCapital, setInitialCapital] = useState<number>(10000);
  const [pinnedTimeframes, setPinnedTimeframes] = useState<Timeframe[]>([
    '5m',
    '15m',
    '1h',
    '4h',
    '1d',
  ]);
  const [calendarEnabled, setCalendarEnabled] = useState<boolean>(false);
  const [formError, setFormError] = useState<string | null>(null);

  const handleSelectPreset = (preset: ScenarioPreset) => {
    setSelectedPresetId(preset.id);
    setName(preset.title);
    setStartDate(preset.startDate);
    setEndDate(preset.endDate);
    setFormError(null);
  };

  const toggleTimeframe = (tf: Timeframe) => {
    setPinnedTimeframes((prev) => {
      if (prev.includes(tf)) {
        if (prev.length <= 1) return prev;
        return prev.filter((item) => item !== tf);
      }
      return ALL_TIMEFRAMES.filter((item) => item === tf || prev.includes(item));
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const sMs = Date.parse(`${startDate}T00:00:00Z`);
    const eMs = Date.parse(`${endDate}T23:59:00Z`);
    if (Number.isNaN(sMs) || Number.isNaN(eMs) || eMs <= sMs) {
      setFormError('结束日期必须晚于或等于开始日期');
      return;
    }
    const diffDays = (eMs - sMs) / (86400 * 1000);
    if (diffDays > 35) {
      setFormError('为保证 1m 级精细撮合与加载速度，单局训练区间建议不超过 35 天');
      return;
    }
    if (initialCapital < 100) {
      setFormError('初始模拟资金至少为 100 USDT');
      return;
    }
    setFormError(null);
    onStartNewSession({
      name: name.trim() || `BTC 训练 ${startDate} ~ ${endDate}`,
      scenarioId: selectedPresetId,
      startDate,
      endDate,
      initialCapital,
      pinnedTimeframes,
      calendarEnabled,
    });
  };

  return (
    <div className="launcher-page">
      <header className="launcher-topbar">
        <div className="brand-block">
          <div className="brand-icon">
            <TrendingUp size={20} />
          </div>
          <div>
            <h1>BTC Replay Trainer</h1>
            <p>基于 1m 历史明细驱动的多周期动态模拟盘与实盘体感训练终端</p>
          </div>
        </div>
        <div className="brand-tags">
          <span className="pill-badge">BTCUSDT U本位永续</span>
          <span className="pill-badge">零未来函数动态合成</span>
          <span className="pill-badge">本地存档持久化</span>
        </div>
      </header>

      <main className="launcher-grid">
        {/* Left: New Session Setup */}
        <section className="launcher-card">
          <div className="card-section-title">
            <Calendar size={16} />
            <h2>新建动态回放训练</h2>
          </div>

          <div className="preset-block">
            <div className="block-label-row">
              <span>经典历史行情书签（一键填入区间，亦可下方自由选期）</span>
            </div>
            <div className="preset-list">
              {SCENARIO_PRESETS.map((p) => (
                <button
                  type="button"
                  key={p.id}
                  className={`preset-item ${selectedPresetId === p.id ? 'selected' : ''}`}
                  onClick={() => handleSelectPreset(p)}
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

          <form onSubmit={handleSubmit} className="setup-form">
            <div className="form-row-2">
              <div className="form-field">
                <label>开始日期 (UTC 00:00)</label>
                <input
                  type="date"
                  min="2018-01-01"
                  max="2026-12-13"
                  value={startDate}
                  onChange={(e) => {
                    setStartDate(e.target.value);
                    setSelectedPresetId(undefined);
                    setName(`BTC 自由回放 ${e.target.value}`);
                  }}
                  required
                />
              </div>
              <div className="form-field">
                <label>结束日期 (UTC 24:00)</label>
                <input
                  type="date"
                  min="2018-01-01"
                  max="2026-12-14"
                  value={endDate}
                  onChange={(e) => {
                    setEndDate(e.target.value);
                    setSelectedPresetId(undefined);
                  }}
                  required
                />
              </div>
            </div>

            <div className="form-row-2">
              <div className="form-field">
                <label>训练存档名称</label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="例如：15m/4h 顺势回踩练习"
                />
              </div>

              <div className="form-field">
                <label>初始模拟本金 (USDT)</label>
                <div className="capital-input-group">
                  <input
                    type="number"
                    min={100}
                    step={100}
                    value={initialCapital}
                    onChange={(e) => setInitialCapital(Number(e.target.value))}
                  />
                  <div className="quick-cap-btns">
                    {[5000, 10000, 50000].map((v) => (
                      <button
                        type="button"
                        key={v}
                        className={initialCapital === v ? 'active' : ''}
                        onClick={() => setInitialCapital(v)}
                      >
                        {v / 1000}k
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            <div className="form-field">
              <label>
                <Layers size={13} style={{ verticalAlign: 'middle', marginRight: 4 }} />
                看盘顶栏常驻 K 线周期（可随时在盘中调整，底层统一由 1m 驱动）
              </label>
              <div className="tf-checkbox-group">
                {ALL_TIMEFRAMES.map((tf) => (
                  <button
                    type="button"
                    key={tf}
                    className={`tf-check-pill ${pinnedTimeframes.includes(tf) ? 'checked' : ''}`}
                    onClick={() => toggleTimeframe(tf)}
                  >
                    {TIMEFRAME_LABELS[tf]} ({tf})
                  </button>
                ))}
              </div>
            </div>

            <div className="optional-feature-box">
              <label className="checkbox-row">
                <input
                  type="checkbox"
                  checked={calendarEnabled}
                  onChange={(e) => setCalendarEnabled(e.target.checked)}
                />
                <div>
                  <div className="opt-title">
                    <Sliders size={13} /> 开启「结构化财经日历」模块（可选进阶项，盘中亦可随时开关）
                  </div>
                  <div className="opt-sub">
                    同步美国 CPI / 非农 / FOMC 利率决议历史时间节点；未到公布时刻严格隐藏公布值，支持公布前 15 分钟自动暂停预警。
                  </div>
                </div>
              </label>
            </div>

            {formError && <div className="form-error-banner">{formError}</div>}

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
                加载历史数据并进入模拟盘（含 3~5 秒前序走势热身）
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
              <span>进入模拟盘后，你的时间进度、持仓、委托与画线会自动保存在本地浏览器中。</span>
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
