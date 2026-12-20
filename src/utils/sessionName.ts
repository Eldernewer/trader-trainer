import { SCENARIO_PRESETS } from '../data/scenarios';
import { Lang } from '../i18n/I18nContext';

/**
 * Dynamically localizes auto-generated default session names & campaign titles
 * when the user switches between ZH and EN (including Local Archives, Settlement,
 * Share Cards, and Global Leaderboard), while preserving custom user-typed names.
 */
export function localizeSessionName(
  rawName: string,
  lang: Lang,
  scenarioId?: string
): string {
  const trimmed = rawName.trim();
  if (!trimmed) return rawName;

  // 1. Match known Historic Campaign presets (either by scenarioId or exact preset title)
  const matchedPreset = scenarioId
    ? SCENARIO_PRESETS.find((p) => p.id === scenarioId)
    : SCENARIO_PRESETS.find((p) => p.title === trimmed || p.titleEn === trimmed);

  if (matchedPreset && (trimmed === matchedPreset.title || trimmed === matchedPreset.titleEn)) {
    return lang === 'en' ? matchedPreset.titleEn ?? matchedPreset.title : matchedPreset.title;
  }

  // 2. Translate auto-generated Random Replay labels bidirectionally
  if (lang === 'en') {
    return trimmed
      .replace(/全历史随机/g, 'Random')
      .replace(/全部随机/g, 'Random')
      .replace(/(\d{4})年随机/g, '$1 Random')
      .replace(/随机行情/g, 'Random Replay')
      .replace(/\((\d+)天\)/g, '($1D)')
      .replace(/·\s*(\d+)天(?=\s|$|\))/g, '· $1D');
  }

  return trimmed
    .replace(/·\s*Random\s*·/g, '· 全历史随机 ·')
    .replace(/(\d{4})\s+Random\b/g, '$1年随机')
    .replace(/\bRandom Replay\b/g, '随机行情')
    .replace(/\((\d+)D\)/g, '($1天)')
    .replace(/·\s*(\d+)D\b/g, '· $1天');
}
