import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ColorType,
  CrosshairMode,
  IChartApi,
  LineStyle,
  UTCTimestamp,
  createChart,
} from 'lightweight-charts';
import { Globe, Info, X } from 'lucide-react';
import { calculateEMA } from '../engine/aggregator';
import {
  MACRO_ASSETS,
  MacroAssetId,
  getAllMacroSnapshots,
  getFedRateStepSeries,
  getFedStatusAtClock,
  getMacroCandlesAtClock,
} from '../data/macroMarkets';
import { formatUTC } from '../utils/format';

interface MacroInspectorModalProps {
  initialAsset: MacroAssetId;
  currentClock: number;
  onClose: () => void;
}

const LOOKBACK_OPTIONS = [
  { label: '近 30 天', days: 30 },
  { label: '近 90 天', days: 90 },
  { label: '近 180 天', days: 180 },
  { label: '近 1 年', days: 365 },
  { label: '近 3 年', days: 1095 },
];

export const MacroInspectorModal: React.FC<MacroInspectorModalProps> = ({
  initialAsset,
  currentClock,
  onClose,
}) => {
  const [activeAsset, setActiveAsset] = useState<MacroAssetId>(initialAsset);
  const [lookbackDays, setLookbackDays] = useState<number>(180);
  const chartContainerRef = useRef<HTMLDivElement | null>(null);
  const chartApiRef = useRef<IChartApi | null>(null);

  const snapshots = useMemo(() => getAllMacroSnapshots(currentClock), [currentClock]);
  const meta = useMemo(
    () => MACRO_ASSETS.find((a) => a.id === activeAsset) ?? MACRO_ASSETS[0],
    [activeAsset]
  );

  const fedDetails = useMemo(() => getFedStatusAtClock(currentClock), [currentClock]);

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

  // Render interactive Lightweight Chart for selected macro asset up to currentClock
  useEffect(() => {
    const el = chartContainerRef.current;
    if (!el) return;

    const chart = createChart(el, {
      width: el.clientWidth,
      height: 290,
      layout: {
        background: { type: ColorType.Solid, color: '#0b0e11' },
        textColor: '#848e9c',
        fontSize: 11,
      },
      grid: {
        vertLines: { color: '#161a1e' },
        horzLines: { color: '#161a1e' },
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
        lineColor: '#f0b90b',
        topColor: 'rgba(240, 185, 11, 0.28)',
        bottomColor: 'rgba(240, 185, 11, 0.02)',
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
        upColor: '#0ecb81',
        downColor: '#f6465d',
        borderUpColor: '#0ecb81',
        borderDownColor: '#f6465d',
        wickUpColor: '#0ecb81',
        wickDownColor: '#f6465d',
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
          color: '#f0b90b',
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
  }, [activeAsset, currentClock, lookbackDays, meta.decimals]);

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="macro-inspector-modal" onClick={(e) => e.stopPropagation()}>
        <div className="settlement-header">
          <div className="settlement-title">
            <Globe size={20} />
            <div>
              <h2>彼时宏观与跨市场联动数据</h2>
              <span>严格同步至当前回放时钟：{formatUTC(currentClock)}（未发生走势已隐藏）</span>
            </div>
          </div>
          <button className="icon-close-btn" onClick={onClose} title="关闭窗口">
            <X size={18} />
          </button>
        </div>

        {/* 4 Macro Indicator Selector Cards */}
        <div className="macro-modal-tabs">
          {snapshots.map((snap) => (
            <button
              key={snap.id}
              type="button"
              className={`macro-tab-card ${activeAsset === snap.id ? 'active' : ''}`}
              onClick={() => setActiveAsset(snap.id)}
            >
              <div className="macro-tab-top">
                <span>{snap.code}</span>
                <small
                  className={
                    snap.isRate
                      ? 'text-warn'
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
        </div>

        {/* Chart Controls & Period Stats */}
        <div className="macro-chart-toolbar">
          <div className="macro-period-stats">
            <span>
              <b>{meta.name}</b> ({activeAsset === 'FED' ? '利率阶梯图' : '日线 K 线 + EMA20'})
            </span>
            <span>区间最高: <b>{periodSummary.high}</b></span>
            <span>区间最低: <b>{periodSummary.low}</b></span>
            <span>
              区间变动:{' '}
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
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {/* Interactive Lightweight Chart Stage */}
        <div className="macro-chart-stage">
          <div ref={chartContainerRef} className="macro-lw-container" />
        </div>

        {/* FOMC Historical Rate Decisions Table when viewing FED */}
        {activeAsset === 'FED' && (
          <div className="fomc-history-box">
            <div className="curve-header">
              <span>截至当前回放时刻的 FOMC 历史利率决议记录</span>
            </div>
            <div className="fomc-table-scroll">
              <table className="terminal-table">
                <thead>
                  <tr>
                    <th>决议时间 (UTC)</th>
                    <th>目标利率区间</th>
                    <th>调整幅度</th>
                    <th>政策背景</th>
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
      </div>
    </div>
  );
};
