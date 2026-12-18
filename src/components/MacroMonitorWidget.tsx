import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Bell, BellOff, ExternalLink, Globe, Radio } from 'lucide-react';
import { MarketSymbol } from '../types/trading';
import { MacroAssetId, MacroSnapshot, getAllMacroSnapshots } from '../data/macroMarkets';
import { NewsFlashItem, buildLiveNewsFeed } from '../data/newsWire';
import { useI18n } from '../i18n/I18nContext';

export type MacroModalViewId = MacroAssetId | 'NEWS';

interface MacroMonitorWidgetProps {
  currentClock: number;
  symbol?: MarketSymbol;
  newsPopupEnabled: boolean;
  onToggleNewsPopup: () => void;
  onInspectView: (viewId: MacroModalViewId) => void;
}

interface PulseRecord {
  seq: number;
  dir: 'up' | 'down' | 'rate';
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

function parseNumeric(text: string): number {
  const n = parseFloat(text.replace(/[^0-9.-]/g, ''));
  return Number.isFinite(n) ? n : 0;
}

export const MacroMonitorWidget: React.FC<MacroMonitorWidgetProps> = ({
  currentClock,
  symbol,
  newsPopupEnabled,
  onToggleNewsPopup,
  onInspectView,
}) => {
  const { lang, tr } = useI18n();
  // Calm 30-minute cadence so NASDAQ / S&P 500 stay visually steady
  const clockBucket = Math.floor(currentClock / 1800) * 1800 || currentClock;

  const snapshots: MacroSnapshot[] = useMemo(
    () => getAllMacroSnapshots(clockBucket, lang),
    [clockBucket, lang]
  );

  const newsItems: NewsFlashItem[] = useMemo(
    () => buildLiveNewsFeed(clockBucket, 10, lang, symbol),
    [clockBucket, lang, symbol]
  );

  // Only pulse FED Rate on actual rate decisions, and DXY on significant moves (>= 0.35% since last anchor).
  // NASDAQ and S&P 500 remain completely static (no pulse animations).
  const prevFedTextRef = useRef<string | null>(null);
  const lastDxyAnchorRef = useRef<number | null>(null);
  const [pulseMap, setPulseMap] = useState<Partial<Record<MacroAssetId, PulseRecord>>>({});

  useEffect(() => {
    const fedSnap = snapshots.find((s) => s.id === 'FED');
    const dxySnap = snapshots.find((s) => s.id === 'DXY');
    const nextUpdates: Partial<Record<MacroAssetId, PulseRecord['dir']>> = {};

    if (fedSnap) {
      if (prevFedTextRef.current !== null && prevFedTextRef.current !== fedSnap.valueText) {
        nextUpdates.FED = 'rate';
      }
      prevFedTextRef.current = fedSnap.valueText;
    }

    if (dxySnap) {
      const curDxy = parseNumeric(dxySnap.valueText);
      if (lastDxyAnchorRef.current === null) {
        lastDxyAnchorRef.current = curDxy;
      } else if (lastDxyAnchorRef.current > 0) {
        const movePct = Math.abs((curDxy - lastDxyAnchorRef.current) / lastDxyAnchorRef.current) * 100;
        if (movePct >= 0.35) {
          nextUpdates.DXY = curDxy >= lastDxyAnchorRef.current ? 'up' : 'down';
          lastDxyAnchorRef.current = curDxy;
        }
      }
    }

    if (Object.keys(nextUpdates).length > 0) {
      setPulseMap((prev) => {
        const merged = { ...prev };
        for (const [k, dir] of Object.entries(nextUpdates)) {
          const id = k as MacroAssetId;
          merged[id] = {
            seq: (prev[id]?.seq ?? 0) + 1,
            dir: dir!,
          };
        }
        return merged;
      });
    }
  }, [snapshots]);

  return (
    <div className="macro-widget-box">
      <div className="macro-widget-header">
        <div className="macro-widget-title">
          <Globe size={13} />
          <span>{tr('宏观与美股环境', 'Macro & US Equities')}</span>
        </div>
        <button
          type="button"
          className="macro-expand-btn"
          onClick={() => onInspectView('NASDAQ')}
          title={tr('打开宏观与美股图表', 'Open macro charts')}
        >
          <span>{tr('看图表', 'Charts')}</span>
          <ExternalLink size={11} />
        </button>
      </div>

      <div className="macro-rows-list">
        {snapshots.map((item) => {
          const spark = buildSparklinePath(item.sparkline);
          const strokeColor = item.isRate
            ? '#cbd5e1'
            : item.changePct >= 0
              ? '#00d084'
              : '#f04452';
          const pulse = pulseMap[item.id];

          return (
            <button
              key={item.id}
              type="button"
              className={`macro-row-btn ${
                pulse && pulse.seq > 0 ? `row-pulse-${pulse.dir}` : ''
              }`}
              onClick={() => onInspectView(item.id)}
              title={tr(`点击打开 ${item.name} 走势图`, `Open ${item.name} chart`)}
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
                <strong
                  key={pulse ? `${item.id}_p_${pulse.seq}` : item.id}
                  className={
                    pulse && pulse.seq > 0
                      ? `macro-val-pop pulse-dir-${pulse.dir}`
                      : ''
                  }
                >
                  {item.valueText}
                </strong>
                <small
                  className={
                    item.isRate
                      ? 'text-muted'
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

      {/* Rolling Real-Time Exogenous News Wire */}
      <div className="live-news-ticker-box">
        <div className="live-news-header">
          <div className="live-news-title">
            <span className="live-pulse-dot" />
            <Radio size={12} />
            <span>{tr('突发快讯流', 'Breaking Wire')}</span>
          </div>
          <div className="live-news-header-actions">
            <button
              type="button"
              className={`news-popup-toggle ${newsPopupEnabled ? 'on' : ''}`}
              onClick={onToggleNewsPopup}
              title={
                newsPopupEnabled
                  ? tr('已开启快讯逐条弹出提示（点击静音）', 'Popups enabled (click to mute)')
                  : tr('已静音弹窗（点击开启）', 'Popups muted (click to enable)')
              }
            >
              {newsPopupEnabled ? <Bell size={11} /> : <BellOff size={11} />}
              <span>{newsPopupEnabled ? tr('弹窗开', 'Alerts On') : tr('静音', 'Muted')}</span>
            </button>
            <button
              type="button"
              className="macro-expand-btn"
              onClick={() => onInspectView('NEWS')}
            >
              {tr('全部', 'All')} ({newsItems.length})
            </button>
          </div>
        </div>

        <div className="live-news-scroll" onClick={() => onInspectView('NEWS')}>
          {newsItems.length === 0 ? (
            <div className="news-empty-line">
              {tr('等待最新市场重磅消息...', 'Waiting for breaking headlines...')}
            </div>
          ) : (
            newsItems.slice(0, 3).map((nw, idx) => (
              <div
                key={nw.id}
                className={`news-flash-row ${idx === 0 ? 'latest' : ''} ${
                  nw.urgent ? 'urgent' : ''
                }`}
              >
                <div className="news-row-top-meta">
                  <span className="news-time">{formatHmUTC(nw.time)}</span>
                  <span className={`news-tag tag-${nw.tagKey}`}>{nw.tag}</span>
                  <strong className="news-row-headline">{nw.title}</strong>
                </div>
                <span className="news-text">{nw.text}</span>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
