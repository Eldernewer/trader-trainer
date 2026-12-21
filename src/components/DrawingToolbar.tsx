import React, { useState } from 'react';
import {
  AlignJustify,
  ArrowDownRight,
  ArrowUpRight,
  Bell,
  GitCommitHorizontal,
  Magnet,
  MessageSquarePlus,
  Minus,
  MousePointer,
  Ruler,
  Square,
  Trash2,
  TrendingUp,
} from 'lucide-react';
import { DrawingToolMode, TradeTrajectoryMode } from './ChartPane';
import { MagnetMode } from '../utils/chartInteraction';
import { useI18n } from '../i18n/I18nContext';

interface DrawingToolbarProps {
  activeTool: DrawingToolMode;
  onSelectTool: (tool: DrawingToolMode) => void;
  drawingCount: number;
  onClearAll: () => void;
  magnetMode: MagnetMode;
  effectiveMagnetMode: MagnetMode;
  onCycleMagnetMode: () => void;
  trajectoryMode: TradeTrajectoryMode;
  onToggleTrajectories: () => void;
  trajectoryCount: number;
}

interface HoverTipState {
  label: string;
  desc: string;
  x: number;
  y: number;
  below: boolean;
}

export const DrawingToolbar: React.FC<DrawingToolbarProps> = ({
  activeTool,
  onSelectTool,
  drawingCount,
  onClearAll,
  magnetMode,
  effectiveMagnetMode,
  onCycleMagnetMode,
  trajectoryMode,
  onToggleTrajectories,
  trajectoryCount,
}) => {
  const { tr } = useI18n();
  const [hoverTip, setHoverTip] = useState<HoverTipState | null>(null);

  const toggle = (tool: DrawingToolMode) => {
    onSelectTool(activeTool === tool ? 'CURSOR' : tool);
  };

  const showTip = (
    e: React.MouseEvent<HTMLButtonElement> | React.FocusEvent<HTMLButtonElement>,
    label: string,
    desc: string
  ) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const isMobileRail = window.innerWidth <= 900;
    if (isMobileRail) {
      setHoverTip({
        label,
        desc,
        x: Math.min(window.innerWidth - 90, Math.max(90, rect.left + rect.width / 2)),
        y: rect.bottom + 8,
        below: true,
      });
    } else {
      setHoverTip({
        label,
        desc,
        x: rect.right + 10,
        y: rect.top + rect.height / 2,
        below: false,
      });
    }
  };

  const hideTip = () => setHoverTip(null);

  const bindTip = (label: string, desc: string) => ({
    onMouseEnter: (e: React.MouseEvent<HTMLButtonElement>) => showTip(e, label, desc),
    onFocus: (e: React.FocusEvent<HTMLButtonElement>) => showTip(e, label, desc),
    onMouseLeave: hideTip,
    onBlur: hideTip,
    'aria-label': `${label} — ${desc}`,
  });

  return (
    <aside
      className="drawing-left-rail"
      aria-label={tr('复盘划线工具栏', 'Chart Drawing Toolbar')}
      onScroll={hideTip}
    >
      <button
        type="button"
        className={`rail-tool-btn ${activeTool === 'CURSOR' ? 'active' : ''}`}
        onClick={() => onSelectTool('CURSOR')}
        {...bindTip(
          tr('选择指针', 'Cursor'),
          tr('选择、拖动或编辑画线 (Esc)', 'Select, drag, or edit drawings (Esc)')
        )}
      >
        <MousePointer size={15} />
      </button>

      <span className="rail-divider" />

      <button
        type="button"
        className={`rail-tool-btn ${activeTool === 'TRENDLINE' ? 'active' : ''}`}
        onClick={() => toggle('TRENDLINE')}
        {...bindTip(
          tr('趋势线', 'Trendline'),
          tr('两点绘制跨周期同步趋势线', 'Two-point synced trendline across timeframes')
        )}
      >
        <TrendingUp size={15} />
      </button>

      <button
        type="button"
        className={`rail-tool-btn ${activeTool === 'HLINE' ? 'active' : ''}`}
        onClick={() => toggle('HLINE')}
        {...bindTip(
          tr('水平支撑 / 阻力', 'Horizontal S/R'),
          tr('标记关键支撑与压力位，支持上下拖动', 'Mark key support & resistance levels')
        )}
      >
        <Minus size={15} />
      </button>

      <button
        type="button"
        className={`rail-tool-btn ${activeTool === 'ALERT_LINE' ? 'active-warn' : ''}`}
        onClick={() => toggle('ALERT_LINE')}
        {...bindTip(
          tr('价格预警线', 'Price Alert'),
          tr('回放触及该价位时自动暂停', 'Auto-pauses replay when price touches line')
        )}
      >
        <Bell size={15} />
      </button>

      <span className="rail-divider" />

      <button
        type="button"
        className={`rail-tool-btn ${activeTool === 'RECT' ? 'active' : ''}`}
        onClick={() => toggle('RECT')}
        {...bindTip(
          tr('矩形供需区 / 箱体', 'Rectangle Zone'),
          tr('绘制箱体、订单块 (OB) 或供需区域', 'Draw ranges, Order Blocks, or supply/demand zones')
        )}
      >
        <Square size={15} />
      </button>

      <button
        type="button"
        className={`rail-tool-btn ${activeTool === 'FIB' ? 'active' : ''}`}
        onClick={() => toggle('FIB')}
        {...bindTip(
          tr('斐波那契回撤', 'Fibonacci Retracement'),
          tr('标出 0.382 / 0.5 / 0.618 黄金回撤位', 'Plot 0.382 / 0.5 / 0.618 retracement levels')
        )}
      >
        <AlignJustify size={15} />
      </button>

      <button
        type="button"
        className={`rail-tool-btn ${activeTool === 'RR_LONG' ? 'active-up' : ''}`}
        onClick={() => toggle('RR_LONG')}
        {...bindTip(
          tr('多头盈亏比 (Long R:R)', 'Long Position (R:R)'),
          tr('规划做多入场/止盈/止损并一键填单', 'Plan Long entry/TP/SL and one-click fill order')
        )}
      >
        <ArrowUpRight size={15} />
      </button>

      <button
        type="button"
        className={`rail-tool-btn ${activeTool === 'RR_SHORT' ? 'active-down' : ''}`}
        onClick={() => toggle('RR_SHORT')}
        {...bindTip(
          tr('空头盈亏比 (Short R:R)', 'Short Position (R:R)'),
          tr('规划做空入场/止盈/止损并一键填单', 'Plan Short entry/TP/SL and one-click fill order')
        )}
      >
        <ArrowDownRight size={15} />
      </button>

      <button
        type="button"
        className={`rail-tool-btn ${activeTool === 'NOTE' ? 'active' : ''}`}
        onClick={() => toggle('NOTE')}
        {...bindTip(
          tr('复盘文字标注', 'Review Note'),
          tr('点击图面记录复盘笔记，双击随时修改', 'Pin text notes on the chart (double-click to edit)')
        )}
      >
        <MessageSquarePlus size={15} />
      </button>

      <button
        type="button"
        className={`rail-tool-btn ${activeTool === 'RULER' ? 'active' : ''}`}
        onClick={() => toggle('RULER')}
        {...bindTip(
          tr('测距尺 (Shift + 点击拖动)', 'Measure Ruler (Shift + Drag)'),
          tr(
            '量取涨跌幅、点数与 K 线时长（指针模式下按住 Shift 点击拖动也可随时测距）',
            'Measure price change, % & bar duration (or hold Shift + click/drag anytime)'
          )
        )}
      >
        <Ruler size={15} />
      </button>

      <span className="rail-divider" />

      <button
        type="button"
        className={`rail-tool-btn ${
          effectiveMagnetMode === 'STRONG'
            ? 'active-magnet-strong'
            : effectiveMagnetMode === 'WEAK'
              ? 'active-magnet-weak'
              : ''
        }`}
        onClick={onCycleMagnetMode}
        {...bindTip(
          magnetMode === 'OFF'
            ? tr('磁铁吸附 · 关闭', 'Magnet Mode · Off')
            : magnetMode === 'WEAK'
              ? tr('弱磁铁 · 15px 吸附', 'Weak Magnet · 15px Snap')
              : tr('强磁铁 · 强制吸附', 'Strong Magnet · Always Snap'),
          magnetMode === 'OFF'
            ? tr(
                '画线靠近 K 线高低点自动吸附（点击切弱磁铁，或随时按住 ⌘/Ctrl 临时吸附）',
                'Snap drawings to candle OHLC (click for Weak, or hold ⌘/Ctrl to snap temporarily)'
              )
            : magnetMode === 'WEAK'
              ? tr(
                  '靠近 K 线 O/H/L/C 自动吸齐，远离保持自由（点击切强磁铁，按住 ⌘/Ctrl 临时关闭）',
                  'Snaps within 15px of candle OHLC (click for Strong, hold ⌘/Ctrl to bypass)'
                )
              : tr(
                  '始终吸附到当前 K 线最近的 O/H/L/C（点击关闭，按住 ⌘/Ctrl 临时关闭）',
                  'Always snaps to nearest candle OHLC (click to turn off, hold ⌘/Ctrl to bypass)'
                )
        )}
      >
        <Magnet size={15} />
        {effectiveMagnetMode !== 'OFF' && (
          <span className="rail-badge">{effectiveMagnetMode === 'STRONG' ? 'S' : 'W'}</span>
        )}
      </button>

      <button
        type="button"
        className={`rail-tool-btn ${
          trajectoryMode === 'ALL'
            ? 'active-traj'
            : trajectoryMode === 'HOVER'
              ? 'active-traj-hover'
              : ''
        }`}
        onClick={onToggleTrajectories}
        {...bindTip(
          trajectoryMode === 'ALL'
            ? tr('成交轨迹 · 全部显示', 'Trade Trajectories · All Badges')
            : trajectoryMode === 'HOVER'
              ? tr('成交轨迹 · 极简悬停', 'Trade Trajectories · Hover-Only')
              : tr('成交轨迹 · 已隐藏', 'Trade Trajectories · Hidden'),
          trajectoryMode === 'ALL'
            ? tr(
                `自动避让显示全部盈亏标签 (${trajectoryCount} 笔)，点击切为极简悬停`,
                `Auto-avoiding PnL badges (${trajectoryCount} trades) — click for hover-only`
              )
            : trajectoryMode === 'HOVER'
              ? tr(
                  `仅显示轨迹连线，悬停 K 线或轨迹浮现盈亏 (${trajectoryCount} 笔)，点击隐藏`,
                  `Minimal path only; hover candle/path for PnL (${trajectoryCount} trades) — click to hide`
                )
              : tr(
                  `已隐藏全部成交轨迹 (${trajectoryCount} 笔)，点击开启`,
                  `All trade trajectories hidden (${trajectoryCount} trades) — click to show`
                )
        )}
      >
        <GitCommitHorizontal size={15} />
        {trajectoryCount > 0 && <span className="rail-badge">{trajectoryCount}</span>}
      </button>

      {drawingCount > 0 && (
        <button
          type="button"
          className="rail-tool-btn rail-clear-btn"
          onClick={() => {
            hideTip();
            onClearAll();
          }}
          {...bindTip(
            tr('清空全部画线', 'Clear All Drawings'),
            tr(`移除当前图上全部 ${drawingCount} 处画线与标注`, `Remove all ${drawingCount} drawings & notes`)
          )}
        >
          <Trash2 size={14} />
        </button>
      )}

      {/* Instant Unclipped Swiss Precision Hover Tooltip */}
      {hoverTip && (
        <div
          className={`rail-hover-tooltip ${hoverTip.below ? 'below' : ''}`}
          style={{ left: `${hoverTip.x}px`, top: `${hoverTip.y}px` }}
          role="tooltip"
        >
          <div className="rail-tip-title">{hoverTip.label}</div>
          <div className="rail-tip-desc">{hoverTip.desc}</div>
        </div>
      )}
    </aside>
  );
};
