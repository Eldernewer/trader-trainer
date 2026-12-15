import React, { useCallback, useEffect, useState } from 'react';
import { Cloud, RefreshCw, ShieldCheck, Trophy, X } from 'lucide-react';
import {
  LeaderboardEntry,
  LeaderboardModeFilter,
  LeaderboardSort,
  LeaderboardStorageSource,
  fetchLeaderboard,
} from '../data/leaderboardService';
import { SCENARIO_PRESETS } from '../data/scenarios';
import { formatPct, formatShortUTC } from '../utils/format';

interface LeaderboardModalProps {
  highlightSessionId?: string;
  onClose: () => void;
}

export const LeaderboardModal: React.FC<LeaderboardModalProps> = ({
  highlightSessionId,
  onClose,
}) => {
  const [mode, setMode] = useState<LeaderboardModeFilter>('ALL');
  const [scenarioId, setScenarioId] = useState<string>('');
  const [sortBy, setSortBy] = useState<LeaderboardSort>('return');
  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);
  const [totalCount, setTotalCount] = useState<number>(0);
  const [storage, setStorage] = useState<LeaderboardStorageSource>('postgres');
  const [loading, setLoading] = useState<boolean>(true);

  const loadBoard = useCallback(async () => {
    setLoading(true);
    const res = await fetchLeaderboard({
      mode,
      scenarioId: mode === 'SCENARIO' ? scenarioId : undefined,
      sort: sortBy,
      limit: 50,
    });
    setEntries(res.entries);
    setTotalCount(res.totalCount);
    setStorage(res.storage);
    setLoading(false);
  }, [mode, scenarioId, sortBy]);

  useEffect(() => {
    void loadBoard();
  }, [loadBoard]);

  const storageLabel =
    storage === 'postgres'
      ? '云端全网实时榜 (Neon Postgres)'
      : storage === 'redis'
        ? '云端全网实时榜 (Redis)'
        : storage === 'memory'
          ? '云端临时榜（请在 Vercel 控制台绑定 Neon 数据库持久化）'
          : '本地预览榜（部署至 Vercel 后全网互通）';

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="leaderboard-modal" onClick={(e) => e.stopPropagation()}>
        <div className="settlement-header">
          <div className="settlement-title">
            <Trophy size={20} />
            <div>
              <h2>Trader Trainer 全网排行榜</h2>
              <span>
                <Cloud size={11} style={{ verticalAlign: 'middle', marginRight: 4 }} />
                {storageLabel} · 共 {totalCount} 条上榜成绩
              </span>
            </div>
          </div>
          <div className="lb-header-right">
            <button
              type="button"
              className="lb-refresh-btn"
              onClick={() => void loadBoard()}
              disabled={loading}
            >
              <RefreshCw size={13} className={loading ? 'spin' : ''} /> 刷新
            </button>
            <button className="icon-close-btn" onClick={onClose} title="关闭排行榜">
              <X size={18} />
            </button>
          </div>
        </div>

        {/* Filters & Sort Controls */}
        <div className="lb-controls-row">
          <div className="lb-filter-pills">
            <button
              type="button"
              className={mode === 'ALL' ? 'active' : ''}
              onClick={() => setMode('ALL')}
            >
              全部榜单
            </button>
            <button
              type="button"
              className={mode === 'RANDOM' ? 'active' : ''}
              onClick={() => setMode('RANDOM')}
            >
              随机行情榜
            </button>
            <button
              type="button"
              className={mode === 'SCENARIO' ? 'active' : ''}
              onClick={() => setMode('SCENARIO')}
            >
              经典战役榜
            </button>

            {mode === 'SCENARIO' && (
              <select
                className="lb-scenario-select"
                value={scenarioId}
                onChange={(e) => setScenarioId(e.target.value)}
              >
                <option value="">全部经典战役</option>
                {SCENARIO_PRESETS.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.title}
                  </option>
                ))}
              </select>
            )}
          </div>

          <div className="lb-sort-pills">
            <button
              type="button"
              className={sortBy === 'return' ? 'active' : ''}
              onClick={() => setSortBy('return')}
            >
              按收益率
            </button>
            <button
              type="button"
              className={sortBy === 'calmar' ? 'active' : ''}
              onClick={() => setSortBy('calmar')}
              title="按「收益率 / 最大回撤」排序，奖励低回撤稳健交易"
            >
              <ShieldCheck size={12} /> 按稳健度 (收益/回撤)
            </button>
          </div>
        </div>

        {/* Ranking Table */}
        <div className="lb-table-scroll">
          {loading ? (
            <div className="table-empty">正在拉取最新排行榜数据...</div>
          ) : entries.length === 0 ? (
            <div className="table-empty">
              该分类暂无上榜成绩，完成一局训练并在结算页提交用户名即可抢占榜首！
            </div>
          ) : (
            <table className="terminal-table lb-table">
              <thead>
                <tr>
                  <th style={{ width: 56 }}>排名</th>
                  <th>交易员</th>
                  <th>训练场次 / 模式</th>
                  <th>总收益率</th>
                  <th>最大回撤</th>
                  <th>稳健度</th>
                  <th>胜率 (平仓数)</th>
                  <th>盈亏比</th>
                  <th>提交时间</th>
                </tr>
              </thead>
              <tbody>
                {entries.map((item, idx) => {
                  const rank = idx + 1;
                  const isMine = highlightSessionId && item.id === highlightSessionId;
                  return (
                    <tr key={item.id} className={isMine ? 'lb-my-row' : ''}>
                      <td>
                        <span className={`rank-badge rank-${rank <= 3 ? rank : 'other'}`}>
                          {rank === 1 ? '🥇' : rank === 2 ? '🥈' : rank === 3 ? '🥉' : `#${rank}`}
                        </span>
                      </td>
                      <td>
                        <strong className="lb-username">{item.username}</strong>
                        {isMine && <span className="lb-mine-tag">本局</span>}
                      </td>
                      <td>
                        <div className="lb-session-cell">
                          <span className={`lb-mode-pill ${item.mode.toLowerCase()}`}>
                            {item.mode === 'SCENARIO' ? '战役' : '随机'}
                          </span>
                          <span>{item.sessionLabel}</span>
                        </div>
                      </td>
                      <td className={item.returnPct >= 0 ? 'text-up' : 'text-down'}>
                        <b>{formatPct(item.returnPct)}</b>
                      </td>
                      <td className="text-down">-{item.maxDrawdownPct.toFixed(2)}%</td>
                      <td className="text-warn">{item.calmarScore.toFixed(2)}</td>
                      <td>
                        {item.winRatePct.toFixed(1)}% ({item.closedTradeCount}笔)
                      </td>
                      <td>{item.payoffRatio > 0 ? `${item.payoffRatio.toFixed(2)}:1` : '--'}</td>
                      <td className="lb-time-cell">
                        {formatShortUTC(Math.floor(item.submittedAt / 1000))}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
};
