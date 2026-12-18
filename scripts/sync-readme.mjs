#!/usr/bin/env node
/**
 * Single-Source-of-Truth README Sync Script.
 * Reads src/data/assets.ts and src/data/scenarios.ts and automatically updates
 * the supported markets table inside <!-- AUTO-ASSETS:START --> ... <!-- AUTO-ASSETS:END -->
 * in both README.md and README.zh-CN.md.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');

const assetsSrc = fs.readFileSync(path.join(rootDir, 'src/data/assets.ts'), 'utf8');
const scenariosSrc = fs.readFileSync(path.join(rootDir, 'src/data/scenarios.ts'), 'utf8');

// Extract ALL_SYMBOLS order
const symbolsMatch = assetsSrc.match(/export const ALL_SYMBOLS[^=]*=\s*\[([^\]]+)\]/);
if (!symbolsMatch) {
  throw new Error('Could not parse ALL_SYMBOLS from src/data/assets.ts');
}
const symbols = [...symbolsMatch[1].matchAll(/'([A-Z0-9]+)'/g)].map((m) => m[1]);

// Parse each ASSET_SPECS block
const assetEntries = symbols.map((sym) => {
  const blockRe = new RegExp(`\\b${sym}:\\s*\\{([\\s\\S]*?)\\n  \\},`);
  const m = assetsSrc.match(blockRe);
  if (!m) throw new Error(`Could not parse ASSET_SPECS.${sym}`);
  const block = m[1];
  const pick = (key) => {
    const km = block.match(new RegExp(`${key}:\\s*'([^']+)'`));
    return km ? km[1] : '';
  };
  // Count scenarios for this symbol
  const scMatches = scenariosSrc.match(new RegExp(`symbol:\\s*'${sym}'`, 'g')) || [];
  // Legacy BTC scenarios without explicit symbol field count toward BTCUSDT
  const implicitBtc =
    sym === 'BTCUSDT'
      ? (scenariosSrc.match(/^\s{2}\{\n\s{4}id:\s*'(?!xau_|us100_|us500_|cn50_)/gm) || []).length -
        scMatches.length
      : 0;
  const campaignCount = scMatches.length + Math.max(0, implicitBtc);

  return {
    symbol: sym,
    nameZh: pick('nameZh'),
    nameEn: pick('nameEn'),
    feedZh: pick('feedZh'),
    feedEn: pick('feedEn'),
    hoursHintZh: pick('hoursHintZh'),
    hoursHintEn: pick('hoursHintEn'),
    campaignCount,
  };
});

const totalCampaigns = assetEntries.reduce((acc, a) => acc + a.campaignCount, 0);

const enTable = [
  `<!-- AUTO-ASSETS:START -->`,
  `> **${assetEntries.length} Supported Markets** · **${totalCampaigns} Historic Campaigns** *(auto-synced from [assets.ts](./src/data/assets.ts))*`,
  ``,
  `| Symbol | Market | Historical 1m Feed | Session Hours | Campaigns |`,
  `| :--- | :--- | :--- | :--- | :---: |`,
  ...assetEntries.map(
    (a) =>
      `| \`${a.symbol}\` | **${a.nameEn}** | ${a.feedEn} | ${a.hoursHintEn} | ${a.campaignCount} |`
  ),
  `<!-- AUTO-ASSETS:END -->`,
].join('\n');

const zhTable = [
  `<!-- AUTO-ASSETS:START -->`,
  `> 当前已支持 **${assetEntries.length} 大全球市场** · **${totalCampaigns} 场历史经典战役** *（由 [assets.ts](./src/data/assets.ts) 自动同步生成）*`,
  ``,
  `| 交易标的 | 市场名称 | 1m 历史数据源 | 交易时段机制 | 经典战役 |`,
  `| :--- | :--- | :--- | :--- | :---: |`,
  ...assetEntries.map(
    (a) =>
      `| \`${a.symbol}\` | **${a.nameZh}** | ${a.feedZh} | ${a.hoursHintZh} | ${a.campaignCount} 场 |`
  ),
  `<!-- AUTO-ASSETS:END -->`,
].join('\n');

const isCheckMode = process.argv.includes('--check');
let drifted = false;

function syncFile(relPath, replacement) {
  const fullPath = path.join(rootDir, relPath);
  const content = fs.readFileSync(fullPath, 'utf8');
  const markerRe = /<!-- AUTO-ASSETS:START -->[\s\S]*?<!-- AUTO-ASSETS:END -->/;
  if (!markerRe.test(content)) {
    throw new Error(`Missing AUTO-ASSETS markers in ${relPath}`);
  }
  const updated = content.replace(markerRe, replacement);
  if (updated !== content) {
    if (isCheckMode) {
      console.error(`DRIFT DETECTED in ${relPath}: run "npm run sync:docs" to update.`);
      drifted = true;
    } else {
      fs.writeFileSync(fullPath, updated, 'utf8');
      console.log(`Updated ${relPath} (${assetEntries.length} markets, ${totalCampaigns} campaigns)`);
    }
  } else {
    console.log(`${relPath} already up to date.`);
  }
}

syncFile('README.md', enTable);
syncFile('README.zh-CN.md', zhTable);

// Also verify package.json & package-lock.json versions stay aligned
const pkg = JSON.parse(fs.readFileSync(path.join(rootDir, 'package.json'), 'utf8'));
const lock = JSON.parse(fs.readFileSync(path.join(rootDir, 'package-lock.json'), 'utf8'));
if (pkg.version !== lock.version || pkg.version !== lock.packages?.['']?.version) {
  if (isCheckMode) {
    console.error(
      `VERSION DRIFT: package.json (${pkg.version}) != package-lock.json (${lock.version})`
    );
    drifted = true;
  } else {
    lock.version = pkg.version;
    if (lock.packages?.['']) lock.packages[''].version = pkg.version;
    fs.writeFileSync(path.join(rootDir, 'package-lock.json'), `${JSON.stringify(lock, null, 2)}\n`);
    console.log(`Synced package-lock.json version to ${pkg.version}`);
  }
}

if (isCheckMode && drifted) {
  process.exit(1);
}
