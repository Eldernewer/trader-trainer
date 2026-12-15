<div align="center">

<img src="./docs/banner.svg" alt="Trader Trainer — 历史行情回放与实盘训练终端" width="100%" />

<br />
<br />

[English](./README.md) · **简体中文**

<br />

[![Live ZH](https://img.shields.io/badge/在线体验-中文版-00D084?style=flat-square&labelColor=0D1015)](https://tradertrain.vercel.app/zh)
[![Live EN](https://img.shields.io/badge/LIVE_TERMINAL-EN-F2F4F7?style=flat-square&labelColor=0D1015)](https://tradertrain.vercel.app/en)
[![Release](https://img.shields.io/badge/VERSION-v0.1-1E232D?style=flat-square&labelColor=090A0C)](https://github.com/swen-chan/trader-trainer)
[![CI](https://img.shields.io/github/actions/workflow/status/swen-chan/trader-trainer/ci.yml?style=flat-square&label=CI&labelColor=090A0C&color=00D084)](https://github.com/swen-chan/trader-trainer/actions)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.x-1E232D?style=flat-square&labelColor=090A0C)](https://www.typescriptlang.org/)
[![License: MIT](https://img.shields.io/badge/License-MIT-1E232D?style=flat-square&labelColor=090A0C)](./LICENSE)

<br />

**穿越回真实历史行情，百炼成钢。**  
面向图表技术派的零未来函数 `BTCUSDT` 永续合约历史行情动态回放与交易纪律训练终端——完全免费、免注册、打开浏览器即可开练。

[打开中文终端 →](https://tradertrain.vercel.app/zh) &nbsp;&nbsp;|&nbsp;&nbsp; [Launch English Terminal →](https://tradertrain.vercel.app/en)

</div>

---

## 界面预览

<p align="center">
  <img src="./docs/screenshots/launcher-zh.png" alt="Trader Trainer 中文工作台" width="100%" />
</p>

---

## 为什么做 Trader Trainer？

市面上虽然有 TradingView 回放或各类模拟盘工具，但用下来总有割裂感：看图工具往往缺少完整的永续合约仓位与风控撮合，而交易所模拟盘只能按实时行情干等。**Trader Trainer** 把真实历史行情推演、合约撮合、宏观环境与严谨复盘整合成了一套纯正的训练工作台：

| 核心能力 | Trader Trainer (`v0.1`) | TradingView Bar Replay | 常见模拟交易工具 |
| :--- | :---: | :---: | :---: |
| **1 分钟真数据驱动多周期零剧透合成（`5m`–`1w`）** | 支持 | 需付费会员 | 极少支持 |
| **逐仓 / 全仓永续合约 + `1x`–`100x` 非等比杠杆** | 支持 | 不支持 | 部分支持 |
| **分批限价平仓（只减仓）+ 1 分钟内插针止盈止损** | 支持 | 不支持 | 极少支持 |
| **随机盲练（`2019`–`2026`）+ 8 场黑天鹅经典战役** | 支持 | 需手动找时间 | 不支持 |
| **同步彼时宏观（利率 / DXY / 纳指 / 标普）与快讯流** | 支持 | 不支持 | 不支持 |
| **结算复盘定位、战绩图生成与全网排行榜** | 支持 | 不支持 | 不支持 |
| **免费开放、免注册即玩** | 支持 | 付费 | 需注册 |

---

## 核心特性

### 1. 真·零未来函数多周期联动
- 底层拉取 Binance 真实 `1m` 历史明细（按 UTC 自然日切块缓存至浏览器 IndexedDB，网络受限时自动切换至本地高拟真校准行情源）。
- 动态合成 `5m / 15m / 1h / 4h / 1d / 1w`（严格对齐周一 00:00 UTC）未收盘 K 线跳动，绝不提前泄露未来数据。
- 支持**单图 / 左右双图同步分屏**、自定义任意 `EMA(X) / MA(X)` 周期与颜色（默认 `EMA 7 / 25 / 99`），以及 TradingView 手感的支撑/阻力线、价格预警线和跨周期趋势线（端点拖拽、向右延长、按 `Delete` 删除）。

### 2. 贴近实盘的 U 本位永续合约撮合引擎
- 支持**逐仓（Isolated）**与**全仓（Cross）**保证金模式切换与实时强平价重算。
- 分段线性 `1x–100x` 杠杆滑轴（`10x` 位于正中，各刻度段内严格线性分布）。
- 支持市价（Taker `0.05%`）/ 限价（Maker `0.02%`）委托、持仓栏一键挂多笔**分批限价平仓**、触发式止盈止损，以及委托成交 / 止盈止损 / 预警线 / 重大宏观事件自动暂停。

### 3. 「随机盲练」+「经典极端战役」双模式
- **随机行情训练**：自由选择年份区间（`2019–2026` 或 `ALL`）与训练跨度（`3D / 7D / 14D / 30D`），摆脱上帝视角。
- **经典极端战役**：内置 8 场 BTC 历史名场面——`2019 1025 逼空`、`2020 312 流动性危机`、`2020 突破 20,000 前高`、`2021 519 瀑布巨震`、`2022 LUNA 崩盘`、`2022 FTX 破产周`、`2023 硅谷银行深V反转`、`2024 现货 ETF 获批博弈`。

### 4. 还原当时的宏观环境与突发快讯流
- 实时同步彼时的**美联储基准利率、DXY 美元指数、纳斯达克指数、标普 500 指数**，点击可查看历史 K 线走势与 FOMC 决议表。
- 可选开启**零剧透结构化财经日历**（美国 CPI / 非农 / FOMC 到点才揭晓公布值）与外生**突发快讯流**（科技/AI、地缘、信贷、监管、机构动态）。

### 5. 严谨复盘、高清战绩图与全网排行榜
- 局末结算自动统计**总收益率、净盈亏、最大回撤、平仓胜率、平均盈亏比、累计手续费磨损**与资金净值曲线。
- 成交明细支持一键**「定位 K 线」**，直接跳回当时进出场的精确位置复盘。
- 支持**生成高清战绩图预览**并保存到本地，或一键分享至 **X (推特)** 与 **Instagram**；支持提交自定义昵称至 **Neon Postgres 云端全网排行榜**（支持按收益率 / 按稳健度 Calmar 排序）。
- 完整适配**桌面端与移动端**（移动端顶部宏观 4 列横幅 + 快讯滚动条 + 全屏 K 线 + 底部上滑下单/持仓抽屉），并支持原生中英文双语独立路径（`/zh` 与 `/en`）。

---

## 系统架构

```mermaid
flowchart LR
  A["Binance 1m 实盘历史源 / 本地校准源"] --> B["IndexedDB 按日缓存"]
  B --> C["零未来函数 1m → 多周期合成器"]
  C --> D["Lightweight Charts v4 + SVG 画线层"]
  C --> E["U 本位永续合约撮合引擎"]
  E --> F["复盘指标统计 & Canvas 战绩卡"]
  F --> G["Vercel Serverless API (/api/leaderboard)"]
  G --> H["Neon Serverless Postgres"]
```

---

## 快捷键

| 快捷键 | 功能说明 |
| :--- | :--- |
| `Space` | 开始 / 暂停行情回放（热身阶段可跳过热身） |
| `→` | 单步步进下一根主图 K 线 |
| `Delete` / `Backspace` | 删除选中的支撑线或趋势线 |
| `Esc` | 取消当前画线工具 / 关闭浮层 |

---

## 本地开发

```bash
git clone https://github.com/swen-chan/trader-trainer.git
cd trader-trainer
npm install
npm run dev
```

运行单元测试与生产构建：

```bash
npm test
npm run build
```

---

## 一键部署到 Vercel + Neon 全网排行榜

1. 在 [Vercel Dashboard](https://vercel.com/new) 导入仓库 `swen-chan/trader-trainer` 直接部署（已内置 `vercel.json` 路由重写）。
2. 在 Vercel 项目页打开 **Storage → Create Database → Neon (Serverless Postgres)** 免费版并点击 **Connect** 绑定到项目。
3. 触发重新部署后，`/api/leaderboard` 会在首次请求时自动初始化 `leaderboard_entries` 表并启用全网实时排行榜。
4. （可选）在 Vercel **Settings → Domains** 中绑定独立中英文域名（如 `tradertrain-zh.vercel.app` 与 `tradertrain-en.vercel.app`），或直接使用 `/zh`、`/en` 路径分开宣传。

---

## 后续规划 (Roadmap)

- [x] `v0.1` — `BTCUSDT` 1 分钟零剧透回放、逐仓/全仓永续撮合、自定义均线与画线、宏观/快讯、移动端适配、中英双语、战绩图生成、云端全网排行榜
- [ ] `v0.2` — **双人 / 多人同场行情 PK**（同打一段未知历史行情，比拼收益与回撤控制）
- [ ] `v0.3` — 盘前交易纪律约束与复盘违纪评分（最大杠杆、强制止损、频繁交易预警）
- [ ] `v0.4` — 拓展多标的（`ETHUSDT`、`SOLUSDT` 及主流股指/外汇）

---

## 开源协议

MIT © [swen-chan](https://github.com/swen-chan)
