import { icon, escapeHtml } from '../components.js';
import { FALLACIES } from '../fallacies.js';
import { BRAND } from '../config.js';

const STEPS = [
  {
    icon: 'compass',
    title: '选一个可被否定的辩题',
    text: '辩题必须是一个「可被正反双方成立或否定的陈述句」，而不是开放提问。「中小学应全面禁止学生携带智能手机进校」可以辩；「如何看手机管理」不能辩。',
  },
  {
    icon: 'spark',
    title: '立论：给出主张 + 论据 + 推理链',
    text: '一条发言由三部分组成：一句可被引用的主张、展开的推理、以及可核查的论据。论据必须标类型（数据 / 研究 / 案例 / 经验 / 机制），因为证据强度不同。',
  },
  {
    icon: 'flag',
    title: '指出谬误：锚定一句话，而不是整段',
    text: '点「指出谬误」后，系统会把对方发言拆成可选择的句子。你只能针对其中一句提出指控——这迫使双方精确到具体的推理步骤，而不是互相贴标签。',
  },
  {
    icon: 'shield',
    title: '被指控方必须选择一种态度',
    text: '「已回应」表示你补充了论证；「有异议」表示你认为指控不成立；「承认谬误」会记录为诚实让步，不计入顽固扣分。沉默会让指控一直显示为「待回应」。',
  },
];

const PRINCIPLES = [
  {
    title: '指控是要求解释，不是判决',
    text: '被指出谬误不等于整篇作废，也不等于辩论失败。指控只说明对方认为某一句缺了一步，需要你补上。',
    icon: 'info',
  },
  {
    title: '先复述，再反驳',
    text: '反驳前先复述对方最强的版本。若你的复述被对方认为不准确，指控本身会被记录为稻草人。',
    icon: 'quote',
  },
  {
    title: '承认会加分，硬扛会减分',
    text: '被证实的谬误主动承认，会获得「诚实让步」标记；对成立的指控持续沉默，会让谬误雷达持续显示红旗，影响信誉。',
    icon: 'check',
  },
  {
    title: '谁主张，谁举证',
    text: '提出新断言的一方承担举证责任；质疑者只需指出缺口，不需要证明你的主张为假。举证责任倒置会被直接标记。',
    icon: 'scale',
  },
];

export function renderGuide({ shell }) {
  return `${shell.header()}
  <main class="page">
    <section style="max-width:820px;padding:14px 0 28px">
      <span class="eyebrow">${icon('gavel', { size: 13 })} 辩论规则 · Debate Protocol</span>
      <h1 style="font-size:clamp(32px,4vw,48px);letter-spacing:-0.025em;margin-top:8px">这里是辩论，不是投票。</h1>
      <p style="margin-top:16px;font-size:16px;line-height:1.8;color:var(--ink-2)">
        论坛按「帖子」组织讨论，时间线一长，论证就被淹没。${escapeHtml(BRAND.name)}按「推理」组织讨论：
        每一条发言都有立场与类型，每一个谬误指控都锚定一句原文，每一次指控都要求被指控方回应。
        结果不是「谁赢了」，而是<strong>「哪一处推理还没有被补上」</strong>。
      </p>
    </section>

    <section style="margin-bottom:38px">
      <div class="section-head"><div><span class="eyebrow">${icon('layers', { size: 13 })} 流程</span><h2 style="margin-top:7px">一场辩论的四个动作</h2></div></div>
      <div class="debate-grid" style="grid-template-columns:repeat(auto-fill,minmax(300px,1fr))">
        ${STEPS.map((s, i) => `<div class="panel" style="padding:20px">
          <div class="row" style="justify-content:space-between;margin-bottom:10px">
            <span class="empty__icon" style="width:38px;height:38px;border-radius:10px">${icon(s.icon, { size: 18 })}</span>
            <span class="mono tiny">0${i + 1}</span>
          </div>
          <h3 style="font-size:18px">${escapeHtml(s.title)}</h3>
          <p style="margin-top:7px;font-size:13px;line-height:1.75;color:var(--ink-3)">${escapeHtml(s.text)}</p>
        </div>`).join('')}
      </div>
    </section>

    <div class="home-lower" style="margin-top:0">
      <section>
        <div class="section-head"><div><span class="eyebrow">${icon('shield', { size: 13 })} 原则</span><h2 style="margin-top:7px">四条场上原则</h2></div></div>
        <div class="stack" style="gap:12px">
          ${PRINCIPLES.map((p) => `<div class="panel" style="padding:18px;display:flex;gap:14px;align-items:flex-start">
            <span class="empty__icon" style="width:34px;height:34px;flex:0 0 auto">${icon(p.icon, { size: 16 })}</span>
            <div>
              <h3 style="font-size:16px">${escapeHtml(p.title)}</h3>
              <p style="margin-top:4px;font-size:13px;line-height:1.7;color:var(--ink-3)">${escapeHtml(p.text)}</p>
            </div>
          </div>`).join('')}
        </div>
      </section>

      <section class="stack" style="gap:16px">
        <div class="panel">
          <div class="panel__head"><span class="panel__title">${icon('scale', { size: 15 })} 指控状态</span><span class="tiny">公开记录</span></div>
          <div class="panel__body stack" style="gap:12px">
            <div class="row" style="gap:10px"><span class="status-badge status-badge--open">待回应</span><span class="tiny">已提交，被指控方尚未处理。持续显示在「未回应的指控」。</span></div>
            <div class="row" style="gap:10px"><span class="status-badge status-badge--answered">已回应</span><span class="tiny">被指控方补充了论证或澄清了原文，指控不再计入压力。</span></div>
            <div class="row" style="gap:10px"><span class="status-badge status-badge--disputed">有异议</span><span class="tiny">被指控方认为指控不成立，双方可继续就「是否成立」辩论。</span></div>
            <div class="row" style="gap:10px"><span class="status-badge status-badge--conceded">已承认</span><span class="tiny">被指控方承认确有此谬误，记为「诚实让步」，保留但不再累加压力。</span></div>
          </div>
        </div>

        <div class="panel">
          <div class="panel__head"><span class="panel__title">${icon('book', { size: 15 })} 已收录 ${FALLACIES.length} 条谬误 · 五步阶梯</span><a class="tiny" href="#/library">查看全部 ${icon('arrowRight', { size: 12 })}</a></div>
          <div class="panel__body">
            <div class="tag-row">
              ${FALLACIES.slice(0, 16).map((f) => `<a class="mini-tag" href="#/library/${f.id}">${escapeHtml(f.name)}</a>`).join('')}
              <a class="mini-tag" href="#/library">…</a>
            </div>
          </div>
        </div>

        <div class="tip-card">
          <h4>${icon('spark', { size: 15 })} 原型阶段说明</h4>
          <p>当前版本是高保真交互原型：数据保存在浏览器本地，可用右上角「身份切换器」在多位演示辩手之间切换，体验站在不同立场指控与回应。</p>
        </div>
      </section>
    </div>
  </main>
  ${shell.footer()}`;
}
