import {
  getState, getDebate, getUser, currentUser, debateMetrics, getThread, getFlags,
  getFlagsForPost, openChallenges, getCounterpart,
} from '../store.js';
import { FALLACY_INDEX, CATEGORIES, CATEGORY_INDEX } from '../fallacies.js';
import {
  icon, escapeHtml, cx, timeAgo, avatar, userChip, sidePill, postTypePill,
  fallacyChip, severityBadge, categoryColor, statusBadge, highlightQuote,
  emptyState, SIDE_LABEL, POST_TYPE,
} from '../components.js';
import { debateHref, fallacyHref } from '../router.js';

export function renderDebate({ route, shell }) {
  const debate = getDebate(route.id);
  if (!debate) return notFound(shell);

  const metrics = debateMetrics(debate.id);
  const me = getState().currentUserId;
  const mySide = debate.sides.pro.includes(me) ? 'pro' : debate.sides.con.includes(me) ? 'con' : null;
  const flags = getFlags(debate.id);

  return `${shell.header()}
  <main class="page page--wide">
    <a class="tiny row" style="gap:5px;margin-bottom:14px;color:var(--ink-3)" href="#/">${icon('chevronLeft', { size: 13 })} 返回议题广场</a>
    <div class="debate-shell">
      <div class="debate-main">
        ${debateHero(debate, metrics, mySide)}
        ${arena(debate, metrics, mySide, flags)}
      </div>
      ${aside(debate, metrics, flags)}
    </div>
  </main>
  ${shell.footer()}`;
}

function notFound(shell) {
  return `${shell.header()}
  <main class="page">
    ${emptyState({
      iconName: 'compass',
      title: '找不到这个议题',
      desc: '它可能还没有被创建，或者链接有误。',
      action: '<a class="btn btn--primary" href="#/">回到议题广场</a>',
    })}
  </main>`;
}

/* ------------------------------------------------------------------ */
/* 议题头部                                                            */
/* ------------------------------------------------------------------ */

function debateHero(debate, metrics, mySide) {
  return `<header class="debate-hero">
    <div class="debate-hero__meta">
      <span class="eyebrow">${icon('gavel', { size: 12 })} 辩论室 · 进行中</span>
      ${(debate.tags || []).map((t) => `<span class="tag">${escapeHtml(t)}</span>`).join('')}
      ${mySide ? `<span class="tag tag--active">你是${SIDE_LABEL[mySide]}</span>` : '<span class="tag">观战中</span>'}
    </div>
    <h1>${escapeHtml(debate.motion)}</h1>
    <p class="debate-hero__premise">${icon('target', { size: 13 })} 争点：${escapeHtml(debate.premise || '尚未写明争点。')}</p>

    <div class="debate-hero__stats">
      <div class="stat"><span class="stat__value">${metrics.posts}</span><span class="stat__label">结构化发言</span></div>
      <div class="stat"><span class="stat__value">${metrics.contributors}</span><span class="stat__label">在场辩手</span></div>
      <div class="stat"><span class="stat__value">${metrics.flags.length}</span><span class="stat__label">谬误指控</span></div>
      <div class="stat"><span class="stat__value">${metrics.flags.filter((f) => f.status === 'challenged').length}</span><span class="stat__label">待回应</span></div>
    </div>

    <div class="side-summary">
      ${sideSummaryCard(debate, 'pro', metrics)}
      <div class="side-summary__vs">VS</div>
      ${sideSummaryCard(debate, 'con', metrics)}
    </div>
  </header>`;
}

function sideSummaryCard(debate, side, metrics) {
  const counts = metrics.bySide[side];
  const pressure = side === 'pro' ? metrics.pressurePro : metrics.pressureCon;
  const members = debate.sides[side];
  return `<div class="side-summary__card side-summary__card--${side}">
    <div class="side-summary__label">
      ${sidePill(side)}
      <span>${members.length} 人</span>
    </div>
    <div class="side-summary__value">
      ${side === 'pro' ? metrics.proShare : metrics.conShare}%<small>支持占比</small>
    </div>
    <div class="balance-legend" style="font-size:11px">
      <span>被指出谬误 <b>${counts.total}</b> 次</span>
      <span>未回应 <b>${counts.open + counts.disputed}</b></span>
    </div>
    <div class="row" style="gap:4px;margin-top:2px">
      ${members.map((id) => avatar(getState().users[id], { size: 'sm' })).join('')}
      <span class="tiny" style="margin-left:4px">谬误压力 ${pressure}</span>
    </div>
  </div>`;
}

/* ------------------------------------------------------------------ */
/* 双栏对垒                                                            */
/* ------------------------------------------------------------------ */

function arena(debate, metrics, mySide, flags) {
  return `<section class="arena" aria-label="正反双栏">
    ${lane(debate, 'pro', metrics, mySide, flags)}
    ${lane(debate, 'con', metrics, mySide, flags)}
  </section>`;
}

function lane(debate, side, metrics, mySide, flags) {
  const posts = getThread(debate.id, side);
  const counts = metrics.bySide[side];
  const canJoin = !mySide;
  const isMy = mySide === side;

  return `<div class="lane lane--${side}">
    <div class="lane__head">
      <span class="lane__title"><span class="dot"></span>${SIDE_LABEL[side]}席</span>
      <span class="lane__count">${posts.length} 条发言 · ${counts.open + counts.disputed} 条待回应指控</span>
    </div>
    <div class="lane__body">
      ${posts.map((post) => postCard(debate, post, flags, mySide)).join('')}
      ${posts.length === 0 ? `
        <div class="empty" style="padding:30px 16px">
          <span class="empty__icon">${icon('spark', { size: 22 })}</span>
          <h3>${SIDE_LABEL[side]}尚未发言</h3>
          <p>成为第一个在此席位立论的人。</p>
        </div>` : ''}
    </div>
    <div class="lane__foot">
      ${isMy
        ? `<button class="btn btn--block composer-trigger" data-lh="open-composer" data-debate-id="${debate.id}" data-side="${side}" data-preset-type="claim">
             ${icon('plus', { size: 16 })} 以${SIDE_LABEL[side]}身份继续发言
           </button>`
        : `<button class="btn btn--block composer-trigger" data-lh="join-side" data-debate-id="${debate.id}" data-side="${side}">
             ${icon('users', { size: 16 })} ${canJoin ? `加入${SIDE_LABEL[side]}席并立论` : `切换到${SIDE_LABEL[side]}席发言`}
           </button>`}
    </div>
  </div>`;
}

/* ------------------------------------------------------------------ */
/* 发言卡                                                              */
/* ------------------------------------------------------------------ */

function postCard(debate, post, allFlags, mySide) {
  const author = getUser(post.author);
  const postFlags = allFlags.filter((f) => f.targetPostId === post.id);
  const openCount = postFlags.filter((f) => f.status === 'challenged').length;
  const conveyedCount = postFlags.filter((f) => f.status === 'conceded').length;
  const isMine = getState().currentUserId === post.author;
  const isOpponent = mySide && mySide !== post.side;

  return `<article class="post post--${post.side}" id="post-${post.id}">
    <div class="post__head">
      ${avatar(author, { size: 'md' })}
      <div class="post__meta">
        <div class="post__author-line">
          <span class="post__author">${escapeHtml(author?.name || '匿名')}</span>
          ${postTypePill(post.type)}
          ${isMine ? '<span class="tiny">你</span>' : ''}
        </div>
        <span class="post__role">${escapeHtml(author?.title || '')}</span>
      </div>
      <span class="post__stamp">${icon('clock', { size: 12 })}${timeAgo(post.createdAt)}</span>
    </div>

    <div class="post__body">
      <h3 class="post__title">${escapeHtml(post.title)}</h3>
      <div class="post__text">${highlightAll(post.body, postFlags)}</div>
    </div>

    ${post.target ? targetQuote(debate, post) : ''}

    ${(post.evidence || []).length > 0 ? `
      <div class="post__evidence">
        ${post.evidence.map((ev) => `
          <div class="evidence">
            <span class="evidence__kind">${escapeHtml(ev.kind)}</span>
            <span class="evidence__title">${escapeHtml(ev.title)}</span>
            <span class="evidence__text">${escapeHtml(ev.text)}</span>
            ${ev.source ? `<span class="evidence__source">${icon('link', { size: 11 })} ${escapeHtml(ev.source)}</span>` : ''}
          </div>`).join('')}
      </div>` : ''}

    ${postFlags.length > 0 ? `<div class="post__flags">${postFlags.map((flag) => flagCard(flag, post)).join('')}</div>` : ''}

    <div class="post__actions">
      <button class="action-btn ${openCount ? 'action-btn--flag' : ''}" data-lh="open-flag" data-debate-id="${debate.id}" data-post-id="${post.id}" title="锚定一句原文并指出谬误">
        ${icon('flag', { size: 13 })} 指出谬误${openCount ? ` · ${openCount}` : ''}
      </button>
      <span class="action-btn__sep"></span>
      <button class="action-btn" data-lh="open-composer" data-debate-id="${debate.id}" data-side="${isMine ? post.side : opposite(post.side)}" data-reply-to="${post.id}" data-preset-type="rebuttal" title="引用对方观点并反驳">
        ${icon('reply', { size: 13 })} 反驳
      </button>
      <button class="action-btn" data-lh="open-composer" data-debate-id="${debate.id}" data-side="${post.side}" data-reply-to="${post.id}" data-preset-type="challenge" title="针对这条发言提问">
        ${icon('target', { size: 13 })} 质询
      </button>
      <span class="action-btn__sep"></span>
      <button class="action-btn action-btn--count" data-lh="support" data-debate-id="${debate.id}" data-post-id="${post.id}">
        ${icon('support', { size: 13 })} ${post.supports || 0}
      </button>
      <button class="action-btn" data-lh="open-evidence" data-debate-id="${debate.id}" data-post-id="${post.id}" title="补充一条论据">
        ${icon('plus', { size: 13 })} 论据
      </button>
      <span class="post__hint">${conveyedCount ? `${icon('check', { size: 12 })}已承认 ${conveyedCount}` : ''}</span>
    </div>
  </article>`;
}

function opposite(side) {
  return side === 'pro' ? 'con' : 'pro';
}

/** 把发言中所有被指控的原文片段都高亮 */
function highlightAll(body, flags) {
  const quotes = flags.map((f) => f.quote).filter(Boolean);
  if (!quotes.length) return escapeHtml(body);

  // 依次替换，避免嵌套：按引文长度降序，占位回填
  let html = escapeHtml(body);
  const marks = [];
  quotes
    .slice()
    .sort((a, b) => b.length - a.length)
    .forEach((quote) => {
      const safe = escapeHtml(quote);
      if (!html.includes(safe)) return;
      const token = `\u0001${marks.length}\u0001`;
      html = html.replace(safe, token);
      const related = flags.filter((f) => f.quote === quote);
      marks.push(`<mark class="quote-mark" title="${escapeHtml(related.map((f) => FALLACY_INDEX[f.fallacyId]?.name || '').join(' / '))}">${safe}</mark>`);
    });
  return html.replace(/\u0001(\d+)\u0001/g, (_, i) => marks[Number(i)] || '');
}

function targetQuote(debate, post) {
  const target = debate.posts.find((p) => p.id === post.target);
  if (!target) return '';
  const targetAuthor = getUser(target.author);
  return `<div class="post__target">
    ${icon('quote', { size: 13 })}
    <span>回应 <b>${escapeHtml(targetAuthor?.name || '对方')}</b> 的「${escapeHtml(post.quote || target.title)}」</span>
  </div>`;
}

/* ------------------------------------------------------------------ */
/* 谬误指控卡                                                          */
/* ------------------------------------------------------------------ */

function flagCard(flag, post) {
  const fallacy = FALLACY_INDEX[flag.fallacyId];
  const by = getUser(flag.byUser);
  const me = getState().currentUserId;
  const isTargetAuthor = me === post.author;
  const isOpen = flag.status === 'challenged' || flag.status === 'disputed';
  const statusText = {
    challenged: '等待对方回应',
    answered: '已被回应',
    conceded: '对方已承认',
    disputed: '对方有异议',
  }[flag.status];

  return `<div class="flag-item" data-cat="${fallacy.category}">
    <div class="flag-item__head">
      <span class="flag-glyph">${icon('flag', { size: 11, stroke: 2.2 })}</span>
      <span class="flag-item__name">${escapeHtml(fallacy.name)}</span>
      <span class="flag-item__by">由 ${escapeHtml(by?.name || '匿名')} 指出 · ${timeAgo(flag.createdAt)}</span>
      ${severityBadge(fallacy.severity)}
      ${statusBadge(flag.status)}
    </div>
    <p class="flag-item__quote">「${escapeHtml(flag.quote)}」</p>
    <p class="flag-item__reason"><b>理由：</b>${escapeHtml(flag.reason)}</p>
    ${flag.responderNote ? `
      <div class="flag-item__response"><b>${escapeHtml(getUser(post.author)?.name || '对方')}：</b>${escapeHtml(flag.responderNote)}</div>` : ''}
    <div class="flag-item__actions">
      <a class="flag-item__snippet" href="${fallacyHref(fallacy.id)}">${icon('book', { size: 12 })} 查看「${escapeHtml(fallacy.name)}」的判定要点</a>
      <button class="action-btn action-btn--count" data-lh="support-flag" data-flag-id="${flag.id}" title="支持这条指控">
        ${icon('support', { size: 12 })} ${flag.supports || 0}
      </button>
      ${isTargetAuthor && isOpen
        ? `<button class="btn btn--sm btn--primary" data-lh="open-respond" data-flag-id="${flag.id}">${icon('reply', { size: 12 })} 回应这条指控</button>`
        : isOpen
          ? `<button class="btn btn--sm" data-lh="open-respond" data-flag-id="${flag.id}" ${isTargetAuthor ? '' : 'disabled title="只有被指控方可以正式回应"'}>${icon('shield', { size: 12 })} 待被指控方回应</button>`
          : `<span class="tiny">${statusText}</span>`}
    </div>
  </div>`;
}

/* ------------------------------------------------------------------ */
/* 右侧栏                                                              */
/* ------------------------------------------------------------------ */

function aside(debate, metrics, flags) {
  const challenges = openChallenges(debate.id);
  return `<aside class="debate-aside">
    ${radarPanel(metrics)}
    ${challengePanel(debate, challenges)}
    ${tipsPanel()}
  </aside>`;
}

function radarPanel(metrics) {
  const sides = ['pro', 'con'];
  const max = Math.max(
    1,
    ...sides.flatMap((s) => CATEGORIES.map((c) => metrics.bySide[s].byCategory[c.id])),
  );

  return `<section class="panel">
    <div class="panel__head">
      <span class="panel__title">${icon('target', { size: 15 })} 谬误雷达</span>
      <span class="tiny">按类别 · 每方被指出次数</span>
    </div>
    <div class="radar">
      ${sides.map((side) => `
        <div class="radar__side">
          <div class="radar__side-head">
            <span>${SIDE_LABEL[side]}</span>
            <b>${metrics.bySide[side].total}</b>
          </div>
          <div class="radar__bars">
            ${CATEGORIES.map((cat) => {
              const count = metrics.bySide[side].byCategory[cat.id] || 0;
              const h = count === 0 ? 3 : Math.max(12, Math.round((count / max) * 100));
              return `<div class="radar__bar ${count ? 'is-on' : ''}" style="height:${h}%;--cat-color:${categoryColor(cat.id)}" title="${cat.name}：${count} 次"></div>`;
            }).join('')}
          </div>
        </div>`).join('')}
    </div>
    <div class="radar__legend">
      ${CATEGORIES.map((cat) => `<span><i style="background:${categoryColor(cat.id)}"></i>${cat.short}</span>`).join('')}
    </div>
  </section>`;
}

function challengePanel(debate, challenges) {
  return `<section class="panel">
    <div class="panel__head">
      <span class="panel__title">${icon('alert', { size: 15 })} 未回应的指控</span>
      <span class="tiny">${challenges.length} 条</span>
    </div>
    ${challenges.length === 0
      ? `<div class="panel__body"><p class="tiny">目前没有悬而未决的指控。健康的辩论里，这个数字通常接近 0。</p></div>`
      : `<div class="challenge-list">
        ${challenges.slice(0, 6).map((flag) => {
          const f = FALLACY_INDEX[flag.fallacyId];
          const post = debate.posts.find((p) => p.id === flag.targetPostId);
          return `<a class="challenge" href="#post-${post?.id || ''}">
            <span class="challenge__top">${sidePill(flag.targetSide, { outline: true })}${fallacyChip(flag.fallacyId)}</span>
            <span class="challenge__quote">「${escapeHtml(flag.quote)}」</span>
            <span class="challenge__meta">${icon('support', { size: 11 })} ${flag.supports || 0} 人支持 · ${timeAgo(flag.createdAt)}</span>
          </a>`;
        }).join('')}
      </div>`}
  </section>`;
}

function tipsPanel() {
  return `<div class="tip-card">
    <h4>${icon('gavel', { size: 15 })} 怎么在这里辩论</h4>
    <p><b>1. 选边站。</b>点任意一方的「加入席位」，你就能在该栏发言。</p>
    <p><b>2. 只反驳一句。</b>点发帖下方的「指出谬误」，先锚定对方原文里的一句话，再选择谬误类型。</p>
    <p><b>3. 留下可回答的说明。</b>指控会自动显示在对方发言下方，对方可以回应、承认或有异议。</p>
  </div>`;
}
