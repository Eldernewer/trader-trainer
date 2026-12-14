import React, { useState } from 'react';
import {
  Clock,
  Compass,
  Dices,
  Flame,
  FolderOpen,
  Layers,
  Play,
  RefreshCw,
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

type LaunchMode = 'FREE' | 'RANDOM' | 'SCENARIO';
type RandomRegime = 'ALL' | 'BULL' | 'CHOP_BEAR' | 'RECENT';

const YEAR_QUICK_ANCHORS: { year: string; label: string; defaultStart: string }[] = [
  { year: '2019', label: '2019 筑底回暖', defaultStart: '2019-05-10' },
  { year: '2020', label: '2020 牛市启动', defaultStart: '2020-10-18' },
  { year: '2021', label: '2021 宽幅牛市', defaultStart: '2021-08-05' },
  { year: '2022', label: '2022 加息熊市', defaultStart: '2022-06-10' },
  { year: '2023', label: '2023 震荡修复', defaultStart: '2023-10-15' },
  { year: '2024', label: '2024 新高周期', defaultStart: '2024-02-25' },
];

function addDaysStr(startDateStr: string, days: number): string {
  const ms = Date.parse(`${startDateStr}T00:00:00Z`);
  if (Number.isNaN(ms)) return startDateStr;
  const target = new Date(ms + (days - 1) * 86400 * 1000);
  const y = target.getUTCFullYear();
  const m = String(target.getUTCMonth() + 1).padStart(2, '0');
  const d = String(target.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function rollRandomDates(regime: RandomRegime, durationDays: number): { start: string; end: string } {
  const pools: Record<RandomRegime, [string, string][]> = {
    ALL: [['2018-06-01', '2024-11-20']],
    BULL: [
      ['2020-10-01', '2021-04-15'],
      ['2021-07-21', '2021-11-10'],
      ['2023-10-10', '2024-03-25'],
      ['2024-09-15', '2024-11-25'],
    ],
    CHOP_BEAR: [
      ['2018-06-01', '2019-03-15'],
      ['2021-05-20', '2021-07-18'],
      ['2022-01-05', '2022-12-20'],
      ['2023-04-15', '2023-09-25'],
    ],
    RECENT: [['2023-01-01', '2024-11-20']],
  };

  const ranges = pools[regime];
  const picked = ranges[Math.floor(Math.random() * ranges.length)];
  const minMs = Date.parse(`${picked[0]}T00:00:00Z`);
  const maxMs = Date.parse(`${picked[1]}T00:00:00Z`) - durationDays * 86400 * 1000;
  const randMs = minMs + Math.floor(Math.random() * Math.max(86400000, maxMs - minMs));
  const d = new Date(randMs);
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, '0');
  const day = String(d.getUTCDate()).padStart(2, '0');
  const start = `${y}-${m}-${day}`;
  return { start, end: addDaysStr(start, durationDays) };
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
  // Default to FREE Exploration mode so users immediately see they can freely pick any period!
  const [launchMode, setLaunchMode] = useState<LaunchMode>('FREE');

  const [freeStartDate, setFreeStartDate] = useState<string>('2024-02-25');
  const [freeEndDate, setFreeEndDate] = useState<string>('2024-03-03');
  const [freeDurationChip, setFreeDurationChip] = useState<number | null>(7);

  // Random Discovery state
  const [randomRegime, setRandomRegime] = useState<RandomRegime>('ALL');
  const [randomDuration, setRandomDuration] = useState<number>(7);
  const [hideRandomDatePreview, setHideRandomDatePreview] = useState<boolean>(false);
  const [rolledRange, setRolledRange] = useState<{ start: string; end: string }>(() =>
    rollRandomDates('ALL', 7)
  );

  // Classic Scenario state
  const [selectedPreset, setSelectedPreset] = useState<ScenarioPreset>(SCENARIO_PRESETS[5]);

  // Shared session settings
  const [customName, setCustomName] = useState<string>('');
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

  const handleApplyFreeDuration = (days: number, baseStart = freeStartDate) => {
    setFreeDurationChip(days);
    setFreeEndDate(addDaysStr(baseStart, days));
    setFormError(null);
  };

  const handleRerollRandom = (nextRegime = randomRegime, nextDur = randomDuration) => {
    setRolledRange(rollRandomDates(nextRegime, nextDur));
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

  const activeStartDate =
    launchMode === 'FREE'
      ? freeStartDate
      : launchMode === 'RANDOM'
        ? rolledRange.start
        : selectedPreset.startDate;

  const activeEndDate =
    launchMode === 'FREE'
      ? freeEndDate
      : launchMode === 'RANDOM'
        ? rolledRange.end
        : selectedPreset.endDate;

  const defaultGeneratedName =
    launchMode === 'FREE'
      ? `自由探索 ${freeStartDate} ~ ${freeEndDate}`
      : launchMode === 'RANDOM'
        ? hideRandomDatePreview
          ? `随机盲抽探索 (${randomDuration}天)`
          : `随机行情 ${rolledRange.start} ~ ${rolledRange.end}`
        : selectedPreset.title;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const sMs = Date.parse(`${activeStartDate}T00:00:00Z`);
    const eMs = Date.parse(`${activeEndDate}T23:59:00Z`);
    if (Number.isNaN(sMs) || Number.isNaN(eMs) || eMs <= sMs) {
      setFormError('结束日期必须晚于或等于开始日期');
      return;
    }
    const diffDays = (eMs - sMs) / (86400 * 1000);
    if (diffDays > 35) {
      setFormError('为保证 1m 级精细撮合与秒级加载速度，单局训练跨度建议不超过 35 天');
      return;
    }
    if (initialCapital < 100) {
      setFormError('初始模拟资金至少为 100 USDT');
      return;
    }
    setFormError(null);
    onStartNewSession({
      name: customName.trim() || defaultGeneratedName,
      scenarioId: launchMode === 'SCENARIO' ? selectedPreset.id : undefined,
      startDate: activeStartDate,
      endDate: activeEndDate,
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
            <h1>Trader Trainer</h1>
            <p>基于真实历史 1m 明细驱动的多周期动态模拟盘与盘感训练终端</p>
          </div>
        </div>
        <div className="brand-tags">
          <span className="pill-badge">BTCUSDT U本位永续</span>
          <span className="pill-badge">2018–2025 全历史自由回放</span>
          <span className="pill-badge">零未来函数动态合成</span>
        </div>
      </header>

      <main className="launcher-grid">
        {/* Left: 3-Mode Session Setup */}
        <section className="launcher-card">
          {/* 3 Primary Launch Mode Tabs */}
          <div className="launch-mode-switcher">
            <button
              type="button"
              className={`launch-mode-tab ${launchMode === 'FREE' ? 'active' : ''}`}
              onClick={() => {
                setLaunchMode('FREE');
                setCustomName('');
                setFormError(null);
              }}
            >
              <Compass size={16} />
              <div>
                <strong>自由选期探索</strong>
                <small>任选 2018–2025 任意日期区间</small>
              </div>
            </button>

            <button
              type="button"
              className={`launch-mode-tab ${launchMode === 'RANDOM' ? 'active' : ''}`}
              onClick={() => {
                setLaunchMode('RANDOM');
                setCustomName('');
                setFormError(null);
              }}
            >
              <Dices size={16} />
              <div>
                <strong>随机盲抽行情</strong>
                <small>一键随机抽取历史片段练盘感</small>
              </div>
            </button>

            <button
              type="button"
              className={`launch-mode-tab ${launchMode === 'SCENARIO' ? 'active' : ''}`}
              onClick={() => {
                setLaunchMode('SCENARIO');
                setCustomName('');
                setFormError(null);
              }}
            >
              <Flame size={16} />
              <div>
                <strong>经典极端战役</strong>
                <small>挑战 8 场著名历史大波动行情</small>
              </div>
            </button>
          </div>

          <form noValidate onSubmit={handleSubmit} className="setup-form">
            {/* MODE 1: FREE EXPLORATION */}
            {launchMode === 'FREE' && (
              <div className="mode-stage-box">
                <div className="quick-explore-strip">
                  <span className="strip-label">快捷年份定位：</span>
                  <div className="year-chip-list">
                    {YEAR_QUICK_ANCHORS.map((item) => (
                      <button
                        type="button"
                        key={item.year}
                        className={freeStartDate.startsWith(item.year) ? 'active' : ''}
                        onClick={() => {
                          setFreeStartDate(item.defaultStart);
                          const dur = freeDurationChip ?? 7;
                          setFreeEndDate(addDaysStr(item.defaultStart, dur));
                        }}
                      >
                        {item.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="form-row-2">
                  <div className="form-field">
                    <label>自由选择开始日期 (UTC 00:00)</label>
                    <input
                      type="date"
                      min="2018-01-01"
                      max="2025-12-10"
                      value={freeStartDate}
                      onChange={(e) => {
                        const nextStart = e.target.value;
                        setFreeStartDate(nextStart);
                        if (freeDurationChip) {
                          setFreeEndDate(addDaysStr(nextStart, freeDurationChip));
                        }
                      }}
                    />
                  </div>

                  <div className="form-field">
                    <div className="label-with-chips">
                      <label>结束日期 (UTC 24:00)</label>
                      <div className="duration-mini-chips">
                        {[3, 7, 14, 30].map((d) => (
                          <button
                            type="button"
                            key={d}
                            className={freeDurationChip === d ? 'active' : ''}
                            onClick={() => handleApplyFreeDuration(d)}
                          >
                            {d}天
                          </button>
                        ))}
                      </div>
                    </div>
                    <input
                      type="date"
                      min="2018-01-02"
                      max="2025-12-25"
                      value={freeEndDate}
                      onChange={(e) => {
                        setFreeEndDate(e.target.value);
                        setFreeDurationChip(null);
                      }}
                    />
                  </div>
                </div>
              </div>
            )}

            {/* MODE 2: RANDOM DISCOVERY */}
            {launchMode === 'RANDOM' && (
              <div className="mode-stage-box random-stage-box">
                <div className="form-row-2">
                  <div className="form-field">
                    <label>随机行情池范围</label>
                    <div className="regime-pill-grid">
                      {(
                        [
                          ['ALL', '全历史随机'],
                          ['BULL', '趋势/牛市段'],
                          ['CHOP_BEAR', '震荡/熊市段'],
                          ['RECENT', '近两年行情'],
                        ] as [RandomRegime, string][]
                      ).map(([key, label]) => (
                        <button
                          type="button"
                          key={key}
                          className={randomRegime === key ? 'active' : ''}
                          onClick={() => {
                            setRandomRegime(key);
                            handleRerollRandom(key, randomDuration);
                          }}
                        >
                          {label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="form-field">
                    <label>单局随机训练时长</label>
                    <div className="regime-pill-grid">
                      {[3, 7, 14, 21].map((d) => (
                        <button
                          type="button"
                          key={d}
                          className={randomDuration === d ? 'active' : ''}
                          onClick={() => {
                            setRandomDuration(d);
                            handleRerollRandom(randomRegime, d);
                          }}
                        >
                          练 {d} 天
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="random-result-banner">
                  <div>
                    <small>当前已随机锁定历史片段：</small>
                    <strong>
                      {hideRandomDatePreview
                        ? `🔒 已隐藏具体年份日期（共 ${randomDuration} 天真实历史行情）`
                        : `${rolledRange.start} 至 ${rolledRange.end} (${randomDuration} 天)`}
                    </strong>
                  </div>
                  <button
                    type="button"
                    className="reroll-btn"
                    onClick={() => handleRerollRandom()}
                  >
                    <RefreshCw size={13} /> 换一段随机行情
                  </button>
                </div>

                <label className="inline-check">
                  <input
                    type="checkbox"
                    checked={hideRandomDatePreview}
                    onChange={(e) => setHideRandomDatePreview(e.target.checked)}
                  />
                  <span>抽签时不预览具体年份日期，直接进盘面感受走势结构</span>
                </label>
              </div>
            )}

            {/* MODE 3: CLASSIC CAMPAIGNS */}
            {launchMode === 'SCENARIO' && (
              <div className="mode-stage-box">
                <div className="preset-list">
                  {SCENARIO_PRESETS.map((p) => (
                    <button
                      type="button"
                      key={p.id}
                      className={`preset-item ${selectedPreset.id === p.id ? 'selected' : ''}`}
                      onClick={() => {
                        setSelectedPreset(p);
                        setFormError(null);
                      }}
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

            {/* Common Account & Chart Preferences */}
            <div className="form-row-2">
              <div className="form-field">
                <label>训练存档备注名（选填，留空自动生成）</label>
                <input
                  type="text"
                  value={customName}
                  onChange={(e) => setCustomName(e.target.value)}
                  placeholder={defaultGeneratedName}
                />
              </div>

              <div className="form-field">
                <label>初始模拟本金 (USDT)</label>
                <div className="capital-input-group">
                  <input
                    type="number"
                    step="any"
                    min={100}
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
                看盘顶栏常驻 K 线周期（盘中可随时增减，底层统一由 1m 明细驱动）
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
                    <Sliders size={13} /> 开启底部「结构化财经日历」面板（盘中亦可随时开关）
                  </div>
                  <div className="opt-sub">
                    右下角已默认配备宏观/美股环境与 7×24 滚动即时快讯；勾选此项可在底部额外开启宏观数据预期/公布值日历表与公布前自动暂停。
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
                {launchMode === 'RANDOM'
                  ? '加载随机历史区间并进入模拟盘'
                  : '加载历史数据并进入模拟盘（含 3~5 秒前序走势热身）'}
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
