import React, { useMemo, useState } from 'react';
import { HelpCircle } from 'lucide-react';
import { MacroModalViewId, MacroMonitorWidget } from './MacroMonitorWidget';
import {
  MAKER_FEE_RATE,
  TAKER_FEE_RATE,
  computeAvailableBalance,
  computeLiquidationPrice,
  getPendingReduceOnlySize,
} from '../engine/matchingEngine';
import { MarginMode, OrderSide, OrderType, ReplaySession } from '../types/trading';
import { floorBtcQty, formatBtcQty, formatPrice, formatUSDT } from '../utils/format';

interface OrderPanelProps {
  session: ReplaySession;
  markPrice: number;
  currentClock: number;
  widthPx: number;
  isMobileSheet?: boolean;
  newsPopupEnabled: boolean;
  onToggleNewsPopup: () => void;
  disabled: boolean;
  onInspectMacro: (viewId: MacroModalViewId) => void;
  onChangeMarginMode: (mode: MarginMode) => string | undefined;
  onSubmitMarket: (params: {
    side: OrderSide;
    size: number;
    leverage: number;
    takeProfit?: number;
    stopLoss?: number;
    reduceOnly?: boolean;
  }) => string | undefined;
  onSubmitLimit: (params: {
    side: OrderSide;
    price: number;
    size: number;
    leverage: number;
    takeProfit?: number;
    stopLoss?: number;
    reduceOnly?: boolean;
  }) => string | undefined;
}

const LEVERAGE_TICKS = [1, 3, 5, 10, 25, 50, 100];
const SLIDER_MAX = 600; // 6 equal visual segments (10x sits at exact 50% center, linear within every segment)

function leverageToSlider(lev: number): number {
  const clamped = Math.max(1, Math.min(100, lev));
  const segCount = LEVERAGE_TICKS.length - 1;
  for (let i = 0; i < segCount; i++) {
    const a = LEVERAGE_TICKS[i];
    const b = LEVERAGE_TICKS[i + 1];
    if (clamped <= b) {
      const frac = (clamped - a) / (b - a);
      return Math.round(((i + frac) / segCount) * SLIDER_MAX);
    }
  }
  return SLIDER_MAX;
}

function sliderToLeverage(pos: number): number {
  const clampedPos = Math.max(0, Math.min(SLIDER_MAX, pos));
  const segCount = LEVERAGE_TICKS.length - 1;
  const scaled = (clampedPos / SLIDER_MAX) * segCount;
  const i = Math.min(segCount - 1, Math.floor(scaled));
  const frac = scaled - i;
  const a = LEVERAGE_TICKS[i];
  const b = LEVERAGE_TICKS[i + 1];
  return Math.max(1, Math.min(100, Math.round(a + frac * (b - a))));
}

export const OrderPanel: React.FC<OrderPanelProps> = ({
  session,
  markPrice,
  currentClock,
  widthPx,
  isMobileSheet = false,
  newsPopupEnabled,
  onToggleNewsPopup,
  disabled,
  onInspectMacro,
  onChangeMarginMode,
  onSubmitMarket,
  onSubmitLimit,
}) => {
  const [orderType, setOrderType] = useState<OrderType>('MARKET');
  const [leverage, setLeverage] = useState<number>(session.position?.leverage ?? 10);
  const [limitPriceStr, setLimitPriceStr] = useState<string>('');
  const [sizeBtcStr, setSizeBtcStr] = useState<string>('');
  const [activePct, setActivePct] = useState<number | null>(null);
  const [withTpSl, setWithTpSl] = useState<boolean>(false);
  const [tpStr, setTpStr] = useState<string>('');
  const [slStr, setSlStr] = useState<string>('');
  const [reduceOnly, setReduceOnly] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const marginMode: MarginMode = session.marginMode ?? 'ISOLATED';
  const availableBalance = useMemo(() => computeAvailableBalance(session), [session]);
  const execPrice =
    orderType === 'LIMIT' && parseFloat(limitPriceStr) > 0 ? parseFloat(limitPriceStr) : markPrice;

  const sizeBtc = parseFloat(sizeBtcStr) > 0 ? parseFloat(sizeBtcStr) : 0;
  const notionalUsdt = sizeBtc * execPrice;
  const estMargin = leverage > 0 ? notionalUsdt / leverage : 0;
  const feeRate = orderType === 'LIMIT' ? MAKER_FEE_RATE : TAKER_FEE_RATE;
  const estFee = notionalUsdt * feeRate;

  const handleSwitchMode = (mode: MarginMode) => {
    setErrorMsg(null);
    const err = onChangeMarginMode(mode);
    if (err) {
      setErrorMsg(err);
    }
  };

  const handleSelectPct = (pct: number) => {
    setActivePct(pct);
    setErrorMsg(null);
    if (reduceOnly && session.position) {
      const pending = getPendingReduceOnlySize(session);
      const maxRem = Math.max(0, Number((session.position.size - pending).toFixed(6)));
      if (pct >= 100) {
        setSizeBtcStr(maxRem > 0 ? String(maxRem) : '');
      } else {
        const s = floorBtcQty((maxRem * pct) / 100, 4);
        setSizeBtcStr(s > 0 ? formatBtcQty(s, 4) : '');
      }
      return;
    }
    if (execPrice <= 0) return;
    const usableForMargin = availableBalance / (1 + leverage * TAKER_FEE_RATE * 1.05);
    const targetMargin = (usableForMargin * pct) / 100;
    const btc = floorBtcQty((targetMargin * leverage) / execPrice, 4);
    setSizeBtcStr(btc > 0 ? formatBtcQty(btc, 4) : '');
  };

  const tpVal = withTpSl && parseFloat(tpStr) > 0 ? parseFloat(tpStr) : undefined;
  const slVal = withTpSl && parseFloat(slStr) > 0 ? parseFloat(slStr) : undefined;

  const handlePlace = (side: OrderSide) => {
    setErrorMsg(null);
    if (sizeBtc <= 0) {
      setErrorMsg('请输入下单数量或点击仓位比例快捷按钮');
      return;
    }
    if (orderType === 'MARKET') {
      const err = onSubmitMarket({
        side,
        size: sizeBtc,
        leverage,
        takeProfit: tpVal,
        stopLoss: slVal,
        reduceOnly,
      });
      if (err) {
        setErrorMsg(err);
      } else {
        setSizeBtcStr('');
        setActivePct(null);
      }
    } else {
      const lp = parseFloat(limitPriceStr);
      if (!(lp > 0)) {
        setErrorMsg('请输入有效的限价委托价格');
        return;
      }
      const err = onSubmitLimit({
        side,
        price: lp,
        size: sizeBtc,
        leverage,
        takeProfit: tpVal,
        stopLoss: slVal,
        reduceOnly,
      });
      if (err) {
        setErrorMsg(err);
      } else {
        setSizeBtcStr('');
        setActivePct(null);
      }
    }
  };

  const tpSlPreview = useMemo(() => {
    if (!withTpSl || execPrice <= 0 || sizeBtc <= 0) return null;
    const tpDiff = tpVal ? Math.abs(tpVal - execPrice) * sizeBtc : null;
    const slDiff = slVal ? Math.abs(execPrice - slVal) * sizeBtc : null;
    const rr = tpDiff && slDiff && slDiff > 0 ? tpDiff / slDiff : null;
    return { tpDiff, slDiff, rr };
  }, [withTpSl, execPrice, sizeBtc, tpVal, slVal]);

  const lockedOrderMargin = useMemo(
    () => session.openOrders.reduce((acc, o) => acc + o.reservedMargin, 0),
    [session.openOrders]
  );
  const crossBacking = Math.max(0, session.walletBalance - lockedOrderMargin - estFee);

  const longLiq =
    execPrice > 0
      ? computeLiquidationPrice('LONG', execPrice, leverage, marginMode, sizeBtc, crossBacking)
      : 0;
  const shortLiq =
    execPrice > 0
      ? computeLiquidationPrice('SHORT', execPrice, leverage, marginMode, sizeBtc, crossBacking)
      : 0;

  const sliderPos = leverageToSlider(leverage);
  const sliderFillPct = (sliderPos / SLIDER_MAX) * 100;
  const levRiskClass = leverage >= 50 ? 'risk-high' : leverage >= 20 ? 'risk-mid' : '';

  const applyLeverage = (nextLev: number) => {
    const clamped = Math.max(1, Math.min(100, Math.round(nextLev)));
    setLeverage(clamped);
    setActivePct(null);
    setErrorMsg(null);
  };

  return (
    <aside
      className={`order-panel ${isMobileSheet ? 'mobile-sheet-panel' : ''}`}
      style={isMobileSheet ? { width: '100%' } : { width: `${widthPx}px` }}
    >
      <div className="order-panel-header">
        <div className="margin-mode-switcher">
          <button
            type="button"
            className={marginMode === 'ISOLATED' ? 'active' : ''}
            onClick={() => handleSwitchMode('ISOLATED')}
          >
            逐仓
          </button>
          <button
            type="button"
            className={marginMode === 'CROSS' ? 'active' : ''}
            onClick={() => handleSwitchMode('CROSS')}
          >
            全仓
          </button>
          <span className="mode-help-trigger" tabIndex={0} aria-label="查看逐仓与全仓区别">
            <HelpCircle size={13} />
            <div className="margin-help-tooltip" role="tooltip">
              <div>
                <b>逐仓 (Isolated)</b>：仅锁定本单保证金，极端行情强平时<b>最多只亏光本单保证金</b>，不影响账户其余余额。
              </div>
              <div>
                <b>全仓 (Cross)</b>：账户全部可用余额共享抗风险，轻仓时强平价更远，但若不设止损死扛到底，强平会<b>亏光全部账户余额</b>。
              </div>
            </div>
          </span>
        </div>
        <span className="fee-hint-tag">Maker 0.02% / Taker 0.05%</span>
      </div>

      {/* Non-Linear Logarithmic Leverage Slider (1x–100x, 10x at exact 50% center) */}
      <div className="leverage-section">
        <div className="sec-label-row">
          <span>合约杠杆</span>
          <div className="lev-stepper-box">
            <button
              type="button"
              className="lev-step-btn"
              onClick={() => applyLeverage(leverage - 1)}
              disabled={leverage <= 1}
              aria-label="降低杠杆"
            >
              −
            </button>
            <strong className={`lev-readout ${levRiskClass}`}>{leverage}x</strong>
            <button
              type="button"
              className="lev-step-btn"
              onClick={() => applyLeverage(leverage + 1)}
              disabled={leverage >= 100}
              aria-label="提高杠杆"
            >
              +
            </button>
          </div>
        </div>

        <div className="lev-slider-wrap">
          <div className="lev-rail-area">
            <div className="lev-track-bg">
              <div
                className={`lev-track-fill ${levRiskClass}`}
                style={{ width: `${sliderFillPct}%` }}
              />
            </div>
            <div
              className={`lev-custom-thumb ${levRiskClass}`}
              style={{ left: `${sliderFillPct}%` }}
              aria-hidden="true"
            />
            <input
              type="range"
              min={0}
              max={SLIDER_MAX}
              step={1}
              value={sliderPos}
              onChange={(e) => applyLeverage(sliderToLeverage(Number(e.target.value)))}
              className={`lev-range-input ${levRiskClass}`}
              aria-label="调节合约杠杆倍数"
            />
          </div>
          <div className="lev-ticks-bar">
            {LEVERAGE_TICKS.map((tk, idx) => {
              const pct = (idx / (LEVERAGE_TICKS.length - 1)) * 100;
              return (
                <button
                  type="button"
                  key={tk}
                  className={`lev-tick-mark ${leverage === tk ? 'active' : ''}`}
                  style={{ left: `${pct}%` }}
                  onClick={() => applyLeverage(tk)}
                >
                  <span className="lev-tick-dot" />
                  <span>{tk}x</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Order Type Tabs */}
      <div className="order-type-tabs">
        <button
          type="button"
          className={orderType === 'MARKET' ? 'active' : ''}
          onClick={() => {
            setOrderType('MARKET');
            setErrorMsg(null);
          }}
        >
          市价委托
        </button>
        <button
          type="button"
          className={orderType === 'LIMIT' ? 'active' : ''}
          onClick={() => {
            setOrderType('LIMIT');
            if (!limitPriceStr && markPrice > 0) {
              setLimitPriceStr(markPrice.toFixed(1));
            }
            setErrorMsg(null);
          }}
        >
          限价委托
        </button>
      </div>

      <div className="avail-row">
        <span>可用保证金</span>
        <strong>{formatUSDT(availableBalance)} USDT</strong>
      </div>

      {/* Limit Price Input */}
      {orderType === 'LIMIT' ? (
        <div className="order-field">
          <div className="field-top">
            <label>委托价格 (USDT)</label>
            <button
              type="button"
              className="link-mini-btn"
              onClick={() => setLimitPriceStr(markPrice.toFixed(1))}
            >
              填入最新价 {formatPrice(markPrice)}
            </button>
          </div>
          <input
            type="number"
            step="any"
            value={limitPriceStr}
            onChange={(e) => setLimitPriceStr(e.target.value)}
            placeholder="输入委托价"
          />
        </div>
      ) : (
        <div className="order-field">
          <div className="field-top">
            <label>成交价格</label>
            <span className="mark-price-inline">当前市价 ≈ {formatPrice(markPrice)}</span>
          </div>
          <input
            type="text"
            value="以当前最优市价立即成交"
            disabled
            className="disabled-market-input"
          />
        </div>
      )}

      {/* Quantity Input + Percentage Buttons */}
      <div className="order-field">
        <div className="field-top">
          <label>数量 (BTC)</label>
          <span className="notional-hint">名义价值 ≈ {formatUSDT(notionalUsdt)} USDT</span>
        </div>
        <input
          type="number"
          step="any"
          min="0"
          value={sizeBtcStr}
          onChange={(e) => {
            setSizeBtcStr(e.target.value);
            setActivePct(null);
            setErrorMsg(null);
          }}
          placeholder="0.0000"
        />
        <div className="pct-slider-btns">
          {[25, 50, 75, 100].map((pct) => (
            <button
              key={pct}
              type="button"
              className={activePct === pct ? 'active' : ''}
              onClick={() => handleSelectPct(pct)}
            >
              {pct}%
            </button>
          ))}
        </div>
      </div>

      {/* TP / SL Toggle & Reduce-Only */}
      <div className="tpsl-toggle-block">
        {!reduceOnly && (
          <label className="inline-check">
            <input
              type="checkbox"
              checked={withTpSl}
              onChange={(e) => setWithTpSl(e.target.checked)}
            />
            <span>止盈 / 止损 (TP/SL)</span>
          </label>
        )}

        {session.position && (
          <label className="inline-check">
            <input
              type="checkbox"
              checked={reduceOnly}
              onChange={(e) => {
                setReduceOnly(e.target.checked);
                if (e.target.checked) setWithTpSl(false);
              }}
            />
            <span>只减仓</span>
          </label>
        )}
      </div>

      {withTpSl && !reduceOnly && (
        <div className="tpsl-inputs-box">
          <div className="tpsl-grid">
            <div>
              <label>止盈触发价 (TP)</label>
              <input
                type="number"
                step="any"
                value={tpStr}
                onChange={(e) => setTpStr(e.target.value)}
                placeholder="选填"
              />
            </div>
            <div>
              <label>止损触发价 (SL)</label>
              <input
                type="number"
                step="any"
                value={slStr}
                onChange={(e) => setSlStr(e.target.value)}
                placeholder="选填"
              />
            </div>
          </div>
          {tpSlPreview && (tpSlPreview.tpDiff || tpSlPreview.slDiff) && (
            <div className="tpsl-preview-line">
              {tpSlPreview.tpDiff !== null && (
                <span className="text-up">预计止盈 +{formatUSDT(tpSlPreview.tpDiff)}</span>
              )}
              {tpSlPreview.slDiff !== null && (
                <span className="text-down">预计止损 -{formatUSDT(tpSlPreview.slDiff)}</span>
              )}
              {tpSlPreview.rr !== null && <span>盈亏比 {tpSlPreview.rr.toFixed(2)}:1</span>}
            </div>
          )}
        </div>
      )}

      {errorMsg && <div className="order-error-msg">{errorMsg}</div>}

      {/* Buy Long / Sell Short Action Buttons */}
      <div className="order-submit-btns">
        <button
          type="button"
          className="btn-buy-long"
          disabled={disabled}
          onClick={() => handlePlace('LONG')}
        >
          <span>{reduceOnly ? '买入平空' : '买入 / 做多'}</span>
          <small>
            {reduceOnly
              ? '只减仓委托'
              : `强平 ${
                  marginMode === 'CROSS' && sizeBtc <= 0
                    ? '输数量预估'
                    : longLiq > 0
                      ? formatPrice(longLiq)
                      : '无强平'
                }`}
          </small>
        </button>
        <button
          type="button"
          className="btn-sell-short"
          disabled={disabled}
          onClick={() => handlePlace('SHORT')}
        >
          <span>{reduceOnly ? '卖出平多' : '卖出 / 做空'}</span>
          <small>
            {reduceOnly
              ? '只减仓委托'
              : `强平 ${
                  marginMode === 'CROSS' && sizeBtc <= 0
                    ? '输数量预估'
                    : shortLiq > 0
                      ? formatPrice(shortLiq)
                      : '--'
                }`}
          </small>
        </button>
      </div>

      <div className="order-cost-summary">
        <div>
          <span>保证金模式</span>
          <b>{marginMode === 'CROSS' ? '全仓共享' : '逐仓隔离'}</b>
        </div>
        <div>
          <span>起始保证金</span>
          <b>{formatUSDT(reduceOnly ? 0 : estMargin)} USDT</b>
        </div>
        <div>
          <span>预估手续费</span>
          <b>{formatUSDT(estFee)} USDT</b>
        </div>
      </div>

      {/* Bottom-Right Macro Environment & Live Breaking Wire (desktop dock only; mobile uses top banners) */}
      {!isMobileSheet && (
        <MacroMonitorWidget
          currentClock={currentClock}
          newsPopupEnabled={newsPopupEnabled}
          onToggleNewsPopup={onToggleNewsPopup}
          onInspectView={onInspectMacro}
        />
      )}
    </aside>
  );
};
