import { lowerBoundTime } from '../engine/aggregator';
import { Candle } from '../types/trading';
import { formatPrice } from '../utils/format';
import { HISTORICAL_MACRO_EVENTS } from './macroCalendar';
import { FOMC_RATE_HISTORY, getAllMacroSnapshots, getFedStatusAtClock } from './macroMarkets';

export interface NewsFlashItem {
  id: string;
  time: number; // UTC seconds
  tag: '宏观' | '快讯' | '异动' | '美股' | '盘点';
  text: string;
  urgent?: boolean;
}

function uTime(dateStr: string, h = 12, m = 0): number {
  const [y, mo, d] = dateStr.split('-').map(Number);
  return Math.floor(Date.UTC(y, mo - 1, d, h, m, 0) / 1000);
}

/**
 * Curated landmark historical crypto & macro headlines (2018 - 2025), timestamped in UTC.
 * Strictly gated by `item.time <= currentClock` during replay.
 */
const CURATED_HISTORICAL_FLASHES: NewsFlashItem[] = [
  { id: 'nw_2018_1114', time: uTime('2018-11-14', 16, 0), tag: '快讯', text: '算力大战引发市场避险情绪升温，BTC 跌破 6,000 USDT 长期横盘支撑区。', urgent: true },
  { id: 'nw_2019_0618', time: uTime('2019-06-18', 10, 0), tag: '快讯', text: 'Facebook 正式发布加密货币项目 Libra 白皮书，引发全球主流机构关注加密资产。', urgent: true },
  { id: 'nw_2019_1025', time: uTime('2019-10-25', 11, 30), tag: '快讯', text: '区块链技术上升至核心战略关注焦点，加密市场做多情绪急速升温。', urgent: true },
  // 2020-03 312 Window
  { id: 'nw_2020_0311_who', time: uTime('2020-03-11', 16, 30), tag: '宏观', text: '世卫组织宣布新冠疫情构成全球大流行，欧美股指期货全线重挫。', urgent: true },
  { id: 'nw_2020_0312_cb', time: uTime('2020-03-12', 13, 35), tag: '美股', text: '标普 500 指数开盘暴跌 7% 触发本周第二次一级熔断，全球出现美元流动性挤兑。', urgent: true },
  { id: 'nw_2020_0313_liq', time: uTime('2020-03-13', 2, 10), tag: '快讯', text: '加密衍生品市场遭遇连环多头清算，部分主流交易平台出现短时流动性枯竭。', urgent: true },
  { id: 'nw_2020_0315_qe', time: uTime('2020-03-15', 21, 5), tag: '宏观', text: '美联储紧急降息 100 个基点至 0%-0.25% 并启动 7,000 亿美元量化宽松计划。', urgent: true },
  { id: 'nw_2020_0511_halv', time: uTime('2020-05-11', 19, 23), tag: '快讯', text: '比特币于区块高度 630,000 完成第三次减半，区块奖励降至 6.25 BTC。', urgent: true },
  { id: 'nw_2020_1021_pypl', time: uTime('2020-10-21', 13, 0), tag: '快讯', text: '支付巨头 PayPal 宣布将允许美国用户直接在平台买卖并持有比特币。', urgent: true },
  // 2021 Bull & 519 Window
  { id: 'nw_2021_0208_tsla', time: uTime('2021-02-08', 12, 50), tag: '快讯', text: '特斯拉向 SEC 提交文件披露已购入价值 15 亿美元比特币，并计划支持其作为支付方式。', urgent: true },
  { id: 'nw_2021_0414_coin', time: uTime('2021-04-14', 17, 30), tag: '美股', text: '加密货币交易所 Coinbase 正式在纳斯达克直接上市（代码 COIN）。', urgent: true },
  { id: 'nw_2021_0518_assn', time: uTime('2021-05-18', 11, 0), tag: '快讯', text: '三大金融行业协会联合发布防范虚拟货币交易炒作风险公告，市场短线承压。', urgent: true },
  { id: 'nw_2021_0519_drop', time: uTime('2021-05-19', 13, 10), tag: '快讯', text: '全网高杠杆多单集中踩踏清算，主流交易所合约资金费率迅速转负，恐慌指数骤升。', urgent: true },
  { id: 'nw_2021_0521_fsc', time: uTime('2021-05-21', 13, 30), tag: '快讯', text: '监管层面明确提出打击比特币挖矿和交易行为，算力迁移预期升温。', urgent: true },
  { id: 'nw_2021_1019_bito', time: uTime('2021-10-19', 13, 30), tag: '美股', text: '美国首只比特币期货 ETF（ProShares BITO）正式在纽交所挂牌交易。', urgent: true },
  // 2022 Bear & FTX Window
  { id: 'nw_2022_0509_ust', time: uTime('2022-05-09', 20, 0), tag: '快讯', text: '算法稳定币 UST 严重脱钩跌破 0.90 美元，LFG 抛售储备引发市场恐慌。', urgent: true },
  { id: 'nw_2022_0613_cel', time: uTime('2022-06-13', 2, 0), tag: '快讯', text: '借贷平台 Celsius 宣布因极端市场条件暂停所有提现与转账业务。', urgent: true },
  { id: 'nw_2022_1106_cz', time: uTime('2022-11-06', 15, 45), tag: '快讯', text: 'Binance CEO 表示出于风险管理考虑，将逐步清算账面持有的全部 FTT 代币。', urgent: true },
  { id: 'nw_2022_1108_pause', time: uTime('2022-11-08', 11, 30), tag: '快讯', text: '链上数据显示 FTX 提币出现积压拥堵，市场避险情绪急剧恶化。', urgent: true },
  { id: 'nw_2022_1108_loi', time: uTime('2022-11-08', 16, 10), tag: '快讯', text: 'Binance 签署无约束力意向书拟评估收购 FTX.com，盘面短线剧烈上下扫损。', urgent: true },
  { id: 'nw_2022_1109_drop', time: uTime('2022-11-09', 21, 0), tag: '快讯', text: 'Binance 宣布根据尽职调查结果决定放弃收购 FTX，加密市场全线破位下挫。', urgent: true },
  { id: 'nw_2022_1111_ch11', time: uTime('2022-11-11', 14, 15), tag: '快讯', text: 'FTX 集团及 Alameda Research 正式在美国提交第 11 章破产重组申请。', urgent: true },
  // 2023 SVB & ETF Filing
  { id: 'nw_2023_0311_usdc', time: uTime('2023-03-11', 3, 0), tag: '快讯', text: 'Circle 披露 33 亿美元储备存放于硅谷银行，USDC 短线脱钩引发避险调仓。', urgent: true },
  { id: 'nw_2023_0312_btfp', time: uTime('2023-03-12', 22, 15), tag: '宏观', text: '美联储与财政部联合宣布设立 BTFP 银行定期融资计划，全额保障硅谷银行储户存款。', urgent: true },
  { id: 'nw_2023_0615_ibit', time: uTime('2023-06-15', 20, 30), tag: '快讯', text: '全球最大资管巨头贝莱德（BlackRock）正式向美 SEC 提交现货比特币 ETF 申请。', urgent: true },
  // 2024 ETF & Halving & 805 Carry Unwind
  { id: 'nw_2024_0108_fees', time: uTime('2024-01-08', 13, 30), tag: '快讯', text: '多家现货比特币 ETF 发行商提交最终 S-1 费率修订文件，贝莱德、富达展开费率竞争。', urgent: false },
  { id: 'nw_2024_0109_fake', time: uTime('2024-01-09', 21, 12), tag: '快讯', text: '美 SEC 官方社交媒体账号遭异常访问发布未授权消息，主席随后的澄清引发盘面剧烈插针。', urgent: true },
  { id: 'nw_2024_0110_etf', time: uTime('2024-01-10', 21, 45), tag: '快讯', text: '重磅：美国 SEC 正式批准 11 只现货比特币 ETF 上市交易！', urgent: true },
  { id: 'nw_2024_0111_vol', time: uTime('2024-01-11', 15, 0), tag: '美股', text: '现货比特币 ETF 上市首日开盘交投火爆，首小时成交额迅速突破 17 亿美元。', urgent: true },
  { id: 'nw_2024_0420_halv', time: uTime('2024-04-20', 0, 9), tag: '快讯', text: '比特币于区块高度 840,000 完成第四次减半，区块奖励由 6.25 BTC 降至 3.125 BTC。', urgent: true },
  { id: 'nw_2024_0805_carry', time: uTime('2024-08-05', 4, 30), tag: '宏观', text: '日元套息交易大规模平仓引发亚太股市暴跌，日经225指数重挫逾12%，全球风险资产遭抛售。', urgent: true },
  { id: 'nw_2024_0807_boj', time: uTime('2024-08-07', 2, 30), tag: '宏观', text: '日本央行副行长内田真一发声安抚市场：在金融市场不稳定时不会贸然加息。', urgent: true },
];

/**
 * Generates zero-lookahead rolling intraday news flashes up to `currentClock`.
 * Combines:
 * 1. Curated historical headlines
 * 2. Scheduled Macro Economic Calendar & FOMC broadcasts
 * 3. Live market & cross-asset tape flashes synthesized directly from actual historical candles!
 */
export function buildLiveNewsFeed(
  currentClock: number,
  minuteBars: Candle[],
  limit = 25
): NewsFlashItem[] {
  const windowStart = currentClock - 72 * 3600; // Last 72 hours of wire activity
  const items: NewsFlashItem[] = [];

  // 1. Curated historical headlines strictly within [windowStart - 4d, currentClock]
  for (const h of CURATED_HISTORICAL_FLASHES) {
    if (h.time <= currentClock && h.time >= currentClock - 7 * 86400) {
      items.push(h);
    }
  }

  // 2. Macro Economic Calendar auto-flashes (30m warning + exact release)
  for (const ev of HISTORICAL_MACRO_EVENTS) {
    const warnT = ev.time - 1800;
    if (warnT <= currentClock && warnT >= windowStart) {
      items.push({
        id: `mac_warn_${ev.id}`,
        time: warnT,
        tag: '宏观',
        text: `日程提醒：30分钟后将公布「${ev.title}」（前值 ${ev.previous} / 市场预期 ${ev.forecast}）。`,
      });
    }
    if (ev.time <= currentClock && ev.time >= windowStart) {
      items.push({
        id: `mac_rel_${ev.id}`,
        time: ev.time,
        tag: '宏观',
        text: `数据发布：${ev.title} 实际录得 ${ev.actual}（市场预期 ${ev.forecast}，前值 ${ev.previous}）。`,
        urgent: ev.impact === 3,
      });
    }
  }

  // 3. FOMC Rate Decision auto-flashes
  for (const fomc of FOMC_RATE_HISTORY) {
    if (fomc.time <= currentClock && fomc.time >= currentClock - 7 * 86400) {
      items.push({
        id: `fomc_${fomc.time}`,
        time: fomc.time,
        tag: '宏观',
        text: `美联储利率决议：联邦基金目标利率调整 ${fomc.changeLabel} 至 ${fomc.rangeLabel}（${fomc.note}）。`,
        urgent: true,
      });
    }
  }

  // 4. Real-time Market Tape & Cross-Asset Session Briefings (works on ANY date in 2018-2026!)
  if (minuteBars.length > 0) {
    const endIdx = lowerBoundTime(minuteBars, currentClock);
    const startSearchTime = Math.max(minuteBars[0].time, currentClock - 48 * 3600);
    const startHour = Math.ceil(startSearchTime / 3600) * 3600;
    const endHour = Math.floor(currentClock / 3600) * 3600;

    for (let hTs = startHour; hTs <= endHour; hTs += 3600) {
      const hStartIdx = lowerBoundTime(minuteBars, hTs - 3600);
      const hEndIdx = Math.min(endIdx, lowerBoundTime(minuteBars, hTs));
      if (hEndIdx <= hStartIdx) continue;

      let open = minuteBars[hStartIdx].open;
      let close = minuteBars[hEndIdx - 1].close;
      let high = -Infinity;
      let low = Infinity;
      for (let k = hStartIdx; k < hEndIdx; k++) {
        if (minuteBars[k].high > high) high = minuteBars[k].high;
        if (minuteBars[k].low < low) low = minuteBars[k].low;
      }

      const movePct = open > 0 ? ((close - open) / open) * 100 : 0;
      const rangePct = low > 0 ? ((high - low) / low) * 100 : 0;

      // Hourly price momentum / volatility alert
      if (Math.abs(movePct) >= 1.65) {
        const isUp = movePct > 0;
        items.push({
          id: `tape_mv_${hTs}`,
          time: hTs,
          tag: '异动',
          text: isUp
            ? `BTC 短线放量走强，过去1小时拉升 +${movePct.toFixed(2)}%，最高触及 ${formatPrice(high)} USDT。`
            : `BTC 短线快速回落，过去1小时下挫 ${movePct.toFixed(2)}%，最低下探 ${formatPrice(low)} USDT。`,
          urgent: Math.abs(movePct) >= 3.0,
        });
      } else if (rangePct >= 2.2) {
        items.push({
          id: `tape_wick_${hTs}`,
          time: hTs,
          tag: '异动',
          text: `BTC 盘中波动加剧，1小时内高低振幅达 ${rangePct.toFixed(2)}%（${formatPrice(low)} - ${formatPrice(high)} USDT）。`,
        });
      }

      // Scheduled Intraday Cross-Market Briefings (01:00 UTC Asian Morning, 14:30 UTC US Open, 21:00 UTC US Close)
      const utcHour = new Date(hTs * 1000).getUTCHours();
      const dow = new Date(hTs * 1000).getUTCDay();
      const isWeekday = dow >= 1 && dow <= 5;

      if (utcHour === 1) {
        const fed = getFedStatusAtClock(hTs).current;
        items.push({
          id: `brief_asia_${hTs}`,
          time: hTs,
          tag: '盘点',
          text: `亚盘早间观察：BTC 现报 ${formatPrice(close)} USDT，当前美联储基准利率区间维持在 ${fed.rangeLabel}。`,
        });
      } else if (utcHour === 14 && isWeekday && hTs + 1800 <= currentClock) {
        const usOpenT = hTs + 1800; // 14:30 UTC
        const snaps = getAllMacroSnapshots(usOpenT);
        const dxy = snaps.find((s) => s.id === 'DXY');
        const ndx = snaps.find((s) => s.id === 'NASDAQ');
        const spx = snaps.find((s) => s.id === 'SPX');
        if (dxy && ndx && spx) {
          items.push({
            id: `brief_usopen_${usOpenT}`,
            time: usOpenT,
            tag: '美股',
            text: `美股开盘联动：纳指现报 ${ndx.valueText} (${ndx.subText})，标普500报 ${spx.valueText}，美元指数 DXY 报 ${dxy.valueText}。`,
          });
        }
      } else if (utcHour === 21 && isWeekday) {
        const snaps = getAllMacroSnapshots(hTs);
        const dxy = snaps.find((s) => s.id === 'DXY');
        const spx = snaps.find((s) => s.id === 'SPX');
        if (dxy && spx) {
          items.push({
            id: `brief_usclose_${hTs}`,
            time: hTs,
            tag: '美股',
            text: `美盘尾盘快讯：标普500指数运行于 ${spx.valueText} (${spx.subText})，DXY 美元指数报 ${dxy.valueText}。`,
          });
        }
      }
    }

    // Also check latest 15-minute acute spike right up to currentClock so mid-hour action pops immediately!
    const m15Floor = Math.floor(currentClock / 900) * 900;
    if (m15Floor > endHour) {
      const qStartIdx = lowerBoundTime(minuteBars, m15Floor - 900);
      if (endIdx > qStartIdx) {
        const qOpen = minuteBars[qStartIdx].open;
        const qClose = minuteBars[endIdx - 1].close;
        const qPct = qOpen > 0 ? ((qClose - qOpen) / qOpen) * 100 : 0;
        if (Math.abs(qPct) >= 1.35) {
          items.push({
            id: `tape_15m_${m15Floor}`,
            time: m15Floor,
            tag: '异动',
            text:
              qPct > 0
                ? `急涨异动：BTC 15分钟内快速拉升 +${qPct.toFixed(2)}%，现报 ${formatPrice(qClose)} USDT。`
                : `急跌异动：BTC 15分钟内快速跳水 ${qPct.toFixed(2)}%，现报 ${formatPrice(qClose)} USDT。`,
            urgent: true,
          });
        }
      }
    }
  }

  items.sort((a, b) => b.time - a.time);
  return items.slice(0, limit);
}
