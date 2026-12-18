import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Radio } from 'lucide-react';
import { MarketSymbol } from '../types/trading';
import { MacroAssetId, MacroSnapshot, getAllMacroSnapshots } from '../data/macroMarkets';
import { NewsFlashItem, buildLiveNewsFeed } from '../data/newsWire';
import { useI18n } from '../i18n/I18nContext';
import { MacroModalViewId } from './MacroMonitorWidget';

interface MobileMacroNewsBannersProps {
  currentClock: number;
  symbol?: MarketSymbol;
  onInspectView: (viewId: MacroModalViewId) => void;
}

interface PulseRecord {
  seq: number;
  dir: 'up' | 'down' | 'rate';
}

function parseNumeric(text: string): number {
  const n = parseFloat(text.replace(/[^0-9.-]/g, ''));
  return Number.isFinite(n) ? n : 0;
}

function formatHmUTC(ts: number): string {
  const d = new Date(ts * 1000);
  const hh = String(d.getUTCHours()).padStart(2, '0');
  const mm = String(d.getUTCMinutes()).padStart(2, '0');
  return `${hh}:${mm}`;
}

export const MobileMacroNewsBanners: React.FC<MobileMacroNewsBannersProps> = ({
  currentClock,
  symbol,
  onInspectView,
}) => {
  const { lang, tr } = useI18n();
  const clockBucket = Math.floor(currentClock / 1800) * 1800 || currentClock;

  const snapshots: MacroSnapshot[] = useMemo(
    () => getAllMacroSnapshots(clockBucket, lang),
    [clockBucket, lang]
  );

  const newsItems: NewsFlashItem[] = useMemo(
    () => buildLiveNewsFeed(clockBucket, 8, lang, symbol),
    [clockBucket, lang, symbol]
  );

  // Preserve exact same calm rule: only pulse FED rate changes and >= 0.35% DXY moves; NASDAQ & SPX stay static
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
        const movePct =
          Math.abs((curDxy - lastDxyAnchorRef.current) / lastDxyAnchorRef.current) * 100;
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

  const tickerItems = useMemo(() => newsItems.slice(0, 5), [newsItems]);
  const marqueeDurationSec = Math.max(22, tickerItems.length * 10);

  return (
    <div className="mobile-top-banners">
      {/* Banner 1: 4-Column Macro & US Equities Strip */}
      <div className="mobile-macro-strip" role="region" aria-label="宏观与美股环境">
        {snapshots.map((item) => {
          const pulse = pulseMap[item.id];
          const valTone = item.isRate
            ? 'text-muted'
            : item.changePct >= 0
              ? 'text-up'
              : 'text-down';

          return (
            <button
              key={item.id}
              type="button"
              className={`mobile-macro-cell ${
                pulse && pulse.seq > 0 ? `row-pulse-${pulse.dir}` : ''
              }`}
              onClick={() => onInspectView(item.id)}
            >
              <span className="mm-code">{item.code}</span>
              <strong
                key={pulse ? `${item.id}_mp_${pulse.seq}` : item.id}
                className={`mm-val ${
                  pulse && pulse.seq > 0 ? `macro-val-pop pulse-dir-${pulse.dir}` : ''
                }`}
              >
                {item.valueText}
              </strong>
              <span className={`mm-sub ${valTone}`}>{item.subText}</span>
            </button>
          );
        })}
      </div>

      {/* Banner 2: Horizontal Scrolling Breaking News Marquee */}
      <button
        type="button"
        className="mobile-news-strip"
        onClick={() => onInspectView('NEWS')}
        aria-label="查看突发快讯流"
      >
        <span className="mobile-news-badge">
          <span className="live-pulse-dot" />
          <Radio size={10} />
          <span>{tr('快讯', 'WIRE')}</span>
        </span>
        <div className="mobile-news-marquee-viewport">
          {tickerItems.length === 0 ? (
            <span className="mobile-news-empty">
              {tr('等待最新市场重磅消息...', 'Waiting for breaking headlines...')}
            </span>
          ) : (
            <div
              className="mobile-news-marquee-track"
              style={{ animationDuration: `${marqueeDurationSec}s` }}
            >
              {[0, 1].map((dup) => (
                <div key={dup} className="mobile-news-marquee-group" aria-hidden={dup === 1}>
                  {tickerItems.map((nw) => (
                    <span
                      key={`${dup}_${nw.id}`}
                      className={`mobile-news-chunk ${nw.urgent ? 'urgent' : ''}`}
                    >
                      <span className="mn-time">{formatHmUTC(nw.time)}</span>
                      <span className={`news-tag tag-${nw.tagKey}`}>
                        {nw.tag}
                      </span>
                      <span className="mn-title">{nw.title}</span>
                      <span className="mn-sep">·</span>
                    </span>
                  ))}
                </div>
              ))}
            </div>
          )}
        </div>
      </button>
    </div>
  );
};
