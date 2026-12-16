import { IndicatorConfig, MaItemConfig } from '../types/trading';

const STORAGE_KEY = 'btc_replay_indicator_prefs_v2';

export const COLOR_SWATCHES = [
  '#f0b90b', // Binance Gold
  '#ec4899', // Magenta / Pink
  '#8b5cf6', // Violet / Purple
  '#38bdf8', // Sky Blue
  '#10b981', // Emerald
  '#f97316', // Orange
  '#eaecef', // Crisp White
];

export const DEFAULT_MA_LIST: MaItemConfig[] = [
  { id: 'ema7', type: 'EMA', period: 7, color: '#f0b90b', enabled: true },
  { id: 'ema25', type: 'EMA', period: 25, color: '#ec4899', enabled: true },
  { id: 'ema99', type: 'EMA', period: 99, color: '#8b5cf6', enabled: true },
];

export const DEFAULT_INDICATOR_CONFIG: IndicatorConfig = {
  showVolume: true,
  showAxisLabels: true,
  showMacd: false,
  macdFast: 12,
  macdSlow: 26,
  macdSignal: 9,
  showRsi: false,
  rsiPeriod: 14,
  maList: DEFAULT_MA_LIST,
};

export function isLegacyV1MaList(maList: MaItemConfig[]): boolean {
  return (
    maList.length === 3 &&
    maList[0]?.id === 'ema20' &&
    maList[1]?.id === 'ema60' &&
    maList[2]?.id === 'ma120'
  );
}

export function loadIndicatorPrefs(): IndicatorConfig {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return structuredClone(DEFAULT_INDICATOR_CONFIG);
    const parsed = JSON.parse(raw) as IndicatorConfig;
    if (!parsed || !Array.isArray(parsed.maList)) {
      return structuredClone(DEFAULT_INDICATOR_CONFIG);
    }
    return {
      showVolume: parsed.showVolume ?? true,
      showAxisLabels: parsed.showAxisLabels ?? true,
      showMacd: parsed.showMacd ?? false,
      macdFast: parsed.macdFast ?? 12,
      macdSlow: parsed.macdSlow ?? 26,
      macdSignal: parsed.macdSignal ?? 9,
      showRsi: parsed.showRsi ?? false,
      rsiPeriod: parsed.rsiPeriod ?? 14,
      maList: parsed.maList,
    };
  } catch {
    return structuredClone(DEFAULT_INDICATOR_CONFIG);
  }
}

export function saveIndicatorPrefs(config: IndicatorConfig): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(config));
  } catch {
    // Ignore storage quota issues
  }
}
