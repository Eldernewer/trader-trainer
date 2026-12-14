import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ColorType,
  CrosshairMode,
  IChartApi,
  IPriceLine,
  ISeriesApi,
  LineStyle,
  Logical,
  SeriesMarker,
  Time,
  UTCTimestamp,
  createChart,
} from 'lightweight-charts';
import {
  LinePoint,
  buildTimeframeSeries,
  calculateEMA,
  calculateMA,
  getBucketTime,
  lowerBoundTime,
} from '../engine/aggregator';
import {
  Candle,
  DrawingItem,
  DrawingPoint,
  IndicatorConfig,
  LimitOrder,
  MacroEvent,
  Position,
  TIMEFRAME_LABELS,
  TIMEFRAME_SECONDS,
  Timeframe,
  TradeRecord,
} from '../types/trading';
import { formatPrice, tradeActionLabel } from '../utils/format';

export type DrawingToolMode = 'CURSOR' | 'HLINE' | 'ALERT_LINE' | 'TRENDLINE';

interface ChartPaneProps {
  paneId: string;
  timeframe: Timeframe;
  pinnedTimeframes: Timeframe[];
  onChangeTimeframe: (tf: Timeframe) => void;
  preWarmBars: Candle[];
  minuteBars: Candle[];
  currentClock: number;
  indicators: IndicatorConfig;
  position: Position | null;
  openOrders: LimitOrder[];
  trades: TradeRecord[];
  drawings: DrawingItem[];
  activeTool: DrawingToolMode;
  onAddDrawing: (item: DrawingItem) => void;
  onRemoveDrawing: (id: string) => void;
  onResetTool: () => void;
  macroEvents: MacroEvent[];
  calendarEnabled: boolean;
  focusRequest?: { time: number; seq: number } | null;
}

interface HoverLegend {
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
  changePct: number;
}

function timeToLogicalIndex(candles: Candle[], tf: Timeframe, targetTime: number): number | null {
  if (candles.length === 0) return null;
  const tfSec = TIMEFRAME_SECONDS[tf];
  const bucket = getBucketTime(targetTime, tf);
  const firstTime = candles[0].time;
  const lastTime = candles[candles.length - 1].time;

  if (bucket > lastTime) {
    return candles.length - 1 + (bucket - lastTime) / tfSec;
  }
  if (bucket < firstTime) {
    return -((firstTime - bucket) / tfSec);
  }
  const idx = lowerBoundTime(candles, bucket);
  return Math.min(candles.length - 1, idx);
}

function logicalIndexToTime(candles: Candle[], tf: Timeframe, logical: number): number | null {
  if (candles.length === 0) return null;
  const tfSec = TIMEFRAME_SECONDS[tf];
  const rounded = Math.round(logical);
  if (rounded >= 0 && rounded < candles.length) {
    return candles[rounded].time;
  }
  if (rounded >= candles.length) {
    const lastTime = candles[candles.length - 1].time;
    return lastTime + (rounded - (candles.length - 1)) * tfSec;
  }
  const firstTime = candles[0].time;
  return firstTime + rounded * tfSec;
}

export const ChartPane: React.FC<ChartPaneProps> = ({
  timeframe,
  pinnedTimeframes,
  onChangeTimeframe,
  preWarmBars,
  minuteBars,
  currentClock,
  indicators,
  position,
  openOrders,
  trades,
  drawings,
  activeTool,
  onAddDrawing,
  onRemoveDrawing,
  onResetTool,
  macroEvents,
  calendarEnabled,
  focusRequest,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const chartRef = useRef<IChartApi | null>(null);
  const candleSeriesRef = useRef<ISeriesApi<'Candlestick'> | null>(null);
  const volumeSeriesRef = useRef<ISeriesApi<'Histogram'> | null>(null);
  const maSeriesMapRef = useRef<Map<string, ISeriesApi<'Line'>>>(new Map());
  const priceLinesRef = useRef<IPriceLine[]>([]);
  const prevTimeframeRef = useRef<Timeframe | null>(null);

  const [hoverLegend, setHoverLegend] = useState<HoverLegend | null>(null);
  const [hoverMaValues, setHoverMaValues] = useState<Record<string, number> | null>(null);
  const [draftPoint, setDraftPoint] = useState<DrawingPoint | null>(null);
  const [cursorCoord, setCursorCoord] = useState<{ x: number; y: number } | null>(null);
  const [, setOverlayTick] = useState(0);

  // Build zero-lookahead candles for this timeframe
  const candles = useMemo(
    () => buildTimeframeSeries(timeframe, preWarmBars, minuteBars, currentClock),
    [timeframe, preWarmBars, minuteBars, currentClock]
  );

  const candlesRef = useRef<Candle[]>(candles);
  candlesRef.current = candles;

  // Precompute active MA/EMA series points so latest values are always available for the legend
  const computedMaMap = useMemo(() => {
    const map = new Map<string, LinePoint[]>();
    for (const ma of indicators.maList) {
      if (!ma.enabled) continue;
      const pts =
        ma.type === 'EMA' ? calculateEMA(candles, ma.period) : calculateMA(candles, ma.period);
      map.set(ma.id, pts);
    }
    return map;
  }, [candles, indicators.maList]);

  const latestLegend: HoverLegend | null = useMemo(() => {
    if (hoverLegend) return hoverLegend;
    const last = candles[candles.length - 1];
    if (!last) return null;
    const chg = last.open > 0 ? ((last.close - last.open) / last.open) * 100 : 0;
    return {
      open: last.open,
      high: last.high,
      low: last.low,
      close: last.close,
      volume: last.volume,
      changePct: chg,
    };
  }, [hoverLegend, candles]);

  const displayedMaValues = useMemo(() => {
    const out: { id: string; label: string; color: string; value: number | null }[] = [];
    for (const ma of indicators.maList) {
      if (!ma.enabled) continue;
      let val: number | null = null;
      if (hoverMaValues && hoverMaValues[ma.id] !== undefined) {
        val = hoverMaValues[ma.id];
      } else {
        const pts = computedMaMap.get(ma.id);
        if (pts && pts.length > 0) {
          val = pts[pts.length - 1].value;
        }
      }
      out.push({
        id: ma.id,
        label: `${ma.type}(${ma.period})`,
        color: ma.color,
        value: val,
      });
    }
    return out;
  }, [indicators.maList, hoverMaValues, computedMaMap]);

  // Trigger SVG overlay re-projection
  const refreshOverlay = useCallback(() => {
    setOverlayTick((v) => (v + 1) % 1000000);
  }, []);

  // Initialize Lightweight Chart instance once per pane
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const chart = createChart(el, {
      width: el.clientWidth,
      height: el.clientHeight,
      layout: {
        background: { type: ColorType.Solid, color: '#0b0e11' },
        textColor: '#848e9c',
        fontFamily: "-apple-system, BlinkMacSystemFont, 'Inter', 'Segoe UI', sans-serif",
        fontSize: 11,
      },
      grid: {
        vertLines: { color: '#161a1e' },
        horzLines: { color: '#161a1e' },
      },
      crosshair: {
        mode: CrosshairMode.Normal,
        vertLine: {
          color: '#474d57',
          width: 1,
          style: LineStyle.Dashed,
          labelBackgroundColor: '#2b3139',
        },
        horzLine: {
          color: '#474d57',
          width: 1,
          style: LineStyle.Dashed,
          labelBackgroundColor: '#2b3139',
        },
      },
      rightPriceScale: {
        borderColor: '#1e2329',
        scaleMargins: { top: 0.11, bottom: 0.22 },
      },
      timeScale: {
        borderColor: '#1e2329',
        timeVisible: true,
        secondsVisible: false,
        rightOffset: 10,
        barSpacing: 8,
      },
    });

    const candleSeries = chart.addCandlestickSeries({
      upColor: '#0ecb81',
      downColor: '#f6465d',
      borderUpColor: '#0ecb81',
      borderDownColor: '#f6465d',
      wickUpColor: '#0ecb81',
      wickDownColor: '#f6465d',
      priceFormat: { type: 'price', precision: 1, minMove: 0.1 },
    });

    const volumeSeries = chart.addHistogramSeries({
      priceFormat: { type: 'volume' },
      priceScaleId: 'vol_scale',
    });
    chart.priceScale('vol_scale').applyOptions({
      scaleMargins: { top: 0.82, bottom: 0 },
    });

    chartRef.current = chart;
    candleSeriesRef.current = candleSeries;
    volumeSeriesRef.current = volumeSeries;

    chart.subscribeCrosshairMove((param) => {
      if (!param.time || !param.point) {
        setHoverLegend(null);
        setHoverMaValues(null);
        return;
      }
      const data = param.seriesData.get(candleSeries) as
        | { open: number; high: number; low: number; close: number }
        | undefined;
      const volData = param.seriesData.get(volumeSeries) as { value: number } | undefined;
      if (data) {
        const chg = data.open > 0 ? ((data.close - data.open) / data.open) * 100 : 0;
        setHoverLegend({
          open: data.open,
          high: data.high,
          low: data.low,
          close: data.close,
          volume: volData?.value ?? 0,
          changePct: chg,
        });
      }

      const maHovered: Record<string, number> = {};
      for (const [id, series] of maSeriesMapRef.current.entries()) {
        const pt = param.seriesData.get(series) as { value?: number } | undefined;
        if (pt && typeof pt.value === 'number') {
          maHovered[id] = pt.value;
        }
      }
      setHoverMaValues(maHovered);
    });

    chart.timeScale().subscribeVisibleLogicalRangeChange(() => {
      refreshOverlay();
    });

    const ro = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const { width, height } = entry.contentRect;
        if (width > 0 && height > 0) {
          chart.applyOptions({ width, height });
          refreshOverlay();
        }
      }
    });
    ro.observe(el);

    return () => {
      ro.disconnect();
      maSeriesMapRef.current.clear();
      priceLinesRef.current = [];
      chart.remove();
      chartRef.current = null;
      candleSeriesRef.current = null;
      volumeSeriesRef.current = null;
    };
  }, [refreshOverlay]);

  // Update Candlestick, Volume, and MA/EMA data
  useEffect(() => {
    const chart = chartRef.current;
    const candleSeries = candleSeriesRef.current;
    const volumeSeries = volumeSeriesRef.current;
    if (!chart || !candleSeries || !volumeSeries) return;

    const chartCandles = candles.map((c) => ({
      time: c.time as UTCTimestamp,
      open: c.open,
      high: c.high,
      low: c.low,
      close: c.close,
    }));

    candleSeries.setData(chartCandles);

    if (indicators.showVolume) {
      volumeSeries.setData(
        candles.map((c) => ({
          time: c.time as UTCTimestamp,
          value: c.volume,
          color: c.close >= c.open ? 'rgba(14, 203, 129, 0.35)' : 'rgba(246, 70, 93, 0.35)',
        }))
      );
    } else {
      volumeSeries.setData([]);
    }

    // Sync MA / EMA series
    const showAxisLabels = indicators.showAxisLabels ?? true;
    const activeIds = new Set(indicators.maList.filter((m) => m.enabled).map((m) => m.id));
    for (const [id, s] of maSeriesMapRef.current.entries()) {
      if (!activeIds.has(id)) {
        chart.removeSeries(s);
        maSeriesMapRef.current.delete(id);
      }
    }

    for (const ma of indicators.maList) {
      if (!ma.enabled) continue;
      const labelTitle = `${ma.type}${ma.period}`;
      let lineSeries = maSeriesMapRef.current.get(ma.id);
      if (!lineSeries) {
        lineSeries = chart.addLineSeries({
          color: ma.color,
          lineWidth: 1,
          priceLineVisible: false,
          lastValueVisible: showAxisLabels,
          title: showAxisLabels ? labelTitle : '',
          crosshairMarkerVisible: false,
          priceFormat: { type: 'price', precision: 1, minMove: 0.1 },
        });
        maSeriesMapRef.current.set(ma.id, lineSeries);
      } else {
        lineSeries.applyOptions({
          color: ma.color,
          lastValueVisible: showAxisLabels,
          title: showAxisLabels ? labelTitle : '',
        });
      }

      const pts = computedMaMap.get(ma.id) ?? [];
      lineSeries.setData(
        pts.map((p) => ({
          time: p.time as UTCTimestamp,
          value: p.value,
        }))
      );
    }

    // Set clean initial visible window on timeframe change
    if (prevTimeframeRef.current !== timeframe && candles.length > 0) {
      prevTimeframeRef.current = timeframe;
      const total = candles.length;
      chart.timeScale().setVisibleLogicalRange({
        from: Math.max(0, total - 110),
        to: total + 10,
      });
    }

    refreshOverlay();
  }, [candles, indicators, computedMaMap, timeframe, refreshOverlay]);

  // Render B/S Trade Markers & Macro Event Markers
  useEffect(() => {
    const candleSeries = candleSeriesRef.current;
    if (!candleSeries) return;

    const markers: SeriesMarker<Time>[] = [];
    const minCandleTime = candles[0]?.time ?? 0;

    for (const tr of trades) {
      if (tr.time > currentClock) continue;
      const bucket = getBucketTime(Math.max(minCandleTime, tr.time - 1), timeframe);
      const isBuy = tr.side === 'LONG';
      const label = tradeActionLabel(tr.action, tr.side);
      markers.push({
        time: bucket as UTCTimestamp,
        position: isBuy ? 'belowBar' : 'aboveBar',
        color: tr.action === 'LIQUIDATION' ? '#f97316' : isBuy ? '#0ecb81' : '#f6465d',
        shape: isBuy ? 'arrowUp' : 'arrowDown',
        text: `${label} @${formatPrice(tr.price)}`,
      });
    }

    if (calendarEnabled) {
      for (const ev of macroEvents) {
        if (ev.time <= currentClock && ev.time >= minCandleTime) {
          const bucket = getBucketTime(ev.time, timeframe);
          markers.push({
            time: bucket as UTCTimestamp,
            position: 'aboveBar',
            color: '#f59e0b',
            shape: 'circle',
            text: `${ev.category}`,
          });
        }
      }
    }

    markers.sort((a, b) => Number(a.time) - Number(b.time));
    candleSeries.setMarkers(markers);
  }, [trades, macroEvents, calendarEnabled, currentClock, timeframe, candles]);

  // Render Position, TP/SL, Open Limit Orders, and Horizontal Line Drawings as PriceLines
  useEffect(() => {
    const candleSeries = candleSeriesRef.current;
    if (!candleSeries) return;

    for (const pl of priceLinesRef.current) {
      candleSeries.removePriceLine(pl);
    }
    priceLinesRef.current = [];

    const addLine = (opts: Parameters<ISeriesApi<'Candlestick'>['createPriceLine']>[0]) => {
      priceLinesRef.current.push(candleSeries.createPriceLine(opts));
    };

    if (position) {
      const isLong = position.side === 'LONG';
      addLine({
        price: position.entryPrice,
        color: isLong ? '#0ecb81' : '#f6465d',
        lineWidth: 2,
        lineStyle: LineStyle.Solid,
        axisLabelVisible: true,
        title: `${isLong ? '多仓' : '空仓'} ${position.size} BTC`,
      });

      if (position.takeProfit && position.takeProfit > 0) {
        addLine({
          price: position.takeProfit,
          color: '#10b981',
          lineWidth: 1,
          lineStyle: LineStyle.Dashed,
          axisLabelVisible: true,
          title: `止盈 TP`,
        });
      }

      if (position.stopLoss && position.stopLoss > 0) {
        addLine({
          price: position.stopLoss,
          color: '#ef4444',
          lineWidth: 1,
          lineStyle: LineStyle.Dashed,
          axisLabelVisible: true,
          title: `止损 SL`,
        });
      }

      if (position.liquidationPrice > 0) {
        addLine({
          price: position.liquidationPrice,
          color: '#f97316',
          lineWidth: 1,
          lineStyle: LineStyle.Dotted,
          axisLabelVisible: true,
          title: `强平(${position.marginMode === 'CROSS' ? '全仓' : '逐仓'})`,
        });
      }
    }

    for (const ord of openOrders) {
      const actionText = ord.reduceOnly
        ? `限价平${ord.side === 'SHORT' ? '多' : '空'}`
        : `限价${ord.side === 'LONG' ? '买多' : '卖空'}`;
      addLine({
        price: ord.price,
        color: ord.reduceOnly ? '#f0b90b' : ord.side === 'LONG' ? '#38bdf8' : '#fb7185',
        lineWidth: 1,
        lineStyle: LineStyle.LargeDashed,
        axisLabelVisible: true,
        title: `${actionText} ${ord.size}`,
      });
    }

    for (const d of drawings) {
      if (d.type === 'hline' && d.points[0]) {
        addLine({
          price: d.points[0].price,
          color: d.isAlert ? (d.alertTriggered ? '#6b7280' : '#f59e0b') : d.color,
          lineWidth: 1,
          lineStyle: d.isAlert ? LineStyle.Dashed : LineStyle.Solid,
          axisLabelVisible: true,
          title: d.isAlert ? (d.alertTriggered ? '预警(已触发)' : '预警线') : '支撑/阻力',
        });
      }
    }
  }, [position, openOrders, drawings]);

  // Focus jump when user clicks a historical trade row
  useEffect(() => {
    if (!focusRequest || !chartRef.current || candles.length === 0) return;
    const logical = timeToLogicalIndex(candles, timeframe, focusRequest.time);
    if (logical !== null) {
      chartRef.current.timeScale().setVisibleLogicalRange({
        from: Math.max(0, logical - 45),
        to: logical + 25,
      });
    }
  }, [focusRequest, candles, timeframe]);

  // Clear draft trendline point if user switches back to CURSOR
  useEffect(() => {
    if (activeTool !== 'TRENDLINE') {
      setDraftPoint(null);
    }
  }, [activeTool]);

  // Handle drawing clicks on the SVG interaction layer
  const handleOverlayClick = (e: React.MouseEvent<SVGSVGElement>) => {
    if (activeTool === 'CURSOR') return;
    const chart = chartRef.current;
    const candleSeries = candleSeriesRef.current;
    const el = containerRef.current;
    if (!chart || !candleSeries || !el) return;

    const rect = el.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    const price = candleSeries.coordinateToPrice(y);
    if (price === null || price <= 0) return;

    const logical = chart.timeScale().coordinateToLogical(x);
    const clickedTime =
      logical !== null ? logicalIndexToTime(candlesRef.current, timeframe, logical) : currentClock;
    if (!clickedTime) return;

    if (activeTool === 'HLINE' || activeTool === 'ALERT_LINE') {
      onAddDrawing({
        id: `drw_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
        type: 'hline',
        points: [{ time: clickedTime, price: Number(price.toFixed(1)) }],
        color: activeTool === 'ALERT_LINE' ? '#f59e0b' : '#a855f7',
        isAlert: activeTool === 'ALERT_LINE',
        alertTriggered: false,
      });
      onResetTool();
      return;
    }

    if (activeTool === 'TRENDLINE') {
      const pt: DrawingPoint = { time: clickedTime, price: Number(price.toFixed(1)) };
      if (!draftPoint) {
        setDraftPoint(pt);
        setCursorCoord({ x, y });
      } else {
        onAddDrawing({
          id: `drw_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
          points: [draftPoint, pt],
          type: 'trendline',
          color: '#38bdf8',
        });
        setDraftPoint(null);
        onResetTool();
      }
    }
  };

  const handleOverlayMouseMove = (e: React.MouseEvent<SVGSVGElement>) => {
    if (activeTool === 'TRENDLINE' && draftPoint && containerRef.current) {
      const rect = containerRef.current.getBoundingClientRect();
      setCursorCoord({ x: e.clientX - rect.left, y: e.clientY - rect.top });
    }
  };

  // Project trendlines & delete handles onto SVG coordinates
  const projectedTrendlines = useMemo(() => {
    const chart = chartRef.current;
    const candleSeries = candleSeriesRef.current;
    if (!chart || !candleSeries || candles.length === 0) return [];

    const out: {
      id: string;
      x1: number;
      y1: number;
      x2: number;
      y2: number;
      color: string;
    }[] = [];

    for (const d of drawings) {
      if (d.type !== 'trendline' || d.points.length < 2) continue;
      const l1 = timeToLogicalIndex(candles, timeframe, d.points[0].time);
      const l2 = timeToLogicalIndex(candles, timeframe, d.points[1].time);
      if (l1 === null || l2 === null) continue;
      const x1 = chart.timeScale().logicalToCoordinate(l1 as Logical);
      const x2 = chart.timeScale().logicalToCoordinate(l2 as Logical);
      const y1 = candleSeries.priceToCoordinate(d.points[0].price);
      const y2 = candleSeries.priceToCoordinate(d.points[1].price);
      if (x1 === null || x2 === null || y1 === null || y2 === null) continue;
      out.push({ id: d.id, x1, y1, x2, y2, color: d.color });
    }
    return out;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [drawings, candles, timeframe, hoverLegend, cursorCoord, position]);

  const draftStartCoord = useMemo(() => {
    if (!draftPoint || !chartRef.current || !candleSeriesRef.current) return null;
    const l = timeToLogicalIndex(candles, timeframe, draftPoint.time);
    if (l === null) return null;
    const x = chartRef.current.timeScale().logicalToCoordinate(l as Logical);
    const y = candleSeriesRef.current.priceToCoordinate(draftPoint.price);
    if (x === null || y === null) return null;
    return { x, y };
  }, [draftPoint, candles, timeframe]);

  const visibleTabs = useMemo(() => {
    const set = new Set<Timeframe>(pinnedTimeframes);
    set.add(timeframe);
    return (['5m', '15m', '1h', '4h', '1d', '1w'] as Timeframe[]).filter((t) => set.has(t));
  }, [pinnedTimeframes, timeframe]);

  return (
    <div
      className="chart-pane-wrapper"
      onWheel={refreshOverlay}
      onMouseMove={refreshOverlay}
    >
      {/* Pane Top Strip: Timeframe Selector */}
      <div className="chart-pane-header">
        <div className="tf-tabs">
          {visibleTabs.map((tf) => (
            <button
              key={tf}
              className={`tf-tab ${tf === timeframe ? 'active' : ''}`}
              onClick={() => onChangeTimeframe(tf)}
            >
              {TIMEFRAME_LABELS[tf]}
            </button>
          ))}
        </div>
      </div>

      {/* Chart Canvas + Floating OHLCV / EMA Values Overlay + SVG Synced Trendlines */}
      <div className="chart-canvas-stage">
        <div className="chart-floating-legend">
          {latestLegend && (
            <div className="ohlc-legend">
              <span>
                开 <b>{formatPrice(latestLegend.open)}</b>
              </span>
              <span>
                高 <b>{formatPrice(latestLegend.high)}</b>
              </span>
              <span>
                低 <b>{formatPrice(latestLegend.low)}</b>
              </span>
              <span>
                收{' '}
                <b className={latestLegend.changePct >= 0 ? 'text-up' : 'text-down'}>
                  {formatPrice(latestLegend.close)}
                </b>
              </span>
              <span className={latestLegend.changePct >= 0 ? 'text-up' : 'text-down'}>
                ({latestLegend.changePct >= 0 ? '+' : ''}
                {latestLegend.changePct.toFixed(2)}%)
              </span>
              <span>
                量 <b>{latestLegend.volume.toFixed(1)}</b>
              </span>
            </div>
          )}

          {displayedMaValues.length > 0 && (
            <div className="ma-values-row">
              {displayedMaValues.map((m) => (
                <span key={m.id} style={{ color: m.color }}>
                  {m.label}: <b>{m.value !== null ? formatPrice(m.value) : '--'}</b>
                </span>
              ))}
            </div>
          )}
        </div>

        <div ref={containerRef} className="lw-chart-container" />

        <svg
          className={`drawing-svg-overlay ${activeTool !== 'CURSOR' ? 'drawing-active' : ''}`}
          onClick={handleOverlayClick}
          onMouseMove={handleOverlayMouseMove}
        >
          {projectedTrendlines.map((tl) => (
            <g key={tl.id} className="trendline-group">
              <line
                x1={tl.x1}
                y1={tl.y1}
                x2={tl.x2}
                y2={tl.y2}
                stroke={tl.color}
                strokeWidth={2}
              />
              <circle cx={tl.x1} cy={tl.y1} r={3.5} fill={tl.color} />
              <circle cx={tl.x2} cy={tl.y2} r={3.5} fill={tl.color} />
              <g
                className="drawing-delete-btn"
                transform={`translate(${(tl.x1 + tl.x2) / 2}, ${(tl.y1 + tl.y2) / 2 - 10})`}
                onClick={(ev) => {
                  ev.stopPropagation();
                  onRemoveDrawing(tl.id);
                }}
              >
                <rect x={-9} y={-9} width={18} height={18} rx={4} fill="#1e2329" stroke="#474d57" />
                <text x={0} y={4} textAnchor="middle" fill="#eaecef" fontSize={11}>
                  ×
                </text>
              </g>
            </g>
          ))}

          {draftStartCoord && cursorCoord && (
            <g>
              <line
                x1={draftStartCoord.x}
                y1={draftStartCoord.y}
                x2={cursorCoord.x}
                y2={cursorCoord.y}
                stroke="#38bdf8"
                strokeWidth={1.5}
                strokeDasharray="4 4"
              />
              <circle cx={draftStartCoord.x} cy={draftStartCoord.y} r={4} fill="#38bdf8" />
            </g>
          )}
        </svg>

        {activeTool !== 'CURSOR' && (
          <div className="drawing-hint-pill">
            {activeTool === 'HLINE' && '点击图表任意位置放置「水平支撑/阻力线」'}
            {activeTool === 'ALERT_LINE' && '点击图表放置「价格预警线」（回放触及将自动暂停）'}
            {activeTool === 'TRENDLINE' &&
              (draftPoint ? '点击第二个锚点完成「趋势线」绘制' : '点击第一个锚点开始绘制「趋势线」')}
            <button onClick={onResetTool}>取消 (Esc)</button>
          </div>
        )}
      </div>
    </div>
  );
};
