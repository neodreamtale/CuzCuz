import { listDebates, getState, debateMetrics, getDebate } from '../store.js';
import { FALLACIES, FALLACY_INDEX, SEVERITY_LABEL } from '../fallacies.js';import {
  icon, escapeHtml, timeAgo, avatar, userChip, sidePill, severityBadge,
  categoryColor, fallacyChip, SIDE_LABEL,
} from '../components.js';
import { debateHref, fallacyHref } from '../router.js';
import { BRAND } from '../config.js';

const TONE_ICON = {
  flag: 'flag',
  concede: 'check',
  reply: 'reply',
  respond: 'reply',
  create: 'spark',
};

export function renderHome({ shell }) {
  const debates = listDebates();
  const state = getState();

  const totalFlags = state.flags.length;
  const openFlags = state.flags.filter((f) => f.status === 'challenged').length;
  const totalPosts = debates.reduce((n, d) => n + d.posts.length, 0);
  const debaters = new Set(debates.flatMap((d) => d.posts.map((p) => p.author))).size;

  return `${shell.header()}
  <main class="page">
    <section class="hero">
      <div>
        <span class="hero__kicker"><strong>${escapeHtml(BRAND.name)}</strong> 让辩论看得见结构</span>
        <h1>不是吵架，是<em>拆解</em>。</h1>
        <p class="hero__lede">
          论坛让你说话，辩论场让你论证。双方各自举出论点与论据，然后把对方的推理链一段段摆上桌：
          选中原文、指出谬误、要求解释。我们给每一种谬误准备了按钮与判定说明，让「你逻辑有问题」变成一句可以被回答的话。
        </p>
        <div class="hero__actions">
          <a class="btn btn--primary btn--lg" href="${debateHref(debates[0]?.id || '')}">
            ${icon('gavel', { size: 17 })} 进入辩论室
          </a>
          <a class="btn btn--lg" href="#/library">
            ${icon('book', { size: 17 })} 浏览 ${FALLACIES.length} 种谬误
          </a>
          <a class="btn btn--ghost btn--lg" href="#/guide" data-lh="scroll-to" data-target=".home-lower">
            先看规则 ${icon('arrowRight', { size: 15 })}
          </a>
        </div>
        <div class="hero__meta">
          <div class="hero__stats">
            <div class="stat"><span class="stat__value">${debates.length}</span><span class="stat__label">进行中的议题</span></div>
            <div class="stat"><span class="stat__value">${totalPosts}</span><span class="stat__label">已结构化发言</span></div>
            <div class="stat"><span class="stat__value">${totalFlags}</span><span class="stat__label">谬误指控</span></div>
            <div class="stat"><span class="stat__value">${openFlags}</span><span class="stat__label">待回应指控</span></div>
          </div>
        </div>
      </div>

      ${measureCard()}
    </section>

    <section>
      <div class="section-head">
        <div>
          <span class="eyebrow">${icon('layers', { size: 13 })} 议题广场</span>
          <h2 style="margin-top:7px">正在辩论</h2>
          <p>每个议题都按正反双栏组织；点进任意一方，可以直接加入该席位发言。</p>
        </div>
        <a class="btn btn--sm" href="#/guide">${icon('info', { size: 14 })} 辩论规则</a>
      </div>
      <div class="debate-grid">
        ${debates.map(debateCard).join('')}
      </div>
    </section>

    <div class="home-lower">
      <section class="panel">
        <div class="panel__head">
          <span class="panel__title">${icon('clock', { size: 15 })} 辩论动态</span>
          <span class="tiny">实时</span>
        </div>
        <div class="panel__body" style="padding-top:6px;padding-bottom:6px">
          <ul class="activity-list">
            ${(state.activity || []).slice(0, 6).map((item) => `
              <li class="activity-item">
                <span class="activity-item__dot ${item.kind === 'flag' ? 'is-flag' : item.kind === 'concede' ? 'is-concede' : ''}">
                  ${icon(TONE_ICON[item.kind] || 'reply', { size: 13 })}
                </span>
                <span class="activity-item__body">
                  <b>${escapeHtml(getState().users[item.user]?.name || '某位辩手')}</b> ${escapeHtml(item.text)}
                  <span class="activity-item__time">${timeAgo(item.at)}</span>
                </span>
              </li>`).join('')}
          </ul>
        </div>
      </section>

      <section class="stack" style="gap:16px">
        ${dailyFallacy()}
        <div class="tip-card">
          <h4>${icon('gavel', { size: 15 })} 三条场上准则</h4>
          <p><b>先复述，再反驳。</b>复述对方最强的版本，是反驳生效的前提。</p>
          <p><b>指控要带原文。</b>没有锚定原文的指控，只是在给人贴标签。</p>
          <p><b>承认一次，胜过辩解三次。</b>被证实的谬误主动承认，会计入「诚实让步」。</p>
          <a class="btn btn--sm btn--ghost" href="#/guide" style="margin-top:6px">阅读完整规则 ${icon('arrowRight', { size: 13 })}</a>
        </div>
      </section>
    </div>
  </main>
  ${shell.footer()}`;
}

/* ------------------------------------------------------------------ */
/* 首页互动演示：五问自查                                                */
/* ------------------------------------------------------------------ */

function measureCard() {
  const demo = ['straw-man', 'false-dilemma', 'appeal-to-authority'];
  return `<aside class="measure-card" aria-label="五问自查演示">
    <div class="measure-card__head">
      <span class="eyebrow">${icon('target', { size: 13 })} 自查一句 · 就地试试</span>
      <span class="tiny">点一个标签看判定</span>
    </div>
    <div class="measure-card__quote">
      反方说：「你主张给青少年更多自主权，<mark>那不就是让家长完全退场吗</mark>？这太理想化了。」
    </div>
    <div class="measure-card__tags" data-role="measure-tags">
      ${demo.map((id) => {
        const f = FALLACY_INDEX[id];
        return `<button class="measure-card__tag" data-demo="${id}" data-lh="demo-fallacy">
          <span style="width:6px;height:6px;border-radius:50%;background:${categoryColor(f.category)}"></span>
          ${escapeHtml(f.name)}
        </button>`;
      }).join('')}
    </div>
    <div data-role="measure-result">
      <p class="measure-card__hint">${icon('info', { size: 13 })} 这句话把「更多自主权」换成了「家长完全退场」，属于典型的稻草人。点上面的标签，看完整判定。</p>
    </div>
    <div class="measure-card__hint">
      ${icon('spark', { size: 13 })} 真实指控会锚定到具体句子，并要求对方解释，而不是投票定输赢。
    </div>
  </aside>`;
}

/* ------------------------------------------------------------------ */
/* 议题卡片                                                            */
/* ------------------------------------------------------------------ */

function debateCard(debate) {
  const metrics = debateMetrics(debate.id);
  const open = metrics.flags.filter((f) => f.status === 'challenged').length;
  const topTags = (debate.tags || []).slice(0, 3);

  return `<a class="debate-card" href="${debateHref(debate.id)}">
    <div class="debate-card__top">
      <div class="debate-card__tags">
        ${topTags.map((t) => `<span class="tag">${escapeHtml(t)}</span>`).join('')}
      </div>
      <span class="tiny" style="white-space:nowrap">${metrics.posts} 条发言</span>
    </div>
    <h3>${escapeHtml(debate.motion)}</h3>
    <p class="debate-card__premise">${escapeHtml(debate.premise || '尚未写明争点。')}</p>
    <div class="debate-card__balance">
      <div class="balance-bar">
        <div class="balance-bar__pro" style="width:${metrics.proShare}%"></div>
        <div class="balance-bar__con" style="width:${metrics.conShare}%"></div>
      </div>
      <div class="balance-legend">
        <span>${sidePill('pro', { outline: true })} <b>${metrics.proShare}%</b></span>
        <span><b>${metrics.conShare}%</b> ${sidePill('con', { outline: true })}</span>
      </div>
    </div>
    <div class="debate-card__foot">
      <span class="row" style="gap:6px">
        ${[...debate.sides.pro, ...debate.sides.con].slice(0, 4).map((id) => avatar(getState().users[id], { size: 'sm' })).join('')}
        <span>${metrics.contributors} 位辩手 · ${metrics.flags.length} 次指控</span>
      </span>
      <span class="debate-card__flags">${icon('flag', { size: 13 })}${open} 待回应</span>
    </div>
  </a>`;
}

/* ------------------------------------------------------------------ */
/* 今日谬误                                                            */
/* ------------------------------------------------------------------ */

function dailyFallacy() {
  const f = FALLACY_INDEX['slippery-slope'];
  return `<section class="panel">
    <div class="panel__head">
      <span class="panel__title">${icon('spark', { size: 15 })} 今日谬误</span>
      <span class="tiny">${icon('book', { size: 12 })} 谬误库</span>
    </div>
    <div class="panel__body">
      <h3 style="font-size:20px">${escapeHtml(f.name)}</h3>
      <span class="mono tiny">${escapeHtml(f.en)}</span>
      <p style="font-size:13.5px;line-height:1.7;color:var(--ink-2);margin-top:8px">${escapeHtml(f.what)}</p>
      <div class="example-quote" style="margin-top:12px">${escapeHtml(f.example)}</div>
      <a class="btn btn--sm" style="margin-top:14px" href="${fallacyHref(f.id)}">
        查看判定要点 ${icon('arrowUpRight', { size: 13 })}
      </a>
    </div>
  </section>`;
}
