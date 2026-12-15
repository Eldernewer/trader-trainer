<div align="center">

<img src="./docs/banner.svg" alt="Trader Trainer — Historical Market Replay & Trading Discipline Terminal" width="100%" />

<br />
<br />

**English** · [简体中文](./README.zh-CN.md)

<br />

[![Live EN](https://img.shields.io/badge/LIVE_TERMINAL-EN-F2F4F7?style=flat-square&labelColor=0D1015)](https://tradertrain.vercel.app/en)
[![Live ZH](https://img.shields.io/badge/在线体验-中文版-00D084?style=flat-square&labelColor=0D1015)](https://tradertrain.vercel.app/zh)
[![Release](https://img.shields.io/badge/VERSION-v0.1-1E232D?style=flat-square&labelColor=090A0C)](https://github.com/swen-chan/trader-trainer)
[![CI](https://img.shields.io/github/actions/workflow/status/swen-chan/trader-trainer/ci.yml?style=flat-square&label=CI&labelColor=090A0C&color=00D084)](https://github.com/swen-chan/trader-trainer/actions)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.x-1E232D?style=flat-square&labelColor=090A0C)](https://www.typescriptlang.org/)
[![License: MIT](https://img.shields.io/badge/License-MIT-1E232D?style=flat-square&labelColor=090A0C)](./LICENSE)

<br />

**Step back into real historical markets. Forge steel discipline.**  
A zero-lookahead `BTCUSDT` perpetual futures replay workbench built for chart traders to practice execution, sizing, and risk control under real historical volatility — free, open, and no sign-up required.

[Launch English Terminal →](https://tradertrain.vercel.app/en) &nbsp;&nbsp;|&nbsp;&nbsp; [打开中文终端 →](https://tradertrain.vercel.app/zh)

</div>

---

## Preview

<p align="center">
  <img src="./docs/screenshots/launcher-en.png" alt="Trader Trainer Workbench" width="100%" />
</p>

---

## Why Trader Trainer?

Most charting replay tools only let you scrub candles without realistic perpetual futures mechanics, while exchange testnets force you to wait in real time. **Trader Trainer** bridges the gap:

| Capability | Trader Trainer (`v0.1`) | TradingView Bar Replay | Generic Paper Simulators |
| :--- | :---: | :---: | :---: |
| **1m-Driven Zero-Lookahead Multi-TF (`5m`–`1w`)** | Yes | Paid Tier | Rare |
| **Isolated & Cross Margin Perps (`1x`–`100x`)** | Yes | No | Partial |
| **Staggered Reduce-Only Limit Close + Intra-Bar SL/TP** | Yes | No | Rare |
| **Random Blind Replay (`2019`–`2026`) + 8 Black-Swan Campaigns** | Yes | Manual | No |
| **Synced Macro (`FED / DXY / NASDAQ / SPX`) + Breaking Wire** | Yes | No | No |
| **Settlement Review, Battle Card PNG & Global Leaderboard** | Yes | No | No |
| **Free & No Registration Required** | Yes | Paid | Account Needed |

---

## Core Features

### 1. Zero-Lookahead Multi-Timeframe Engine
- Powered by real historical Binance `1m` klines (cached locally in IndexedDB with calibrated offline fallback).
- Dynamically synthesizes live unclosed `5m`, `15m`, `1h`, `4h`, `1d`, and `1w` (Monday 00:00 UTC aligned) candles with strict anti-lookahead guarantees.
- Supports **Single & Dual Split-Screen** synchronized charts, customizable `EMA(X) / MA(X)` periods & colors (`EMA 7/25/99` default), and interactive TradingView-style horizontal S/R lines, price alert lines, and trendlines (drag endpoints, ray extend, press `Delete` to remove).

### 2. Realistic U-Margined Perpetual Futures Matching
- Switch between **Isolated** and **Cross Margin** with dynamic liquidation recalculation.
- Piecewise-linear `1x–100x` leverage slider (`10x` centered at 50%; linear within every tick segment).
- Market (`0.05%` Taker) & Limit (`0.02%` Maker) orders, staggered **Reduce-Only Limit Close** orders, intra-minute wick path resolution (`open → low/high → close`), and smart auto-pause on order fills, TP/SL triggers, price alerts, and high-impact macro releases.

### 3. Random Blind Training & 8 Historic Campaigns
- **Random Replay**: Pick any year (`2019–2026` or `ALL`) and span (`3D / 7D / 14D / 30D`) to train without hindsight bias.
- **Historic Campaigns**: Relive landmark regimes including `2019 Oct 25 Squeeze`, `2020 Mar 12 Crash`, `2020 $20K ATH Breakout`, `2021 May 19 Cascade`, `2022 LUNA Collapse`, `2022 FTX Insolvency`, `2023 SVB V-Reversal`, and `2024 Spot ETF Approval`.

### 4. Synchronized Macro Environment & Breaking Wire
- Live readouts for **Fed Funds Rate**, **DXY**, **Nasdaq Composite**, and **S&P 500** strictly synced to the replay clock, plus interactive historical macro charts and FOMC rate history.
- Optional **Zero-Lookahead Economic Calendar** (US CPI, NFP, FOMC — actual values remain masked until release timestamp) and **Exogenous Breaking Wire** (AI/Tech, Geopolitics, Credit, Regulation, Institutions).

### 5. Rigorous Post-Session Review, Battle Cards & Global Leaderboard
- Full KPI breakdown: Total Return, Net PnL, Max Drawdown, Win Rate, Payoff Ratio, Total Fees, and Equity Curve.
- Click **Locate** on any executed trade to jump directly to the exact candle on the chart.
- Generate high-resolution `1200×675` PNG **Battle Cards** to save locally or share directly to **X (Twitter)** and **Instagram**.
- Submit scores with a custom trader handle to the **Global Leaderboard** (ranked by Return % or Calmar Ratio, backed by Neon Serverless Postgres).
- Full **Desktop & Mobile Responsive** layout (mobile top 4-column macro strip + scrolling news marquee + full-screen chart + slide-up order/position drawers).

---

## Architecture

```mermaid
flowchart LR
  A["Binance 1m Feed / Calibrated Fallback"] --> B["IndexedDB Day-Chunk Cache"]
  B --> C["Zero-Lookahead 1m → Multi-TF Aggregator"]
  C --> D["Lightweight Charts v4 + SVG Drawings"]
  C --> E["Perpetual Futures Matching Engine"]
  E --> F["Session Analytics & PNG Battle Card"]
  F --> G["Vercel Serverless API (/api/leaderboard)"]
  G --> H["Neon Serverless Postgres"]
```

---

## Keyboard Shortcuts

| Key | Action |
| :--- | :--- |
| `Space` | Play / Pause market replay (or skip warmup) |
| `→` | Step forward 1 primary chart candle |
| `Delete` / `Backspace` | Delete selected support line or trendline |
| `Esc` | Reset active drawing tool / close popovers |

---

## Local Development

```bash
git clone https://github.com/swen-chan/trader-trainer.git
cd trader-trainer
npm install
npm run dev
```

Run unit tests and production build:

```bash
npm test
npm run build
```

---

## Deploy on Vercel + Neon Postgres

1. Import this repository in [Vercel Dashboard](https://vercel.com/new) (auto-detects Vite + `vercel.json` SPA rewrites).
2. Open **Storage → Create Database → Neon (Serverless Postgres)** (Free tier) and click **Connect** to bind `DATABASE_URL` / `POSTGRES_URL` to your project.
3. Redeploy — `/api/leaderboard` automatically creates the `leaderboard_entries` table and indexes on first request.
4. *(Optional)* Bind dedicated language domains such as `tradertrain-en.vercel.app` and `tradertrain-zh.vercel.app` (or use `/en` and `/zh` paths out of the box).

---

## Roadmap

- [x] `v0.1` — `BTCUSDT` 1m zero-lookahead replay, Isolated/Cross perps engine, custom EMAs & drawings, macro/news wire, mobile adaptation, ZH/EN i18n, PNG battle cards, Neon global leaderboard
- [ ] `v0.2` — **Multiplayer Head-to-Head PK** (compete live on the same hidden historical window)
- [ ] `v0.3` — Pre-trade discipline checklists & rule-violation scoring (max leverage, mandatory SL, overtrading alerts)
- [ ] `v0.4` — Additional markets (`ETHUSDT`, `SOLUSDT`, major FX & equities)

---

## License

MIT © [swen-chan](https://github.com/swen-chan)
