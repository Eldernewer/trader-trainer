import React, { useMemo, useState } from 'react';
import { Bell, Crosshair, Edit3, Lock, Tag, Trash2 } from 'lucide-react';
import {
  MAKER_FEE_RATE,
  computeUnrealizedPnl,
  getPendingReduceOnlySize,
} from '../engine/matchingEngine';
import {
  DrawingItem,
  MacroEvent,
  OrderSide,
  ReplaySession,
} from '../types/trading';
import {
  floorBtcQty,
  formatBtcQty,
  formatPct,
  formatPrice,
  formatShortUTC,
  formatUSDT,
  formatUTC,
  tradeActionLabel,
} from '../utils/format';

interface BottomAccountPanelProps {
  session: ReplaySession;
  markPrice: number;
  macroEvents: MacroEvent[];
  onClosePositionPct: (pct: number) => void;
  onPlaceLimitClose: (price: number, size: number) => string | undefined;
  onUpdateTpSl: (tp?: number, sl?: number) => string | undefined;
  onCancelOrder: (orderId: string) => void;
  onCancelAllOrders: () => void;
  onFocusTradeTime: (time: number) => void;
  onRemoveDrawing: (id: string) => void;
  onToggleAlertArm: (id: string) => void;
}

type BottomTab = 'POSITION' | 'ORDERS' | 'HISTORY' | 'DRAWINGS' | 'CALENDAR';

export const BottomAccountPanel: React.FC<BottomAccountPanelProps> = ({
  session,
  markPrice,
  macroEvents,
  onClosePositionPct,
  onPlaceLimitClose,
  onUpdateTpSl,
  onCancelOrder,
  onCancelAllOrders,
  onFocusTradeTime,
  onRemoveDrawing,
  onToggleAlertArm,
}) => {
  const [activeTab, setActiveTab] = useState<BottomTab>('POSITION');

  // TP/SL trigger modal state
  const [editingTpSl, setEditingTpSl] = useState<boolean>(false);
  const [tpInput, setTpInput] = useState<string>('');
  const [slInput, setSlInput] = useState<string>('');
  const [editError, setEditError] = useState<string | null>(null);

  // Limit Close modal state
  const [limitCloseOpen, setLimitCloseOpen] = useState<boolean>(false);
  const [limitClosePriceStr, setLimitClosePriceStr] = useState<string>('');
  const [limitCloseSizeStr, setLimitCloseSizeStr] = useState<string>('');
  const [limitClosePct, setLimitClosePct] = useState<number | null>(100);
  const [limitCloseError, setLimitCloseError] = useState<string | null>(null);

  const pos = session.position;
  const unrealizedPnl = computeUnrealizedPnl(pos, markPrice);
  const roePct = pos && pos.margin > 0 ? (unrealizedPnl / pos.margin) * 100 : 0;

  const pendingCloseSize = useMemo(() => getPendingReduceOnlySize(session), [session]);
  const maxClosableSize = pos ? Math.max(0, Number((pos.size - pendingCloseSize).toFixed(6))) : 0;

  const openEditModal = () => {
    if (!pos) return;
    setTpInput(pos.takeProfit ? String(pos.takeProfit) : '');
    setSlInput(pos.stopLoss ? String(pos.stopLoss) : '');
    setEditError(null);
    setEditingTpSl(true);
  };

  const handleSaveTpSl = (e: React.FormEvent) => {
    e.preventDefault();
    const tp = parseFloat(tpInput) > 0 ? parseFloat(tpInput) : undefined;
    const sl = parseFloat(slInput) > 0 ? parseFloat(slInput) : undefined;
    const err = onUpdateTpSl(tp, sl);
    if (err) {
      setEditError(err);
    } else {
      setEditingTpSl(false);
    }
  };

  const openLimitCloseModal = () => {
    if (!pos) return;
    const defaultTarget =
      pos.side === 'LONG' ? markPrice * 1.01 : markPrice * 0.99;
    setLimitClosePriceStr(defaultTarget.toFixed(1));
    const rem = Math.max(0, Number((pos.size - pendingCloseSize).toFixed(6)));
    setLimitCloseSizeStr(rem > 0 ? String(rem) : '');
    setLimitClosePct(rem > 0 ? 100 : null);
    setLimitCloseError(null);
    setLimitCloseOpen(true);
  };

  const handleSelectLimitClosePct = (pct: number) => {
    setLimitClosePct(pct);
    setLimitCloseError(null);
    if (maxClosableSize <= 0) {
      setLimitCloseSizeStr('');
      return;
    }
    if (pct >= 100) {
      setLimitCloseSizeStr(String(Number(maxClosableSize.toFixed(6))));
      return;
    }
    const qty = floorBtcQty((maxClosableSize * pct) / 100, 4);
    setLimitCloseSizeStr(qty > 0 ? formatBtcQty(qty, 4) : '');
  };

  const handleApplyPriceOffsetPct = (offsetPct: number) => {
    if (markPrice <= 0) return;
    const p = markPrice * (1 + offsetPct / 100);
    setLimitClosePriceStr(Math.max(0.1, p).toFixed(1));
  };

  const handleSubmitLimitClose = (e: React.FormEvent) => {
    e.preventDefault();
    const p = parseFloat(limitClosePriceStr);
    const sz = parseFloat(limitCloseSizeStr);
    if (!(p > 0) || !(sz > 0)) {
      setLimitCloseError('请输入有效的平仓价格与平仓数量');
      return;
    }
    const err = onPlaceLimitClose(p, sz);
    if (err) {
      setLimitCloseError(err);
    } else {
      setLimitCloseOpen(false);
      setActiveTab('ORDERS');
    }
  };

  const limitClosePreview = useMemo(() => {
    if (!pos) return null;
    const p = parseFloat(limitClosePriceStr);
    const sz = parseFloat(limitCloseSizeStr);
    if (!(p > 0) || !(sz > 0)) return null;
    const dir = pos.side === 'LONG' ? 1 : -1;
    const gross = (p - pos.entryPrice) * sz * dir;
    const fee = p * sz * MAKER_FEE_RATE;
    return { net: gross - fee, fee };
  }, [pos, limitClosePriceStr, limitCloseSizeStr]);

  return (
    <section className="bottom-account-panel">
      <div className="bottom-tabs-bar">
        <div className="bottom-tabs-left">
          <button
            className={activeTab === 'POSITION' ? 'active' : ''}
            onClick={() => setActiveTab('POSITION')}
          >
            当前持仓 ({pos ? 1 : 0})
          </button>
          <button
            className={activeTab === 'ORDERS' ? 'active' : ''}
            onClick={() => setActiveTab('ORDERS')}
          >
            当前委托 ({session.openOrders.length})
          </button>
          <button
            className={activeTab === 'HISTORY' ? 'active' : ''}
            onClick={() => setActiveTab('HISTORY')}
          >
            历史成交 ({session.trades.length})
          </button>
          <button
            className={activeTab === 'DRAWINGS' ? 'active' : ''}
            onClick={() => setActiveTab('DRAWINGS')}
          >
            画线与预警 ({session.drawings.length})
          </button>
          {session.calendarEnabled && (
            <button
              className={activeTab === 'CALENDAR' ? 'active' : ''}
              onClick={() => setActiveTab('CALENDAR')}
            >
              财经日历 ({macroEvents.length})
            </button>
          )}
        </div>

        {activeTab === 'ORDERS' && session.openOrders.length > 0 && (
          <button className="cancel-all-btn" onClick={onCancelAllOrders}>
            全部撤单
          </button>
        )}
      </div>

      <div className="bottom-tab-body">
        {/* TAB 1: CURRENT POSITION */}
        {activeTab === 'POSITION' && (
          <>
            {!pos ? (
              <div className="table-empty">当前空仓，等待图表信号开仓</div>
            ) : (
              <table className="terminal-table">
                <thead>
                  <tr>
                    <th>合约 / 方向</th>
                    <th>持仓数量</th>
                    <th>开仓均价</th>
                    <th>当前标记价</th>
                    <th>强平参考价</th>
                    <th>保证金 (模式)</th>
                    <th>未实现盈亏 (ROE)</th>
                    <th>触发止盈 / 止损</th>
                    <th>平仓操作 (限价 / 市价)</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td>
                      <span
                        className={`side-pill ${pos.side === 'LONG' ? 'pill-long' : 'pill-short'}`}
                      >
                        {pos.side === 'LONG' ? '多' : '空'} {pos.leverage}x
                      </span>{' '}
                      <b>BTCUSDT</b>
                    </td>
                    <td>
                      {pos.size} BTC
                      {pendingCloseSize > 0 && (
                        <small className="pending-close-hint">
                          {' '}
                          (已挂平仓 {pendingCloseSize})
                        </small>
                      )}
                    </td>
                    <td>{formatPrice(pos.entryPrice)}</td>
                    <td>{formatPrice(markPrice)}</td>
                    <td className="text-warn">
                      {pos.liquidationPrice > 0 ? formatPrice(pos.liquidationPrice) : '无强平'}
                    </td>
                    <td>
                      {formatUSDT(pos.margin)} USDT{' '}
                      <span className="mode-sub-badge">
                        {pos.marginMode === 'CROSS' ? '全仓' : '逐仓'}
                      </span>
                    </td>
                    <td className={unrealizedPnl >= 0 ? 'text-up' : 'text-down'}>
                      <b>
                        {formatUSDT(unrealizedPnl, true)} ({formatPct(roePct)})
                      </b>
                    </td>
                    <td>
                      <span className="text-up">
                        {pos.takeProfit ? formatPrice(pos.takeProfit) : '--'}
                      </span>
                      {' / '}
                      <span className="text-down">
                        {pos.stopLoss ? formatPrice(pos.stopLoss) : '--'}
                      </span>
                      <button
                        className="table-inline-btn"
                        title="修改触发式止盈止损"
                        onClick={openEditModal}
                      >
                        <Edit3 size={12} /> 修改
                      </button>
                    </td>
                    <td>
                      <div className="close-btn-group">
                        <button className="limit-close-btn" onClick={openLimitCloseModal}>
                          <Tag size={11} /> 限价平仓
                        </button>
                        <button onClick={() => onClosePositionPct(50)}>市价平50%</button>
                        <button className="danger" onClick={() => onClosePositionPct(100)}>
                          市价全平
                        </button>
                      </div>
                    </td>
                  </tr>
                </tbody>
              </table>
            )}
          </>
        )}

        {/* TAB 2: OPEN LIMIT ORDERS */}
        {activeTab === 'ORDERS' && (
          <>
            {session.openOrders.length === 0 ? (
              <div className="table-empty">当前没有未成交的限价委托</div>
            ) : (
              <table className="terminal-table">
                <thead>
                  <tr>
                    <th>挂单时间</th>
                    <th>委托类型 / 方向</th>
                    <th>委托价格</th>
                    <th>数量 (BTC)</th>
                    <th>冻结保证金</th>
                    <th>预设止盈 / 止损</th>
                    <th>操作</th>
                  </tr>
                </thead>
                <tbody>
                  {session.openOrders.map((o) => (
                    <tr key={o.id}>
                      <td>{formatShortUTC(o.createdAt)}</td>
                      <td>
                        <span
                          className={`side-pill ${o.side === 'LONG' ? 'pill-long' : 'pill-short'}`}
                        >
                          {o.reduceOnly
                            ? `限价平${o.side === 'SHORT' ? '多' : '空'}`
                            : `限价${o.side === 'LONG' ? '买多' : '卖空'} ${o.leverage}x`}
                        </span>
                        {o.reduceOnly && <span className="reduce-tag">只减仓 · Maker 0.02%</span>}
                      </td>
                      <td>{formatPrice(o.price)}</td>
                      <td>{o.size} BTC</td>
                      <td>{formatUSDT(o.reservedMargin)} USDT</td>
                      <td>
                        {o.reduceOnly ? (
                          '--'
                        ) : (
                          <>
                            <span className="text-up">
                              {o.takeProfit ? formatPrice(o.takeProfit) : '--'}
                            </span>
                            {' / '}
                            <span className="text-down">
                              {o.stopLoss ? formatPrice(o.stopLoss) : '--'}
                            </span>
                          </>
                        )}
                      </td>
                      <td>
                        <button
                          className="table-inline-btn danger"
                          onClick={() => onCancelOrder(o.id)}
                        >
                          撤单
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </>
        )}

        {/* TAB 3: TRADE HISTORY */}
        {activeTab === 'HISTORY' && (
          <>
            {session.trades.length === 0 ? (
              <div className="table-empty">暂无历史成交明细</div>
            ) : (
              <table className="terminal-table">
                <thead>
                  <tr>
                    <th>成交时间 (UTC)</th>
                    <th>动作</th>
                    <th>成交均价</th>
                    <th>成交数量</th>
                    <th>手续费</th>
                    <th>已实现净盈亏</th>
                    <th>账户余额</th>
                    <th>图表复盘</th>
                  </tr>
                </thead>
                <tbody>
                  {[...session.trades].reverse().map((t) => {
                    const isLongSide: OrderSide = t.side;
                    return (
                      <tr key={t.id}>
                        <td>{formatUTC(t.time)}</td>
                        <td>
                          <span
                            className={`side-pill ${
                              isLongSide === 'LONG' ? 'pill-long' : 'pill-short'
                            }`}
                          >
                            {tradeActionLabel(t.action, t.side)}
                          </span>
                        </td>
                        <td>{formatPrice(t.price)}</td>
                        <td>{t.size} BTC</td>
                        <td>{formatUSDT(t.fee)} USDT</td>
                        <td
                          className={
                            t.realizedPnl > 0
                              ? 'text-up'
                              : t.realizedPnl < 0
                                ? 'text-down'
                                : ''
                          }
                        >
                          {formatUSDT(t.realizedPnl, true)} USDT
                        </td>
                        <td>{formatUSDT(t.balanceAfter)} USDT</td>
                        <td>
                          <button
                            className="table-inline-btn"
                            onClick={() => onFocusTradeTime(t.time)}
                          >
                            <Crosshair size={12} /> 定位K线
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </>
        )}

        {/* TAB 4: DRAWINGS & PRICE ALERTS */}
        {activeTab === 'DRAWINGS' && (
          <>
            {session.drawings.length === 0 ? (
              <div className="table-empty">
                当前未添加画线（可使用顶栏「水平支撑线 / 价格预警线 / 趋势线」工具在图上标注）
              </div>
            ) : (
              <table className="terminal-table">
                <thead>
                  <tr>
                    <th>类型</th>
                    <th>关键价格点位</th>
                    <th>预警状态</th>
                    <th>操作</th>
                  </tr>
                </thead>
                <tbody>
                  {session.drawings.map((d: DrawingItem) => (
                    <tr key={d.id}>
                      <td>
                        {d.type === 'hline'
                          ? d.isAlert
                            ? '🔔 价格预警线'
                            : '━ 水平支撑/阻力线'
                          : '╱ 跨周期趋势线'}
                      </td>
                      <td>
                        {d.type === 'hline'
                          ? `${formatPrice(d.points[0]?.price ?? 0)} USDT`
                          : `${formatPrice(d.points[0]?.price ?? 0)} → ${formatPrice(
                              d.points[1]?.price ?? 0
                            )}`}
                      </td>
                      <td>
                        {d.type === 'hline' ? (
                          <button
                            className="table-inline-btn"
                            onClick={() => onToggleAlertArm(d.id)}
                          >
                            <Bell size={11} />{' '}
                            {d.isAlert
                              ? d.alertTriggered
                                ? '已触发 (点击重新激活)'
                                : '监控中 (触及暂停)'
                              : '设为价格预警'}
                          </button>
                        ) : (
                          '--'
                        )}
                      </td>
                      <td>
                        <button
                          className="table-inline-btn danger"
                          onClick={() => onRemoveDrawing(d.id)}
                        >
                          <Trash2 size={12} /> 删除
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </>
        )}

        {/* TAB 5: STRUCTURED ECONOMIC CALENDAR */}
        {activeTab === 'CALENDAR' && session.calendarEnabled && (
          <>
            {macroEvents.length === 0 ? (
              <div className="table-empty">所选历史区间附近无重点收录的美国高星级宏观事件</div>
            ) : (
              <table className="terminal-table">
                <thead>
                  <tr>
                    <th>公布时间 (UTC)</th>
                    <th>重要性</th>
                    <th>宏观事件</th>
                    <th>前值</th>
                    <th>市场预期</th>
                    <th>实际公布值</th>
                  </tr>
                </thead>
                <tbody>
                  {macroEvents.map((ev) => {
                    const isReleased = session.currentClock >= ev.time;
                    return (
                      <tr key={ev.id} className={isReleased ? 'macro-released-row' : ''}>
                        <td>{formatUTC(ev.time)}</td>
                        <td className="text-warn">{'★'.repeat(ev.impact)}</td>
                        <td>
                          <b>{ev.title}</b>
                        </td>
                        <td>{ev.previous}</td>
                        <td>{ev.forecast}</td>
                        <td>
                          {isReleased ? (
                            <strong className="macro-actual-badge">{ev.actual}</strong>
                          ) : (
                            <span className="macro-locked-badge">
                              <Lock size={11} /> 未到公布时刻
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </>
        )}
      </div>

      {/* Edit TP / SL Modal */}
      {editingTpSl && pos && (
        <div className="modal-backdrop" onClick={() => setEditingTpSl(false)}>
          <div className="mini-modal" onClick={(e) => e.stopPropagation()}>
            <h3>
              设置触发式止盈止损 ({pos.side === 'LONG' ? '多仓' : '空仓'} @{' '}
              {formatPrice(pos.entryPrice)})
            </h3>
            <p className="mini-modal-sub">
              当前标记价格：{formatPrice(markPrice)} USDT（留空表示取消，触发后按市价平全仓）
            </p>
            <form noValidate onSubmit={handleSaveTpSl}>
              <div className="mini-field">
                <label>止盈触发价 (TP)</label>
                <input
                  type="number"
                  step="any"
                  value={tpInput}
                  onChange={(e) => setTpInput(e.target.value)}
                  placeholder={
                    pos.side === 'LONG'
                      ? `需高于 ${formatPrice(markPrice)}`
                      : `需低于 ${formatPrice(markPrice)}`
                  }
                />
              </div>
              <div className="mini-field">
                <label>止损触发价 (SL)</label>
                <input
                  type="number"
                  step="any"
                  value={slInput}
                  onChange={(e) => setSlInput(e.target.value)}
                  placeholder={
                    pos.side === 'LONG'
                      ? `需低于 ${formatPrice(markPrice)}`
                      : `需高于 ${formatPrice(markPrice)}`
                  }
                />
              </div>
              {editError && <div className="order-error-msg">{editError}</div>}
              <div className="mini-modal-actions">
                <button type="button" onClick={() => setEditingTpSl(false)}>
                  取消
                </button>
                <button type="submit" className="primary">
                  确认保存
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Dedicated Limit Close Order Modal */}
      {limitCloseOpen && pos && (
        <div className="modal-backdrop" onClick={() => setLimitCloseOpen(false)}>
          <div className="mini-modal limit-close-modal" onClick={(e) => e.stopPropagation()}>
            <h3>
              挂限价平仓单 ({pos.side === 'LONG' ? '卖出平多' : '买入平空'} · Maker 0.02%)
            </h3>
            <p className="mini-modal-sub">
              开仓均价 <b>{formatPrice(pos.entryPrice)}</b> · 当前市价 <b>{formatPrice(markPrice)}</b> ·
              剩余可挂 <b>{maxClosableSize} BTC</b>
            </p>

            <form noValidate onSubmit={handleSubmitLimitClose}>
              <div className="mini-field">
                <div className="field-top">
                  <label>限价平仓价格 (USDT)</label>
                  <div className="quick-price-chips">
                    <button type="button" onClick={() => setLimitClosePriceStr(markPrice.toFixed(1))}>
                      当前价
                    </button>
                    {pos.side === 'LONG' ? (
                      <>
                        <button type="button" onClick={() => handleApplyPriceOffsetPct(1)}>
                          +1%
                        </button>
                        <button type="button" onClick={() => handleApplyPriceOffsetPct(2)}>
                          +2%
                        </button>
                        <button type="button" onClick={() => handleApplyPriceOffsetPct(5)}>
                          +5%
                        </button>
                      </>
                    ) : (
                      <>
                        <button type="button" onClick={() => handleApplyPriceOffsetPct(-1)}>
                          -1%
                        </button>
                        <button type="button" onClick={() => handleApplyPriceOffsetPct(-2)}>
                          -2%
                        </button>
                        <button type="button" onClick={() => handleApplyPriceOffsetPct(-5)}>
                          -5%
                        </button>
                      </>
                    )}
                  </div>
                </div>
                <input
                  type="number"
                  step="any"
                  value={limitClosePriceStr}
                  onChange={(e) => {
                    setLimitClosePriceStr(e.target.value);
                    setLimitCloseError(null);
                  }}
                  placeholder="输入目标平仓价格"
                />
              </div>

              <div className="mini-field">
                <label>平仓数量 (BTC) — 支持分批挂多笔不同价位平仓单</label>
                <input
                  type="number"
                  step="any"
                  min="0"
                  value={limitCloseSizeStr}
                  onChange={(e) => {
                    setLimitCloseSizeStr(e.target.value);
                    setLimitClosePct(null);
                    setLimitCloseError(null);
                  }}
                  placeholder="输入平仓 BTC 数量"
                />
                <div className="pct-slider-btns">
                  {[25, 50, 75, 100].map((pct) => (
                    <button
                      key={pct}
                      type="button"
                      className={limitClosePct === pct ? 'active' : ''}
                      onClick={() => handleSelectLimitClosePct(pct)}
                    >
                      {pct}%
                    </button>
                  ))}
                </div>
              </div>

              {limitClosePreview && (
                <div className="limit-close-preview">
                  <span>
                    预估成交净盈亏 (已扣 Maker 手续费 {formatUSDT(limitClosePreview.fee)}):
                  </span>
                  <strong className={limitClosePreview.net >= 0 ? 'text-up' : 'text-down'}>
                    {formatUSDT(limitClosePreview.net, true)} USDT
                  </strong>
                </div>
              )}

              {limitCloseError && <div className="order-error-msg">{limitCloseError}</div>}

              <div className="mini-modal-actions">
                <button type="button" onClick={() => setLimitCloseOpen(false)}>
                  取消
                </button>
                <button type="submit" className="primary">
                  提交限价平仓挂单
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  );
};
