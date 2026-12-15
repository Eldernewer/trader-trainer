# Changelog

All notable changes to **Trader Trainer** will be documented in this file.

## [0.1.0] - 2026-12-15

Initial public release of **Trader Trainer** — Zero-Lookahead Historical Market Replay & Trading Discipline Terminal.

### Added
- **Zero-Lookahead 1m Multi-Timeframe Engine**: Synthesizes live `5m / 15m / 1h / 4h / 1d / 1w` bars from real historical Binance `1m` klines (IndexedDB day-chunk cached + calibrated offline fallback).
- **Interactive Charting & Technical Analysis**: Single & Dual split-screen synchronized charts, customizable `EMA(X) / MA(X)` periods & colors (`EMA 7/25/99` default), draggable horizontal S/R lines, price alert lines, and TradingView-style ray-extendable trendlines.
- **U-Margined Perpetual Futures Matching Engine**: Isolated & Cross margin switching with dynamic liquidation recalculation, piecewise-linear `1x–100x` leverage slider, Market/Limit orders (`0.05%` Taker / `0.02%` Maker), staggered Reduce-Only Limit Close orders, intra-bar SL/TP path resolution, and smart auto-pause triggers.
- **Random Blind Replay & 8 Historic Campaigns**: Random training across `2019–2026` (`3D / 7D / 14D / 30D`) plus 8 landmark BTC regimes (`2019 1025`, `2020 312`, `2020 $20K ATH`, `2021 519`, `2022 LUNA`, `2022 FTX`, `2023 SVB`, `2024 Spot ETF`).
- **Synchronized Macro Environment & Breaking Wire**: Real-time `FED RATE`, `DXY`, `NASDAQ`, and `S&P 500` snapshots + interactive charts, optional zero-lookahead US Economic Calendar (`CPI / NFP / FOMC`), and exogenous Breaking News Wire.
- **Settlement Review, PNG Battle Cards & Global Leaderboard**: Full KPI suite, equity curve, click-to-jump execution markers, `1200×675` PNG battle card preview & direct X/Instagram sharing, and Neon Serverless Postgres global leaderboard (Return % & Calmar ratio).
- **Full Desktop & Mobile Responsive Layout**: Dedicated mobile top macro/news banners, full-screen chart, and slide-up trade/account drawers.
- **Full ZH/EN Bilingual Localization**: Native English & Simplified Chinese with dedicated `/en` and `/zh` entry paths and subdomain auto-detection.
- **Runtime Stability & CI**: Global React `ErrorBoundary` recovery guard, 10 Vitest unit/API tests, and GitHub Actions CI.
