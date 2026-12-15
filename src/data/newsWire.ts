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
}

interface EraWireTemplate {
  tag: NewsTag;
  title: string;
  titleEn: string;
  text: string;
  textEn: string;
  urgent?: boolean;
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
  },

  // 2020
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
    id: 'ev_2022_0509',
    time: uTime('2022-05-09', 20, 0),
    tag: '信贷',
    title: '算法稳定币 UST 严重脱钩',
    titleEn: 'Algorithmic Stablecoin UST Breaks Peg',
    text: 'Anchor 协议爆发巨额挤兑，UST 跌破 0.90 美元锚定线，Luna Foundation Guard 紧急动用储备护盘。',
    textEn: 'Heavy Anchor withdrawals send UST below $0.90 as LFG deploys emergency reserves to defend the peg.',
    urgent: true,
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
    id: 'ev_2022_1106',
    time: uTime('2022-11-06', 15, 45),
    tag: '机构',
    title: 'Binance 宣布清算全部 FTT 持仓',
    titleEn: 'Binance Announces Liquidation of FTT Holdings',
    text: 'Alameda 资产负债表泄露后，Binance CEO 公开表示将逐步出清账面剩余 FTT，交易所信任危机点燃。',
    textEn: 'Following leaked Alameda balance sheet reports, Binance says it will unwind its remaining FTT stake.',
    urgent: true,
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
    id: 'ev_2024_1106',
    time: uTime('2024-11-06', 6, 30),
    tag: '政策',
    title: '美国大选结果明朗引爆“再通胀与放松监管”交易',
    titleEn: 'US Election Clarity Fuels Deregulation & Reflation Bid',
    text: '市场迅速定价新一届政府放松科技与数字资产监管及减税政策，全球机构资金加速回流风险资产。',
    textEn: 'Markets aggressively price pro-growth deregulation and tax policy, pulling institutional flows into risk assets.',
    urgent: true,
  },

  // 2025
  {
    id: 'ev_2025_0127',
    time: uTime('2025-01-27', 14, 0),
    tag: '科技/AI',
    title: 'DeepSeek 低成本大模型冲击全球 AI 算力估值',
    titleEn: 'DeepSeek Efficiency Shock Rattles AI Compute Valuations',
    text: '开源推理模型大幅压低训练算力门槛引发华尔街重估英伟达及 AI 数据中心资本开支逻辑。',
    textEn: 'Low-cost open reasoning model forces Wall Street to reassess GPU hyperscaler CapEx multiples.',
    urgent: true,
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
    },
    {
      tag: '监管',
      title: '美欧监管听证会聚焦稳定币',
      titleEn: 'Lawmakers Hold Hearings on Stablecoin Oversight',
      text: '国会金融服务委员会围绕跨境支付合规与反洗钱标准召开听证会，强调穿透式监管框架。',
      textEn: 'Financial Services Committee reviews cross-border payment compliance and AML reserve rules.',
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
    },
    {
      tag: '科技/AI',
      title: '英伟达供应链传出 Blackwell 机架良率动态',
      titleEn: 'Supply Chain Tracks Blackwell Liquid-Cooled Rack Yields',
      text: '亚洲供应链调研聚焦 GB200 液冷机柜出货节奏与散热模组瓶颈，牵动全球 AI 硬件链神经。',
      textEn: 'Asia channel checks focus on GB200 thermal bottlenecks and hyperscaler rack shipment timing.',
      urgent: true,
    },
    {
      tag: '科技/AI',
      title: '美国科技巨头签约核电直供 AI 数据中心',
      titleEn: 'Hyperscalers Lock In Nuclear Power Deals for AI',
      text: '微软、亚马逊与谷歌相继锁定核电与燃气轮机长期购电协议，电力基建成为 AI 扩张核心瓶颈。',
      textEn: 'Microsoft, Amazon, and Google sign long-term nuclear power contracts as grid capacity tightens.',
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
    },
    {
      tag: '监管',
      title: '美国国会推进稳定币与市场结构立法草案',
      titleEn: 'US Congress Advances Bipartisan Stablecoin Framework',
      text: '参众两院金融委员会就支付型稳定币联邦牌照与储备透明度条款达成阶段性共识。',
      textEn: 'Bipartisan committees near consensus on federal licensing and 1:1 reserve audit requirements.',
    },
    {
      tag: '科技/AI',
      title: '半导体巨头高管变动与代工分拆传闻发酵',
      titleEn: 'Legacy Chipmaker Foundry Spin-Off Speculation Swirls',
      text: '华尔街关注传统芯片巨头代工业务重组及核心高管接班计划，行业格局面临深度洗牌。',
      textEn: 'Investors weigh restructuring scenarios and executive succession across legacy semiconductor leaders.',
      urgent: true,
    },
    {
      tag: '政策',
      title: '美国财政赤字与国债拍卖认购倍数引热议',
      titleEn: 'Weak 30Y Treasury Auction Reignites Deficit Debate',
      text: '30 年期长债拍卖海外间接认购比例波动，债券义警重新审视财政扩张可持续性。',
      textEn: 'Soft indirect demand at the long-bond auction puts fiscal deficit trajectories back in focus.',
    },
  ],
};

function hashUint(seed: number): number {
  let x = (seed ^ 0x85ebca6b) >>> 0;
  x = Math.imul(x ^ (x >>> 15), 1 | x);
  x ^= x + Math.imul(x ^ (x >>> 7), 61 | x);
  return (x ^ (x >>> 14)) >>> 0;
}

function getEraPool(year: number): EraWireTemplate[] {
  if (year <= 2020) return ERA_WIRE_POOLS['2018_2020'];
  if (year <= 2022) return ERA_WIRE_POOLS['2021_2022'];
  if (year === 2023) return ERA_WIRE_POOLS['2023'];
  return ERA_WIRE_POOLS['2024_2025'];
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
 * Focuses exclusively on exogenous economic, AI/tech, geopolitical, credit, regulatory, and institutional events—
 * never duplicating raw DXY / NASDAQ / S&P 500 / Fed Rate / BTC price numbers already displayed in the terminal.
 */
export function buildLiveNewsFeed(
  currentClock: number,
  limit = 25,
  lang: 'zh' | 'en' = 'zh'
): NewsFlashItem[] {
  const items: NewsFlashItem[] = [];
  const usedIds = new Set<string>();

  // 1. Landmark real historical exogenous events within the last 10 days up to currentClock
  for (const ev of CURATED_HISTORICAL_EVENTS) {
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
    const pool = getEraPool(year);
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
