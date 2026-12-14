import React, { useMemo } from 'react';
import { ExternalLink, Globe } from 'lucide-react';
import { MacroAssetId, MacroSnapshot, getAllMacroSnapshots } from '../data/macroMarkets';

interface MacroMonitorWidgetProps {
  currentClock: number;
  onInspectAsset: (assetId: MacroAssetId) => void;
}

function buildSparklinePath(values: number[], width = 52, height = 18): { path: string; up: boolean } {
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

export const MacroMonitorWidget: React.FC<MacroMonitorWidgetProps> = ({
  currentClock,
  onInspectAsset,
}) => {
  // Recompute at 15-minute buckets so fast 1m ticks stay ultra-lightweight
  const clockBucket = Math.floor(currentClock / 900) * 900;
  const snapshots: MacroSnapshot[] = useMemo(
    () => getAllMacroSnapshots(clockBucket || currentClock),
    [clockBucket, currentClock]
  );

  return (
    <div className="macro-widget-box">
      <div className="macro-widget-header">
        <div className="macro-widget-title">
          <Globe size={13} />
          <span>彼时宏观与美股环境</span>
        </div>
        <button
          type="button"
          className="macro-expand-btn"
          onClick={() => onInspectAsset('NASDAQ')}
          title="打开宏观与跨市场历史图表"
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
              onClick={() => onInspectAsset(item.id)}
              title={`点击打开 ${item.name} 历史走势图`}
            >
              <div className="macro-row-left">
                <strong>{item.code}</strong>
                <small>{item.name}</small>
              </div>

              <svg width={52} height={18} className="macro-spark-svg">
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
    </div>
  );
};
