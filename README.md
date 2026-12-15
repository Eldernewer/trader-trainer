# Trader Trainer

面向图表技术派的动态历史行情回放与实盘体感训练终端（`BTCUSDT` U本位永续合约）。

## 核心特性
- **零未来函数多周期动态合成**：底层基于 Binance 历史 `1m` K 线驱动 `5m / 15m / 1h / 4h / 1d / 1w` 未收盘 K 线实时跳动，支持单图与左右双图同步分屏。
- **自定义均线与极简裸 K 分析**：默认配备 `EMA(7) + EMA(25) + EMA(99)` 及成交量，在图表左上角浮层与右侧价格轴实时展示精确均线数值；支持自定义新增/删除 `EMA(X) / MA(X)` 周期与颜色，并提供跨周期同步支撑线、价格预警线与趋势线。
- **逐仓 / 全仓永续合约撮合**：支持切换逐仓（Isolated）与全仓（Cross）模式并实时重算强平价；支持市价/限价开平仓、持仓栏一键挂多笔分批「限价平仓」Maker 单、触发式止盈止损及真实 Maker `0.02%` / Taker `0.05%` 手续费。
- **开场热身、自动暂停与本地存档**：内置经典 BTC 历史战役书签与自由日期选择，开局 3~5 秒前序走势快速热身；支持委托/止盈止损/预警线自动暂停、可选结构化财经日历（未到公布点隐藏公布值）及局末净值曲线复盘报告。

## 本地运行

```bash
npm install
npm run dev
```

## 测试与生产构建

```bash
npm test
npm run build
```

## 一键部署到 Vercel + 联网排行榜（原生 Vercel Storage）

1. 在 [Vercel Dashboard](https://vercel.com/new) 导入 GitHub 仓库 `swen-chan/trader-trainer` 并部署，即可获得公网 `*.vercel.app` 域名。
2. 在 Vercel 项目页打开 **Storage** → **Create Database** → 选择 **Upstash Redis**（原生 Vercel KV/Redis 集成，免费额度即够用）并一键 **Connect to Project**（自动注入 `KV_REST_API_URL` / `KV_REST_API_TOKEN` 或 `UPSTASH_REDIS_REST_URL` / `UPSTASH_REDIS_REST_TOKEN` 环境变量）。
3. 触发一次 Redeploy，`/api/leaderboard` 即可自动切换为全网持久化实时排行榜！
