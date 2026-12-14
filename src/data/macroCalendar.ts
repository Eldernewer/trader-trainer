import { MacroEvent } from '../types/trading';

function utc(y: number, m: number, d: number, h = 12, min = 30): number {
  return Math.floor(Date.UTC(y, m - 1, d, h, min, 0) / 1000);
}

/**
 * Curated high-impact historical US Macro Events (CPI, FOMC, NFP) synchronized in UTC.
 * During replay, `actual` is strictly hidden until `session.currentClock >= event.time`.
 */
export const HISTORICAL_MACRO_EVENTS: MacroEvent[] = [
  // 2020-03 312 Window
  {
    id: 'cpi_2020_03_11',
    time: utc(2020, 3, 11, 12, 30),
    title: '美国 2月 CPI 年率 (未季调)',
    category: 'CPI',
    impact: 3,
    previous: '2.5%',
    forecast: '2.2%',
    actual: '2.3%',
  },
  {
    id: 'fomc_2020_03_15',
    time: utc(2020, 3, 15, 21, 0),
    title: '美联储紧急利率决议 (突发降息至零利率)',
    category: 'FOMC',
    impact: 3,
    previous: '1.25%',
    forecast: '0.75%',
    actual: '0.25%',
  },

  // 2021-05 519 Window
  {
    id: 'fomc_min_2021_05_19',
    time: utc(2021, 5, 19, 18, 0),
    title: '美联储 FOMC 货币政策会议纪要',
    category: 'FOMC',
    impact: 3,
    previous: '维持宽松',
    forecast: '鸽派维稳',
    actual: '首次提及讨论缩减购债(Taper)',
  },
  {
    id: 'jobless_2021_05_20',
    time: utc(2021, 5, 20, 12, 30),
    title: '美国当周初请失业金人数',
    category: 'NFP',
    impact: 2,
    previous: '47.8万',
    forecast: '45.0万',
    actual: '44.4万',
  },

  // 2022-11 FTX + CPI Window
  {
    id: 'cpi_2022_11_10',
    time: utc(2022, 11, 10, 13, 30),
    title: '美国 10月 CPI 年率 (通胀超预期降温)',
    category: 'CPI',
    impact: 3,
    previous: '8.2%',
    forecast: '8.0%',
    actual: '7.7%',
  },

  // 2023 Key Macro Windows
  {
    id: 'cpi_2023_03_14',
    time: utc(2023, 3, 14, 12, 30),
    title: '美国 2月 CPI 年率',
    category: 'CPI',
    impact: 3,
    previous: '6.4%',
    forecast: '6.0%',
    actual: '6.0%',
  },
  {
    id: 'fomc_2023_03_22',
    time: utc(2023, 3, 22, 18, 0),
    title: '美联储 FOMC 利率决议',
    category: 'FOMC',
    impact: 3,
    previous: '4.75%',
    forecast: '5.00%',
    actual: '5.00%',
  },
  {
    id: 'fomc_2023_07_26',
    time: utc(2023, 7, 26, 18, 0),
    title: '美联储 FOMC 利率决议 (本轮最后一次加息)',
    category: 'FOMC',
    impact: 3,
    previous: '5.25%',
    forecast: '5.50%',
    actual: '5.50%',
  },

  // 2024-01 ETF + CPI Window
  {
    id: 'cpi_2024_01_11',
    time: utc(2024, 1, 11, 13, 30),
    title: '美国 12月 CPI 年率 (未季调)',
    category: 'CPI',
    impact: 3,
    previous: '3.1%',
    forecast: '3.2%',
    actual: '3.4%',
  },
  {
    id: 'ppi_2024_01_12',
    time: utc(2024, 1, 12, 13, 30),
    title: '美国 12月 PPI 年率',
    category: 'CPI',
    impact: 2,
    previous: '0.8%',
    forecast: '1.3%',
    actual: '1.0%',
  },

  // 2024-03 ATH Breakout Window
  {
    id: 'nfp_2024_03_08',
    time: utc(2024, 3, 8, 13, 30),
    title: '美国 2月 季调后非农就业人口 (NFP)',
    category: 'NFP',
    impact: 3,
    previous: '22.9万',
    forecast: '20.0万',
    actual: '27.5万',
  },
  {
    id: 'cpi_2024_03_12',
    time: utc(2024, 3, 12, 12, 30),
    title: '美国 2月 CPI 年率',
    category: 'CPI',
    impact: 3,
    previous: '3.1%',
    forecast: '3.1%',
    actual: '3.2%',
  },

  // 2024-08 Carry Unwind Window
  {
    id: 'nfp_2024_08_02',
    time: utc(2024, 8, 2, 12, 30),
    title: '美国 7月 非农就业人口 & 失业率触发萨姆规则',
    category: 'NFP',
    impact: 3,
    previous: '17.9万 (4.1%)',
    forecast: '17.5万 (4.1%)',
    actual: '11.4万 (4.3%)',
  },
  {
    id: 'ism_2024_08_05',
    time: utc(2024, 8, 5, 14, 0),
    title: '美国 7月 ISM 非制造业 PMI',
    category: 'GDP',
    impact: 3,
    previous: '48.8',
    forecast: '51.0',
    actual: '51.4',
  },
  {
    id: 'jobless_2024_08_08',
    time: utc(2024, 8, 8, 12, 30),
    title: '美国当周初请失业金人数 (衰退担忧缓解)',
    category: 'NFP',
    impact: 3,
    previous: '25.0万',
    forecast: '24.0万',
    actual: '23.3万',
  },

  // 2024-09 Rate Cut Pivot
  {
    id: 'fomc_2024_09_18',
    time: utc(2024, 9, 18, 18, 0),
    title: '美联储 FOMC 利率决议 (开启降息周期 50bp)',
    category: 'FOMC',
    impact: 3,
    previous: '5.50%',
    forecast: '5.25%',
    actual: '5.00%',
  },

  // 2025 Key Macro Windows
  {
    id: 'cpi_2025_01_15',
    time: utc(2025, 1, 15, 13, 30),
    title: '美国 12月 CPI 年率 (未季调)',
    category: 'CPI',
    impact: 3,
    previous: '2.7%',
    forecast: '2.9%',
    actual: '2.9%',
  },
  {
    id: 'fomc_2025_03_19',
    time: utc(2025, 3, 19, 18, 0),
    title: '美联储 FOMC 利率决议与经济预测点阵图',
    category: 'FOMC',
    impact: 3,
    previous: '4.50%',
    forecast: '4.50%',
    actual: '4.50%',
  },
  {
    id: 'fomc_2025_09_17',
    time: utc(2025, 9, 17, 18, 0),
    title: '美联储 FOMC 利率决议 (重启降息 25bp)',
    category: 'FOMC',
    impact: 3,
    previous: '4.50%',
    forecast: '4.25%',
    actual: '4.25%',
  },

  // 2026 Key Macro Windows
  {
    id: 'cpi_2026_03_11',
    time: utc(2026, 3, 11, 12, 30),
    title: '美国 2月 CPI 年率 (未季调)',
    category: 'CPI',
    impact: 3,
    previous: '2.5%',
    forecast: '2.4%',
    actual: '2.4%',
  },
  {
    id: 'fomc_2026_06_17',
    time: utc(2026, 6, 17, 18, 0),
    title: '美联储 FOMC 利率决议与政策声明',
    category: 'FOMC',
    impact: 3,
    previous: '4.00%',
    forecast: '3.75%',
    actual: '3.75%',
  },
  {
    id: 'nfp_2026_09_04',
    time: utc(2026, 9, 4, 12, 30),
    title: '美国 8月 季调后非农就业人口 (NFP)',
    category: 'NFP',
    impact: 3,
    previous: '16.5万',
    forecast: '15.8万',
    actual: '14.2万',
  },
];

export function getMacroEventsForRange(startTime: number, endTime: number): MacroEvent[] {
  const padStart = startTime - 86400 * 2;
  const padEnd = endTime + 86400;
  return HISTORICAL_MACRO_EVENTS.filter((e) => e.time >= padStart && e.time <= padEnd).sort(
    (a, b) => a.time - b.time
  );
}
