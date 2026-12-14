/**
 * 论衡 · 演示数据
 * 全部可序列化；store.js 首次加载时写入 localStorage，之后以本地状态为准。
 */

const DAY = 24 * 60 * 60 * 1000;
const now = Date.now();
export const SEED_NOW = now;
const t = (daysAgo, h = 0) => now - daysAgo * DAY - h * 60 * 60 * 1000;

export const USERS = {
  u_chen: { id: 'u_chen', name: '陈屿', initial: '陈', color: '#6d6a62', title: '软件工程师 · 十年后端', kudos: 720, streak: 12, bio: '相信工具改变分工，但怀疑把「岗位」和「任务」混为一谈的叙事。' },
  u_liang: { id: 'u_liang', name: '梁音', initial: '梁', color: '#b4771f', title: '高中语文教师 · 班主任', kudos: 512, streak: 8, bio: '关心课堂里的注意力与屏幕时间，也反对把因果简化成口号。' },
  u_lin: { id: 'u_lin', name: '林一舟', initial: '林', color: '#2f6f86', title: '平台推荐系统负责人', kudos: 980, streak: 21, bio: '做算法的人来回答算法的问题，尽量少用形容词，多用可核查的数字。' },
  u_shen: { id: 'u_shen', name: '沈其', initial: '沈', color: '#8a5a3b', title: '劳动经济学研究者', kudos: 1245, streak: 33, bio: '研究技术冲击下的职业结构，偏好有对照组的证据。' },
  u_xu: { id: 'u_xu', name: '许清', initial: '许', color: '#3f7d5a', title: '哲学系讲师 · 逻辑学', kudos: 640, streak: 15, bio: '负责把话说清楚：定义、范围、举证责任。' },
  u_tang: { id: 'u_tang', name: '唐若', initial: '唐', color: '#9a5b7a', title: '连续创业者', kudos: 388, streak: 5, bio: '一线带过 30 人团队，见过预算与工位是怎么消失的。' },
  u_zhou: { id: 'u_zhou', name: '周行', initial: '周', color: '#b4771f', title: '中学生家长 · 家校委员', kudos: 455, streak: 9, bio: '手机管理是具体问题，不是道德问题。' },
  u_ye: { id: 'u_ye', name: '叶岚', initial: '叶', color: '#2f6f86', title: '教育政策研究员', kudos: 830, streak: 17, bio: '关注政策效果的异质性：对谁有效、在什么条件下有效。' },
  u_fang: { id: 'u_fang', name: '方哲', initial: '方', color: '#8a5a3b', title: '传播学副教授', kudos: 905, streak: 26, bio: '研究平台权力与信息茧房，主张可审计而非公开全部参数。' },
  u_an: { id: 'u_an', name: '安禾', initial: '安', color: '#6d6a62', title: '普通用户 · 内容创作者', kudos: 120, streak: 3, bio: '被推荐过，也被限流过，想知道为什么。' },
  u_wang: { id: 'u_wang', name: '王露', initial: '王', color: '#3f7d5a', title: '用户研究', kudos: 260, streak: 6, bio: '算法不是黑箱，是没被解释的取舍。' },
  u_me: { id: 'u_me', name: '苏澜', initial: '苏', color: '#b4771f', title: '你的账号 · 反方辩手', kudos: 74, streak: 4, bio: '规则：先复述，再反驳。' },
};

export const CURRENT_USER = 'u_me';

export const DEBATES = [
  {
    id: 'd_ai_jobs',
    motion: '人工智能将在五年内替代大部分初级程序员',
    premise: '初级程序员（0–2 年经验）负责的任务是否会被 AI 工具大规模接管？',
    tags: ['技术', '职业', '经济学'],
    status: 'live',
    viewerSide: 'con',
    sides: { pro: ['u_shen', 'u_tang', 'u_xu'], con: ['u_lin', 'u_chen', 'u_me'] },
    startedDaysAgo: 3,
    posts: [
      {
        id: 'p1', side: 'pro', author: 'u_shen', type: 'claim', createdAt: t(3, 2),
        title: '需求侧看：初级岗位是成本敏感型，最容易被工具替代',
        body: '企业购买初级程序员的时间，本质上是在购买四类劳动力：样板代码、简单 CRUD、测试与修修补补。这些任务的共同点是规格明确、反馈快、可验证。AI 工具在这三类任务上的边际成本已接近零。\n\n因此我的判断不是「工程师消失」，而是「初级岗位的数量与定价会被重写」——企业会用更少的初级人力维持同样的产出，并把节省下来的预算投向能设计系统的高级人力。',
        evidence: [
          { id: 'e1', kind: '数据', title: '初级岗位占比', text: '多家招聘平台年报显示，0–2 年经验岗位在技术招聘中的占比连续三年下降，而要求 5 年以上经验的岗位占比上升。', source: '招聘平台年报（2023–2025）' },
          { id: 'e2', kind: '机制', title: '任务的规格化程度', text: '任务越容易写成验收标准，越容易被模型闭环执行；初级任务恰好最符合这一特征。', source: '本文推理' },
        ],
        supports: 128,
        target: null, quote: null,
      },
      {
        id: 'p2', side: 'con', author: 'u_lin', type: 'rebuttal', createdAt: t(3, 1.4),
        title: '任务被替代 ≠ 岗位被替代：软件工程是「不可预先完整规格化」的',
        body: '正方把初级程序员的工作等同于「样板代码 + CRUD」。这是一种工作描述的简化，而不是对岗位的真实刻画。\n\n真实的初级工作大量发生在需求澄清、跨团队沟通、边界情况排查与上线值守里。这些任务的共同特征是：规格无法在开工前完整写出，需要在组织情境中反复协商。模型能加速「写」，却无法承担「问出对的问题」和「对结果负责」。\n\n更重要的是：岗位是一个组织单元，不是一个任务集合。企业保留初级岗位，是为了形成人才梯队与责任链，而不是因为那些代码必须由人类逐行敲出。',
        evidence: [
          { id: 'e3', kind: '研究', title: 'AI 生成代码的缺陷率', text: '2024 年一项针对 400 余个 AI 生成代码包的分析发现，约四成包含安全缺陷或在依赖更新后失效，缺陷往往集中在边界条件与异常路径。', source: '软件工程实证研究（2024）' },
          { id: 'e4', kind: '经验', title: '团队实习观察', text: '在我们团队，实习生花在问清楚需求与写测试上的时间超过写业务代码，这部分恰恰最难交给模型。', source: '一线团队观察' },
        ],
        supports: 96,
        target: 'p1', quote: '企业购买初级程序员的时间，本质上是在购买四类劳动力：样板代码、简单 CRUD、测试与修修补补。',
      },
      {
        id: 'p3', side: 'pro', author: 'u_tang', type: 'rebuttal', createdAt: t(2.8, 6),
        title: '「必须由人负责」不是不可替代性的证据',
        body: '反方论证的核心是：AI 不能承担最终责任，所以岗位不会消失。这一步推理需要补一个前提——「不能承担最终责任的事物，不能被用于替代该角色的可分解任务」。这个前提并没有被论证。\n\n现实的组织设计里，责任本来就不在写代码的人身上，而在签字的工程负责人身上。铁路信号系统、航空自动驾驶都有人类在环，但这并不妨碍它们替代了大量原本由人完成的作业。\n\n所以我们讨论的应当不是「AI 能否负责」，而是「在有人负责的架构里，AI 能把初级任务的单位人力需求压低多少」。',
        evidence: [
          { id: 'e5', kind: '类比例证', title: '自动化与责任分离', text: '民航自动飞行系统承担了大量巡航操作，责任仍由机组与规章承担；「有人负责」与「任务被自动化」长期并存。', source: '行业实践' },
        ],
        supports: 74,
        target: 'p2', quote: '模型能加速「写」，却无法承担「问出对的问题」和「对结果负责」。',
      },
      {
        id: 'p4', side: 'con', author: 'u_me', type: 'rebuttal', createdAt: t(2.4, 3),
        title: '把「应用有漏洞」当作「AI 必然不可靠」是偷换',
        body: '反方引用「约四成 AI 生成代码包含缺陷」时，隐去了对照组：人类写的代码缺陷率是多少？同一研究是否比较了审查与测试流程介入后的差异？\n\n一个更朴素的点：缺陷率是工程流程的函数，不是作者身份的函数。用「AI 代码有缺陷」推出「AI 不适合初级任务」，等于预先假设人类代码没有缺陷。这个比较基线不成立，结论就悬空了。',
        evidence: [
          { id: 'e6', kind: '方法', title: '缺对照的缺陷率', text: '任何缺陷率数字若没有人类基线与流程控制，都无法单独支持「AI 更不可靠」的比较性结论。', source: '论证方法' },
        ],
        supports: 58,
        target: 'p2', quote: '2024 年一项针对 400 余个 AI 生成代码包的分析发现，约四成包含安全缺陷或在依赖更新后失效',
      },
      {
        id: 'p5', side: 'pro', author: 'u_shen', type: 'clarification', createdAt: t(2.1, 8),
        title: '澄清：我主张的是「岗位数量与定价」，不是「工程师失业」',
        body: '有读者把我的立场读成「程序员会集体失业」。那不是我的主张。\n\n我主张的是一个较弱的命题：在维持同等产出的前提下，企业对 0–2 年经验人力的需求会显著下降。这并不排除总工程师人数上升——因为高级人力需求同时在上升。\n\n这两件事可以同时成立：总岗位数增加、初级岗位占比下降。后者才是职业入口的问题。',
        evidence: [],
        supports: 41,
        target: null, quote: null,
      },
      {
        id: 'p6', side: 'con', author: 'u_lin', type: 'rebuttal', createdAt: t(1.9, 2),
        title: '入口收窄的因果链少了一环：需求扩张',
        body: '正方用「同一产出需要更少初级人力」推出「初级岗位减少」。这一步依赖一个隐含前提：软件需求总量不变。\n\n但过去四十年的事实是：工具效率提升反而扩大了软件需求，因为边际成本下降会创造新的使用场景。如果需求以更快速度扩张，单位产出所需初级人力下降，并不必然导致初级岗位数量下降。\n\n我并不是说这一定发生，而是说正方的推论把「需求量」当成了常数，这一步没有证据。',
        evidence: [
          { id: 'e7', kind: '历史类比', title: '会计核算的扩张', text: '电子表格普及后，会计从业人数并未按「单位工作量减少」同比例下降，因为合规与报告需求同时扩大。', source: '职业结构史' },
          { id: 'e8', kind: '数据缺口', title: '需求弹性', text: '目前缺少对「AI 降低开发成本后软件需求弹性」的可靠估计，任何方向的数量预测都只是条件命题。', source: '本文推理' },
        ],
        supports: 89,
        target: 'p1', quote: '企业会用更少的初级人力维持同样的产出',
      },
      {
        id: 'p7', side: 'pro', author: 'u_xu', type: 'rebuttal', createdAt: t(1.2, 5),
        title: '需求弹性是被回避的变量，但它救不回「入口」',
        body: '反方的算术是对的：数量 = 单位产出人力 × 产出总量。问题在于，即使产出总量扩张，入口也可能闭合，因为被压缩的正是「从新手到熟手」的训练轨。\n\n这是一个结构问题，不是数量问题。历史类比在这里不能直接搬运：电子表格扩张的是会计核算的「广度」，而 AI 压缩的可能是编码工作的「入门级深度」——两者对训练路径的影响方向不同。\n\n如果初级任务不再由新人完成，新人从哪里获得成为高级人力的经验？这不是需求弹性能够回答的问题。',
        evidence: [
          { id: 'e9', kind: '区分', title: '广度扩张 vs 深度替代', text: '需求扩张可以创造新岗位，却未必创造「新手可做」的入口岗位；两者的分布不同。', source: '本文推理' },
        ],
        supports: 66,
        target: 'p6', quote: '如果需求以更快速度扩张，单位产出所需初级人力下降，并不必然导致初级岗位数量下降。',
      },
      {
        id: 'p8', side: 'con', author: 'u_chen', type: 'claim', createdAt: t(0.9, 4),
        title: '我的立场：工具会重塑初级岗位，但「替代大部分」缺少证据',
        body: '我承认两件事：AI 会显著改变初级工作的内容；部分岗位会收缩。\n\n但「五年内替代大部分初级程序员」是一个很强的主张，它需要：\n1）可核查的任务替代率；\n2）岗位层面的净减少数据（控制需求扩张）；\n3）训练路径的替代方案。\n\n目前这三项都缺乏。所以我反对的不是「变化」，而是「这个量级的断言在没有数据时被当作结论使用」。',
        evidence: [],
        supports: 112,
        target: null, quote: null,
      },
      {
        id: 'p9', side: 'pro', author: 'u_shen', type: 'rebuttal', createdAt: t(0.35, 2),
        title: '要求「五年后」的完整数据，是把预测命题的举证标准设成不可能',
        body: '反方要求「可核查的任务替代率 + 岗位净减少数据 + 训练路径方案」。这些是对已发生事实的要求。但辩论的命题是面向未来的预测。\n\n对预测命题，合理的举证标准不是「事后数据」，而是：机制是否清晰、早期信号是否一致、竞争性解释是否被排除。三项我们都给了：任务规格化机制、招聘结构变化、以及需求弹性的讨论。\n\n如果坚持要求未来数据，任何关于未来的主张都无法成立——这不是更高的标准，而是把标准设成了不可满足。',
        evidence: [],
        supports: 47,
        target: 'p8', quote: '但「五年内替代大部分初级程序员」是一个很强的主张，它需要：1）可核查的任务替代率；2）岗位层面的净减少数据（控制需求扩张）；3）训练路径的替代方案。',
      },
    ],
  },

  {
    id: 'd_phone_school',
    motion: '中小学应当全面禁止学生携带智能手机进校',
    premise: '禁令是有效且正当的治理手段，还是应当采用有限管控？',
    tags: ['教育', '政策', '家庭'],
    status: 'live',
    viewerSide: 'pro',
    sides: { pro: ['u_liang', 'u_zhou'], con: ['u_ye', 'u_xu'] },
    startedDaysAgo: 6,
    posts: [
      {
        id: 'q1', side: 'pro', author: 'u_liang', type: 'claim', createdAt: t(6, 3),
        title: '禁令不是不信任学生，而是把注意力还给学生',
        body: '课堂里最难恢复的不是纪律，是注意力。手机在口袋里，学生就在「随时可能被打断」的状态里。\n\n统一保管至少提供了三个确定性：课堂上没有通知、课间有可预期的社交、家长与学校的沟通仍在紧急通道上保留。我们要的是把这部分注意力从算法手里拿回来。',
        evidence: [
          { id: 'f1', kind: '经验', title: '课堂观察', text: '同一班级在「手机入柜」与「自由携带」两种制度下，教师报告的前 10 分钟进入状态时间差异明显。', source: '校内观察记录' },
        ],
        supports: 143,
        target: null, quote: null,
      },
      {
        id: 'q2', side: 'con', author: 'u_ye', type: 'rebuttal', createdAt: t(5.6, 5),
        title: '研究结论是「限制」有效，不是「全面禁止」有效',
        body: '现有研究更多支持「在校期间限制使用」，而不是「全面禁止携带」。两者在治理成本、执行一致性与学生自主性上完全不同。\n\n把「限制使用有效」直接升级成「全面禁止正当」，跳过了政策设计中最难的环节：执行与替代方案。并且手机同时是安全通道与学习工具，禁令把成本外部化了。',
        evidence: [
          { id: 'f2', kind: '研究', title: '限制 vs 禁止', text: '对校园手机政策的综述多区分「限制使用场景」与「禁止携带」，两者的效果估计与副作用不同，不能互换。', source: '教育政策综述' },
        ],
        supports: 88,
        target: 'q1', quote: '统一保管至少提供了三个确定性：课堂上没有通知、课间有可预期的社交、家长与学校的沟通仍在紧急通道上保留。',
      },
      {
        id: 'q3', side: 'pro', author: 'u_zhou', type: 'rebuttal', createdAt: t(4.8, 2),
        title: '「更好的方案存在」不能推出「当前方案不正当」',
        body: '反方说限制比禁止更优。就算这是对的，也不构成对「禁止」的否定——它只说明存在更优解，而没有说明禁令本身不成立。\n\n在真实的学校治理里，能被执行到 80% 的强规则，往往比只能执行到 30% 的精细规则更有效。政策评估必须把执行成本算进去。',
        evidence: [
          { id: 'f3', kind: '机制', title: '执行一致性', text: '规则越依赖教师逐案判断，执行差异越大；统一规则降低个体裁量成本。', source: '公共政策执行理论' },
        ],
        supports: 61,
        target: 'q2', quote: '把「限制使用有效」直接升级成「全面禁止正当」，跳过了政策设计中最难的环节：执行与替代方案。',
      },
      {
        id: 'q4', side: 'con', author: 'u_xu', type: 'rebuttal', createdAt: t(4.1, 7),
        title: '请先证明「更强规则必然更可执行」',
        body: '正方把「可执行性」当成了既定事实。但可执行性取决于违规成本与监督密度，而不是规则强度。一个全面禁令如果无法被稳定监督，反而会产生大量「选择性执法」与「默许例外」，削弱规则的正当性。\n\n另外，「更优方案不构成否定」这个说法忽略了政策比较的对象：我们不是在真空中选规则，而是在有限治理能力下选方案。',
        evidence: [],
        supports: 52,
        target: 'q3', quote: '在真实的学校治理里，能被执行到 80% 的强规则，往往比只能执行到 30% 的精细规则更有效。',
      },
      {
        id: 'q5', side: 'pro', author: 'u_liang', type: 'claim', createdAt: t(2.2, 4),
        title: '禁令的正当性来自「校园是特殊场所」',
        body: '学校不是普通公共场所：它承担照护责任，也对未成年人有强制性的时间支配权。在需要集体注意力的场所里限制通信工具，并不是对成年人自由的类比，而是照护义务的一部分。\n\n这一点不依赖任何效果数据。即使效果只有中等，场所属性仍然支持禁令的正当性。',
        evidence: [],
        supports: 95,
        target: null, quote: null,
      },
      {
        id: 'q6', side: 'con', author: 'u_ye', type: 'rebuttal', createdAt: t(1.5, 3),
        title: '「场所特殊」是正当性的起点，不是终点',
        body: '特殊场所确实可以有不同的规则，但正当性还需要比例原则：手段与目的相称、对权利的限制最小化、有救济渠道。\n\n「照护义务」能说明学校有权力管理，却不能直接说明「全面禁止携带」是相称的手段。否则任何以安全为名的措施都能被同一句式正当化。',
        evidence: [
          { id: 'f4', kind: '原则', title: '比例原则', text: '限制性措施需要目的正当、手段必要、成本相称三要件，三者缺一，正当性就不成立。', source: '公法原则' },
        ],
        supports: 71,
        target: 'q5', quote: '即使效果只有中等，场所属性仍然支持禁令的正当性。',
      },
    ],
  },

  {
    id: 'd_algo',
    motion: '社交平台必须公开推荐算法的全部参数',
    premise: '「公开全部参数」是可实现、可审计、且利大于弊的监管方案吗？',
    tags: ['科技伦理', '监管', '平台'],
    status: 'live',
    viewerSide: 'none',
    sides: { pro: ['u_fang', 'u_an'], con: ['u_lin', 'u_wang'] },
    startedDaysAgo: 9,
    posts: [
      {
        id: 'r1', side: 'pro', author: 'u_fang', type: 'claim', createdAt: t(9, 4),
        title: '不可审计的权力就是不可问责的权力',
        body: '推荐系统决定了数亿人看到什么。当这种权力完全不透明时，用户既无法知情也无法申诉。\n\n「公开全部参数」在字面上确实极端，但它作为辩论命题的价值在于逼问一个底线：平台愿意让外部独立审计者看到多少？如果答案是「几乎不」，那么所谓「算法没有偏见」就是不可检验的断言。',
        evidence: [
          { id: 'g1', kind: '案例', title: '不透明导致的伤害', text: '多起内容分发争议中，平台只能给出「模型认为相关性高」的解释，用户与监管都无法复核。', source: '公开报道综合' },
        ],
        supports: 102,
        target: null, quote: null,
      },
      {
        id: 'r2', side: 'con', author: 'u_lin', type: 'rebuttal', createdAt: t(8.4, 2),
        title: '「公开全部参数」把可审计偷换成了可复制',
        body: '真正需要的是「可验证的行为」而不是「可阅读的权重」。公开全部参数会让模型被完整复制，包括用于操纵的接口，造假成本反而下降。\n\n可审计的行业实践是：公开目标函数与优化约束、提供第三方测试接口、报告分群体影响。这些都不要求公开全部参数。',
        evidence: [
          { id: 'g2', kind: '行业', title: '模型与数据保护', text: '权重公开后，滥用与对抗性利用的成本显著降低；安全审计通常采用受控访问而非完全公开。', source: '机器学习工程实践' },
        ],
        supports: 87,
        target: 'r1', quote: '「公开全部参数」在字面上确实极端，但它作为辩论命题的价值在于逼问一个底线',
      },
      {
        id: 'r3', side: 'pro', author: 'u_an', type: 'rebuttal', createdAt: t(7.8, 6),
        title: '普通人不需要看权重，需要能解释与申诉',
        body: '我不是研究者，我只想知道：为什么这条视频被推给我？为什么我的账号被限流？\n\n如果审计只发生在监管者与平台之间，用户仍然处在黑箱里。「全部参数」这个说法可以退让，但「用户可获得解释与救济」不能退让。',
        evidence: [],
        supports: 64,
        target: 'r2', quote: '真正需要的是「可验证的行为」而不是「可阅读的权重」。',
      },
      {
        id: 'r4', side: 'con', author: 'u_wang', type: 'rebuttal', createdAt: t(6.9, 5),
        title: '用户要的是「可解释」，命题要的是「全公开」',
        body: '这两件事在辩论里被混在了一起：用户想要解释与申诉（合理），于是被推导成必须公开全部参数（过强）。\n\n可解释性研究恰恰表明：面向用户的解释不必披露模型细节，而应披露影响其体验的关键因素与可操作选项。这一目标与「全公开」并不等价，甚至可能相冲突。',
        evidence: [],
        supports: 58,
        target: 'r3', quote: '「全部参数」这个说法可以退让，但「用户可获得解释与救济」不能退让。',
      },
    ],
  },
];

export const FLAGS = [
  {
    id: 'flg_1', debateId: 'd_ai_jobs', targetPostId: 'p1', targetSide: 'pro', byUser: 'u_chen',
    fallacyId: 'hasty-generalization', severity: 'medium', status: 'disputed',
    quote: '企业购买初级程序员的时间，本质上是在购买四类劳动力：样板代码、简单 CRUD、测试与修修补补。',
    reason: '「四类劳动力」是把岗位任务压缩成一个封闭清单，然后用这个清单代表整个岗位。样本（任务清单）与推断对象（岗位）不匹配。',
    supports: 34, createdAt: t(2.6, 1), responderNote: '清单是举例，不是穷举；原文用了「本质上」而不是「全部」。',
    statusAt: t(2.2, 3),
  },
  {
    id: 'flg_2', debateId: 'd_ai_jobs', targetPostId: 'p2', targetSide: 'con', byUser: 'u_tang',
    fallacyId: 'appeal-to-authority', severity: 'medium', status: 'answered',
    quote: '2024 年一项针对 400 余个 AI 生成代码包的分析发现，约四成包含安全缺陷或在依赖更新后失效',
    reason: '引用一项研究就当作定论，没有给出人类代码的基线，也没有说明该研究是否控制了审查流程。',
    supports: 27, createdAt: t(2.5, 4), responderNote: '该研究确实以「可用性」为口径，已补充基线说明；缺陷率不能直接比较但可用于提示风险。',
    statusAt: t(2.3, 6),
  },
  {
    id: 'flg_3', debateId: 'd_ai_jobs', targetPostId: 'p6', targetSide: 'con', byUser: 'u_shen',
    fallacyId: 'false-analogy', severity: 'medium', status: 'challenged',
    quote: '电子表格普及后，会计从业人数并未按「单位工作量减少」同比例下降，因为合规与报告需求同时扩大。',
    reason: '会计业的扩张由合规需求驱动，不能直接搬运到软件业；两行业的需求驱动机制不同，类比的关键属性不对应。',
    supports: 43, createdAt: t(1.6, 2), responderNote: '', statusAt: t(1.6, 2),
  },
  {
    id: 'flg_4', debateId: 'd_ai_jobs', targetPostId: 'p9', targetSide: 'pro', byUser: 'u_me',
    fallacyId: 'straw-man', severity: 'high', status: 'conceded',
    quote: '反方要求「可核查的任务替代率 + 岗位净减少数据 + 训练路径方案」。这些是对已发生事实的要求。',
    reason: '我在 p8 明确说的是「目前缺乏」，并区分了预测与事实；这里被重述成「要求未来数据」，属于把对手立场换成更弱版本。',
    supports: 51, createdAt: t(0.2, 1), responderNote: '接受这条指控：原文重述不准确，p8 的举证标准应表述为「机制 + 早期信号 + 竞争解释排除」。',
    statusAt: t(0.15, 2),
  },
  {
    id: 'flg_5', debateId: 'd_phone_school', targetPostId: 'q2', targetSide: 'con', byUser: 'u_liang',
    fallacyId: 'equivocation', severity: 'medium', status: 'challenged',
    quote: '现有研究更多支持「在校期间限制使用」，而不是「全面禁止携带」。',
    reason: '把「限制使用」与「禁止携带」之间的差异当成纯语义问题，但两者在治理对象上根本不同：一个管行为，一个管物品。',
    supports: 39, createdAt: t(5.2, 3), responderNote: '', statusAt: t(5.2, 3),
  },
  {
    id: 'flg_6', debateId: 'd_phone_school', targetPostId: 'q6', targetSide: 'con', byUser: 'u_zhou',
    fallacyId: 'slippery-slope', severity: 'medium', status: 'answered',
    quote: '否则任何以安全为名的措施都能被同一句式正当化。',
    reason: '从「照护义务可以支持管理」滑到「任何安全措施都会被正当化」，中间没有给出这一滑坡必然发生的依据。',
    supports: 22, createdAt: t(1.1, 5), responderNote: '这不是预测滑坡，而是比例原则的检验要求；已补一句「需要逐案审查手段必要性」。',
    statusAt: t(0.9, 1),
  },
  {
    id: 'flg_7', debateId: 'd_algo', targetPostId: 'r1', targetSide: 'pro', byUser: 'u_lin',
    fallacyId: 'false-dilemma', severity: 'high', status: 'challenged',
    quote: '如果答案是「几乎不」，那么所谓「算法没有偏见」就是不可检验的断言。',
    reason: '把透明度压缩成「全公开 / 几乎不公开」两极，忽略了受控访问、第三方审计、分群体影响报告等中间路径。',
    supports: 66, createdAt: t(7.2, 4), responderNote: '', statusAt: t(7.2, 4),
  },
  {
    id: 'flg_8', debateId: 'd_algo', targetPostId: 'r2', targetSide: 'con', byUser: 'u_fang',
    fallacyId: 'equivocation', severity: 'medium', status: 'answered',
    quote: '真正需要的是「可验证的行为」而不是「可阅读的权重」。',
    reason: '命题说的是「全部参数」，回应却换成「权重」；参数包括目标、约束、特征与阈值，把参数等同于权重缩小了对方的主张。',
    supports: 31, createdAt: t(6.4, 2), responderNote: '接受术语纠正：我主张的是公开目标函数与影响报告，不是公开权重。',
    statusAt: t(6.2, 5),
  },
];

export const ACTIVITY = [
  { id: 'a1', at: t(0.15, 1), user: 'u_shen', text: '在《人工智能将在五年内替代大部分初级程序员》承认了一条「稻草人」指控', kind: 'concede' },
  { id: 'a2', at: t(0.35, 2), user: 'u_me', text: '提交了对 p9 的谬误指控，获得 51 次支持', kind: 'flag' },
  { id: 'a3', at: t(1.2, 5), user: 'u_xu', text: '在《人工智能将在五年内替代大部分初级程序员》补充了一段反驳', kind: 'reply' },
  { id: 'a4', at: t(2.2, 1), user: 'u_lin', text: '回应了一条关于「虚假两难」的指控', kind: 'respond' },
  { id: 'a5', at: t(5.6, 5), user: 'u_ye', text: '在校园手机议题中提出「限制 vs 禁止」的区分', kind: 'reply' },
];

export const SEED = {
  version: 2,
  users: USERS,
  debates: DEBATES,
  flags: FLAGS,
  activity: ACTIVITY,
  currentUserId: CURRENT_USER,
  preferences: { theme: 'auto' },
};
