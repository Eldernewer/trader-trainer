import { MarketSymbol } from '../types/trading';

export type NewsTag = '科技/AI' | '地缘' | '机构' | '监管' | '信贷' | '政策';

export interface NewsFlashItem {
  id: string;
  time: number; // UTC seconds
  tag: string;
  tagKey: string; // canonical CSS suffix (e.g. '科技_AI')
  title: string;
  text: string;
  urgent?: boolean;
}

interface BilingualNewsRecord {
  id: string;
  time: number;
  tag: NewsTag;
  title: string;
  titleEn: string;
  text: string;
  textEn: string;
  urgent?: boolean;
  /** Omit for Global macro/geopolitical events visible across all markets; specify symbols for market-scoped events */
  scopes?: MarketSymbol[];
}

interface EraWireTemplate {
  tag: NewsTag;
  title: string;
  titleEn: string;
  text: string;
  textEn: string;
  urgent?: boolean;
  /** Omit for Global macro headlines; specify symbols for market-scoped rolling wire */
  scopes?: MarketSymbol[];
}

const CRYPTO_ONLY: MarketSymbol[] = ['BTCUSDT'];
const US_EQUITIES: MarketSymbol[] = ['US100', 'US500'];
const US_TECH_AND_CRYPTO: MarketSymbol[] = ['BTCUSDT', 'US100', 'US500'];
const CHINA_ONLY: MarketSymbol[] = ['CN50'];
const GOLD_ONLY: MarketSymbol[] = ['XAUUSD'];

function matchesScope(scopes: MarketSymbol[] | undefined, symbol?: MarketSymbol): boolean {
  if (!scopes || scopes.length === 0) return true; // Global layer
  if (!symbol) return true; // Backwards-compatible unfiltered mode
  return scopes.includes(symbol);
}

const TAG_EN_MAP: Record<NewsTag, string> = {
  '科技/AI': 'TECH/AI',
  '地缘': 'GEOPOL',
  '机构': 'INST.',
  '监管': 'REG.',
  '信贷': 'CREDIT',
  '政策': 'POLICY',
};

function uTime(dateStr: string, h = 12, m = 0): number {
  const [y, mo, d] = dateStr.split('-').map(Number);
  return Math.floor(Date.UTC(y, mo - 1, d, h, m, 0) / 1000);
}

/**
 * Curated real historical exogenous events (AI/Tech, Geopolitics, Banking/Credit, Regulation, Institutions).
 * Deliberately excludes raw price/index/Fed-rate readouts already shown in the chart & macro monitor.
 */
const CURATED_HISTORICAL_EVENTS: BilingualNewsRecord[] = [
  // 2018 - 2019
  {
    id: 'ev_2018_0322',
    time: uTime('2018-03-22', 16, 30),
    tag: '政策',
    title: '贸易关税升级',
    titleEn: 'US Tariff Escalation',
    text: '美国宣布拟对数百亿美元进口商品加征关税，全球供应链与制造业预期承压。',
    textEn: 'US announces tariffs on tens of billions in imports, pressuring global supply chains and industrial sentiment.',
    urgent: true,
  },
  {
    id: 'ev_2018_1114',
    time: uTime('2018-11-14', 16, 0),
    tag: '机构',
    title: '算力分叉博弈',
    titleEn: 'Mining Hash War Escalates',
    text: '头部矿池围绕协议分叉展开算力军备竞赛，部分机构抛售现货筹措算力资金。',
    textEn: 'Major mining pools battle over a contentious fork, prompting spot selling to fund hashrate.',
    urgent: true,
    scopes: CRYPTO_ONLY,
  },
  {
    id: 'ev_2019_0618',
    time: uTime('2019-06-18', 10, 0),
    tag: '科技/AI',
    title: 'Libra 白皮书发布',
    titleEn: 'Facebook Unveils Libra Whitepaper',
    text: 'Facebook 联合 Visa、Mastercard 等 28 家机构发布 Libra 全球支付网络计划，引发多国央行警觉。',
    textEn: 'Facebook and 28 partners including Visa and Mastercard launch the Libra payment initiative, drawing swift central bank scrutiny.',
    urgent: true,
    scopes: US_TECH_AND_CRYPTO,
  },
  {
    id: 'ev_2019_0914',
    time: uTime('2019-09-14', 9, 0),
    tag: '地缘',
    title: '沙特能源设施遇袭',
    titleEn: 'Drone Strike Hits Saudi Aramco Facilities',
    text: '沙特阿美核心炼油设施遭无人机袭击，全球约 5% 原油供应短时中断，避险情绪急剧升温。',
    textEn: 'Attacks knock out roughly 5% of global crude supply temporarily, triggering a sharp flight to safety.',
    urgent: true,
  },
  {
    id: 'ev_2019_1025',
    time: uTime('2019-10-25', 11, 30),
    tag: '政策',
    title: '区块链战略定调',
    titleEn: 'Beijing Highlights Blockchain Strategy',
    text: '高层集体学习强调把区块链作为核心技术自主创新重要突破口，亚洲市场做多情绪沸腾。',
    textEn: 'Top leadership emphasizes blockchain as a core innovation priority, igniting aggressive risk-on flows across Asia.',
    urgent: true,
    scopes: ['BTCUSDT', 'CN50'],
  },

  // 2020
  {
    id: 'ev_2020_0123_cn',
    time: uTime('2020-01-23', 2, 0),
    tag: '地缘',
    title: '武汉启动离汉通道管控，春节前避险骤升',
    titleEn: 'Wuhan Enters Lockdown Ahead of Lunar New Year',
    text: '国内突发公共卫生事件升级，春节长假休市在即，离岸中国资产与全球避险品种剧烈波动。',
    textEn: 'Public health emergency escalates ahead of the Lunar New Year holiday, sparking sharp selloffs in offshore China proxies.',
    urgent: true,
  },
  {
    id: 'ev_2020_0202_cn',
    time: uTime('2020-02-02', 9, 30),
    tag: '政策',
    title: '央行宣布节后首日投放 1.2 万亿流动性',
    titleEn: 'PBOC Pledges RMB 1.2T Liquidity Injection for Reopen',
    text: '中国央行宣布开展 1.2 万亿元公开市场逆回购操作并下调利率 10bp，全力维护节后金融市场稳定。',
    textEn: 'PBOC announces a RMB 1.2T reverse-repo liquidity injection and 10bp rate cut to stabilize markets on reopening.',
    urgent: true,
    scopes: CHINA_ONLY,
  },
  {
    id: 'ev_2020_0203_cn',
    time: uTime('2020-02-03', 7, 10),
    tag: '机构',
    title: '北向资金节后首日逆势狂买近 200 亿元',
    titleEn: 'Northbound Foreign Flows Surge RMB 20B on Reopen',
    text: 'A 股节后恐慌大幅低开后，外资借道沪深股通单日逆势净买入创历史同期新高，蓝筹龙头迅速企稳。',
    textEn: 'Despite a deep gap-down open, foreign investors buy nearly RMB 20B via Stock Connect, stabilizing China blue chips.',
    urgent: true,
    scopes: CHINA_ONLY,
  },
  {
    id: 'ev_2020_0309',
    time: uTime('2020-03-09', 6, 30),
    tag: '地缘',
    title: '原油价格战爆发',
    titleEn: 'OPEC+ Talks Collapse, Oil Price War Begins',
    text: 'OPEC+ 减产谈判彻底破裂，沙特大幅下调官方原油售价，全球能源信贷链拉响警报。',
    textEn: 'Saudi Arabia slashes official crude selling prices after OPEC+ breaks down, stressing energy credit markets.',
    urgent: true,
  },
  {
    id: 'ev_2020_0311',
    time: uTime('2020-03-11', 16, 30),
    tag: '地缘',
    title: '世卫宣布全球大流行',
    titleEn: 'WHO Declares COVID-19 a Global Pandemic',
    text: '世界卫生组织正式将新冠疫情定性为全球大流行，欧美多国开始实施跨境旅行限制。',
    textEn: 'WHO formally declares a pandemic as the US and Europe impose sweeping travel restrictions.',
    urgent: true,
  },
  {
    id: 'ev_2020_0312',
    time: uTime('2020-03-12', 13, 45),
    tag: '信贷',
    title: '美元现金流动性挤兑',
    titleEn: 'Global Dash-for-Cash Liquidity Crunch',
    text: '跨市场风险平价基金集中降杠杆，债券与黄金同步遭抛售换取美元现金，衍生品连环清算加剧。',
    textEn: 'Risk-parity funds deleverage simultaneously across bonds, gold, and derivatives in an acute USD cash squeeze.',
    urgent: true,
  },
  {
    id: 'ev_2020_0315',
    time: uTime('2020-03-15', 21, 5),
    tag: '政策',
    title: '央行重启大规模量化宽松',
    titleEn: 'Fed Launches $700B QE & Swap Lines',
    text: '美联储宣布重启 7,000 亿美元资产购买计划并与多国央行扩大美元流动性互换额度。',
    textEn: 'Federal Reserve restarts $700B asset purchases and expands USD liquidity swap lines with global central banks.',
    urgent: true,
  },
  {
    id: 'ev_2020_0420',
    time: uTime('2020-04-20', 18, 25),
    tag: '地缘',
    title: 'WTI 原油期货史无前例跌入负值',
    titleEn: 'WTI Crude Futures Plunge Below Zero',
    text: '库欣地区储油空间逼近极限，WTI 近月原油期货交割前夕暴跌至负价格，冲击大宗商品风控模型。',
    textEn: 'Cushing storage nears capacity ahead of expiry, sending front-month WTI crude deeply negative for the first time in history.',
    urgent: true,
  },
  {
    id: 'ev_2020_0511',
    time: uTime('2020-05-11', 19, 23),
    tag: '机构',
    title: '比特币第三次减半完成',
    titleEn: 'Bitcoin Completes 3rd Halving',
    text: '区块高度 630,000 顺利出块，全网新增供应速率正式减半，矿工淘汰与资本重组加速。',
    textEn: 'Block 630,000 cuts block subsidy in half, accelerating miner consolidation and structural supply tightening.',
    urgent: true,
    scopes: CRYPTO_ONLY,
  },
  {
    id: 'ev_2020_0706_cn',
    time: uTime('2020-07-06', 2, 30),
    tag: '政策',
    title: '官媒发声倡导“健康牛”，券商大金融井喷',
    titleEn: 'State Media Highlights Healthy Bull Market, Brokers Surge',
    text: '权威财经头版强调资本市场繁荣重要性，沪深两市成交迅速放大破 1.5 万亿，权重蓝筹逼空拉升。',
    textEn: 'Front-page state media commentary fuels onshore turnover past RMB 1.5T as financials and A50 heavyweights surge.',
    urgent: true,
    scopes: CHINA_ONLY,
  },
  {
    id: 'ev_2020_1021',
    time: uTime('2020-10-21', 13, 0),
    tag: '机构',
    title: 'PayPal 开放加密支付入口',
    titleEn: 'PayPal Opens Crypto Trading & Checkout',
    text: '支付巨头 PayPal 宣布向旗下数亿用户开放数字资产买卖及商户结算通道。',
    textEn: 'Payments giant PayPal rolls out crypto buying, holding, and merchant checkout to hundreds of millions of accounts.',
    urgent: true,
    scopes: CRYPTO_ONLY,
  },
  {
    id: 'ev_2020_1109',
    time: uTime('2020-11-09', 11, 45),
    tag: '科技/AI',
    title: '辉瑞 mRNA 疫苗三期数据超预期',
    titleEn: 'Pfizer-BioNTech Vaccine Shows >90% Efficacy',
    text: '辉瑞与 BioNTech 公布新冠疫苗有效性超 90%，全球经济重启交易迅速点燃周期与风险资产。',
    textEn: 'Breakthrough Phase 3 trial results spark a massive global reopening rotation across risk assets.',
    urgent: true,
  },
  {
    id: 'ev_2020_1216',
    time: uTime('2020-12-16', 14, 10),
    tag: '机构',
    title: '华尔街对冲基金公开配置加密资产',
    titleEn: 'Macro Funds Disclose Multi-Hundred-Million Allocations',
    text: 'Ruffer、One River 等传统资管机构相继披露数亿美元级数字资产配置头寸。',
    textEn: 'Traditional asset managers Ruffer and One River reveal major institutional digital-asset positions.',
    urgent: true,
    scopes: CRYPTO_ONLY,
  },

  // 2021
  {
    id: 'ev_2021_0127',
    time: uTime('2021-01-27', 15, 0),
    tag: '机构',
    title: 'GameStop 散户逼空华尔街风暴',
    titleEn: 'GameStop Retail Short-Squeeze Shockwave',
    text: '美股散户抱团逼空 Melvin Capital 等明星对冲基金，多家券商紧急限制交易引发流动性外溢。',
    textEn: 'Coordinated retail squeeze forces hedge fund deleveraging as brokers restrict trading, spilling volatility across markets.',
    urgent: true,
    scopes: US_TECH_AND_CRYPTO,
  },
  {
    id: 'ev_2021_0208',
    time: uTime('2021-02-08', 12, 50),
    tag: '机构',
    title: '特斯拉披露 15 亿美元购币计划',
    titleEn: 'Tesla Discloses $1.5B Treasury Allocation',
    text: '特斯拉向美国 SEC 递交年报披露已购入 15 亿美元数字资产并计划探索商业支付场景。',
    textEn: 'SEC 10-K filing reveals Tesla purchased $1.5B in digital assets and plans to explore commercial payment support.',
    urgent: true,
    scopes: CRYPTO_ONLY,
  },
  {
    id: 'ev_2021_0218_cn',
    time: uTime('2021-02-18', 1, 30),
    tag: '政策',
    title: '央行节后净回笼 2600 亿，核心抱团资产冲高回落',
    titleEn: 'PBOC Drains Liquidity Post-Holiday, Core Blue Chips Reverse',
    text: '节后首个交易日央行净回笼流动性释放边际收紧信号，高估值白酒与新能源权重股遭集中兑现。',
    textEn: 'Net liquidity drain on post-holiday open triggers heavy profit-taking across crowded China consumer & EV leaders.',
    urgent: true,
    scopes: CHINA_ONLY,
  },
  {
    id: 'ev_2021_0224_cn',
    time: uTime('2021-02-24', 3, 15),
    tag: '政策',
    title: '香港宣布上调股票交易印花税率',
    titleEn: 'Hong Kong Raises Equity Stamp Duty Rate',
    text: '港府预算案宣布将股票印花税由 0.1% 上调至 0.13%，南向与北向资金情绪共振承压。',
    textEn: 'Hong Kong raises stock stamp duty from 0.1% to 0.13%, weighing heavily on China-HK cross-border flows.',
    urgent: true,
    scopes: CHINA_ONLY,
  },
  {
    id: 'ev_2021_0323',
    time: uTime('2021-03-23', 10, 0),
    tag: '地缘',
    title: '苏伊士运河巨轮搁浅断航',
    titleEn: 'Ever Given Blocks Suez Canal',
    text: '长赐号货轮在苏伊士运河横船堵塞全球海运咽喉，本就紧张的芯片与供应链通胀预期再度升温。',
    textEn: 'Container ship halts global maritime artery, intensifying chip shortages and supply-chain inflation fears.',
    urgent: true,
  },
  {
    id: 'ev_2021_0414',
    time: uTime('2021-04-14', 17, 30),
    tag: '机构',
    title: 'Coinbase 纳斯达克直接上市',
    titleEn: 'Coinbase Direct Listing Goes Live on Nasdaq',
    text: '美国最大合规加密交易平台 Coinbase 正式登陆公开资本市场，行业估值迎来里程碑时刻。',
    textEn: 'COIN debuts on Nasdaq in a landmark public-market milestone for regulated digital-asset exchanges.',
    urgent: true,
    scopes: CRYPTO_ONLY,
  },
  {
    id: 'ev_2021_0512',
    time: uTime('2021-05-12', 22, 6),
    tag: '科技/AI',
    title: '马斯克宣布暂停特斯拉加密支付',
    titleEn: 'Tesla Suspends Crypto Vehicle Payments',
    text: '特斯拉 CEO 以矿场化石能源消耗担忧为由叫停购车支付选项，市场情绪骤然转向。',
    textEn: 'Elon Musk cites fossil-fuel energy usage concerns, halting vehicle payments and abruptly flipping sentiment.',
    urgent: true,
    scopes: CRYPTO_ONLY,
  },
  {
    id: 'ev_2021_0518',
    time: uTime('2021-05-18', 11, 5),
    tag: '监管',
    title: '三大金融协会联合发声提示风险',
    titleEn: 'China Banking Associations Issue Risk Warning',
    text: '互金协会、银行业协会与支付清算协会联合发文，明确金融机构不得开展相关交易清算服务。',
    textEn: 'Joint industry notice bars domestic financial institutions from offering crypto clearing or settlement services.',
    urgent: true,
    scopes: CRYPTO_ONLY,
  },
  {
    id: 'ev_2021_0519',
    time: uTime('2021-05-19', 13, 10),
    tag: '信贷',
    title: '全网高杠杆衍生品触发连环清算',
    titleEn: 'Cascading Perp & Lending Liquidations Sweep Exchanges',
    text: '多平台借贷抵押品逼近清算线，部分交易终端出现高并发撮合延迟，恐慌盘集中出清。',
    textEn: 'Leveraged collateral hits liquidation thresholds across venues amid matching-engine congestion.',
    urgent: true,
    scopes: CRYPTO_ONLY,
  },
  {
    id: 'ev_2021_0521',
    time: uTime('2021-05-21', 13, 30),
    tag: '监管',
    title: '监管明确打击挖矿与交易活动',
    titleEn: 'Regulators Target Domestic Mining Operations',
    text: '金融委会议明确表态打击比特币挖矿和交易行为，头部矿场启动向北美与中亚迁移计划。',
    textEn: 'Financial Stability Committee calls for crackdown on mining and trading, kicking off a global hash migration.',
    urgent: true,
    scopes: CRYPTO_ONLY,
  },
  {
    id: 'ev_2021_0724_cn',
    time: uTime('2021-07-24', 10, 0),
    tag: '监管',
    title: '“双减”文件落地，平台与成长股风险偏好骤降',
    titleEn: 'China Sweeping Education Reform Rattles Offshore Sentiment',
    text: '校外培训监管新规正式发布，外资担忧行业政策不确定性并集中削减中国成长股敞口。',
    textEn: 'Strict tutoring sector overhaul spurs broad foreign de-risking across China tech and growth heavyweights.',
    urgent: true,
    scopes: CHINA_ONLY,
  },
  {
    id: 'ev_2021_0920_cn',
    time: uTime('2021-09-20', 4, 30),
    tag: '信贷',
    title: '头部房企离岸美元债兑付承压引发信用担忧',
    titleEn: 'Major China Property Developer Debt Fears Rattle Markets',
    text: '大型民营房企流动性危机持续发酵，香港地产金融板块重挫并牵动离岸中国资产风险溢价走阔。',
    textEn: 'Escalating offshore bond default fears weigh on Asian banks, developers, and broader China risk appetite.',
    urgent: true,
    scopes: ['CN50', 'XAUUSD', 'US500'],
  },
  {
    id: 'ev_2021_1019',
    time: uTime('2021-10-19', 13, 30),
    tag: '监管',
    title: '美国首只期货 ETF 获准上市',
    titleEn: 'First US Futures ETF (BITO) Debuts on NYSE',
    text: 'ProShares 期货 ETF 在纽交所正式挂牌，传统退休金与券商资金迎来合规敞口。',
    textEn: 'ProShares futures ETF lists on NYSE with record day-one volume, opening brokerage access.',
    urgent: true,
    scopes: CRYPTO_ONLY,
  },

  // 2022
  {
    id: 'ev_2022_0224',
    time: uTime('2022-02-24', 3, 0),
    tag: '地缘',
    title: '俄乌地缘冲突全面爆发',
    titleEn: 'Russia-Ukraine Military Conflict Escalates',
    text: '东欧爆发大规模军事冲突，欧洲天然气与粮食供应链受阻，全球避险资产与能源价格剧烈波动。',
    textEn: 'Full-scale Eastern European conflict disrupts energy and grain flows, jolting global risk assets.',
    urgent: true,
  },
  {
    id: 'ev_2022_0316_cn',
    time: uTime('2022-03-16', 5, 30),
    tag: '政策',
    title: '国务院金融委专题会议强力发声稳预期',
    titleEn: 'China Financial Stability Committee Vows Market Support',
    text: '会议明确积极出台对市场有利的政策并妥善推进平台经济整改，中概股与 A50 瞬间绝地暴拉。',
    textEn: 'Top economic officials pledge market-friendly policies and orderly tech oversight, sparking a massive China short squeeze.',
    urgent: true,
    scopes: CHINA_ONLY,
  },
  {
    id: 'ev_2022_0509',
    time: uTime('2022-05-09', 20, 0),
    tag: '信贷',
    title: '算法稳定币 UST 严重脱钩',
    titleEn: 'Algorithmic Stablecoin UST Breaks Peg',
    text: 'Anchor 协议爆发巨额挤兑，UST 跌破 0.90 美元锚定线，Luna Foundation Guard 紧急动用储备护盘。',
    textEn: 'Heavy Anchor withdrawals send UST below $0.90 as LFG deploys emergency reserves to defend the peg.',
    urgent: true,
    scopes: CRYPTO_ONLY,
  },
  {
    id: 'ev_2022_0512',
    time: uTime('2022-05-12', 14, 0),
    tag: '信贷',
    title: 'Terra 生态死亡螺旋蔓延至机构信贷',
    titleEn: 'Terra Collapse Spreads Contagion to Crypto Credit',
    text: '多家加密对冲基金与借贷平台暴露巨额无抵押风险敞口，行业信用收缩全面开启。',
    textEn: 'Uncollateralized lending exposure at funds and desks triggers an industry-wide credit contraction.',
    urgent: true,
    scopes: CRYPTO_ONLY,
  },
  {
    id: 'ev_2022_0613',
    time: uTime('2022-06-13', 2, 0),
    tag: '信贷',
    title: '借贷巨头 Celsius 宣布冻结提现',
    titleEn: 'Crypto Lender Celsius Freezes Withdrawals',
    text: '管理资产曾超百亿美元的 Celsius 因极端流动性错配暂停全部提款与转账功能。',
    textEn: 'Citing extreme market conditions, Celsius halts all customer withdrawals and transfers.',
    urgent: true,
    scopes: CRYPTO_ONLY,
  },
  {
    id: 'ev_2022_0928',
    time: uTime('2022-09-28', 10, 15),
    tag: '信贷',
    title: '英国国债与养老金 LDI 流动性危机',
    titleEn: 'UK Gilt & Pension LDI Crisis Forces BoE Intervention',
    text: '英国减税方案引发长债暴跌与养老金保证金追缴潮，英国央行紧急入市购债兜底。',
    textEn: 'Margin calls across UK pension funds trigger a gilt selloff; Bank of England steps in with emergency bond buys.',
    urgent: true,
  },
  {
    id: 'ev_2022_1024_cn',
    time: uTime('2022-10-24', 5, 0),
    tag: '机构',
    title: '北向资金单日净流出近 180 亿创纪录',
    titleEn: 'Record RMB 18B Northbound Outflow Hits China Blue Chips',
    text: '海外长线基金情绪降至冰点集中抛售权重蓝筹，消费与互联网巨头遭遇恐慌性流动性踩踏。',
    textEn: 'Global funds slash China allocations at a record single-day pace, sending A50 heavyweights into capitulation.',
    urgent: true,
    scopes: CHINA_ONLY,
  },
  {
    id: 'ev_2022_1104_cn',
    time: uTime('2022-11-04', 2, 15),
    tag: '政策',
    title: '防疫优化与稳增长预期发酵点燃外资回流',
    titleEn: 'Reopening Optimism Sparks Massive China Equity Rebound',
    text: '市场博弈防控政策边际优化叠加消费复苏预期，北向资金单日回流近百亿拉爆空头仓位。',
    textEn: 'Growing reopening expectations ignite aggressive short covering and nearly RMB 10B in Stock Connect inflows.',
    urgent: true,
    scopes: CHINA_ONLY,
  },
  {
    id: 'ev_2022_1111_cn',
    time: uTime('2022-11-11', 6, 30),
    tag: '政策',
    title: '精准防控“二十条”叠加金融支持地产“十六条”',
    titleEn: 'China Unveils 20-Point COVID Easing & 16-Point Property Rescue',
    text: '卫健委公布优化防控二十条措施，同时央行与银保监会联合出台金融 16 条托底房企融资。',
    textEn: 'Officials roll out sweeping COVID adjustments alongside a 16-point credit rescue package for property developers.',
    urgent: true,
    scopes: ['CN50', 'XAUUSD'],
  },
  {
    id: 'ev_2022_1106',
    time: uTime('2022-11-06', 15, 45),
    tag: '机构',
    title: 'Binance 宣布清算全部 FTT 持仓',
    titleEn: 'Binance Announces Liquidation of FTT Holdings',
    text: 'Alameda 资产负债表泄露后，Binance CEO 公开表示将逐步出清账面剩余 FTT，交易所信任危机点燃。',
    textEn: 'Following leaked Alameda balance sheet reports, Binance says it will unwind its remaining FTT stake.',
    urgent: true,
    scopes: CRYPTO_ONLY,
  },
  {
    id: 'ev_2022_1108',
    time: uTime('2022-11-08', 11, 30),
    tag: '信贷',
    title: 'FTX 出现大面积提币停滞',
    titleEn: 'FTX Withdrawals Stall Amid Bank Run',
    text: '链上追踪显示 FTX 热钱包流出暂停，用户提币积压，市场担忧其存在数十亿美元资金缺口。',
    textEn: 'On-chain trackers flag stalled FTX hot-wallet outflows as fears grow over a multi-billion solvency hole.',
    urgent: true,
    scopes: CRYPTO_ONLY,
  },
  {
    id: 'ev_2022_1108_2',
    time: uTime('2022-11-08', 16, 10),
    tag: '机构',
    title: 'Binance 签署非约束性收购意向书',
    titleEn: 'Binance Signs Non-Binding LOI to Acquire FTX',
    text: '两大交易所突发达成紧急收购尽调意向，多空博弈白热化，盘面出现极端双向插针。',
    textEn: 'Emergency rescue LOI triggers violent two-way whipsaws as traders price deal-completion odds.',
    urgent: true,
    scopes: CRYPTO_ONLY,
  },
  {
    id: 'ev_2022_1109',
    time: uTime('2022-11-09', 21, 0),
    tag: '信贷',
    title: 'Binance 正式宣布放弃收购 FTX',
    titleEn: 'Binance Walks Away From FTX Deal',
    text: '尽职调查发现挪用客户资金及监管调查问题超出可控范围，救助方案彻底告吹。',
    textEn: 'Due diligence cites mishandled customer funds and agency probes, collapsing the rescue bid.',
    urgent: true,
    scopes: CRYPTO_ONLY,
  },
  {
    id: 'ev_2022_1111',
    time: uTime('2022-11-11', 14, 15),
    tag: '信贷',
    title: 'FTX 集团申请第 11 章破产重组',
    titleEn: 'FTX Group Files for Chapter 11 Bankruptcy',
    text: 'SBF 辞去 CEO 职务，超 130 家关联实体正式进入美国破产保护程序，机构对手方风险扩散。',
    textEn: 'CEO resigns as 130+ affiliated entities enter US bankruptcy protection, spreading counterparty contagion.',
    urgent: true,
    scopes: CRYPTO_ONLY,
  },
  {
    id: 'ev_2022_1130',
    time: uTime('2022-11-30', 18, 0),
    tag: '科技/AI',
    title: 'OpenAI 正式发布 ChatGPT',
    titleEn: 'OpenAI Launches ChatGPT',
    text: '对话式大语言模型 ChatGPT 上线即引发全球开发者与资本市场震动，新一轮 AI 算力竞赛拉开序幕。',
    textEn: 'Conversational LLM goes viral overnight, kicking off a global AI infrastructure and CapEx race.',
    urgent: true,
    scopes: US_TECH_AND_CRYPTO,
  },

  // 2023
  {
    id: 'ev_2023_0310',
    time: uTime('2023-03-10', 16, 45),
    tag: '信贷',
    title: '硅谷银行（SVB）遭加州监管接管',
    titleEn: 'Silicon Valley Bank Seized by Regulators',
    text: '美国第 16 大银行因长债浮亏引发科技初创企业挤兑倒闭，引发区域银行体系连锁恐慌。',
    textEn: 'Duration losses spark a startup bank run at the 16th-largest US bank, rattling regional banking stocks.',
    urgent: true,
  },
  {
    id: 'ev_2023_0311',
    time: uTime('2023-03-11', 3, 15),
    tag: '信贷',
    title: 'Circle 披露 33 亿美元储备滞留 SVB',
    titleEn: 'Circle Confirms $3.3B Reserve Exposure at SVB',
    text: 'USDC 发行商确认部分现金储备存放于倒闭银行，二级市场出现恐慌性换仓与脱钩。',
    textEn: 'USDC issuer discloses stuck cash reserves, sparking weekend stablecoin depeg and panic rotations.',
    urgent: true,
    scopes: CRYPTO_ONLY,
  },
  {
    id: 'ev_2023_0312',
    time: uTime('2023-03-12', 22, 15),
    tag: '政策',
    title: '美国监管推出 BTFP 紧急银行救助工具',
    titleEn: 'Fed & Treasury Launch BTFP Emergency Backstop',
    text: '美联储、财政部与 FDIC 联合宣布全额兜底硅谷银行储户存款，区域银行挤兑危机迅速止血。',
    textEn: 'Joint backstop guarantees SVB depositors in full, reversing regional-bank panic and sparking a short squeeze.',
    urgent: true,
  },
  {
    id: 'ev_2023_0524',
    time: uTime('2023-05-24', 20, 25),
    tag: '科技/AI',
    title: '英伟达财报指引井喷引爆 AI 超级周期',
    titleEn: 'Nvidia Blowout Guidance Ignites AI Supercycle',
    text: '英伟达数据中心营收展望远超华尔街预期逾 50%，全球云厂商加速抢购 H100 算力集群。',
    textEn: 'Data-center revenue guidance beats Street estimates by 50%+, driving hyperscalers to scramble for H100 GPUs.',
    urgent: true,
    scopes: US_TECH_AND_CRYPTO,
  },
  {
    id: 'ev_2023_0615',
    time: uTime('2023-06-15', 20, 30),
    tag: '机构',
    title: '贝莱德正式递交现货 ETF 申请',
    titleEn: 'BlackRock Files for Spot BTC ETF',
    text: '全球最大资管巨头 BlackRock 向美 SEC 提交 iShares 现货 ETF 文件并引入监控共享协议。',
    textEn: 'World’s largest asset manager submits iShares spot ETF filing with surveillance-sharing terms.',
    urgent: true,
    scopes: CRYPTO_ONLY,
  },
  {
    id: 'ev_2023_0724_cn',
    time: uTime('2023-07-24', 11, 0),
    tag: '政策',
    title: '政治局会议首提“活跃资本市场，提振信心”',
    titleEn: 'Politburo Pledges to Invigorate Capital Markets',
    text: '高层会议定调适时调整优化房地产政策并首次明确活跃资本市场，离岸 A50 盘后直线拉升。',
    textEn: 'Top policymakers promise targeted property easing and capital-market support, lifting offshore China A50 sharply.',
    urgent: true,
    scopes: CHINA_ONLY,
  },
  {
    id: 'ev_2023_0827_cn',
    time: uTime('2023-08-27', 10, 0),
    tag: '政策',
    title: '财政部宣布证券交易印花税减半征收',
    titleEn: 'China Halves Stock Trading Stamp Duty',
    text: '印花税减半叠加证监会收紧 IPO 节奏与大股东减持四箭齐发，A 股与 A50 开盘大幅高开。',
    textEn: 'Finance Ministry cuts equity stamp duty by 50% alongside tighter IPO and insider-selling curbs.',
    urgent: true,
    scopes: CHINA_ONLY,
  },
  {
    id: 'ev_2023_1117',
    time: uTime('2023-11-17', 20, 30),
    tag: '科技/AI',
    title: 'OpenAI 突发人事地震：Sam Altman 遭解职',
    titleEn: 'OpenAI Board Ousts CEO Sam Altman',
    text: 'OpenAI 董事会突然宣布罢免 CEO Sam Altman，微软及硅谷 AI 生态盘后剧烈震动。',
    textEn: 'Surprise Friday board shakeup jolts Microsoft and AI-linked equities in after-hours trading.',
    urgent: true,
    scopes: US_EQUITIES,
  },

  // 2024
  {
    id: 'ev_2024_0108',
    time: uTime('2024-01-08', 13, 30),
    tag: '机构',
    title: '现货 ETF 发行商打响费率价格战',
    titleEn: 'Spot ETF Issuers Slash Fees Ahead of Launch',
    text: '贝莱德、富达、Ark 等多家资管巨头提交最终 S-1 修订文件，管理费率低至 0.20%-0.25%。',
    textEn: 'BlackRock, Fidelity, and Ark amend S-1 filings in an aggressive fee war down to 0.20%–0.25%.',
    urgent: false,
    scopes: CRYPTO_ONLY,
  },
  {
    id: 'ev_2024_0109',
    time: uTime('2024-01-09', 21, 12),
    tag: '监管',
    title: '美 SEC 官方账号遭入侵误发批文',
    titleEn: 'Compromised SEC Account Posts Fake ETF Approval',
    text: 'SEC 主席随后紧急澄清尚未正式批准现货 ETF，假消息引发全网数亿美元多空瞬间双杀。',
    textEn: 'Chair Gensler quickly clarifies no approval has been granted yet after a violent two-way liquidation wick.',
    urgent: true,
    scopes: CRYPTO_ONLY,
  },
  {
    id: 'ev_2024_0110',
    time: uTime('2024-01-10', 21, 45),
    tag: '监管',
    title: '美国 SEC 正式批准 11 只现货 ETF 上市',
    titleEn: 'US SEC Approves 11 Spot BTC ETFs',
    text: '历经十年博弈，贝莱德 IBIT、富达 FBTC 等 11 只现货比特币 ETF 获批次日挂牌交易。',
    textEn: 'Landmark ruling clears IBIT, FBTC, and 9 peers to begin trading on US exchanges the following morning.',
    urgent: true,
    scopes: CRYPTO_ONLY,
  },
  {
    id: 'ev_2024_0111',
    time: uTime('2024-01-11', 15, 30),
    tag: '机构',
    title: '现货 ETF 首日交投火爆叠加灰度流出',
    titleEn: 'Record Day-One ETF Volume Meets GBTC Outflows',
    text: 'IBIT 与 FBTC 吸引巨量传统券商买盘，但 GBTC 折价套利盘集中赎回形成短期多空对冲。',
    textEn: 'Heavy inflows into IBIT and FBTC collide with GBTC arbitrage redemptions, creating choppy two-way flow.',
    urgent: true,
    scopes: CRYPTO_ONLY,
  },
  {
    id: 'ev_2024_0206_cn',
    time: uTime('2024-02-06', 2, 15),
    tag: '机构',
    title: '中央汇金宣布扩大 ETF 增持范围力挺大盘',
    titleEn: 'Central Huijin Expands ETF Purchases to Stabilize A-Shares',
    text: '国家队明确加大宽基 ETF 增持力度并承诺持续入市，A50 与沪深权重股迅速脱离低谷。',
    textEn: 'State-backed sovereign fund pledges broader ETF buying across China benchmarks, reversing panic selling.',
    urgent: true,
    scopes: CHINA_ONLY,
  },
  {
    id: 'ev_2024_0318',
    time: uTime('2024-03-18', 20, 0),
    tag: '科技/AI',
    title: '英伟达 GTC 发布新一代 Blackwell AI 芯片',
    titleEn: 'Nvidia Unveils Blackwell B200 Architecture at GTC',
    text: '黄仁勋主题演讲展示 B200 算力平台，AI 基础设施投资叙事再度强化全球科技股风险偏好。',
    textEn: 'Jensen Huang reveals next-gen B200 compute platform, reinforcing global AI CapEx risk appetite.',
    urgent: true,
    scopes: US_TECH_AND_CRYPTO,
  },
  {
    id: 'ev_2024_0405_gold',
    time: uTime('2024-04-05', 8, 30),
    tag: '机构',
    title: '全球多国央行连续增持黄金储备创历史纪录',
    titleEn: 'Global Central Banks Extend Record Gold Buying Streak',
    text: '新兴市场与多国央行持续分散外汇储备，实物黄金买盘叠加地缘避险推动金价强势突破。',
    textEn: 'Reserve diversification by emerging-market central banks fuels relentless physical demand in bullion.',
    urgent: true,
    scopes: GOLD_ONLY,
  },
  {
    id: 'ev_2024_0420',
    time: uTime('2024-04-20', 0, 9),
    tag: '机构',
    title: '比特币第四次减半顺利落地',
    titleEn: 'Bitcoin Completes 4th Halving at Block 840,000',
    text: '区块高度 840,000 出块完成，区块奖励降至 3.125 BTC，算力难度与矿企并购进入新阶段。',
    textEn: 'Block subsidy drops to 3.125 BTC, ushering in a new phase of miner efficiency and M&A.',
    urgent: true,
    scopes: CRYPTO_ONLY,
  },
  {
    id: 'ev_2024_0805',
    time: uTime('2024-08-05', 4, 30),
    tag: '信贷',
    title: '日元套息交易大规模平仓冲击全球市场',
    titleEn: 'Yen Carry-Trade Unwind Sparks Global De-Risking',
    text: '日本央行鹰派加息叠加美国就业放缓担忧，日经指数单日暴跌超 12%，杠杆资金跨资产去风险。',
    textEn: 'Hawkish BoJ hike and soft US jobs trigger a 12%+ Nikkei plunge and cross-asset leverage flush.',
    urgent: true,
  },
  {
    id: 'ev_2024_0807',
    time: uTime('2024-08-07', 2, 30),
    tag: '政策',
    title: '日本央行高层紧急发声安抚市场',
    titleEn: 'BoJ Deputy Governor Calms Markets on Rate Path',
    text: '日央行副行长明确表态在金融市场不稳定时期不会贸然加息，套息平仓踩踏潮迅速缓和。',
    textEn: 'BoJ pledges not to hike while markets remain unstable, easing forced carry-trade liquidations.',
    urgent: true,
  },
  {
    id: 'ev_2024_0924_cn',
    time: uTime('2024-09-24', 1, 20),
    tag: '政策',
    title: '央行联合金监与证监会打出“9·24”重磅组合拳',
    titleEn: 'PBOC Unveils Landmark 924 Stimulus & RMB 800B Equity Tools',
    text: '中国央行宣布降准 50bp、降息 20bp、下调存量房贷利率，并首次创设 5000 亿互换便利与 3000 亿回购再贷款。',
    textEn: 'PBOC cuts RRR 50bp, trims policy & mortgage rates, and launches RMB 800B in dedicated stock-market liquidity facilities.',
    urgent: true,
  },
  {
    id: 'ev_2024_0926_cn',
    time: uTime('2024-09-26', 4, 40),
    tag: '政策',
    title: '政治局会议定调“促进房地产市场止跌回稳”',
    titleEn: 'Politburo Vows to Halt Property Slide & Boost Fiscal Support',
    text: '罕见在 9 月召开经济主题政治局会议，强调加大财政逆周期调节与引导中长期资金入市，A50 持续逼空大涨。',
    textEn: 'Rare economic Politburo session commits to halting the property downturn and deploying forceful fiscal stimulus.',
    urgent: true,
    scopes: CHINA_ONLY,
  },
  {
    id: 'ev_2024_1008_cn',
    time: uTime('2024-10-08', 2, 15),
    tag: '政策',
    title: '发改委节后发布会落地，天量成交下获利盘涌出',
    titleEn: 'NDRC Briefing Sparks Violent Profit-Taking After Record Open',
    text: '节后首日 A 股全线逼近涨停开盘、两市成交飙破 3.4 万亿，因未宣布新增大规模财政数字，外盘 A50 剧烈回调。',
    textEn: 'After a limit-up onshore open on record RMB 3.4T turnover, absence of fresh fiscal numbers triggers a sharp A50 pullback.',
    urgent: true,
    scopes: CHINA_ONLY,
  },
  {
    id: 'ev_2024_1106',
    time: uTime('2024-11-06', 6, 30),
    tag: '政策',
    title: '美国大选结果明朗引爆“再通胀与放松监管”交易',
    titleEn: 'US Election Clarity Fuels Deregulation & Reflation Bid',
    text: '市场迅速定价新一届政府放松科技与数字资产监管及减税政策，全球机构资金加速回流风险资产。',
    textEn: 'Markets aggressively price pro-growth deregulation and tax policy, pulling institutional flows into risk assets.',
    urgent: true,
  },
  {
    id: 'ev_2024_1108_cn',
    time: uTime('2024-11-08', 8, 10),
    tag: '政策',
    title: '全国人大常委会批准 10 万亿元地方化债方案',
    titleEn: 'China Approves RMB 10T Local Government Debt Swap Package',
    text: '财政部宣布直接增加地方化债资源 10 万亿元，大幅缓解城投隐性债务压力，市场聚焦后续消费刺激细则。',
    textEn: 'Lawmakers greenlight RMB 10T in local debt-swap relief to ease fiscal stress while markets await direct demand stimulus.',
    urgent: true,
    scopes: CHINA_ONLY,
  },

  // 2025
  {
    id: 'ev_2025_0127',
    time: uTime('2025-01-27', 14, 0),
    tag: '科技/AI',
    title: 'DeepSeek 低成本大模型冲击全球 AI 算力估值',
    titleEn: 'DeepSeek Efficiency Shock Rattles AI Compute Valuations',
    text: '开源推理模型大幅压低训练算力门槛引发华尔街重估英伟达算力逻辑，同时点燃中国科技资产重估潮。',
    textEn: 'Low-cost open reasoning model pressures US GPU multiples while sparking a fierce rerating across China AI & tech.',
    urgent: true,
  },
  {
    id: 'ev_2025_0217_cn',
    time: uTime('2025-02-17', 4, 30),
    tag: '政策',
    title: '民营企业座谈会释放强力支持科技与民企信号',
    titleEn: 'High-Level Private Sector Symposium Boosts China Tech Sentiment',
    text: '多家头部科技与新能源民企掌门人出席高层座谈会，政策暖风推动港股与 A50 科技权重延续强势。',
    textEn: 'Top tech and EV founders attend landmark Beijing symposium, fueling institutional inflows into China growth benchmarks.',
    urgent: true,
    scopes: CHINA_ONLY,
  },
  {
    id: 'ev_2025_0305_cn',
    time: uTime('2025-03-05', 1, 30),
    tag: '政策',
    title: '政府工作报告将赤字率提高至 4% 创近年新高',
    titleEn: 'China Lifts Fiscal Deficit Target to 4% at Two Sessions',
    text: '两会明确实施更加积极的财政政策与适度宽松货币政策，安排超长期特别国债加码消费换新与新质生产力。',
    textEn: 'Two Sessions raises the fiscal deficit ratio to 4% alongside ultra-long treasury issuance for consumption and AI upgrades.',
    urgent: true,
    scopes: CHINA_ONLY,
  },
  {
    id: 'ev_2025_0328',
    time: uTime('2025-03-28', 14, 30),
    tag: '科技/AI',
    title: 'AI 算力云独角兽 CoreWeave 登陆纳斯达克',
    titleEn: 'GPU Cloud Operator CoreWeave Lists on Nasdaq',
    text: '背靠英伟达的 GPU 云基建商 CoreWeave 上市定价谨慎，市场密切审视 AI 算力租赁商业回报率。',
    textEn: 'Nvidia-backed AI infrastructure provider prices cautiously as investors scrutinize GPU rental ROI.',
    urgent: true,
    scopes: US_EQUITIES,
  },
];

const ERA_WIRE_POOLS: Record<'2018_2020' | '2021_2022' | '2023' | '2024_2025', EraWireTemplate[]> = {
  '2018_2020': [
    {
      tag: '政策',
      title: '关税磋商进展反复',
      titleEn: 'Trade Talks Stall on Industrial Tariffs',
      text: '外媒称中美经贸磋商团队将就制造业与农产品清单展开新一轮评估，进出口企业观望情绪浓厚。',
      textEn: 'Negotiators revisit manufacturing and agriculture tariff schedules, keeping exporters cautious.',
    },
    {
      tag: '科技/AI',
      title: '半导体周期库存去化',
      titleEn: 'Foundry & Memory Makers Trim Inventory',
      text: '台积电与存储芯片大厂更新季度资本开支指引，市场关注全球消费电子与服务器需求拐点。',
      textEn: 'TSMC and memory leaders update quarterly CapEx guidance as investors watch for a demand inflection.',
    },
    {
      tag: '地缘',
      title: '中东航运与产油国动态',
      titleEn: 'Persian Gulf Tanker Tensions Lift Risk Premium',
      text: '波斯湾油轮护航局势紧张叠加产油国配额分歧，能源化工产业链成本预期抬升。',
      textEn: 'Maritime escort tensions and producer quota disputes elevate energy cost expectations.',
    },
    {
      tag: '机构',
      title: '华尔街托管基础设施扩容',
      titleEn: 'Institutional Custody Rails Expand',
      text: '富达数字资产等传统金融机构推进合规冷存储托管服务，家族办公室调研咨询量上升。',
      textEn: 'Fidelity Digital Assets and peers expand regulated cold custody as family-office inquiries rise.',
      scopes: CRYPTO_ONLY,
    },
    {
      tag: '监管',
      title: '美欧监管听证会聚焦稳定币',
      titleEn: 'Lawmakers Hold Hearings on Stablecoin Oversight',
      text: '国会金融服务委员会围绕跨境支付合规与反洗钱标准召开听证会，强调穿透式监管框架。',
      textEn: 'Financial Services Committee reviews cross-border payment compliance and AML reserve rules.',
      scopes: CRYPTO_ONLY,
    },
    {
      tag: '政策',
      title: '中国央行开展 MLF 操作并释放稳增长信号',
      titleEn: 'PBOC Conducts MLF Liquidity Operation to Support Credit',
      text: '央行通过中期借贷便利呵护银行间流动性，商业银行 LPR 报价与实体信贷投放节奏成为 A 股焦点。',
      textEn: 'PBOC adds medium-term liquidity via MLF as onshore traders monitor LPR guidance and credit impulse.',
      scopes: CHINA_ONLY,
    },
    {
      tag: '机构',
      title: 'MSCI 扩容推进，北向资金持续布局 A 股核心蓝筹',
      titleEn: 'MSCI Weighting Expansion Drives Northbound Blue-Chip Flows',
      text: '外资被动与主动基金借道沪深股通增配消费与大金融龙头，权重股成交活跃度显著抬升。',
      textEn: 'Passive and active foreign funds allocate into China consumer and banking leaders via Stock Connect.',
      scopes: CHINA_ONLY,
    },
    {
      tag: '政策',
      title: '专项债发行提速助推国内基建与制造预期',
      titleEn: 'Local Special Bond Issuance Accelerates Infrastructure Spend',
      text: '财政部加快地方政府专项债券发行落地，基建、工程机械与上游周期板块景气度回暖。',
      textEn: 'Faster local special-bond deployment bolsters domestic infrastructure and industrial demand outlook.',
      scopes: CHINA_ONLY,
    },
    {
      tag: '信贷',
      title: '欧美企业债利差走阔',
      titleEn: 'High-Yield Corporate Credit Spreads Widen',
      text: '高收益信用债发行节奏放缓，大型商业银行收紧中小制造与能源企业信贷审查标准。',
      textEn: 'Junk bond issuance slows as major banks tighten underwriting standards for mid-market borrowers.',
    },
    {
      tag: '政策',
      title: '财政刺激法案陷入两党拉锯',
      titleEn: 'Fiscal Stimulus Bill Hits Partisan Deadlock',
      text: '美国参众两院围绕新一轮就业与基础设施补贴规模分歧明显，市场警惕财政悬崖风险。',
      textEn: 'Congress clashes over relief package sizing, raising near-term fiscal cliff concerns.',
      urgent: true,
    },
    {
      tag: '科技/AI',
      title: '云计算巨头财报超预期',
      titleEn: 'Cloud Hyperscalers Beat Enterprise Bookings',
      text: '微软 Azure 与亚马逊 AWS 企业级云迁移订单加速，科技板块资本开支韧性凸显。',
      textEn: 'Azure and AWS accelerate enterprise cloud migration deals, underscoring tech CapEx resilience.',
    },
  ],
  '2021_2022': [
    {
      tag: '科技/AI',
      title: '全球车规与高端芯片荒延续',
      titleEn: 'Global Semiconductor Bottlenecks Persist',
      text: '东南亚封测厂产能受限叠加晶圆代工涨价，多家科技与汽车巨头下调季度交付预期。',
      textEn: 'Packaging constraints and wafer price hikes force automakers and hardware OEMs to trim guidance.',
    },
    {
      tag: '信贷',
      title: '海外地产与高息债信用警报',
      titleEn: 'Offshore Property High-Yield Bonds Stress Widens',
      text: '离岸高收益美元债市场抛压显现，国际评级机构下调多家高杠杆房企信用展望。',
      textEn: 'Rating agencies downgrade leveraged developers as offshore USD credit pressure builds.',
      urgent: true,
    },
    {
      tag: '地缘',
      title: '欧洲天然气库存告急',
      titleEn: 'European Gas Storage Drops Ahead of Winter',
      text: '欧洲主要能源枢纽气价剧烈波动，德国化工与制造业协会警告冬季限电停产风险。',
      textEn: 'Benchmark hub volatility prompts German industrial groups to warn of energy rationing risks.',
      urgent: true,
    },
    {
      tag: '科技/AI',
      title: '硅谷科技巨头启动成本收缩',
      titleEn: 'Big Tech Announces Hiring Freezes & Cost Cuts',
      text: 'Meta、亚马逊及多家 SaaS 独角兽宣布冻结部分岗位招聘并削减非核心研发预算。',
      textEn: 'Meta, Amazon, and major SaaS firms curb headcount and trim non-core R&D spend.',
    },
    {
      tag: '监管',
      title: 'SEC 主席重申加密平台合规要求',
      titleEn: 'SEC Chair Reiterates Exchange Registration Push',
      text: '美 SEC 强调大部分代币发行与借贷产品属于证券监管范畴，交易所面临更高合规审查压力。',
      textEn: 'SEC emphasizes securities framework for token offerings and yield products, tightening enforcement.',
      scopes: CRYPTO_ONLY,
    },
    {
      tag: '政策',
      title: '国内地产融资“三道红线”与保交楼进展受瞩目',
      titleEn: 'China Property Deleveraging & Presale Support Stay in Focus',
      text: '房企销售回款与银行按揭投放节奏分化，地产链信用修复程度持续牵动大金融权重估值。',
      textEn: 'Diverging developer cash flows and mortgage approvals remain a key swing factor for China financials.',
      scopes: CHINA_ONLY,
    },
    {
      tag: '监管',
      title: '互联网平台反垄断与数据合规进入常态化阶段',
      titleEn: 'China Platform Economy Antitrust & Data Rules Tighten',
      text: '市场密切追踪头部互联网与科技权重股合规整改节点，港股与 A 股成长板块风险溢价抬升。',
      textEn: 'Investors track compliance milestones across major Chinese internet platforms as risk premiums widen.',
      scopes: CHINA_ONLY,
    },
    {
      tag: '机构',
      title: '新能源与锂电龙头排产数据超预期引资金博弈',
      titleEn: 'China EV & Battery Leaders Report Strong Shipment Schedules',
      text: '宁德时代与比亚迪产业链景气度领跑制造业，公募基金在消费白马与新能源权重间加速调仓。',
      textEn: 'Strong domestic EV and battery output drives institutional rotation between consumer and green-tech leaders.',
      scopes: CHINA_ONLY,
    },
    {
      tag: '机构',
      title: '主流养老基金评估另类资产敞口',
      titleEn: 'Public Pensions Evaluate Alternative Allocations',
      text: '北美多家州级养老金与大学捐赠基金披露正在审慎评估宏观抗通胀另类资产配置比例。',
      textEn: 'North American state pensions and endowments study macro inflation-hedge portfolio weights.',
    },
    {
      tag: '政策',
      title: '财政部发债规模引发流动性担忧',
      titleEn: 'Treasury Quarterly Refunding Supply Draws Scrutiny',
      text: '美国财政部季度再融资公告显示长端国债供给攀升，一级交易商承接压力受到密切关注。',
      textEn: 'Heavier long-duration Treasury issuance tests primary dealer absorption capacity.',
    },
    {
      tag: '信贷',
      title: '对冲基金主经纪商收紧保证金',
      titleEn: 'Prime Brokers Hike Margin Haircuts on Growth Books',
      text: '多家投行 Prime Brokerage 部门调高高波动科技股与衍生品组合的抵押品折扣率。',
      textEn: 'Wall Street prime desks raise collateral haircuts across high-beta tech and derivatives.',
    },
  ],
  '2023': [
    {
      tag: '科技/AI',
      title: 'AI 算力卡交期拉长至 40 周',
      titleEn: 'AI GPU Lead Times Stretch Beyond 40 Weeks',
      text: '供应链调研显示台积电 CoWoS 先进封装产能吃紧，英伟达 H100 服务器交付排队排至明年。',
      textEn: 'Tight CoWoS packaging capacity pushes H100 server delivery backlogs well into next year.',
      urgent: true,
    },
    {
      tag: '科技/AI',
      title: '微软与谷歌激战生成式 AI 办公生态',
      titleEn: 'Microsoft & Google Race to Monetize Copilot Suites',
      text: '科技巨头加速将大模型嵌入企业级云办公套件，华尔街密切追踪 AI 商业化付费转化率。',
      textEn: 'Enterprise AI seat pricing takes center stage as Wall Street tracks software monetization.',
    },
    {
      tag: '信贷',
      title: '美国商业地产与区域银行敞口受审视',
      titleEn: 'US Commercial Real Estate Refinancing Under Scrutiny',
      text: '核心城市写字楼空置率攀升，市场持续排查中小区域银行的商业地产再融资违约隐患。',
      textEn: 'Rising metro office vacancies put regional bank CRE loan maturity walls back in focus.',
    },
    {
      tag: '政策',
      title: '美国债务上限谈判进入倒计时',
      titleEn: 'US Debt-Ceiling Talks Enter Final Stretch',
      text: '财政部警告 TGA 账户现金余额逼近警戒线，两党围绕削减财政赤字条款展开密集博弈。',
      textEn: 'Treasury flags shrinking TGA cash buffer as lawmakers negotiate spending caps before X-date.',
      urgent: true,
    },
    {
      tag: '机构',
      title: '资管巨头密集修订现货 ETF 托管条款',
      titleEn: 'Asset Managers Refine Spot ETF Cash-Create Mechanics',
      text: '贝莱德、富达、景顺等机构与 SEC 交易和市场部进行多轮技术沟通，讨论现金申赎机制。',
      textEn: 'BlackRock, Fidelity, and Invesco hold technical meetings with SEC Trading & Markets staff.',
      scopes: CRYPTO_ONLY,
    },
    {
      tag: '科技/AI',
      title: '美国升级先进计算芯片出口管制',
      titleEn: 'US Tightens Advanced AI Chip Export Controls',
      text: '商务部进一步收紧高端 AI 加速卡及半导体设备出口许可，芯片供应链板块情绪承压。',
      textEn: 'Commerce Department expands licensing curbs on high-end accelerators and lithography tools.',
      urgent: true,
    },
    {
      tag: '监管',
      title: '欧盟 MiCA 加密资产监管框架落地推进',
      titleEn: 'EU Advances MiCA Stablecoin Reserve Standards',
      text: '欧洲银行管理局启动稳定币发行商储备审计细则征求意见，合规牌照门槛进一步明晰。',
      textEn: 'European Banking Authority opens consultation on issuer liquidity and licensing rules.',
      scopes: CRYPTO_ONLY,
    },
    {
      tag: '政策',
      title: '中国央行引导 LPR 下行，一二线城市优化限购政策',
      titleEn: 'China Cuts LPR as Tier-1 Cities Ease Housing Curbs',
      text: '多地落地“认房不认贷”并下调首付比例，市场评估稳内需政策对消费与银行信贷的拉动斜率。',
      textEn: 'Lower mortgage benchmarks and relaxed down-payment rules test domestic housing and consumer demand recovery.',
      scopes: CHINA_ONLY,
    },
    {
      tag: '机构',
      title: '“中特估”高股息央国企获险资与长线资金青睐',
      titleEn: 'High-Dividend China SOEs Draw Insurance & Sovereign Bids',
      text: '四大行、能源与运营商等高股息权重展现防御韧性，机构围绕高分红与顺周期资产展开拉锯。',
      textEn: 'State-owned banks, energy, and telecom giants attract defensive dividend flows amid choppy growth sentiment.',
      scopes: CHINA_ONLY,
    },
    {
      tag: '机构',
      title: '新兴市场央行持续增持黄金对冲美元敞口',
      titleEn: 'Emerging-Market Central Banks Accelerate Bullion Buying',
      text: '世界黄金协会季度报告显示官方购金需求维持高位，实物买盘为贵金属提供坚实底部支撑。',
      textEn: 'World Gold Council data highlights resilient official-sector bullion demand cushioning dips.',
      scopes: GOLD_ONLY,
    },
    {
      tag: '机构',
      title: '科技巨头财报季聚焦资本开支指引',
      titleEn: 'Big Tech Earnings Highlight Data-Center CapEx Surge',
      text: 'Alphabet、Meta 与微软集体上调 AI 数据中心服务器采购预算，上下游光模块与电力链受益。',
      textEn: 'Alphabet, Meta, and Microsoft lift AI infrastructure budgets, boosting optical and power suppliers.',
    },
  ],
  '2024_2025': [
    {
      tag: '科技/AI',
      title: 'CoreWeave 等 GPU 云厂商加速债务融资扩张',
      titleEn: 'CoreWeave Expands GPU-Backed Private Credit Facilities',
      text: 'AI 算力云新贵以数万张高端 GPU 作为抵押向华尔街私募信贷融资数十亿美元，市场热议 AI 基建杠杆周期。',
      textEn: 'Neocloud operators raise billions against GPU clusters, sparking debate over AI infrastructure leverage.',
      urgent: true,
      scopes: US_TECH_AND_CRYPTO,
    },
    {
      tag: '科技/AI',
      title: '英伟达供应链传出 Blackwell 机架良率动态',
      titleEn: 'Supply Chain Tracks Blackwell Liquid-Cooled Rack Yields',
      text: '亚洲供应链调研聚焦 GB200 液冷机柜出货节奏与散热模组瓶颈，牵动全球 AI 硬件链神经。',
      textEn: 'Asia channel checks focus on GB200 thermal bottlenecks and hyperscaler rack shipment timing.',
      urgent: true,
      scopes: US_EQUITIES,
    },
    {
      tag: '科技/AI',
      title: '美国科技巨头签约核电直供 AI 数据中心',
      titleEn: 'Hyperscalers Lock In Nuclear Power Deals for AI',
      text: '微软、亚马逊与谷歌相继锁定核电与燃气轮机长期购电协议，电力基建成为 AI 扩张核心瓶颈。',
      textEn: 'Microsoft, Amazon, and Google sign long-term nuclear power contracts as grid capacity tightens.',
      scopes: US_EQUITIES,
    },
    {
      tag: '政策',
      title: '新一轮跨境关税清单引发通胀二次抬头担忧',
      titleEn: 'Fresh Tariff Proposals Revive Re-Inflation Concerns',
      text: '白宫贸易顾问释放对半导体、新能源与工业品加征关税信号，跨国企业紧急重构北美供应链。',
      textEn: 'Signals of broader semiconductor and industrial tariffs push multinationals to reroute supply chains.',
      urgent: true,
    },
    {
      tag: '机构',
      title: '华尔街大型券商向财富管理顾问开放现货 ETF',
      titleEn: 'Major Wirehouses Open Spot ETF Access to Wealth Advisors',
      text: '摩根士丹利、富国银行等投行逐步放宽合规白名单，允许高净值客户配置数字资产 ETF。',
      textEn: 'Morgan Stanley and peer brokerage desks expand approved lists for high-net-worth ETF allocations.',
      scopes: CRYPTO_ONLY,
    },
    {
      tag: '地缘',
      title: '红海航运危机与中东局势扰动全球物流',
      titleEn: 'Red Sea Rerouting Drives Up Global Freight Rates',
      text: '集装箱海运绕行好望角导致欧亚航线运价大涨，能源与航运保险费率同步跳升。',
      textEn: 'Container vessels divert around Cape of Good Hope, lifting Asia-Europe shipping and insurance costs.',
    },
    {
      tag: '科技/AI',
      title: 'OpenAI 与 Anthropic 新一代推理模型对决',
      titleEn: 'Frontier Labs Pivot to Test-Time Compute Reasoning',
      text: '前沿大模型转向测试时计算（Test-Time Compute）范式，云端推理算力消耗呈指数级增长。',
      textEn: 'Next-gen reasoning models accelerate cloud inference demand across hyperscaler clusters.',
      scopes: US_EQUITIES,
    },
    {
      tag: '信贷',
      title: '私募信贷规模突破 2 万亿美元引发监管关注',
      titleEn: 'Regulators Flag Opacity in $2T Private Credit Market',
      text: 'IMF 与评级机构警告非银私募信贷市场透明度偏低，高利率环境下企业利息覆盖倍数走弱。',
      textEn: 'IMF warns higher-for-longer rates are squeezing borrower interest coverage in non-bank direct lending.',
    },
    {
      tag: '机构',
      title: '主权财富基金与上市公司探索资产负债表多元化',
      titleEn: 'Sovereign Funds & Corporates Diversify Treasury Holdings',
      text: '中东主权基金与多家纳斯达克上市科技公司披露增加另类资产及 AI 基建股权直投比例。',
      textEn: 'Middle East sovereign allocators and Nasdaq corporates disclose fresh alternative & AI-infra stakes.',
      scopes: US_TECH_AND_CRYPTO,
    },
    {
      tag: '监管',
      title: '美国国会推进稳定币与市场结构立法草案',
      titleEn: 'US Congress Advances Bipartisan Stablecoin Framework',
      text: '参众两院金融委员会就支付型稳定币联邦牌照与储备透明度条款达成阶段性共识。',
      textEn: 'Bipartisan committees near consensus on federal licensing and 1:1 reserve audit requirements.',
      scopes: CRYPTO_ONLY,
    },
    {
      tag: '科技/AI',
      title: '半导体巨头高管变动与代工分拆传闻发酵',
      titleEn: 'Legacy Chipmaker Foundry Spin-Off Speculation Swirls',
      text: '华尔街关注传统芯片巨头代工业务重组及核心高管接班计划，行业格局面临深度洗牌。',
      textEn: 'Investors weigh restructuring scenarios and executive succession across legacy semiconductor leaders.',
      urgent: true,
      scopes: US_EQUITIES,
    },
    {
      tag: '政策',
      title: '美国财政赤字与国债拍卖认购倍数引热议',
      titleEn: 'Weak 30Y Treasury Auction Reignites Deficit Debate',
      text: '30 年期长债拍卖海外间接认购比例波动，债券义警重新审视财政扩张可持续性。',
      textEn: 'Soft indirect demand at the long-bond auction puts fiscal deficit trajectories back in focus.',
    },
    {
      tag: '政策',
      title: '新“国九条”强化分红与退市监管，资金向龙头集中',
      titleEn: 'China Nine-Point Capital Market Guidelines Favor Blue Chips',
      text: '监管加大上市公司分红约束与严把 IPO 入口关，绩优高股息核心权重获长期配置资金流入。',
      textEn: 'Stricter dividend and listing rules steer domestic institutional flows toward large-cap A50 leaders.',
      scopes: CHINA_ONLY,
    },
    {
      tag: '政策',
      title: '消费品“以旧换新”补贴加码提振内需预期',
      titleEn: 'China Expands Consumer Trade-In Subsidies for Autos & Appliances',
      text: '超长期特别国债资金加速直达汽车、家电与消费电子换新补贴，内需链盈利预期改善。',
      textEn: 'Ultra-long treasury funds back expanded auto and appliance trade-in rebates, lifting domestic demand sentiment.',
      scopes: CHINA_ONLY,
    },
    {
      tag: '机构',
      title: '离岸人民币汇率波动牵动外资配置中国资产节奏',
      titleEn: 'Offshore Yuan Swings Steer Foreign China Equity Flows',
      text: '外资对冲基金紧盯离岸人民币中间价信号与港股南向资金动向，A50 盘中波动率走高。',
      textEn: 'Global macro desks track CNH fixing signals and southbound flows, driving sharp intraday A50 swings.',
      scopes: CHINA_ONLY,
    },
    {
      tag: '科技/AI',
      title: '国产算力与大模型生态提速引发中国科技资产重估',
      titleEn: 'Domestic AI Models & Chip Progress Spark China Tech Rerating',
      text: '头部云厂商上调国产 AI 资本开支指引，全球投行重新评估中国核心科技与制造业估值折价。',
      textEn: 'Rising domestic cloud CapEx and competitive AI models prompt global banks to revisit China tech discounts.',
      urgent: true,
      scopes: CHINA_ONLY,
    },
    {
      tag: '机构',
      title: '亚洲实物黄金溢价走阔，多国央行维持稳健购金节奏',
      titleEn: 'Asian Physical Gold Premiums Widen Alongside Central Bank Bids',
      text: '沪金溢价回升叠加全球主权储备多元化配置，贵金属回调承接力度强劲。',
      textEn: 'Elevated Shanghai bullion premiums and steady central bank buying reinforce dip demand in gold.',
      scopes: GOLD_ONLY,
    },
  ],
};

function hashUint(seed: number): number {
  let x = (seed ^ 0x85ebca6b) >>> 0;
  x = Math.imul(x ^ (x >>> 15), 1 | x);
  x ^= x + Math.imul(x ^ (x >>> 7), 61 | x);
  return (x ^ (x >>> 14)) >>> 0;
}

function getEraPool(year: number, symbol?: MarketSymbol): EraWireTemplate[] {
  const base =
    year <= 2020
      ? ERA_WIRE_POOLS['2018_2020']
      : year <= 2022
        ? ERA_WIRE_POOLS['2021_2022']
        : year === 2023
          ? ERA_WIRE_POOLS['2023']
          : ERA_WIRE_POOLS['2024_2025'];
  const scoped = base.filter((tpl) => matchesScope(tpl.scopes, symbol));
  return scoped.length > 0 ? scoped : base;
}

function toLocalizedItem(
  rec: {
    id: string;
    time: number;
    tag: NewsTag;
    title: string;
    titleEn: string;
    text: string;
    textEn: string;
    urgent?: boolean;
  },
  lang: 'zh' | 'en'
): NewsFlashItem {
  return {
    id: rec.id,
    time: rec.time,
    tag: lang === 'en' ? TAG_EN_MAP[rec.tag] : rec.tag,
    tagKey: rec.tag.replace('/', '_'),
    title: lang === 'en' ? rec.titleEn : rec.title,
    text: lang === 'en' ? rec.textEn : rec.text,
    urgent: rec.urgent,
  };
}

/**
 * Builds a strictly zero-lookahead breaking news wire up to `currentClock`.
 * Uses a two-layer routing model: Global macro/geopolitical events appear across all markets,
 * while market-scoped events (e.g. CN50 China policy, BTC crypto, US equities, Gold) filter by `symbol`.
 */
export function buildLiveNewsFeed(
  currentClock: number,
  limit = 25,
  lang: 'zh' | 'en' = 'zh',
  symbol?: MarketSymbol
): NewsFlashItem[] {
  const items: NewsFlashItem[] = [];
  const usedIds = new Set<string>();

  // 1. Landmark real historical exogenous events within the last 10 days up to currentClock
  for (const ev of CURATED_HISTORICAL_EVENTS) {
    if (!matchesScope(ev.scopes, symbol)) continue;
    if (ev.time <= currentClock && ev.time >= currentClock - 10 * 86400) {
      items.push(toLocalizedItem(ev, lang));
      usedIds.add(ev.id);
    }
  }

  // 2. Deterministic era-authentic exogenous headlines across the last 72h up to currentClock
  const curDayFloor = Math.floor(currentClock / 86400) * 86400;
  const slotsPerDay = [
    { offsetSec: 3 * 3600 + 20 * 60, salt: 17 },
    { offsetSec: 9 * 3600 + 45 * 60, salt: 53 },
    { offsetSec: 15 * 3600 + 10 * 60, salt: 97 },
    { offsetSec: 20 * 3600 + 35 * 60, salt: 131 },
  ];

  const pickedTitles = new Set<string>(items.map((i) => i.title));

  for (let d = curDayFloor - 3 * 86400; d <= curDayFloor; d += 86400) {
    const year = new Date(d * 1000).getUTCFullYear();
    const pool = getEraPool(year, symbol);
    const dayIndex = Math.floor(d / 86400);

    for (let s = 0; s < slotsPerDay.length; s++) {
      const slot = slotsPerDay[s];
      const h = hashUint(dayIndex * 31 + slot.salt);
      if (h % 10 >= 6) continue;

      const jitterMin = ((h >>> 8) % 51) - 25;
      const ts = d + slot.offsetSec + jitterMin * 60;
      if (ts > currentClock || ts < currentClock - 72 * 3600) continue;

      const tpl = pool[(h >>> 4) % pool.length];
      const localizedTitle = lang === 'en' ? tpl.titleEn : tpl.title;
      if (pickedTitles.has(localizedTitle)) continue;
      pickedTitles.add(localizedTitle);

      const id = `era_${dayIndex}_${s}`;
      if (!usedIds.has(id)) {
        usedIds.add(id);
        items.push(
          toLocalizedItem(
            {
              id,
              time: ts,
              ...tpl,
            },
            lang
          )
        );
      }
    }
  }

  items.sort((a, b) => b.time - a.time);
  return items.slice(0, limit);
}
