import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ColorType,
  CrosshairMode,
  IChartApi,
  LineStyle,
  UTCTimestamp,
  createChart,
} from 'lightweight-charts';
import { Globe, Info, Radio, X } from 'lucide-react';
import { calculateEMA } from '../engine/aggregator';
import {
  MacroAssetId,
  getAllMacroSnapshots,
  getFedRateStepSeries,
  getFedStatusAtClock,
  getMacroAssetMeta,
  getMacroCandlesAtClock,
} from '../data/macroMarkets';
import { MarketSymbol } from '../types/trading';
import { buildLiveNewsFeed } from '../data/newsWire';
import { formatUTC } from '../utils/format';
import { useI18n } from '../i18n/I18nContext';
import { MacroModalViewId } from './MacroMonitorWidget';

interface MacroInspectorModalProps {
  initialView: MacroModalViewId;
  currentClock: number;
  symbol?: MarketSymbol;
  onClose: () => void;
}

const LOOKBACK_OPTIONS = [
  { labelZh: '近 30 天', labelEn: '30D', days: 30 },
  { labelZh: '近 90 天', labelEn: '90D', days: 90 },
  { labelZh: '近 180 天', labelEn: '180D', days: 180 },
  { labelZh: '近 1 年', labelEn: '1Y', days: 365 },
  { labelZh: '近 3 年', labelEn: '3Y', days: 1095 },
];

export const MacroInspectorModal: React.FC<MacroInspectorModalProps> = ({
  initialView,
  currentClock,
  symbol,
  onClose,
}) => {
  const { lang, tr } = useI18n();
  const [activeView, setActiveView] = useState<MacroModalViewId>(initialView);
  const [lookbackDays, setLookbackDays] = useState<number>(180);
  const chartContainerRef = useRef<HTMLDivElement | null>(null);
  const chartApiRef = useRef<IChartApi | null>(null);

  const activeAsset: MacroAssetId = activeView === 'NEWS' ? 'NASDAQ' : activeView;

  const snapshots = useMemo(() => getAllMacroSnapshots(currentClock, lang), [currentClock, lang]);
  const fullNews = useMemo(
    () => buildLiveNewsFeed(currentClock, 40, lang, symbol),
    [currentClock, lang, symbol]
  );

  const meta = useMemo(
    () => getMacroAssetMeta(activeAsset, lang),
    [activeAsset, lang]
  );

  const fedDetails = useMemo(() => getFedStatusAtClock(currentClock, lang), [currentClock, lang]);

  const periodSummary = useMemo(() => {
    if (activeAsset === 'FED') {
      const series = getFedRateStepSeries(currentClock, lookbackDays);
      const first = series[0]?.value ?? fedDetails.current.upperRate;
      const last = series[series.length - 1]?.value ?? fedDetails.current.upperRate;
      const diffBp = Math.round((last - first) * 100);
      return {
        high: `${Math.max(...series.map((s) => s.value)).toFixed(2)}%`,
        low: `${Math.min(...series.map((s) => s.value)).toFixed(2)}%`,
        changeText: `${diffBp >= 0 ? '+' : ''}${diffBp} bp`,
        isUp: diffBp >= 0,
      };
    }

    const bars = getMacroCandlesAtClock(activeAsset, currentClock, lookbackDays);
    const first = bars[0]?.open ?? 1;
    const last = bars[bars.length - 1]?.close ?? 1;
    let hi = -Infinity;
    let lo = Infinity;
    for (const b of bars) {
      if (b.high > hi) hi = b.high;
      if (b.low < lo) lo = b.low;
    }
    const chg = ((last - first) / first) * 100;
    return {
      high: hi.toLocaleString('en-US', { maximumFractionDigits: meta.decimals }),
      low: lo.toLocaleString('en-US', { maximumFractionDigits: meta.decimals }),
      changeText: `${chg >= 0 ? '+' : ''}${chg.toFixed(2)}%`,
      isUp: chg >= 0,
    };
  }, [activeAsset, currentClock, lookbackDays, fedDetails, meta.decimals]);

  // Render interactive Lightweight Chart when viewing a macro index / Fed rate
  useEffect(() => {
    if (activeView === 'NEWS') return;
    const el = chartContainerRef.current;
    if (!el) return;

    const chart = createChart(el, {
      width: el.clientWidth,
      height: 290,
      layout: {
        background: { type: ColorType.Solid, color: '#090a0c' },
        textColor: '#8a93a2',
        fontFamily: "'JetBrains Mono', monospace",
        fontSize: 11,
      },
      grid: {
        vertLines: { color: '#13171d' },
        horzLines: { color: '#13171d' },
      },
      crosshair: {
        mode: CrosshairMode.Normal,
        vertLine: { color: '#474d57', style: LineStyle.Dashed },
        horzLine: { color: '#474d57', style: LineStyle.Dashed },
      },
      rightPriceScale: {
        borderColor: '#1e2329',
        scaleMargins: { top: 0.12, bottom: 0.12 },
      },
      timeScale: {
        borderColor: '#1e2329',
        timeVisible: false,
        rightOffset: 5,
      },
    });
    chartApiRef.current = chart;

    if (activeAsset === 'FED') {
      const areaSeries = chart.addAreaSeries({
        lineColor: '#d5dce6',
        topColor: 'rgba(213, 220, 230, 0.22)',
        bottomColor: 'rgba(213, 220, 230, 0.02)',
        lineWidth: 2,
        priceFormat: { type: 'price', precision: 2, minMove: 0.01 },
      });
      const pts = getFedRateStepSeries(currentClock, lookbackDays);
      areaSeries.setData(
        pts.map((p) => ({
          time: p.time as UTCTimestamp,
          value: p.value,
        }))
      );
    } else {
      const candleSeries = chart.addCandlestickSeries({
        upColor: '#00d084',
        downColor: '#f04452',
        borderUpColor: '#00d084',
        borderDownColor: '#f04452',
        wickUpColor: '#00d084',
        wickDownColor: '#f04452',
        priceFormat: {
          type: 'price',
          precision: meta.decimals,
          minMove: meta.decimals === 2 ? 0.01 : 0.1,
        },
      });
      const bars = getMacroCandlesAtClock(activeAsset, currentClock, lookbackDays);
      candleSeries.setData(
        bars.map((b) => ({
          time: b.time as UTCTimestamp,
          open: b.open,
          high: b.high,
          low: b.low,
          close: b.close,
        }))
      );

      const ema20 = calculateEMA(bars, 20);
      if (ema20.length > 0) {
        const line = chart.addLineSeries({
          color: '#94a3b8',
          lineWidth: 1,
          title: 'EMA20',
          priceLineVisible: false,
        });
        line.setData(
          ema20.map((p) => ({
            time: p.time as UTCTimestamp,
            value: p.value,
          }))
        );
      }
    }

    chart.timeScale().fitContent();

    const ro = new ResizeObserver((entries) => {
      for (const entry of entries) {
        if (entry.contentRect.width > 0) {
          chart.applyOptions({ width: entry.contentRect.width });
        }
      }
    });
    ro.observe(el);

    return () => {
      ro.disconnect();
      chart.remove();
      chartApiRef.current = null;
    };
  }, [activeView, activeAsset, currentClock, lookbackDays, meta.decimals]);

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="macro-inspector-modal" onClick={(e) => e.stopPropagation()}>
        <div className="settlement-header">
          <div className="settlement-title">
            <Globe size={20} />
            <div>
              <h2>{tr('宏观与美股环境', 'Macro & US Equities')}</h2>
              <span>
                {tr('当前终端时钟：', 'Simulation Clock: ')}
                {formatUTC(currentClock)}
              </span>
            </div>
          </div>
          <button className="icon-close-btn" onClick={onClose} title={tr('关闭窗口', 'Close')}>
            <X size={18} />
          </button>
        </div>

        {/* 4 Macro Indicator Selector Cards + 5th 7x24 Live News Wire Card */}
        <div className="macro-modal-tabs five-cols">
          {snapshots.map((snap) => (
            <button
              key={snap.id}
              type="button"
              className={`macro-tab-card ${activeView === snap.id ? 'active' : ''}`}
              onClick={() => setActiveView(snap.id)}
            >
              <div className="macro-tab-top">
                <span>{snap.code}</span>
                <small
                  className={
                    snap.isRate
                      ? 'text-muted'
                      : snap.changePct >= 0
                        ? 'text-up'
                        : 'text-down'
                  }
                >
                  {snap.subText}
                </small>
              </div>
              <strong>{snap.valueText}</strong>
              <div className="macro-tab-name">{snap.name}</div>
            </button>
          ))}

          <button
            type="button"
            className={`macro-tab-card ${activeView === 'NEWS' ? 'active' : ''}`}
            onClick={() => setActiveView('NEWS')}
          >
            <div className="macro-tab-top">
              <span>
                <Radio size={11} style={{ verticalAlign: 'middle', marginRight: 3 }} />
                LIVE WIRE
              </span>
              <small className="text-up">{tr('实时滚动', 'LIVE')}</small>
            </div>
            <strong>
              {fullNews.length} {tr('条', 'items')}
            </strong>
            <div className="macro-tab-name">{tr('突发大事件快讯流', 'Breaking News Wire')}</div>
          </button>
        </div>

        {activeView === 'NEWS' ? (
          <div className="full-news-wire-panel">
            {fullNews.length === 0 ? (
              <div className="table-empty">
                {tr('暂无近期突发大事件快讯', 'No recent breaking news items')}
              </div>
            ) : (
              <div className="full-news-timeline">
                {fullNews.map((nw) => (
                  <div key={nw.id} className={`timeline-news-item ${nw.urgent ? 'urgent' : ''}`}>
                    <div className="timeline-news-meta">
                      <span className="timeline-time">{formatUTC(nw.time)}</span>
                      <span className={`news-tag tag-${nw.tagKey}`}>{nw.tag}</span>
                      <strong className="timeline-headline">{nw.title}</strong>
                      {nw.urgent && <span className="urgent-pill">{tr('重磅', 'URGENT')}</span>}
                    </div>
                    <p>{nw.text}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        ) : (
          <>
            <div className="macro-chart-toolbar">
              <div className="macro-period-stats">
                <span>
                  <b>{meta.name}</b> (
                  {activeAsset === 'FED'
                    ? tr('利率阶梯图', 'Step Rate Chart')
                    : tr('日线 K 线 + EMA20', 'Daily Candles + EMA20')}
                  )
                </span>
                <span>
                  {tr('区间最高:', 'High:')} <b>{periodSummary.high}</b>
                </span>
                <span>
                  {tr('区间最低:', 'Low:')} <b>{periodSummary.low}</b>
                </span>
                <span>
                  {tr('区间变动:', 'Change:')}{' '}
                  <b className={periodSummary.isUp ? 'text-up' : 'text-down'}>
                    {periodSummary.changeText}
                  </b>
                </span>
              </div>

              <div className="macro-range-pills">
                {LOOKBACK_OPTIONS.map((opt) => (
                  <button
                    key={opt.days}
                    type="button"
                    className={lookbackDays === opt.days ? 'active' : ''}
                    onClick={() => setLookbackDays(opt.days)}
                  >
                    {lang === 'en' ? opt.labelEn : opt.labelZh}
                  </button>
                ))}
              </div>
            </div>

            <div className="macro-chart-stage">
              <div ref={chartContainerRef} className="macro-lw-container" />
            </div>

            {activeAsset === 'FED' && (
              <div className="fomc-history-box">
                <div className="curve-header">
                  <span>{tr('FOMC 利率决议历史记录', 'FOMC Rate Decisions History')}</span>
                </div>
                <div className="fomc-table-scroll">
                  <table className="terminal-table">
                    <thead>
                      <tr>
                        <th>{tr('决议时间 (UTC)', 'Date (UTC)')}</th>
                        <th>{tr('目标利率区间', 'Target Range')}</th>
                        <th>{tr('调整幅度', 'Change')}</th>
                        <th>{tr('政策背景', 'Context')}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {[...fedDetails.history].reverse().slice(0, 8).map((item) => (
                        <tr key={item.time}>
                          <td>{formatUTC(item.time)}</td>
                          <td>
                            <b>{item.rangeLabel}</b>
                          </td>
                          <td
                            className={
                              item.changeLabel.startsWith('-') ? 'text-up' : 'text-warn'
                            }
                          >
                            <b>{item.changeLabel}</b>
                          </td>
                          <td>{item.note}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            <div className="macro-insight-note">
              <Info size={14} />
              <span>{meta.description}</span>
            </div>
          </>
        )}
      </div>
    </div>
  );
};
