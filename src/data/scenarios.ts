import { ScenarioPreset } from '../types/trading';

export const SCENARIO_PRESETS: ScenarioPreset[] = [
  {
    id: '2020_312_crash',
    title: '2020 · 312 全球流动性危机',
    tag: '极端暴跌',
    startDate: '2020-03-11',
    endDate: '2020-03-16',
    summary: '美股熔断引发全球资产恐慌抛售，测试单边急跌与连环清算行情下的止损执行力。',
  },
  {
    id: '2021_519_volatility',
    title: '2021 · 519 高位瀑布与巨震',
    tag: '宽幅巨震',
    startDate: '2021-05-18',
    endDate: '2021-05-24',
    summary: '日内超 30% 深针急跌后进入高波动双边拉锯，适合训练大周期支撑阻力与仓位控制。',
  },
  {
    id: '2022_ftx_collapse',
    title: '2022 · FTX 暴雷破产周',
    tag: '黑天鹅破位',
    startDate: '2022-11-06',
    endDate: '2022-11-12',
    summary: '横盘区间假突破后连续破位下行，叠加美国 CPI 数据公布后的剧烈反抽。',
  },
  {
    id: '2024_etf_launch',
    title: '2024 · 现货 ETF 获批博弈',
    tag: '多空双杀',
    startDate: '2024-01-08',
    endDate: '2024-01-14',
    summary: '利好预期冲高与落地洗盘交替出现，频繁上下插针，考验盈亏比选择与不追高纪律。',
  },
  {
    id: '2024_aug_carry_unwind',
    title: '2024 · 805 日元加息急跌修复',
    tag: '急跌V反',
    startDate: '2024-08-03',
    endDate: '2024-08-09',
    summary: '宏观恐慌导致的非理性加速下跌与随后的多头结构重建。',
  },
];
