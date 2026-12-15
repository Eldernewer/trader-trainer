import React, { useMemo, useState } from 'react';
import { Award, Check, Crosshair, Download, Edit3, RotateCcw, Trophy, Upload, X } from 'lucide-react';
import { computeSessionAnalytics } from '../engine/analytics';
import {
  loadSavedUsername,
  submitLeaderboardScore,
} from '../data/leaderboardService';
import { ReplaySession } from '../types/trading';
import {
  formatPct,
  formatPrice,
  formatUSDT,
  formatUTC,
  tradeActionLabel,
} from '../utils/format';
import { downloadShareBlob, generateShareCardBlob } from '../utils/shareCard';
import { ShareResultButton } from './ShareResultButton';

interface SettlementModalProps {
  session: ReplaySession;
  markPrice: number;
  onCloseModal: () => void;
  onBackToLauncher: () => void;
  onRenameSession: (newName: string) => void;
  onOpenLeaderboard: () => void;
  onJumpToTrade: (time: number) => void;
}

export const SettlementModal: React.FC<SettlementModalProps> = ({
  session,
  markPrice,
  onCloseModal,
  onBackToLauncher,
  onRenameSession,
  onOpenLeaderboard,
  onJumpToTrade,
}) => {
  const [nameInput, setNameInput] = useState<string>(session.name);
  const [justSaved, setJustSaved] = useState<boolean>(false);

  // Leaderboard submission state
  const [username, setUsername] = useState<string>(() => loadSavedUsername());
  const [submittingLb, setSubmittingLb] = useState<boolean>(false);
  const [lbError, setLbError] = useState<string | null>(null);
  const [lbResult, setLbResult] = useState<{ rank: number; totalCount: number } | null>(null);
  const [savingCard, setSavingCard] = useState<boolean>(false);
  const [savedCardOk, setSavedCardOk] = useState<boolean>(false);

  const handleSaveName = (e: React.FormEvent) => {
    e.preventDefault();
    if (!nameInput.trim()) return;
    onRenameSession(nameInput.trim());
    setJustSaved(true);
    setTimeout(() => setJustSaved(false), 2000);
  };
  const stats = useMemo(
    () => computeSessionAnalytics(session, markPrice),
    [session, markPrice]
  );

  const handleSaveCardImage = async () => {
    if (savingCard) return;
    setSavingCard(true);
    try {
      const blob = await generateShareCardBlob({
        session,
        stats,
        sessionTitle: nameInput.trim() || session.name,
        username: username.trim() || undefined,
        rank: lbResult?.rank,
        totalRanked: lbResult?.totalCount,
      });
      const pctTag = `${stats.returnPct >= 0 ? 'plus' : 'minus'}${Math.abs(stats.returnPct).toFixed(1)}pct`;
      downloadShareBlob(blob, `trader-trainer-btc-${pctTag}.png`);
      setSavedCardOk(true);
      setTimeout(() => setSavedCardOk(false), 2000);
    } finally {
      setSavingCard(false);
    }
  };

  const durationDays = Math.max(
    1,
    Math.round((session.endTime - session.startTime) / 86400)
  );

  const handleSubmitLeaderboard = async (e: React.FormEvent) => {
    e.preventDefault();
    setLbError(null);
    setSubmittingLb(true);
    const res = await submitLeaderboardScore({
      id: session.id,
      username,
      mode: session.scenarioId ? 'SCENARIO' : 'RANDOM',
      scenarioId: session.scenarioId,
      sessionLabel: nameInput.trim() || session.name,
      durationDays,
      returnPct: stats.returnPct,
      netPnl: stats.netPnl,
      maxDrawdownPct: stats.maxDrawdownPct,
      winRatePct: stats.winRatePct,
      payoffRatio: Number.isFinite(stats.payoffRatio) ? stats.payoffRatio : 0,
      closedTradeCount: stats.closedTradeCount,
      totalExecutions: stats.totalExecutions,
    });
    setSubmittingLb(false);
    if (!res.ok) {
      setLbError(res.error || '提交失败，请稍后重试');
      return;
    }
    setLbResult({ rank: res.rank ?? 1, totalCount: res.totalCount ?? 1 });
  };

  // Build clean SVG path for equity curve
  const chartGeom = useMemo(() => {
    const pts = session.equityHistory;
    const width = 680;
    const height = 160;
    const padX = 16;
    const padY = 18;
    if (pts.length < 2) {
      return { width, height, path: '', baselineY: height / 2, minEq: session.initialCapital, maxEq: session.initialCapital };
    }
    let minEq = session.initialCapital;
    let maxEq = session.initialCapital;
    for (const p of pts) {
      if (p.equity < minEq) minEq = p.equity;
      if (p.equity > maxEq) maxEq = p.equity;
    }
    const span = Math.max(10, maxEq - minEq);
    const toX = (i: number) => padX + (i / (pts.length - 1)) * (width - padX * 2);
    const toY = (eq: number) => height - padY - ((eq - minEq) / span) * (height - padY * 2);

    const path = pts
      .map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${toX(idx).toFixed(1)} ${toY(p.equity).toFixed(1)}`)
      .join(' ');
    const baselineY = toY(session.initialCapital);
    return { width, height, path, baselineY, minEq, maxEq };
  }, [session.equityHistory, session.initialCapital]);

  return (
    <div className="modal-backdrop" onClick={onCloseModal}>
      <div className="settlement-modal" onClick={(e) => e.stopPropagation()}>
        <div className="settlement-header">
          <div className="settlement-title">
            <Award size={20} />
            <div>
              <h2>本局训练复盘结算报告</h2>
              <span>
                {session.name} · 结算时钟 {formatUTC(session.currentClock)}
              </span>
            </div>
          </div>
          <div className="settlement-header-actions">
            <button
              type="button"
              className={`save-card-btn ${savedCardOk ? 'saved' : ''}`}
              onClick={handleSaveCardImage}
              disabled={savingCard}
              title="保存本局战绩图到本地"
            >
              {savedCardOk ? <Check size={13} /> : <Download size={13} />}
              <span>{savedCardOk ? '已保存' : '保存战绩图'}</span>
            </button>
            <ShareResultButton
              session={session}
              stats={stats}
              sessionTitle={nameInput.trim() || session.name}
              username={username.trim() || undefined}
              rank={lbResult?.rank}
              totalRanked={lbResult?.totalCount}
              variant="modal"
              title="分享战绩"
            />
            <button className="icon-close-btn" onClick={onCloseModal} title="关闭弹窗继续回看图表">
              <X size={18} />
            </button>
          </div>
        </div>

        {/* Post-Session Custom Archive Naming */}
        <form className="settlement-rename-bar" onSubmit={handleSaveName}>
          <label>
            <Edit3 size={13} /> 复盘存档命名：
          </label>
          <input
            type="text"
            value={nameInput}
            onChange={(e) => {
              setNameInput(e.target.value);
              setJustSaved(false);
            }}
            placeholder="为本次复盘起个名字（如：突破追高复盘 / 顺势纪律局）"
          />
          <button type="submit" className={justSaved ? 'saved' : ''}>
            {justSaved ? (
              <>
                <Check size={13} /> 已保存
              </>
            ) : (
              '保存名称'
            )}
          </button>
        </form>

        {/* Submit to Online Leaderboard Card */}
        <div className="lb-submit-card">
          <div className="lb-submit-left">
            <Trophy size={17} />
            <div>
              <strong>提交本局战绩至全网排行榜</strong>
              <small>
                {stats.totalExecutions === 0
                  ? '本局尚无成交记录，至少成交 1 笔后可参与排名'
                  : '自定义你的交易员昵称，与全网玩家比拼收益率与低回撤稳健度'}
              </small>
            </div>
          </div>

          <form className="lb-submit-form" onSubmit={handleSubmitLeaderboard}>
            <input
              type="text"
              maxLength={20}
              value={username}
              onChange={(e) => {
                setUsername(e.target.value);
                setLbError(null);
              }}
              placeholder="输入自定义用户名 (2~20字)"
              disabled={stats.totalExecutions === 0 || submittingLb}
            />
            <button
              type="submit"
              className="lb-submit-btn"
              disabled={stats.totalExecutions === 0 || submittingLb}
            >
              <Upload size={13} /> {submittingLb ? '提交中...' : lbResult ? '更新上榜' : '提交上榜'}
            </button>
            <button
              type="button"
              className="lb-view-btn"
              onClick={onOpenLeaderboard}
            >
              查看榜单
            </button>
          </form>

          {lbError && <div className="lb-inline-error">{lbError}</div>}
          {lbResult && (
            <div className="lb-inline-success">
              已上榜 · 当前全网收益排名 <b>#{lbResult.rank}</b>（共 {lbResult.totalCount} 条成绩）
            </div>
          )}
        </div>

        {/* Core KPI Grid */}
        <div className="kpi-grid">
          <div className="kpi-card">
            <small>最终账户净值</small>
            <strong>{formatUSDT(stats.finalEquity)} USDT</strong>
            <span className={stats.netPnl >= 0 ? 'text-up' : 'text-down'}>
              净盈亏 {formatUSDT(stats.netPnl, true)} USDT
            </span>
          </div>

          <div className="kpi-card">
            <small>总收益率</small>
            <strong className={stats.returnPct >= 0 ? 'text-up' : 'text-down'}>
              {formatPct(stats.returnPct)}
            </strong>
            <span>初始本金 {formatUSDT(session.initialCapital)}</span>
          </div>

          <div className="kpi-card">
            <small>最大净值回撤</small>
            <strong className="text-down">-{stats.maxDrawdownPct.toFixed(2)}%</strong>
            <span>风控稳定性核心指标</span>
          </div>

          <div className="kpi-card">
            <small>平仓胜率</small>
            <strong>{stats.winRatePct.toFixed(1)}%</strong>
            <span>
              {stats.winCount} 胜 / {stats.lossCount} 负 (共 {stats.closedTradeCount} 笔平仓)
            </span>
          </div>

          <div className="kpi-card">
            <small>平均盈亏比 (Payoff)</small>
            <strong>
              {Number.isFinite(stats.payoffRatio) ? `${stats.payoffRatio.toFixed(2)} : 1` : '∞'}
            </strong>
            <span>
              均盈 {formatUSDT(stats.avgWin)} / 均亏 {formatUSDT(stats.avgLoss)}
            </span>
          </div>

          <div className="kpi-card">
            <small>累计手续费磨损</small>
            <strong>{formatUSDT(stats.totalFees)} USDT</strong>
            <span>共执行 {stats.totalExecutions} 次开平仓成交</span>
          </div>
        </div>

        {/* Equity Curve */}
        <div className="equity-curve-box">
          <div className="curve-header">
            <span>资金净值曲线 (Equity Curve)</span>
            <span>
              区间极值：{formatUSDT(chartGeom.minEq)} ~ {formatUSDT(chartGeom.maxEq)} USDT
            </span>
          </div>
          {chartGeom.path ? (
            <svg
              viewBox={`0 0 ${chartGeom.width} ${chartGeom.height}`}
              className="equity-svg"
            >
              <line
                x1={16}
                y1={chartGeom.baselineY}
                x2={chartGeom.width - 16}
                y2={chartGeom.baselineY}
                stroke="#474d57"
                strokeDasharray="4 4"
                strokeWidth={1}
              />
              <path
                d={chartGeom.path}
                fill="none"
                stroke={stats.netPnl >= 0 ? '#00d084' : '#f04452'}
                strokeWidth={2.2}
              />
            </svg>
          ) : (
            <div className="curve-empty">本局回放时长较短，净值点尚不足以绘制曲线</div>
          )}
        </div>

        {/* Trade Log with Click-to-Jump on Chart */}
        <div className="settlement-trades-section">
          <div className="curve-header">
            <span>全部成交明细（点击「定位K线」可回到图表查看当时的进出场位置）</span>
          </div>
          <div className="settlement-trades-scroll">
            {session.trades.length === 0 ? (
              <div className="table-empty">本局未产生任何交易</div>
            ) : (
              <table className="terminal-table">
                <thead>
                  <tr>
                    <th>时间</th>
                    <th>动作</th>
                    <th>成交价</th>
                    <th>数量</th>
                    <th>手续费</th>
                    <th>已实现净盈亏</th>
                    <th>定位</th>
                  </tr>
                </thead>
                <tbody>
                  {session.trades.map((t) => (
                    <tr key={t.id}>
                      <td>{formatUTC(t.time)}</td>
                      <td>
                        <span
                          className={`side-pill ${
                            t.side === 'LONG' ? 'pill-long' : 'pill-short'
                          }`}
                        >
                          {tradeActionLabel(t.action, t.side)}
                        </span>
                      </td>
                      <td>{formatPrice(t.price)}</td>
                      <td>{t.size} BTC</td>
                      <td>{formatUSDT(t.fee)}</td>
                      <td
                        className={
                          t.realizedPnl > 0 ? 'text-up' : t.realizedPnl < 0 ? 'text-down' : ''
                        }
                      >
                        {formatUSDT(t.realizedPnl, true)} USDT
                      </td>
                      <td>
                        <button
                          className="table-inline-btn"
                          onClick={() => {
                            onCloseModal();
                            onJumpToTrade(t.time);
                          }}
                        >
                          <Crosshair size={12} /> 定位K线
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>

        <div className="settlement-footer">
          <button className="secondary-btn" onClick={onCloseModal}>
            回到图表查看买卖点标记
          </button>
          <button className="primary-btn" onClick={onBackToLauncher}>
            <RotateCcw size={15} /> 返回首页开启新一局训练
          </button>
        </div>
      </div>
    </div>
  );
};
