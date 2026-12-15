import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Award,
  Check,
  Copy,
  Crosshair,
  Download,
  Edit3,
  ExternalLink,
  RotateCcw,
  Share2,
  Trophy,
  Upload,
  X,
} from 'lucide-react';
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
import {
  buildShareCopy,
  copyImageBlobToClipboard,
  copyTextToClipboard,
  downloadShareBlob,
  generateShareCardBlob,
  PRODUCT_NAME,
  PRODUCT_URL,
} from '../utils/shareCard';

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

  // Silent share card & multi-platform share menu state
  const [shareOpen, setShareOpen] = useState<boolean>(false);
  const [shareBlob, setShareBlob] = useState<Blob | null>(null);
  const [shareGenerating, setShareGenerating] = useState<boolean>(false);
  const [shareNotice, setShareNotice] = useState<string | null>(null);
  const shareBoxRef = useRef<HTMLDivElement | null>(null);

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

  const effectiveTitle = nameInput.trim() || session.name;

  const sharePayload = useMemo(
    () => ({
      session,
      stats,
      sessionTitle: effectiveTitle,
      username: username.trim() || undefined,
      rank: lbResult?.rank,
      totalRanked: lbResult?.totalCount,
    }),
    [session, stats, effectiveTitle, username, lbResult]
  );

  const shareCopy = useMemo(() => buildShareCopy(sharePayload), [sharePayload]);

  const shareFilename = useMemo(() => {
    const pctTag = `${stats.returnPct >= 0 ? 'plus' : 'minus'}${Math.abs(stats.returnPct).toFixed(1)}pct`;
    return `trader-trainer-btc-${pctTag}.png`;
  }, [stats.returnPct]);

  const canNativeShare =
    typeof navigator !== 'undefined' && typeof navigator.share === 'function';

  // Invalidate cached offscreen PNG if user renames session, updates username, or submits rank
  useEffect(() => {
    setShareBlob(null);
  }, [sharePayload]);

  // Close share popover when clicking outside
  useEffect(() => {
    if (!shareOpen) return;
    const handleOutside = (e: MouseEvent) => {
      if (shareBoxRef.current && !shareBoxRef.current.contains(e.target as Node)) {
        setShareOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [shareOpen]);

  const ensureShareImageReady = async (): Promise<Blob | null> => {
    if (shareBlob) return shareBlob;
    setShareGenerating(true);
    try {
      const blob = await generateShareCardBlob(sharePayload);
      setShareBlob(blob);
      return blob;
    } catch {
      setShareNotice('战绩图生成失败，仍可继续分享文案');
      return null;
    } finally {
      setShareGenerating(false);
    }
  };

  const handleToggleShareMenu = () => {
    const nextOpen = !shareOpen;
    setShareOpen(nextOpen);
    setShareNotice(null);
    if (nextOpen && !shareBlob && !shareGenerating) {
      void ensureShareImageReady();
    }
  };

  const handleSharePlatform = async (
    platform: 'twitter' | 'instagram' | 'threads' | 'telegram'
  ) => {
    // Open target platform synchronously before any await so browser popup blockers never block it
    if (platform === 'twitter') {
      const url = `https://twitter.com/intent/tweet?text=${encodeURIComponent(shareCopy)}`;
      window.open(url, '_blank', 'noopener,noreferrer');
    } else if (platform === 'instagram') {
      window.open('https://www.instagram.com/', '_blank', 'noopener,noreferrer');
    } else if (platform === 'threads') {
      const url = `https://www.threads.net/intent/post?text=${encodeURIComponent(shareCopy)}`;
      window.open(url, '_blank', 'noopener,noreferrer');
    } else if (platform === 'telegram') {
      const url = `https://t.me/share/url?url=${encodeURIComponent(PRODUCT_URL)}&text=${encodeURIComponent(shareCopy)}`;
      window.open(url, '_blank', 'noopener,noreferrer');
    }

    const blob = await ensureShareImageReady();

    if (platform === 'instagram') {
      if (blob) downloadShareBlob(blob, shareFilename);
      await copyTextToClipboard(shareCopy);
      setShareNotice('战绩图已保存、文案已复制，前往 Instagram 上传图片并粘贴文案即可');
      return;
    }

    if (blob) {
      downloadShareBlob(blob, shareFilename);
      const copiedImg = await copyImageBlobToClipboard(blob);
      const nameMap = { twitter: 'X', threads: 'Threads', telegram: 'Telegram' };
      setShareNotice(
        copiedImg
          ? `战绩图已复制并保存，在 ${nameMap[platform]} 输入框按 ⌘V / Ctrl+V 即可贴图`
          : `战绩图已自动保存至下载目录，可直接拖入 ${nameMap[platform]} 发帖`
      );
    } else {
      setShareNotice('已跳转分享页并预填产品与战绩文案');
    }
  };

  const handleNativeShare = async () => {
    const blob = await ensureShareImageReady();
    try {
      const shareData: ShareData = {
        title: `${PRODUCT_NAME} 复盘战绩`,
        text: shareCopy,
        url: PRODUCT_URL,
      };
      if (blob && typeof File !== 'undefined') {
        const file = new File([blob], shareFilename, { type: 'image/png' });
        if (navigator.canShare && navigator.canShare({ files: [file] })) {
          shareData.files = [file];
        }
      }
      await navigator.share(shareData);
      setShareNotice('已调起系统分享面板');
    } catch {
      // User cancelled native share sheet
    }
  };

  const handleCopyCaptionOnly = async () => {
    const ok = await copyTextToClipboard(shareCopy);
    setShareNotice(ok ? '已复制战绩文案与产品链接' : '浏览器禁止剪贴板写入，请重试');
  };

  const handleDownloadCardOnly = async () => {
    const blob = await ensureShareImageReady();
    if (blob) {
      downloadShareBlob(blob, shareFilename);
      setShareNotice('战绩图已保存至本地下载目录');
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
            <div className="share-menu-anchor" ref={shareBoxRef}>
              <button
                type="button"
                className={`icon-share-btn ${shareOpen ? 'active' : ''}`}
                onClick={handleToggleShareMenu}
                title="分享本局战绩"
                aria-label="分享本局战绩"
                aria-expanded={shareOpen}
              >
                <Share2 size={16} />
              </button>

              {shareOpen && (
                <div className="share-popover" role="menu">
                  <div className="share-popover-head">
                    <span>分享战绩</span>
                    <small className={shareBlob ? 'ready' : ''}>
                      {shareGenerating ? '正在静默生成战绩图...' : shareBlob ? '战绩图已就绪' : '自动生成战绩图'}
                    </small>
                  </div>

                  <div className="share-platform-list">
                    <button
                      type="button"
                      className="share-platform-item"
                      onClick={() => handleSharePlatform('twitter')}
                    >
                      <span className="share-platform-icon" aria-hidden="true">
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
                          <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
                        </svg>
                      </span>
                      <span className="share-platform-meta">
                        <strong>X (Twitter)</strong>
                        <small>跳转发帖 · 预填文案 + 自动备好战绩图</small>
                      </span>
                      <ExternalLink size={12} className="share-ext-icon" />
                    </button>

                    <button
                      type="button"
                      className="share-platform-item"
                      onClick={() => handleSharePlatform('instagram')}
                    >
                      <span className="share-platform-icon" aria-hidden="true">
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                          <rect x="2" y="2" width="20" height="20" rx="5" ry="5" />
                          <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
                          <line x1="17.5" y1="6.5" x2="17.51" y2="6.5" />
                        </svg>
                      </span>
                      <span className="share-platform-meta">
                        <strong>Instagram</strong>
                        <small>保存战绩图 + 复制文案并跳转</small>
                      </span>
                      <ExternalLink size={12} className="share-ext-icon" />
                    </button>

                    <button
                      type="button"
                      className="share-platform-item"
                      onClick={() => handleSharePlatform('threads')}
                    >
                      <span className="share-platform-icon" aria-hidden="true">
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                          <circle cx="12" cy="12" r="4" />
                          <path d="M16 8v5a3 3 0 0 0 6 0v-1a10 10 0 1 0-3.92 7.94" />
                        </svg>
                      </span>
                      <span className="share-platform-meta">
                        <strong>Threads</strong>
                        <small>跳转发帖 · 预填文案 + 自动备好战绩图</small>
                      </span>
                      <ExternalLink size={12} className="share-ext-icon" />
                    </button>

                    <button
                      type="button"
                      className="share-platform-item"
                      onClick={() => handleSharePlatform('telegram')}
                    >
                      <span className="share-platform-icon" aria-hidden="true">
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M22 2L11 13" />
                          <path d="M22 2L15 22L11 13L2 9L22 2Z" />
                        </svg>
                      </span>
                      <span className="share-platform-meta">
                        <strong>Telegram</strong>
                        <small>跳转分享 · 预填文案 + 自动备好战绩图</small>
                      </span>
                      <ExternalLink size={12} className="share-ext-icon" />
                    </button>

                    {canNativeShare && (
                      <button
                        type="button"
                        className="share-platform-item"
                        onClick={handleNativeShare}
                      >
                        <span className="share-platform-icon" aria-hidden="true">
                          <Share2 size={14} />
                        </span>
                        <span className="share-platform-meta">
                          <strong>系统分享（附带原图）</strong>
                          <small>直接带图分享至微信、隔空投送等</small>
                        </span>
                        <ExternalLink size={12} className="share-ext-icon" />
                      </button>
                    )}
                  </div>

                  <div className="share-util-row">
                    <button type="button" onClick={handleCopyCaptionOnly}>
                      <Copy size={12} /> 复制文案
                    </button>
                    <button type="button" onClick={handleDownloadCardOnly}>
                      <Download size={12} /> 保存战绩图
                    </button>
                  </div>

                  {shareNotice && <div className="share-popover-notice">{shareNotice}</div>}
                </div>
              )}
            </div>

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
            <strong className="text-warn">{formatUSDT(stats.totalFees)} USDT</strong>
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
                stroke={stats.netPnl >= 0 ? '#0ecb81' : '#f6465d'}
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
