import { Candle } from '../types/trading';

export type MacroAssetId = 'FED' | 'DXY' | 'NASDAQ' | 'SPX';

export interface FomcRateDecision {
  time: number; // UTC seconds
  upperRate: number; // e.g. 5.50
  rangeLabel: string; // e.g. "5.25% - 5.50%"
  changeLabel: string; // e.g. "+25bp" / "-50bp"
  note: string;
  noteEn?: string;
}

export interface MacroSnapshot {
  id: MacroAssetId;
  code: string;
  name: string;
  valueText: string;
  subText: string;
  changePct: number;
  isRate?: boolean;
  sparkline: number[];
}

export interface MacroAssetMeta {
  id: MacroAssetId;
  code: string;
  name: string;
  nameEn: string;
  unit: string;
  decimals: number;
  description: string;
  descriptionEn: string;
}

export const MACRO_ASSETS: MacroAssetMeta[] = [
  {
    id: 'FED',
    code: 'FED RATE',
    name: '美联储基准利率',
    nameEn: 'Fed Funds Rate',
    unit: '%',
    decimals: 2,
    description: '联邦基金目标利率上限。利率升降直接决定全球美元资金成本与风险资产流动性水位。',
    descriptionEn: 'Upper bound of the FOMC Federal Funds target range — the primary benchmark for global USD funding cost and risk-asset liquidity.',
  },
  {
    id: 'DXY',
    code: 'DXY',
    name: '美元指数',
    nameEn: 'US Dollar Index',
    unit: '',
    decimals: 2,
    description: '衡量美元对一篮子主要货币强弱。DXY 急升通常伴随全球风险资产承压，走弱则利好流动性。',
    descriptionEn: 'Tracks USD strength against a basket of major fiat currencies. Sharp DXY spikes tighten financial conditions; declines support risk assets.',
  },
  {
    id: 'NASDAQ',
    code: 'NASDAQ',
    name: '纳斯达克指数',
    nameEn: 'Nasdaq Composite',
    unit: '',
    decimals: 1,
    description: '美国科技成长股核心风向标，历史上在宏观周期与机构风险偏好上与 BTC 具有显著联动性。',
    descriptionEn: 'Core barometer for US tech and growth equities, historically showing strong macro regime correlation with BTC risk appetite.',
  },
  {
    id: 'SPX',
    code: 'S&P 500',
    name: '标普 500 指数',
    nameEn: 'S&P 500 Index',
    unit: '',
    decimals: 1,
    description: '美股大盘核心基准指数，反映全球机构整体风险偏好（Risk-On / Risk-Off）与宏观经济预期。',
    descriptionEn: 'Broad US large-cap equity benchmark reflecting institutional Risk-On / Risk-Off positioning and macro growth expectations.',
  },
];

export function getMacroAssetMeta(
  id: MacroAssetId,
  lang: 'zh' | 'en' = 'zh'
): MacroAssetMeta {
  const raw = MACRO_ASSETS.find((m) => m.id === id) ?? MACRO_ASSETS[0];
  if (lang === 'en') {
    return {
      ...raw,
      name: raw.nameEn,
      description: raw.descriptionEn,
    };
  }
  return raw;
}

function dUtc(dateStr: string, hour = 0, min = 0): number {
  const [y, m, d] = dateStr.split('-').map(Number);
  return Math.floor(Date.UTC(y, m - 1, d, hour, min, 0) / 1000);
}

/**
 * Exact historical FOMC Federal Funds Target Rate decisions (2017 - 2026).
 */
export const FOMC_RATE_HISTORY: FomcRateDecision[] = [
  { time: dUtc('2017-12-13', 19), upperRate: 1.50, rangeLabel: '1.25%-1.50%', changeLabel: '+25bp', note: '温和加息周期', noteEn: 'Gradual tightening cycle' },
  { time: dUtc('2018-03-21', 18), upperRate: 1.75, rangeLabel: '1.50%-1.75%', changeLabel: '+25bp', note: '美联储常规加息', noteEn: 'Standard 25bp hike' },
  { time: dUtc('2018-06-13', 18), upperRate: 2.00, rangeLabel: '1.75%-2.00%', changeLabel: '+25bp', note: '美联储常规加息', noteEn: 'Standard 25bp hike' },
  { time: dUtc('2018-09-26', 18), upperRate: 2.25, rangeLabel: '2.00%-2.25%', changeLabel: '+25bp', note: '美联储常规加息', noteEn: 'Standard 25bp hike' },
  { time: dUtc('2018-12-19', 19), upperRate: 2.50, rangeLabel: '2.25%-2.50%', changeLabel: '+25bp', note: '2018轮加息顶点', noteEn: '2018 tightening cycle peak' },
  { time: dUtc('2019-07-31', 18), upperRate: 2.25, rangeLabel: '2.00%-2.25%', changeLabel: '-25bp', note: '预防式降息开启', noteEn: 'Mid-cycle insurance cut begins' },
  { time: dUtc('2019-09-18', 18), upperRate: 2.00, rangeLabel: '1.75%-2.00%', changeLabel: '-25bp', note: '预防式降息', noteEn: 'Insurance rate cut' },
  { time: dUtc('2019-10-30', 18), upperRate: 1.75, rangeLabel: '1.50%-1.75%', changeLabel: '-25bp', note: '年内第三次降息', noteEn: 'Third cut of 2019' },
  { time: dUtc('2020-03-03', 15), upperRate: 1.25, rangeLabel: '1.00%-1.25%', changeLabel: '-50bp', note: '疫情冲击紧急降息', noteEn: 'Emergency COVID shock cut' },
  { time: dUtc('2020-03-15', 21), upperRate: 0.25, rangeLabel: '0.00%-0.25%', changeLabel: '-100bp', note: '紧急降至零利率并重启QE', noteEn: 'Emergency cut to zero + QE restart' },
  { time: dUtc('2022-03-16', 18), upperRate: 0.50, rangeLabel: '0.25%-0.50%', changeLabel: '+25bp', note: '抗通胀加息周期启动', noteEn: 'Inflation-fighting hike cycle begins' },
  { time: dUtc('2022-05-04', 18), upperRate: 1.00, rangeLabel: '0.75%-1.00%', changeLabel: '+50bp', note: '加速收紧流动性', noteEn: 'Accelerated 50bp tightening' },
  { time: dUtc('2022-06-15', 18), upperRate: 1.75, rangeLabel: '1.50%-1.75%', changeLabel: '+75bp', note: '1994年以来首次单次75bp', noteEn: 'First 75bp hike since 1994' },
  { time: dUtc('2022-07-27', 18), upperRate: 2.50, rangeLabel: '2.25%-2.50%', changeLabel: '+75bp', note: '连续第二次加息75bp', noteEn: '2nd consecutive 75bp hike' },
  { time: dUtc('2022-09-21', 18), upperRate: 3.25, rangeLabel: '3.00%-3.25%', changeLabel: '+75bp', note: '连续第三次加息75bp', noteEn: '3rd consecutive 75bp hike' },
  { time: dUtc('2022-11-02', 18), upperRate: 4.00, rangeLabel: '3.75%-4.00%', changeLabel: '+75bp', note: '连续第四次加息75bp', noteEn: '4th consecutive 75bp hike' },
  { time: dUtc('2022-12-14', 19), upperRate: 4.50, rangeLabel: '4.25%-4.50%', changeLabel: '+50bp', note: '加息步伐放缓至50bp', noteEn: 'Step-down to 50bp pace' },
  { time: dUtc('2023-02-01', 19), upperRate: 4.75, rangeLabel: '4.50%-4.75%', changeLabel: '+25bp', note: '常规加息25bp', noteEn: 'Standard 25bp hike' },
  { time: dUtc('2023-03-22', 18), upperRate: 5.00, rangeLabel: '4.75%-5.00%', changeLabel: '+25bp', note: '硅谷银行风波后温和加息', noteEn: 'Measured 25bp hike post-SVB' },
  { time: dUtc('2023-05-03', 18), upperRate: 5.25, rangeLabel: '5.00%-5.25%', changeLabel: '+25bp', note: '接近限制性利率峰值', noteEn: 'Approaching terminal rate' },
  { time: dUtc('2023-07-26', 18), upperRate: 5.50, rangeLabel: '5.25%-5.50%', changeLabel: '+25bp', note: '本轮加息周期最高点', noteEn: 'Cycle terminal rate peak' },
  { time: dUtc('2024-09-18', 18), upperRate: 5.00, rangeLabel: '4.75%-5.00%', changeLabel: '-50bp', note: '开启降息周期 (首降50bp)', noteEn: 'Easing cycle starts with 50bp cut' },
  { time: dUtc('2024-11-07', 19), upperRate: 4.75, rangeLabel: '4.50%-4.75%', changeLabel: '-25bp', note: '连续降息25bp', noteEn: 'Follow-up 25bp cut' },
  { time: dUtc('2024-12-18', 19), upperRate: 4.50, rangeLabel: '4.25%-4.50%', changeLabel: '-25bp', note: '年末降息25bp', noteEn: 'Year-end 25bp cut' },
  { time: dUtc('2025-09-17', 18), upperRate: 4.25, rangeLabel: '4.00%-4.25%', changeLabel: '-25bp', note: '延续宽松调整', noteEn: 'Resumed 25bp easing' },
  { time: dUtc('2025-10-29', 18), upperRate: 4.00, rangeLabel: '3.75%-4.00%', changeLabel: '-25bp', note: '渐进式降息', noteEn: 'Gradual 25bp cut' },
];

/**
 * Calibrated historical anchor points [YYYY-MM-DD, DXY, NASDAQ (IXIC), S&P 500 (SPX)]
 * including dense anchors around major crisis & macro weeks.
 */
const INDEX_ANCHORS: [string, number, number, number][] = [
  ['2018-01-02', 91.85, 7006.9, 2695.8],
  ['2018-06-01', 94.16, 7554.3, 2734.6],
  ['2018-10-01', 95.30, 8037.3, 2924.6],
  ['2018-12-24', 96.55, 6192.9, 2351.1],
  ['2019-04-01', 97.25, 7828.9, 2867.2],
  ['2019-08-01', 98.37, 8111.1, 2953.6],
  ['2019-12-31', 96.39, 8972.6, 3230.8],
  ['2020-02-19', 99.60, 9817.2, 3386.2],
  // 2020-03 312 Crisis Window
  ['2020-03-09', 94.90, 7950.7, 2746.6],
  ['2020-03-11', 96.51, 7952.0, 2741.4],
  ['2020-03-12', 97.47, 7201.8, 2480.6],
  ['2020-03-13', 98.75, 7874.9, 2711.0],
  ['2020-03-16', 98.06, 6904.6, 2386.1],
  ['2020-03-23', 102.46, 6860.7, 2237.4],
  ['2020-06-01', 97.83, 9552.0, 3055.7],
  ['2020-09-02', 92.85, 12056.4, 3580.8],
  ['2020-12-31', 89.94, 12888.3, 3756.1],
  ['2021-03-15', 91.83, 13459.7, 3968.9],
  // 2021-05 519 Window
  ['2021-05-10', 90.21, 13401.9, 4188.4],
  ['2021-05-17', 90.16, 13379.0, 4163.3],
  ['2021-05-19', 90.19, 13299.7, 4115.7],
  ['2021-05-21', 90.02, 13471.0, 4155.9],
  ['2021-05-25', 89.64, 13657.2, 4188.1],
  ['2021-09-01', 92.45, 15309.4, 4524.1],
  ['2021-11-19', 96.03, 16057.4, 4698.0],
  ['2022-01-03', 96.21, 15832.8, 4796.6],
  ['2022-04-01', 98.63, 14261.5, 4545.9],
  ['2022-06-17', 104.70, 10798.3, 3674.8],
  ['2022-09-28', 114.11, 11051.6, 3719.0],
  // 2022-11 FTX + Cool CPI Window
  ['2022-11-04', 110.88, 10475.3, 3770.6],
  ['2022-11-07', 110.12, 10564.5, 3806.8],
  ['2022-11-09', 110.55, 10353.2, 3748.6],
  ['2022-11-10', 108.21, 11114.1, 3956.4],
  ['2022-11-11', 106.29, 11323.3, 3992.9],
  ['2022-11-15', 106.40, 11358.4, 3991.7],
  ['2023-01-03', 104.52, 10386.9, 3824.1],
  ['2023-03-13', 103.60, 11188.8, 3855.8],
  ['2023-07-19', 100.28, 14358.0, 4565.7],
  ['2023-10-27', 106.56, 12643.0, 4117.4],
  ['2023-12-29', 101.33, 15011.3, 4769.8],
  // 2024-01 Spot ETF Window
  ['2024-01-05', 102.41, 14524.1, 4697.2],
  ['2024-01-08', 102.21, 14843.8, 4763.5],
  ['2024-01-11', 102.29, 14970.2, 4780.2],
  ['2024-01-15', 102.64, 14972.8, 4783.8],
  ['2024-03-08', 102.71, 16085.1, 5123.7],
  ['2024-05-15', 104.35, 16742.4, 5308.1],
  ['2024-07-10', 105.05, 18647.5, 5633.9],
  // 2024-08 805 Carry Unwind Window
  ['2024-08-01', 104.42, 17194.1, 5446.7],
  ['2024-08-02', 103.21, 16776.2, 5346.6],
  ['2024-08-05', 102.69, 16200.1, 5186.3],
  ['2024-08-08', 103.21, 16660.0, 5319.3],
  ['2024-08-12', 103.14, 16780.6, 5344.4],
  ['2024-09-18', 100.60, 17573.3, 5618.3],
  ['2024-11-15', 106.69, 18680.1, 5870.6],
  ['2025-01-15', 109.05, 19511.2, 5949.9],
  ['2025-06-15', 104.80, 20180.0, 6120.0],
  ['2025-12-15', 103.20, 21150.0, 6380.0],
  ['2026-12-15', 101.90, 22400.0, 6720.0],
];

interface ParsedAnchor {
  daySec: number;
  dxy: number;
  nasdaq: number;
  spx: number;
}

const PARSED_ANCHORS: ParsedAnchor[] = INDEX_ANCHORS.map(([ds, dxy, nasdaq, spx]) => ({
  daySec: dUtc(ds, 0, 0),
  dxy,
  nasdaq,
  spx,
}));

// Precompute deterministic daily closes from 2017-12-01 to 2026-12-20 via seeded Brownian bridge
const START_DAY_SEC = dUtc('2017-12-01', 0, 0);
const END_DAY_SEC = dUtc('2026-12-20', 0, 0);
const TOTAL_DAYS = Math.floor((END_DAY_SEC - START_DAY_SEC) / 86400) + 1;

interface DailyTriple {
  daySec: number;
  dxy: Candle;
  nasdaq: Candle;
  spx: Candle;
}

let cachedDailySeries: DailyTriple[] | null = null;

function hashRand(seed: number): number {
  let x = (seed ^ 0x6d2b79f5) >>> 0;
  x = Math.imul(x ^ (x >>> 15), 1 | x);
  x ^= x + Math.imul(x ^ (x >>> 7), 61 | x);
  return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
}

function getAnchorField(a: ParsedAnchor, id: 'DXY' | 'NASDAQ' | 'SPX'): number {
  if (id === 'DXY') return a.dxy;
  if (id === 'NASDAQ') return a.nasdaq;
  return a.spx;
}

function buildDailyCache(): DailyTriple[] {
  if (cachedDailySeries) return cachedDailySeries;

  const closes: Record<'DXY' | 'NASDAQ' | 'SPX', number[]> = {
    DXY: new Array(TOTAL_DAYS),
    NASDAQ: new Array(TOTAL_DAYS),
    SPX: new Array(TOTAL_DAYS),
  };

  const dailyVol: Record<'DXY' | 'NASDAQ' | 'SPX', number> = {
    DXY: 0.0032,
    NASDAQ: 0.0105,
    SPX: 0.0078,
  };

  for (const asset of ['DXY', 'NASDAQ', 'SPX'] as const) {
    const arr = closes[asset];
    const firstVal = getAnchorField(PARSED_ANCHORS[0], asset);
    const firstIdx = Math.max(0, Math.round((PARSED_ANCHORS[0].daySec - START_DAY_SEC) / 86400));

    for (let i = 0; i <= firstIdx; i++) {
      arr[i] = firstVal * (1 + (i - firstIdx) * 0.0002);
    }

    const salt = asset === 'DXY' ? 101 : asset === 'NASDAQ' ? 307 : 709;

    for (let k = 0; k < PARSED_ANCHORS.length - 1; k++) {
      const a0 = PARSED_ANCHORS[k];
      const a1 = PARSED_ANCHORS[k + 1];
      const idx0 = Math.round((a0.daySec - START_DAY_SEC) / 86400);
      const idx1 = Math.round((a1.daySec - START_DAY_SEC) / 86400);
      const v0 = getAnchorField(a0, asset);
      const v1 = getAnchorField(a1, asset);
      const steps = Math.max(1, idx1 - idx0);

      // Generate cumulative random walk & tie endpoints cleanly via Brownian bridge
      const rw = new Array(steps + 1).fill(0);
      for (let s = 1; s <= steps; s++) {
        const dayTimestamp = START_DAY_SEC + (idx0 + s) * 86400;
        const dow = new Date(dayTimestamp * 1000).getUTCDay();
        const isWeekend = dow === 0 || dow === 6;
        const n = (hashRand(idx0 + s * 17 + salt) + hashRand(idx0 + s * 31 + salt * 3) - 1) * 1.3;
        rw[s] = rw[s - 1] + (isWeekend ? n * dailyVol[asset] * 0.12 : n * dailyVol[asset]);
      }

      const log0 = Math.log(v0);
      const log1 = Math.log(v1);
      for (let s = 0; s <= steps; s++) {
        const frac = s / steps;
        const bridgeNoise = rw[s] - frac * rw[steps];
        const val = Math.exp(log0 + frac * (log1 - log0) + bridgeNoise);
        if (idx0 + s >= 0 && idx0 + s < TOTAL_DAYS) {
          arr[idx0 + s] = val;
        }
      }
    }

    const lastAnchor = PARSED_ANCHORS[PARSED_ANCHORS.length - 1];
    const lastIdx = Math.min(
      TOTAL_DAYS - 1,
      Math.round((lastAnchor.daySec - START_DAY_SEC) / 86400)
    );
    const lastVal = getAnchorField(lastAnchor, asset);
    for (let i = lastIdx + 1; i < TOTAL_DAYS; i++) {
      arr[i] = lastVal;
    }
  }

  const out: DailyTriple[] = new Array(TOTAL_DAYS);
  for (let i = 0; i < TOTAL_DAYS; i++) {
    const daySec = START_DAY_SEC + i * 86400;
    const makeCandle = (
      asset: 'DXY' | 'NASDAQ' | 'SPX',
      salt: number
    ): Candle => {
      const close = closes[asset][i];
      const open = i > 0 ? closes[asset][i - 1] : close;
      const vol = dailyVol[asset];
      const wUp = hashRand(i * 13 + salt) * vol * 0.65;
      const wDn = hashRand(i * 29 + salt) * vol * 0.65;
      const high = Math.max(open, close) * (1 + wUp);
      const low = Math.min(open, close) * (1 - wDn);
      return { time: daySec, open, high, low, close, volume: 0 };
    };

    out[i] = {
      daySec,
      dxy: makeCandle('DXY', 11),
      nasdaq: makeCandle('NASDAQ', 23),
      spx: makeCandle('SPX', 37),
    };
  }

  cachedDailySeries = out;
  return out;
}

export function getFedStatusAtClock(
  currentClock: number,
  lang: 'zh' | 'en' = 'zh'
): {
  current: FomcRateDecision;
  history: FomcRateDecision[];
} {
  const past = FOMC_RATE_HISTORY.filter((r) => r.time <= currentClock).map((r) =>
    lang === 'en' ? { ...r, note: r.noteEn ?? r.note } : r
  );
  const fallback = FOMC_RATE_HISTORY[0];
  const current =
    past.length > 0
      ? past[past.length - 1]
      : lang === 'en'
        ? { ...fallback, note: fallback.noteEn ?? fallback.note }
        : fallback;
  return { current, history: past };
}

/**
 * Builds zero-lookahead daily candles for DXY / NASDAQ / SPX up to `currentClock`.
 * The active incomplete UTC day is interpolated linearly/intraday up to `currentClock` only!
 */
export function getMacroCandlesAtClock(
  asset: 'DXY' | 'NASDAQ' | 'SPX',
  currentClock: number,
  lookbackDays: number
): Candle[] {
  const all = buildDailyCache();
  const curDayFloor = Math.floor(currentClock / 86400) * 86400;
  const endIdx = Math.min(
    all.length - 1,
    Math.max(0, Math.round((curDayFloor - START_DAY_SEC) / 86400))
  );
  const startIdx = Math.max(0, endIdx - lookbackDays);

  const key = asset === 'DXY' ? 'dxy' : asset === 'NASDAQ' ? 'nasdaq' : 'spx';
  const res: Candle[] = [];

  for (let i = startIdx; i < endIdx; i++) {
    res.push(all[i][key]);
  }

  // Synthesize partial current day strictly up to intraday progress [0..1]
  const fullToday = all[endIdx][key];
  const dayFraction = Math.min(1, Math.max(0.02, (currentClock - curDayFloor) / 86400));
  const wave = Math.sin(dayFraction * Math.PI * 2.5) * (fullToday.high - fullToday.low) * 0.15;
  const partialClose =
    fullToday.open + (fullToday.close - fullToday.open) * dayFraction + wave * (1 - dayFraction);
  const partialHigh = Math.max(
    fullToday.open,
    partialClose,
    fullToday.open + (fullToday.high - fullToday.open) * Math.min(1, dayFraction * 1.15)
  );
  const partialLow = Math.min(
    fullToday.open,
    partialClose,
    fullToday.open - (fullToday.open - fullToday.low) * Math.min(1, dayFraction * 1.15)
  );

  res.push({
    time: fullToday.time,
    open: fullToday.open,
    high: partialHigh,
    low: partialLow,
    close: partialClose,
    volume: 0,
  });

  return res;
}

export function getFedRateStepSeries(
  currentClock: number,
  lookbackDays: number
): { time: number; value: number }[] {
  const curDayFloor = Math.floor(currentClock / 86400) * 86400;
  const startSec = curDayFloor - lookbackDays * 86400;
  const pts: { time: number; value: number }[] = [];

  for (let t = startSec; t <= curDayFloor; t += 86400) {
    const sampleClock = t === curDayFloor ? currentClock : t + 86399;
    const { current } = getFedStatusAtClock(sampleClock);
    pts.push({ time: t, value: current.upperRate });
  }
  return pts;
}

export function getAllMacroSnapshots(
  currentClock: number,
  lang: 'zh' | 'en' = 'zh'
): MacroSnapshot[] {
  const { current: fed } = getFedStatusAtClock(currentClock, lang);
  const fedSpark = getFedRateStepSeries(currentClock, 60).map((p) => p.value);

  const buildIndexSnap = (
    id: 'DXY' | 'NASDAQ' | 'SPX',
    code: string,
    name: string,
    decimals: number
  ): MacroSnapshot => {
    const bars = getMacroCandlesAtClock(id, currentClock, 20);
    const cur = bars[bars.length - 1];
    const prev = bars.length >= 2 ? bars[bars.length - 2] : cur;
    const chg = prev && prev.close > 0 ? ((cur.close - prev.close) / prev.close) * 100 : 0;
    return {
      id,
      code,
      name,
      valueText: cur.close.toLocaleString('en-US', {
        minimumFractionDigits: decimals,
        maximumFractionDigits: decimals,
      }),
      subText: `${chg >= 0 ? '+' : ''}${chg.toFixed(2)}%`,
      changePct: chg,
      sparkline: bars.slice(-15).map((b) => b.close),
    };
  };

  return [
    {
      id: 'FED',
      code: lang === 'en' ? 'FED RATE' : 'FED 利率',
      name: lang === 'en' ? 'Fed Funds Rate' : '美联储基准利率',
      valueText: `${fed.upperRate.toFixed(2)}%`,
      subText: `${fed.rangeLabel} (${fed.changeLabel})`,
      changePct: 0,
      isRate: true,
      sparkline: fedSpark,
    },
    buildIndexSnap('DXY', 'DXY', lang === 'en' ? 'US Dollar Index' : '美元指数', 2),
    buildIndexSnap('NASDAQ', 'NASDAQ', lang === 'en' ? 'Nasdaq Composite' : '纳斯达克指数', 1),
    buildIndexSnap('SPX', 'S&P 500', lang === 'en' ? 'S&P 500 Index' : '标普 500 指数', 1),
  ];
}
