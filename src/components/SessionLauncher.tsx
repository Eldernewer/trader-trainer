import React, { useMemo, useState } from 'react';
import { ArrowRight, ArrowUpRight, Trash2 } from 'lucide-react';
import { loadSavedUsername } from '../data/leaderboardService';
import { SCENARIO_PRESETS } from '../data/scenarios';
import { computeArchiveAnalytics } from '../engine/analytics';
import { useI18n } from '../i18n/I18nContext';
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

const YEAR_OPTIONS: { value: YearChoice; label: string; subZh: string; subEn: string }[] = [
  { value: 'ALL', label: 'ALL', subZh: '全部随机', subEn: 'Any Year' },
  { value: '2019', label: '2019', subZh: '筑底', subEn: 'Bottom' },
  { value: '2020', label: '2020', subZh: '减半', subEn: 'Halving' },
  { value: '2021', label: '2021', subZh: '牛市', subEn: 'Bull Run' },
  { value: '2022', label: '2022', subZh: '加息', subEn: 'Bear / Hikes' },
  { value: '2023', label: '2023', subZh: '修复', subEn: 'Recovery' },
  { value: '2024', label: '2024', subZh: 'ETF', subEn: 'Spot ETF' },
  { value: '2025', label: '2025', subZh: '机构', subEn: 'Institutional' },
  { value: '2026', label: '2026', subZh: '最新', subEn: 'Latest' },
];

const DURATION_OPTIONS = [
  { days: 3, code: '3D', labelZh: '3 天 · 短线节奏', labelEn: '3 Days · Scalping' },
  { days: 7, code: '7D', labelZh: '7 天 · 标准一周', labelEn: '7 Days · Standard Week' },
  { days: 14, code: '14D', labelZh: '14 天 · 波段推演', labelEn: '14 Days · Swing Replay' },
  { days: 30, code: '30D', labelZh: '30 天 · 月度周期', labelEn: '30 Days · Full Month' },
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
  const { lang, setLang, tr } = useI18n();
  const [launchMode, setLaunchMode] = useState<LaunchMode>('RANDOM');
  const [selectedYear, setSelectedYear] = useState<YearChoice>('ALL');
  const [durationDays, setDurationDays] = useState<number>(7);
  const [selectedPreset, setSelectedPreset] = useState<ScenarioPreset>(SCENARIO_PRESETS[5]);
  const savedUsername = useMemo(() => loadSavedUsername(), []);

  const handleEnter = (e: React.FormEvent) => {
    e.preventDefault();
    if (launchMode === 'RANDOM') {
      const picked = pickRandomWindow(selectedYear, durationDays);
      const yearLabel =
        lang === 'en'
          ? selectedYear === 'ALL'
            ? 'Random'
            : `${selectedYear} Random`
          : selectedYear === 'ALL'
            ? '全历史随机'
            : `${selectedYear}年随机`;
      const spanSuffix = lang === 'en' ? `${durationDays}D` : `${durationDays}天`;
      onStartNewSession({
        name: `${yearLabel} · ${picked.start} (${spanSuffix})`,
        startDate: picked.start,
        endDate: picked.end,
        initialCapital: DEFAULT_CAPITAL,
        pinnedTimeframes: DEFAULT_PINNED_TIMEFRAMES,
        calendarEnabled: false,
      });
    } else {
      onStartNewSession({
        name: lang === 'en' ? selectedPreset.titleEn ?? selectedPreset.title : selectedPreset.title,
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
          <div className="swiss-header-actions">
            <div className="swiss-lang-switch" role="group" aria-label="Language">
              <button
                type="button"
                className={lang === 'zh' ? 'active' : ''}
                onClick={() => setLang('zh')}
              >
                中文
              </button>
              <button
                type="button"
                className={lang === 'en' ? 'active' : ''}
                onClick={() => setLang('en')}
              >
                EN
              </button>
            </div>
            <button
              type="button"
              className="swiss-nav-btn"
              onClick={onOpenLeaderboard}
            >
              <span>{tr('全网排行榜', 'Leaderboard')}</span>
              <ArrowUpRight size={14} />
            </button>
          </div>
        </div>
      </header>

      <main className="swiss-main">
        {/* Editorial Hero */}
        <section className="swiss-hero">
          <div className="swiss-eyebrow">
            <span className="signal-square" />
            MARKET REPLAY WORKBENCH / 2019 — 2026
          </div>
          <h1>
            {tr(
              '穿越回真实历史行情，百炼成钢。',
              'Step back into real historical markets. Forge steel discipline.'
            )}
          </h1>
          <p>
            {tr(
              '基于 1 分钟级真实历史明细动态合成多周期走势。零未来函数，默认配置 10,000 USDT 模拟账户，随时进入实盘推演。',
              'Zero-lookahead multi-timeframe replay synthesized from 1-minute historical bars. Pre-loaded with 10,000 USDT paper capital — jump straight into live execution.'
            )}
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
              <span>{tr('随机行情训练', 'Random Replay')}</span>
            </button>
            <button
              type="button"
              className={`swiss-mode-tab ${launchMode === 'SCENARIO' ? 'active' : ''}`}
              onClick={() => setLaunchMode('SCENARIO')}
            >
              <span className="tab-index">02</span>
              <span>
                {tr(
                  `经典极端战役 (${SCENARIO_PRESETS.length})`,
                  `Historic Campaigns (${SCENARIO_PRESETS.length})`
                )}
              </span>
            </button>
          </div>

          <form onSubmit={handleEnter} className="swiss-deck-body">
            {launchMode === 'RANDOM' ? (
              <div className="swiss-controls-stack">
                {/* Year Ruler */}
                <div className="swiss-ruler-group">
                  <div className="swiss-ruler-header">
                    <span className="ruler-label">
                      {tr('YEAR RANGE / 年份区间', 'YEAR RANGE')}
                    </span>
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
                        <span className="cell-sub">{lang === 'en' ? y.subEn : y.subZh}</span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Duration Ruler */}
                <div className="swiss-ruler-group">
                  <div className="swiss-ruler-header">
                    <span className="ruler-label">
                      {tr('SESSION SPAN / 训练跨度', 'SESSION SPAN')}
                    </span>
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
                        <span className="cell-sub">
                          {lang === 'en' ? opt.labelEn : opt.labelZh}
                        </span>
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
                      <span className="sc-tag">
                        {lang === 'en' ? p.tagEn ?? p.tag : p.tag}
                      </span>
                    </div>
                    <strong className="sc-title">
                      {lang === 'en' ? p.titleEn ?? p.title : p.title}
                    </strong>
                    <p className="sc-summary">
                      {lang === 'en' ? p.summaryEn ?? p.summary : p.summary}
                    </p>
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
                <span>
                  {tr(
                    '盘内自由切换周期与均线',
                    'Switch timeframes & custom EMAs live'
                  )}
                </span>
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
                  <span>
                    {tr('加载历史数据并进入模拟盘', 'Load Historical Data & Trade')}
                  </span>
                  <ArrowRight size={15} />
                </button>
              )}
            </div>
          </form>
        </section>

        {/* Bottom Local Archives — Clean Editorial Table */}
        <section className="swiss-archives">
          <div className="swiss-archives-header">
            <span className="ruler-label">
              {tr('LOCAL ARCHIVES / 本地训练存档', 'LOCAL ARCHIVES')}
            </span>
            <span className="ruler-current">{savedSessions.length} RECORDS</span>
          </div>

          {savedSessions.length === 0 ? (
            <div className="swiss-archives-empty">
              {tr(
                '暂无本地记录。进入模拟盘后进度会自动保存在当前浏览器中，复盘结算时可自定义命名或提交至全网排行榜。',
                'No local sessions yet. Progress auto-saves in your browser — rename or submit your score to the global leaderboard upon settlement.'
              )}
            </div>
          ) : (
            <div className="swiss-archives-table-wrap">
              <table className="swiss-archives-table">
                <thead>
                  <tr>
                    <th>{tr('存档名称', 'Session')}</th>
                    <th>{tr('状态', 'Status')}</th>
                    <th>{tr('当前时钟', 'Clock')}</th>
                    <th>{tr('进度', 'Progress')}</th>
                    <th>{tr('净值 (USDT)', 'Equity (USDT)')}</th>
                    <th>{tr('收益率', 'Return')}</th>
                    <th>{tr('成交', 'Trades')}</th>
                    <th style={{ textAlign: 'right' }}>{tr('操作', 'Actions')}</th>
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
                            {s.status === 'COMPLETED'
                              ? tr('已结算', 'Settled')
                              : tr('进行中', 'Active')}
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
                            {s.status === 'COMPLETED'
                              ? tr('复盘', 'Review')
                              : tr('继续', 'Resume')}
                          </button>
                          <ShareResultButton
                            session={s}
                            stats={archiveStats}
                            sessionTitle={s.name}
                            username={savedUsername || undefined}
                            variant="table"
                            title={tr('分享此存档战绩', 'Share session result')}
                          />
                          <button
                            type="button"
                            className="arch-del-btn"
                            title={tr('删除存档', 'Delete archive')}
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
