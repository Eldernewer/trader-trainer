export type NewsTag = '科技/AI' | '地缘' | '机构' | '监管' | '信贷' | '政策';

export interface NewsFlashItem {
  id: string;
  time: number; // UTC seconds
  tag: NewsTag;
  title: string;
  text: string;
  urgent?: boolean;
}

function uTime(dateStr: string, h = 12, m = 0): number {
  const [y, mo, d] = dateStr.split('-').map(Number);
  return Math.floor(Date.UTC(y, mo - 1, d, h, m, 0) / 1000);
}

/**
 * Curated real historical exogenous events (AI/Tech, Geopolitics, Banking/Credit, Regulation, Institutions).
 * Deliberately excludes raw price/index/Fed-rate readouts already shown in the chart & macro monitor.
 */
const CURATED_HISTORICAL_EVENTS: NewsFlashItem[] = [
  // 2018 - 2019
  { id: 'ev_2018_0322', time: uTime('2018-03-22', 16, 30), tag: '政策', title: '贸易关税升级', text: '美国宣布拟对数百亿美元进口商品加征关税，全球供应链与制造业预期承压。', urgent: true },
  { id: 'ev_2018_1114', time: uTime('2018-11-14', 16, 0), tag: '机构', title: '算力分叉博弈', text: '头部矿池围绕协议分叉展开算力军备竞赛，部分机构抛售现货筹措算力资金。', urgent: true },
  { id: 'ev_2019_0618', time: uTime('2019-06-18', 10, 0), tag: '科技/AI', title: 'Libra 白皮书发布', text: 'Facebook 联合 Visa、Mastercard 等 28 家机构发布 Libra 全球支付网络计划，引发多国央行警觉。', urgent: true },
  { id: 'ev_2019_0914', time: uTime('2019-09-14', 9, 0), tag: '地缘', title: '沙特能源设施遇袭', text: '沙特阿美核心炼油设施遭无人机袭击，全球约 5% 原油供应短时中断，避险情绪急剧升温。', urgent: true },
  { id: 'ev_2019_1025', time: uTime('2019-10-25', 11, 30), tag: '政策', title: '区块链战略定调', text: '高层集体学习强调把区块链作为核心技术自主创新重要突破口，亚洲市场做多情绪沸腾。', urgent: true },

  // 2020
  { id: 'ev_2020_0309', time: uTime('2020-03-09', 6, 30), tag: '地缘', title: '原油价格战爆发', text: 'OPEC+ 减产谈判彻底破裂，沙特大幅下调官方原油售价，全球能源信贷链拉响警报。', urgent: true },
  { id: 'ev_2020_0311', time: uTime('2020-03-11', 16, 30), tag: '地缘', title: '世卫宣布全球大流行', text: '世界卫生组织正式将新冠疫情定性为全球大流行，欧美多国开始实施跨境旅行限制。', urgent: true },
  { id: 'ev_2020_0312', time: uTime('2020-03-12', 13, 45), tag: '信贷', title: '美元现金流动性挤兑', text: '跨市场风险平价基金集中降杠杆，债券与黄金同步遭抛售换取美元现金，衍生品连环清算加剧。', urgent: true },
  { id: 'ev_2020_0315', time: uTime('2020-03-15', 21, 5), tag: '政策', title: '央行重启大规模量化宽松', text: '美联储宣布重启 7,000 亿美元资产购买计划并与多国央行扩大美元流动性互换额度。', urgent: true },
  { id: 'ev_2020_0420', time: uTime('2020-04-20', 18, 25), tag: '地缘', title: 'WTI 原油期货史无前例跌入负值', text: '库欣地区储油空间逼近极限，WTI 近月原油期货交割前夕暴跌至负价格，冲击大宗商品风控模型。', urgent: true },
  { id: 'ev_2020_0511', time: uTime('2020-05-11', 19, 23), tag: '机构', title: '比特币第三次减半完成', text: '区块高度 630,000 顺利出块，全网新增供应速率正式减半，矿工淘汰与资本重组加速。', urgent: true },
  { id: 'ev_2020_1021', time: uTime('2020-10-21', 13, 0), tag: '机构', title: 'PayPal 开放加密支付入口', text: '支付巨头 PayPal 宣布向旗下数亿用户开放数字资产买卖及商户结算通道。', urgent: true },
  { id: 'ev_2020_1109', time: uTime('2020-11-09', 11, 45), tag: '科技/AI', title: '辉瑞 mRNA 疫苗三期数据超预期', text: '辉瑞与 BioNTech 公布新冠疫苗有效性超 90%，全球经济重启交易迅速点燃周期与风险资产。', urgent: true },
  { id: 'ev_2020_1216', time: uTime('2020-12-16', 14, 10), tag: '机构', title: '华尔街对冲基金公开配置加密资产', text: 'Ruffer、One River 等传统资管机构相继披露数亿美元级数字资产配置头寸。', urgent: true },

  // 2021
  { id: 'ev_2021_0127', time: uTime('2021-01-27', 15, 0), tag: '机构', title: 'GameStop 散户逼空华尔街风暴', text: '美股散户抱团逼空 Melvin Capital 等明星对冲基金，多家券商紧急限制交易引发流动性外溢。', urgent: true },
  { id: 'ev_2021_0208', time: uTime('2021-02-08', 12, 50), tag: '机构', title: '特斯拉披露 15 亿美元购币计划', text: '特斯拉向美国 SEC 递交年报披露已购入 15 亿美元数字资产并计划探索商业支付场景。', urgent: true },
  { id: 'ev_2021_0323', time: uTime('2021-03-23', 10, 0), tag: '地缘', title: '苏伊士运河巨轮搁浅断航', text: '长赐号货轮在苏伊士运河横船堵塞全球海运咽喉，本就紧张的芯片与供应链通胀预期再度升温。', urgent: true },
  { id: 'ev_2021_0414', time: uTime('2021-04-14', 17, 30), tag: '机构', title: 'Coinbase 纳斯达克直接上市', text: '美国最大合规加密交易平台 Coinbase 正式登陆公开资本市场，行业估值迎来里程碑时刻。', urgent: true },
  { id: 'ev_2021_0512', time: uTime('2021-05-12', 22, 6), tag: '科技/AI', title: '马斯克宣布暂停特斯拉加密支付', text: '特斯拉 CEO 以矿场化石能源消耗担忧为由叫停购车支付选项，市场情绪骤然转向。', urgent: true },
  { id: 'ev_2021_0518', time: uTime('2021-05-18', 11, 5), tag: '监管', title: '三大金融协会联合发声提示风险', text: '互金协会、银行业协会与支付清算协会联合发文，明确金融机构不得开展相关交易清算服务。', urgent: true },
  { id: 'ev_2021_0519', time: uTime('2021-05-19', 13, 10), tag: '信贷', title: '全网高杠杆衍生品触发连环清算', text: '多平台借贷抵押品逼近清算线，部分交易终端出现高并发撮合延迟，恐慌盘集中出清。', urgent: true },
  { id: 'ev_2021_0521', time: uTime('2021-05-21', 13, 30), tag: '监管', title: '监管明确打击挖矿与交易活动', text: '金融委会议明确表态打击比特币挖矿和交易行为，头部矿场启动向北美与中亚迁移计划。', urgent: true },
  { id: 'ev_2021_1019', time: uTime('2021-10-19', 13, 30), tag: '监管', title: '美国首只期货 ETF 获准上市', text: 'ProShares 期货 ETF 在纽交所正式挂牌，传统退休金与券商资金迎来合规敞口。', urgent: true },

  // 2022
  { id: 'ev_2022_0224', time: uTime('2022-02-24', 3, 0), tag: '地缘', title: '俄乌地缘冲突全面爆发', text: '东欧爆发大规模军事冲突，欧洲天然气与粮食供应链受阻，全球避险资产与能源价格剧烈波动。', urgent: true },
  { id: 'ev_2022_0509', time: uTime('2022-05-09', 20, 0), tag: '信贷', title: '算法稳定币 UST 严重脱钩', text: 'Anchor 协议爆发巨额挤兑，UST 跌破 0.90 美元锚定线，Luna Foundation Guard 紧急动用储备护盘。', urgent: true },
  { id: 'ev_2022_0512', time: uTime('2022-05-12', 14, 0), tag: '信贷', title: 'Terra 生态死亡螺旋蔓延至机构信贷', text: '多家加密对冲基金与借贷平台暴露巨额无抵押风险敞口，行业信用收缩全面开启。', urgent: true },
  { id: 'ev_2022_0613', time: uTime('2022-06-13', 2, 0), tag: '信贷', title: '借贷巨头 Celsius 宣布冻结提现', text: '管理资产曾超百亿美元的 Celsius 因极端流动性错配暂停全部提款与转账功能。', urgent: true },
  { id: 'ev_2022_0928', time: uTime('2022-09-28', 10, 15), tag: '信贷', title: '英国国债与养老金 LDI 流动性危机', text: '英国减税方案引发长债暴跌与养老金保证金追缴潮，英国央行紧急入市购债兜底。', urgent: true },
  { id: 'ev_2022_1106', time: uTime('2022-11-06', 15, 45), tag: '机构', title: 'Binance 宣布清算全部 FTT 持仓', text: 'Alameda 资产负债表泄露后，Binance CEO 公开表示将逐步出清账面剩余 FTT，交易所信任危机点燃。', urgent: true },
  { id: 'ev_2022_1108', time: uTime('2022-11-08', 11, 30), tag: '信贷', title: 'FTX 出现大面积提币停滞', text: '链上追踪显示 FTX 热钱包流出暂停，用户提币积压，市场担忧其存在数十亿美元资金缺口。', urgent: true },
  { id: 'ev_2022_1108_2', time: uTime('2022-11-08', 16, 10), tag: '机构', title: 'Binance 签署非约束性收购意向书', text: '两大交易所突发达成紧急收购尽调意向，多空博弈白热化，盘面出现极端双向插针。', urgent: true },
  { id: 'ev_2022_1109', time: uTime('2022-11-09', 21, 0), tag: '信贷', title: 'Binance 正式宣布放弃收购 FTX', text: '尽职调查发现挪用客户资金及监管调查问题超出可控范围，救助方案彻底告吹。', urgent: true },
  { id: 'ev_2022_1111', time: uTime('2022-11-11', 14, 15), tag: '信贷', title: 'FTX 集团申请第 11 章破产重组', text: 'SBF 辞去 CEO 职务，超 130 家关联实体正式进入美国破产保护程序，机构对手方风险扩散。', urgent: true },
  { id: 'ev_2022_1130', time: uTime('2022-11-30', 18, 0), tag: '科技/AI', title: 'OpenAI 正式发布 ChatGPT', text: '对话式大语言模型 ChatGPT 上线即引发全球开发者与资本市场震动，新一轮 AI 算力竞赛拉开序幕。', urgent: true },

  // 2023
  { id: 'ev_2023_0310', time: uTime('2023-03-10', 16, 45), tag: '信贷', title: '硅谷银行（SVB）遭加州监管接管', text: '美国第 16 大银行因长债浮亏引发科技初创企业挤兑倒闭，引发区域银行体系连锁恐慌。', urgent: true },
  { id: 'ev_2023_0311', time: uTime('2023-03-11', 3, 15), tag: '信贷', title: 'Circle 披露 33 亿美元储备滞留 SVB', text: 'USDC 发行商确认部分现金储备存放于倒闭银行，二级市场出现恐慌性换仓与脱钩。', urgent: true },
  { id: 'ev_2023_0312', time: uTime('2023-03-12', 22, 15), tag: '政策', title: '美国监管推出 BTFP 紧急银行救助工具', text: '美联储、财政部与 FDIC 联合宣布全额兜底硅谷银行储户存款，区域银行挤兑危机迅速止血。', urgent: true },
  { id: 'ev_2023_0524', time: uTime('2023-05-24', 20, 25), tag: '科技/AI', title: '英伟达财报指引井喷引爆 AI 超级周期', text: '英伟达数据中心营收展望远超华尔街预期逾 50%，全球云厂商加速抢购 H100 算力集群。', urgent: true },
  { id: 'ev_2023_0615', time: uTime('2023-06-15', 20, 30), tag: '机构', title: '贝莱德正式递交现货 ETF 申请', text: '全球最大资管巨头 BlackRock 向美 SEC 提交 iShares 现货 ETF 文件并引入监控共享协议。', urgent: true },
  { id: 'ev_2023_1117', time: uTime('2023-11-17', 20, 30), tag: '科技/AI', title: 'OpenAI 突发人事地震：Sam Altman 遭解职', text: 'OpenAI 董事会突然宣布罢免 CEO Sam Altman，微软及硅谷 AI 生态盘后剧烈震动。', urgent: true },

  // 2024
  { id: 'ev_2024_0108', time: uTime('2024-01-08', 13, 30), tag: '机构', title: '现货 ETF 发行商打响费率价格战', text: '贝莱德、富达、Ark 等多家资管巨头提交最终 S-1 修订文件，管理费率低至 0.20%-0.25%。', urgent: false },
  { id: 'ev_2024_0109', time: uTime('2024-01-09', 21, 12), tag: '监管', title: '美 SEC 官方账号遭入侵误发批文', text: 'SEC 主席随后紧急澄清尚未正式批准现货 ETF，假消息引发全网数亿美元多空瞬间双杀。', urgent: true },
  { id: 'ev_2024_0110', time: uTime('2024-01-10', 21, 45), tag: '监管', title: '美国 SEC 正式批准 11 只现货 ETF 上市', text: '历经十年博弈，贝莱德 IBIT、富达 FBTC 等 11 只现货比特币 ETF 获批次日挂牌交易。', urgent: true },
  { id: 'ev_2024_0111', time: uTime('2024-01-11', 15, 30), tag: '机构', title: '现货 ETF 首日交投火爆叠加灰度流出', text: 'IBIT 与 FBTC 吸引巨量传统券商买盘，但 GBTC 折价套利盘集中赎回形成短期多空对冲。', urgent: true },
  { id: 'ev_2024_0318', time: uTime('2024-03-18', 20, 0), tag: '科技/AI', title: '英伟达 GTC 发布新一代 Blackwell AI 芯片', text: '黄仁勋主题演讲展示 B200 算力平台，AI 基础设施投资叙事再度强化全球科技股风险偏好。', urgent: true },
  { id: 'ev_2024_0420', time: uTime('2024-04-20', 0, 9), tag: '机构', title: '比特币第四次减半顺利落地', text: '区块高度 840,000 出块完成，区块奖励降至 3.125 BTC，算力难度与矿企并购进入新阶段。', urgent: true },
  { id: 'ev_2024_0805', time: uTime('2024-08-05', 4, 30), tag: '信贷', title: '日元套息交易大规模平仓冲击全球市场', text: '日本央行鹰派加息叠加美国就业放缓担忧，日经指数单日暴跌超 12%，杠杆资金跨资产去风险。', urgent: true },
  { id: 'ev_2024_0807', time: uTime('2024-08-07', 2, 30), tag: '政策', title: '日本央行高层紧急发声安抚市场', text: '日央行副行长明确表态在金融市场不稳定时期不会贸然加息，套息平仓踩踏潮迅速缓和。', urgent: true },
  { id: 'ev_2024_1106', time: uTime('2024-11-06', 6, 30), tag: '政策', title: '美国大选结果明朗引爆“再通胀与放松监管”交易', text: '市场迅速定价新一届政府放松科技与数字资产监管及减税政策，全球机构资金加速回流风险资产。', urgent: true },

  // 2025
  { id: 'ev_2025_0127', time: uTime('2025-01-27', 14, 0), tag: '科技/AI', title: 'DeepSeek 低成本大模型冲击全球 AI 算力估值', text: '开源推理模型大幅压低训练算力门槛引发华尔街重估英伟达及 AI 数据中心资本开支逻辑。', urgent: true },
  { id: 'ev_2025_0328', time: uTime('2025-03-28', 14, 30), tag: '科技/AI', title: 'AI 算力云独角兽 CoreWeave 登陆纳斯达克', text: '背靠英伟达的 GPU 云基建商 CoreWeave 上市定价谨慎，市场密切审视 AI 算力租赁商业回报率。', urgent: true },
];

interface EraWireTemplate {
  tag: NewsTag;
  title: string;
  text: string;
  urgent?: boolean;
}

/**
 * Era-authentic exogenous wire pool (AI/Tech supply chain, cloud CapEx, sovereign/geopolitics,
 * regulatory hearings, credit/banking, institutional flows) so free & random exploration days
 * have living, non-repetitive macro/economic news without duplicating DXY/NASDAQ/SPX/Fed/BTC numbers.
 */
const ERA_WIRE_POOLS: Record<'2018_2020' | '2021_2022' | '2023' | '2024_2025', EraWireTemplate[]> = {
  '2018_2020': [
    { tag: '政策', title: '关税磋商进展反复', text: '外媒称中美经贸磋商团队将就制造业与农产品清单展开新一轮评估，进出口企业观望情绪浓厚。' },
    { tag: '科技/AI', title: '半导体周期库存去化', text: '台积电与存储芯片大厂更新季度资本开支指引，市场关注全球消费电子与服务器需求拐点。' },
    { tag: '地缘', title: '中东航运与产油国动态', text: '波斯湾油轮护航局势紧张叠加产油国配额分歧，能源化工产业链成本预期抬升。' },
    { tag: '机构', title: '华尔街托管基础设施扩容', text: '富达数字资产等传统金融机构推进合规冷存储托管服务，家族办公室调研咨询量上升。' },
    { tag: '监管', title: '美欧监管听证会聚焦稳定币', text: '国会金融服务委员会围绕跨境支付合规与反洗钱标准召开听证会，强调穿透式监管框架。' },
    { tag: '信贷', title: '欧美企业债利差走阔', text: '高收益信用债发行节奏放缓，大型商业银行收紧中小制造与能源企业信贷审查标准。' },
    { tag: '政策', title: '财政刺激法案陷入两党拉锯', text: '美国参众两院围绕新一轮就业与基础设施补贴规模分歧明显，市场警惕财政悬崖风险。', urgent: true },
    { tag: '科技/AI', title: '云计算巨头财报超预期', text: '微软 Azure 与亚马逊 AWS 企业级云迁移订单加速，科技板块资本开支韧性凸显。' },
  ],
  '2021_2022': [
    { tag: '科技/AI', title: '全球车规与高端芯片荒延续', text: '东南亚封测厂产能受限叠加晶圆代工涨价，多家科技与汽车巨头下调季度交付预期。' },
    { tag: '信贷', title: '海外地产与高息债信用警报', text: '离岸高收益美元债市场抛压显现，国际评级机构下调多家高杠杆房企信用展望。', urgent: true },
    { tag: '地缘', title: '欧洲天然气库存告急', text: '欧洲主要能源枢纽气价剧烈波动，德国化工与制造业协会警告冬季限电停产风险。', urgent: true },
    { tag: '科技/AI', title: '硅谷科技巨头启动成本收缩', text: 'Meta、亚马逊及多家 SaaS 独角兽宣布冻结部分岗位招聘并削减非核心研发预算。' },
    { tag: '监管', title: 'SEC 主席重申加密平台合规要求', text: '美 SEC 强调大部分代币发行与借贷产品属于证券监管范畴，交易所面临更高合规审查压力。' },
    { tag: '机构', title: '主流养老基金评估另类资产敞口', text: '北美多家州级养老金与大学捐赠基金披露正在审慎评估宏观抗通胀另类资产配置比例。' },
    { tag: '政策', title: '财政部发债规模引发流动性担忧', text: '美国财政部季度再融资公告显示长端国债供给攀升，一级交易商承接压力受到密切关注。' },
    { tag: '信贷', title: '对冲基金主经纪商收紧保证金', text: '多家投行 Prime Brokerage 部门调高高波动科技股与衍生品组合的抵押品折扣率。' },
  ],
  '2023': [
    { tag: '科技/AI', title: 'AI 算力卡交期拉长至 40 周', text: '供应链调研显示台积电 CoWoS 先进封装产能吃紧，英伟达 H100 服务器交付排队排至明年。', urgent: true },
    { tag: '科技/AI', title: '微软与谷歌激战生成式 AI 办公生态', text: '科技巨头加速将大模型嵌入企业级云办公套件，华尔街密切追踪 AI 商业化付费转化率。' },
    { tag: '信贷', title: '美国商业地产与区域银行敞口受审视', text: '核心城市写字楼空置率攀升，市场持续排查中小区域银行的商业地产再融资违约隐患。' },
    { tag: '政策', title: '美国债务上限谈判进入倒计时', text: '财政部警告 TGA 账户现金余额逼近警戒线，两党围绕削减财政赤字条款展开密集博弈。', urgent: true },
    { tag: '机构', title: '资管巨头密集修订现货 ETF 托管条款', text: '贝莱德、富达、景顺等机构与 SEC 交易和市场部进行多轮技术沟通，讨论现金申赎机制。' },
    { tag: '科技/AI', title: '美国升级先进计算芯片出口管制', text: '商务部进一步收紧高端 AI 加速卡及半导体设备出口许可，芯片供应链板块情绪承压。', urgent: true },
    { tag: '监管', title: '欧盟 MiCA 加密资产监管框架落地推进', text: '欧洲银行管理局启动稳定币发行商储备审计细则征求意见，合规牌照门槛进一步明晰。' },
    { tag: '机构', title: '科技巨头财报季聚焦资本开支指引', text: 'Alphabet、Meta 与微软集体上调 AI 数据中心服务器采购预算，上下游光模块与电力链受益。' },
  ],
  '2024_2025': [
    { tag: '科技/AI', title: 'CoreWeave 等 GPU 云厂商加速债务融资扩张', text: 'AI 算力云新贵以数万张高端 GPU 作为抵押向华尔街私募信贷融资数十亿美元，市场热议 AI 基建杠杆周期。', urgent: true },
    { tag: '科技/AI', title: '英伟达供应链传出 Blackwell 机架良率动态', text: '亚洲供应链调研聚焦 GB200 液冷机柜出货节奏与散热模组瓶颈，牵动全球 AI 硬件链神经。', urgent: true },
    { tag: '科技/AI', title: '美国科技巨头签约核电直供 AI 数据中心', text: '微软、亚马逊与谷歌相继锁定核电与燃气轮机长期购电协议，电力基建成为 AI 扩张核心瓶颈。' },
    { tag: '政策', title: '新一轮跨境关税清单引发通胀二次抬头担忧', text: '白宫贸易顾问释放对半导体、新能源与工业品加征关税信号，跨国企业紧急重构北美供应链。', urgent: true },
    { tag: '机构', title: '华尔街大型券商向财富管理顾问开放现货 ETF', text: '摩根士丹利、富国银行等投行逐步放宽合规白名单，允许高净值客户配置数字资产 ETF。' },
    { tag: '地缘', title: '红海航运危机与中东局势扰动全球物流', text: '集装箱海运绕行好望角导致欧亚航线运价大涨，能源与航运保险费率同步跳升。' },
    { tag: '科技/AI', title: 'OpenAI 与 Anthropic 新一代推理模型对决', text: '前沿大模型转向测试时计算（Test-Time Compute）范式，云端推理算力消耗呈指数级增长。' },
    { tag: '信贷', title: '私募信贷规模突破 2 万亿美元引发监管关注', text: 'IMF 与评级机构警告非银私募信贷市场透明度偏低，高利率环境下企业利息覆盖倍数走弱。' },
    { tag: '机构', title: '主权财富基金与上市公司探索资产负债表多元化', text: '中东主权基金与多家纳斯达克上市科技公司披露增加另类资产及 AI 基建股权直投比例。' },
    { tag: '监管', title: '美国国会推进稳定币与市场结构立法草案', text: '参众两院金融委员会就支付型稳定币联邦牌照与储备透明度条款达成阶段性共识。' },
    { tag: '科技/AI', title: '半导体巨头高管变动与代工分拆传闻发酵', text: '华尔街关注传统芯片巨头代工业务重组及核心高管接班计划，行业格局面临深度洗牌。', urgent: true },
    { tag: '政策', title: '美国财政赤字与国债拍卖认购倍数引热议', text: '30 年期长债拍卖海外间接认购比例波动，债券义警重新审视财政扩张可持续性。' },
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

/**
 * Builds a strictly zero-lookahead breaking news wire up to `currentClock`.
 * Focuses exclusively on exogenous economic, AI/tech, geopolitical, credit, regulatory, and institutional events—
 * never duplicating raw DXY / NASDAQ / S&P 500 / Fed Rate / BTC price numbers already displayed in the terminal.
 */
export function buildLiveNewsFeed(
  currentClock: number,
  limit = 25
): NewsFlashItem[] {
  const items: NewsFlashItem[] = [];
  const usedIds = new Set<string>();

  // 1. Landmark real historical exogenous events within the last 10 days up to currentClock
  for (const ev of CURATED_HISTORICAL_EVENTS) {
    if (ev.time <= currentClock && ev.time >= currentClock - 10 * 86400) {
      items.push(ev);
      usedIds.add(ev.id);
    }
  }

  // 2. Deterministic era-authentic exogenous headlines across the last 72h up to currentClock
  //    Generates 2~3 well-spaced intraday flashes per day so every session feels alive and immersive.
  const curDayFloor = Math.floor(currentClock / 86400) * 86400;
  const slotsPerDay = [
    { offsetSec: 3 * 3600 + 20 * 60, salt: 17 },  // ~03:20 UTC (Asian session)
    { offsetSec: 9 * 3600 + 45 * 60, salt: 53 },  // ~09:45 UTC (European session)
    { offsetSec: 15 * 3600 + 10 * 60, salt: 97 }, // ~15:10 UTC (US session)
    { offsetSec: 20 * 3600 + 35 * 60, salt: 131 }, // ~20:35 UTC (Post-close / Silicon Valley)
  ];

  const pickedTitles = new Set<string>(items.map((i) => i.title));

  for (let d = curDayFloor - 3 * 86400; d <= curDayFloor; d += 86400) {
    const year = new Date(d * 1000).getUTCFullYear();
    const pool = getEraPool(year);
    const dayIndex = Math.floor(d / 86400);

    for (let s = 0; s < slotsPerDay.length; s++) {
      const slot = slotsPerDay[s];
      const h = hashUint(dayIndex * 31 + slot.salt);
      // Fire ~60% of slots so rhythm feels organic (roughly 2-3 exogenous flashes per day)
      if (h % 10 >= 6) continue;

      // Add slight deterministic minute jitter (+/- 25m) so timestamps look authentic
      const jitterMin = ((h >>> 8) % 51) - 25;
      const ts = d + slot.offsetSec + jitterMin * 60;
      if (ts > currentClock || ts < currentClock - 72 * 3600) continue;

      const tpl = pool[(h >>> 4) % pool.length];
      if (pickedTitles.has(tpl.title)) continue;
      pickedTitles.add(tpl.title);

      const id = `era_${dayIndex}_${s}`;
      if (!usedIds.has(id)) {
        usedIds.add(id);
        items.push({
          id,
          time: ts,
          tag: tpl.tag,
          title: tpl.title,
          text: tpl.text,
          urgent: tpl.urgent,
        });
      }
    }
  }

  items.sort((a, b) => b.time - a.time);
  return items.slice(0, limit);
}
