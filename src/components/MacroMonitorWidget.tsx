import React, { useMemo } from 'react';
import { ExternalLink, Globe, Radio } from 'lucide-react';
import { MacroAssetId, MacroSnapshot, getAllMacroSnapshots } from '../data/macroMarkets';
import { NewsFlashItem, buildLiveNewsFeed } from '../data/newsWire';
import { Candle } from '../types/trading';

export type MacroModalViewId = MacroAssetId | 'NEWS';

interface MacroMonitorWidgetProps {
  currentClock: number;
  minuteBars: Candle[];
  onInspectView: (viewId: MacroModalViewId) => void;
}

function buildSparklinePath(values: number[], width = 50, height = 17): { path: string; up: boolean } {
  if (values.length < 2) return { path: '', up: true };
  let min = values[0];
  let max = values[0];
  for (const v of values) {
    if (v < min) min = v;
    if (v > max) max = v;
  }
  const span = max - min || 1;
  const pts = values.map((v, idx) => {
    const x = (idx / (values.length - 1)) * width;
    const y = height - 2 - ((v - min) / span) * (height - 4);
    return `${idx === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`;
  });
  return {
    path: pts.join(' '),
    up: values[values.length - 1] >= values[0],
  };
}

function formatHmUTC(ts: number): string {
  const d = new Date(ts * 1000);
  const hh = String(d.getUTCHours()).padStart(2, '0');
  const mm = String(d.getUTCMinutes()).padStart(2, '0');
  return `${hh}:${mm}`;
}

export const MacroMonitorWidget: React.FC<MacroMonitorWidgetProps> = ({
  currentClock,
  minuteBars,
  onInspectView,
}) => {
  // Recompute at 15-minute buckets so fast 1m ticks stay ultra-lightweight
  const clockBucket = Math.floor(currentClock / 900) * 900 || currentClock;

  const snapshots: MacroSnapshot[] = useMemo(
    () => getAllMacroSnapshots(clockBucket),
    [clockBucket]
  );

  const newsItems: NewsFlashItem[] = useMemo(
    () => buildLiveNewsFeed(clockBucket, minuteBars, 8),
    [clockBucket, minuteBars]
  );

  return (
    <div className="macro-widget-box">
      <div className="macro-widget-header">
        <div className="macro-widget-title">
          <Globe size={13} />
          <span>宏观与美股环境</span>
        </div>
        <button
          type="button"
          className="macro-expand-btn"
          onClick={() => onInspectView('NASDAQ')}
          title="打开宏观与美股图表"
        >
          <span>看图表</span>
          <ExternalLink size={11} />
        </button>
      </div>

      <div className="macro-rows-list">
        {snapshots.map((item) => {
          const spark = buildSparklinePath(item.sparkline);
          const strokeColor = item.isRate
            ? '#f0b90b'
            : item.changePct >= 0
              ? '#0ecb81'
              : '#f6465d';

          return (
            <button
              key={item.id}
              type="button"
              className="macro-row-btn"
              onClick={() => onInspectView(item.id)}
              title={`点击打开 ${item.name} 走势图`}
            >
              <div className="macro-row-left">
                <strong>{item.code}</strong>
                <small>{item.name}</small>
              </div>

              <svg width={50} height={17} className="macro-spark-svg">
                {spark.path && (
                  <path
                    d={spark.path}
                    fill="none"
                    stroke={strokeColor}
                    strokeWidth={1.5}
                  />
                )}
              </svg>

              <div className="macro-row-right">
                <strong>{item.valueText}</strong>
                <small
                  className={
                    item.isRate
                      ? 'text-warn'
                      : item.changePct >= 0
                        ? 'text-up'
                        : 'text-down'
                  }
                >
                  {item.subText}
                </small>
              </div>
            </button>
          );
        })}
      </div>

      {/* Rolling Real-Time Intraday News Wire */}
      <div className="live-news-ticker-box">
        <div className="live-news-header">
          <div className="live-news-title">
            <span className="live-pulse-dot" />
            <Radio size={12} />
            <span>7×24 即时快讯</span>
          </div>
          <button
            type="button"
            className="macro-expand-btn"
            onClick={() => onInspectView('NEWS')}
          >
            全部 ({newsItems.length})
          </button>
        </div>

        <div className="live-news-scroll" onClick={() => onInspectView('NEWS')}>
          {newsItems.length === 0 ? (
            <div className="news-empty-line">当前盘面平稳，等待最新快讯播报...</div>
          ) : (
            newsItems.slice(0, 4).map((nw, idx) => (
              <div
                key={nw.id}
                className={`news-flash-row ${idx === 0 ? 'latest' : ''} ${
                  nw.urgent ? 'urgent' : ''
                }`}
              >
                <span className="news-time">{formatHmUTC(nw.time)}</span>
                <span className={`news-tag tag-${nw.tag}`}>{nw.tag}</span>
                <span className="news-text">{nw.text}</span>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
