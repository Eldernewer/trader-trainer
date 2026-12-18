import React from 'react';
import {
  AlignJustify,
  ArrowDownRight,
  ArrowUpRight,
  Bell,
  GitCommitHorizontal,
  MessageSquarePlus,
  Minus,
  MousePointer,
  Square,
  Trash2,
  TrendingUp,
} from 'lucide-react';
import { DrawingToolMode } from './ChartPane';
import { useI18n } from '../i18n/I18nContext';

interface DrawingToolbarProps {
  activeTool: DrawingToolMode;
  onSelectTool: (tool: DrawingToolMode) => void;
  drawingCount: number;
  onClearAll: () => void;
  showTrajectories: boolean;
  onToggleTrajectories: () => void;
  trajectoryCount: number;
}

export const DrawingToolbar: React.FC<DrawingToolbarProps> = ({
  activeTool,
  onSelectTool,
  drawingCount,
  onClearAll,
  showTrajectories,
  onToggleTrajectories,
  trajectoryCount,
}) => {
  const { tr } = useI18n();

  const toggle = (tool: DrawingToolMode) => {
    onSelectTool(activeTool === tool ? 'CURSOR' : tool);
  };

  return (
    <aside
      className="drawing-left-rail"
      aria-label={tr('复盘划线工具栏', 'Chart Drawing Toolbar')}
    >
      <button
        type="button"
        className={`rail-tool-btn ${activeTool === 'CURSOR' ? 'active' : ''}`}
        onClick={() => onSelectTool('CURSOR')}
        title={tr('指针 / 拖拽编辑 (Esc)', 'Cursor / Select & Drag (Esc)')}
      >
        <MousePointer size={15} />
      </button>

      <span className="rail-divider" />

      <button
        type="button"
        className={`rail-tool-btn ${activeTool === 'TRENDLINE' ? 'active' : ''}`}
        onClick={() => toggle('TRENDLINE')}
        title={tr('趋势线 (跨周期同步)', 'Trendline (Synced across timeframes)')}
      >
        <TrendingUp size={15} />
      </button>

      <button
        type="button"
        className={`rail-tool-btn ${activeTool === 'HLINE' ? 'active' : ''}`}
        onClick={() => toggle('HLINE')}
        title={tr('水平支撑 / 阻力线', 'Horizontal Support / Resistance Line')}
      >
        <Minus size={15} />
      </button>

      <button
        type="button"
        className={`rail-tool-btn ${activeTool === 'ALERT_LINE' ? 'active-warn' : ''}`}
        onClick={() => toggle('ALERT_LINE')}
        title={tr('价格预警线 (触及自动暂停)', 'Price Alert Line (Auto-pauses on touch)')}
      >
        <Bell size={15} />
      </button>

      <span className="rail-divider" />

      <button
        type="button"
        className={`rail-tool-btn ${activeTool === 'RECT' ? 'active' : ''}`}
        onClick={() => toggle('RECT')}
        title={tr('矩形供需区 / 箱体 / OB', 'Rectangle Zone / Range / Order Block')}
      >
        <Square size={15} />
      </button>

      <button
        type="button"
        className={`rail-tool-btn ${activeTool === 'FIB' ? 'active' : ''}`}
        onClick={() => toggle('FIB')}
        title={tr('斐波那契回撤 (0.382 / 0.5 / 0.618)', 'Fibonacci Retracement (0.382 / 0.5 / 0.618)')}
      >
        <AlignJustify size={15} />
      </button>

      <button
        type="button"
        className={`rail-tool-btn ${activeTool === 'RR_LONG' ? 'active-up' : ''}`}
        onClick={() => toggle('RR_LONG')}
        title={tr('多头盈亏比计划框 (Long R:R)', 'Long Risk-Reward Tool (R:R)')}
      >
        <ArrowUpRight size={15} />
      </button>

      <button
        type="button"
        className={`rail-tool-btn ${activeTool === 'RR_SHORT' ? 'active-down' : ''}`}
        onClick={() => toggle('RR_SHORT')}
        title={tr('空头盈亏比计划框 (Short R:R)', 'Short Risk-Reward Tool (R:R)')}
      >
        <ArrowDownRight size={15} />
      </button>

      <button
        type="button"
        className={`rail-tool-btn ${activeTool === 'NOTE' ? 'active' : ''}`}
        onClick={() => toggle('NOTE')}
        title={tr('复盘文字标注 (点击图面写笔记)', 'Review Text Note (Click chart to annotate)')}
      >
        <MessageSquarePlus size={15} />
      </button>

      <span className="rail-divider" />

      <button
        type="button"
        className={`rail-tool-btn ${showTrajectories ? 'active-traj' : ''}`}
        onClick={onToggleTrajectories}
        title={tr(
          `成交轨迹连线 (${showTrajectories ? '已开启' : '已隐藏'} · ${trajectoryCount} 笔)`,
          `Trade Trajectories (${showTrajectories ? 'ON' : 'OFF'} · ${trajectoryCount})`
        )}
      >
        <GitCommitHorizontal size={15} />
        {trajectoryCount > 0 && <span className="rail-badge">{trajectoryCount}</span>}
      </button>

      {drawingCount > 0 && (
        <button
          type="button"
          className="rail-tool-btn rail-clear-btn"
          onClick={onClearAll}
          title={tr(`清空全部画线 (${drawingCount})`, `Clear All Drawings (${drawingCount})`)}
        >
          <Trash2 size={14} />
        </button>
      )}
    </aside>
  );
};
