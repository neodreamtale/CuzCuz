/**
 * 谬误库 · 五步阶梯
 * 目标：完整（34 条）× 可浏览（五步导航 + 检索 + 自查）× 可用（一键复制成可引用的指控文本）
 */
import {
  FALLACIES, FALLACY_INDEX, STEPS, STEP_INDEX, SEVERITY_LABEL,
  searchFallacies, stepCount,
} from '../fallacies.js';
import { getState } from '../store.js';
import {
  icon, escapeHtml, severityBadge, emptyState,
} from '../components.js';
import { fallacyHref, debateHref } from '../router.js';
import { BRAND, brandSignature } from '../config.js';

/* ------------------------------------------------------------------ */
/* 颜色与阶梯                                                          */
/* ------------------------------------------------------------------ */

function stepColor(stepId) {
  return STEP_INDEX[stepId]?.color || 'var(--ink-3)';
}

function orderLabel(step) {
  return String(step.order).padStart(2, '0');
}

/** 顶部五步阶梯：既是导航，也是「评估顺序」的视觉表达 */
function ladder(active) {
  return `<nav class="ladder" aria-label="谬误评估的五个步骤">
    <ol class="ladder__list">
      ${STEPS.map((step, i) => `
        <li class="ladder__item ${active === step.id ? 'is-active' : ''}" style="--step-color:${step.color};--step-soft:${step.colorSoft}">
          <button type="button" class="ladder__step" data-lh="lib-step" data-step="${step.id}">
            <span class="ladder__num">${orderLabel(step)}</span>
            <span class="ladder__glyph">${step.glyph}</span>
            <span class="ladder__body">
              <span class="ladder__name">${step.name}<span class="ladder__en">${step.en}</span></span>
              <span class="ladder__q">${step.question}</span>
              <span class="ladder__count">${stepCount(step.id)} 条</span>
            </span>
          </button>
          ${i < STEPS.length - 1 ? '<span class="ladder__link" aria-hidden="true"></span>' : ''}
        </li>`).join('')}
    </ol>
    <p class="ladder__hint">按这个顺序检查一条论述：说得清 → 查得实 → 推得通 → 打得合规矩 → 争得体面。</p>
  </nav>`;
}

/* ------------------------------------------------------------------ */
/* 列表页                                                              */
/* ------------------------------------------------------------------ */

export function renderLibrary({ route, shell }) {
  const q = route.query?.q || '';
  const step = route.query?.step || 'all';
  const severity = route.query?.severity || 'all';

  let items = q ? searchFallacies(q) : FALLACIES;
  if (step !== 'all') items = items.filter((f) => f.category === step);
  if (severity !== 'all') items = items.filter((f) => f.severity === severity);

  return `${shell.header()}
  <main class="page">
    <section class="library-hero">
      <div>
        <span class="eyebrow">${icon('book', { size: 13 })} 谬误库 · Fallacy Library</span>
        <h1 style="margin-top:8px">判断一条论述，<br/>按这五步走。</h1>
        <p>${FALLACIES.length} 条常见逻辑谬误，按「语义 → 事实 → 逻辑 → 论辩 → 伦理」五个步骤归位。这不是五个并列的抽屉，而是依次要回答的五个问题：先确认说的是同一件事，再查材料，再看推理，再看场上动作，最后看是否诚实。任何一条谬误，都是在这五问里的某一问上失败了。</p>
      </div>
      <div class="panel library-hero__meta">
        <div class="row spread"><span class="tiny">收录谬误</span><b class="num">${FALLACIES.length}</b></div>
        <div class="row spread"><span class="tiny">严重度</span><span class="tiny">高 ${FALLACIES.filter((f) => f.severity === 'high').length} · 中 ${FALLACIES.filter((f) => f.severity === 'medium').length} · 低 ${FALLACIES.filter((f) => f.severity === 'low').length}</span></div>
        <div class="row spread"><span class="tiny">全站累计指控</span><b class="num">${getState().flags.length}</b></div>
        <a class="btn btn--sm btn--block" style="justify-content:center" href="#/guide">${icon('gavel', { size: 13 })} 判定与使用规则</a>
      </div>
    </section>

    ${ladder(step)}

    <div class="library-toolbar" data-lh-hot>
      <label class="library-search" aria-label="搜索谬误">
        ${icon('search', { size: 16 })}
        <input type="search" value="${escapeHtml(q)}" placeholder="搜名称、定义、自查问题，或描述场景（如「转移话题」「只挑有利数据」）…" data-library-search />
      </label>
      <div class="row" style="gap:5px;flex-wrap:wrap">
        <button class="filter-chip ${step === 'all' ? 'is-active' : ''}" data-lh="lib-step" data-step="all">全部</button>
        ${STEPS.map((s) => `<button class="filter-chip ${step === s.id ? 'is-active' : ''}" data-lh="lib-step" data-step="${s.id}"><i style="background:${s.color}"></i>${s.short}</button>`).join('')}
      </div>
      <div class="segmented" style="margin-left:auto">
        ${['all', 'high', 'medium', 'low'].map((s) => `<button class="${severity === s ? 'is-active' : ''}" data-lh="lib-severity" data-severity="${s}" data-step="${step}">${s === 'all' ? '全部严重度' : SEVERITY_LABEL[s]}</button>`).join('')}
      </div>
      <span class="library-count" data-role="library-count">${items.length} 条结果</span>
    </div>

    <div data-role="library-grid">${renderGrid(items, { q, step, severity })}</div>

    <section class="library-checklist">
      <div class="library-checklist__head">
        <span class="empty__icon" style="width:38px;height:38px;border-radius:10px">${icon('compass', { size: 18 })}</span>
        <div>
          <h2>自查清单：拿到一条论述，先问这五句</h2>
          <p class="tiny">这张清单可以复制下来，用在任何辩论里——包括没有使用${escapeHtml(BRAND.name)}的场合。</p>
        </div>
        <button class="btn btn--sm" data-lh="copy-checklist" data-step="${step}">${icon('copy', { size: 14 })} 复制清单</button>
      </div>
      <ol class="library-checklist__list">
        ${STEPS.map((s) => `<li style="--step-color:${s.color};--step-soft:${s.colorSoft}">
          <span class="checklist__num">${orderLabel(s)}</span>
          <span class="checklist__body">
            <b>${s.name}</b>：${s.question}
            <span class="checklist__check">${s.check}</span>
          </span>
        </li>`).join('')}
      </ol>
    </section>
  </main>
  ${shell.footer()}`;
}

export function renderGrid(items, query = {}) {
  if (items.length === 0) {
    return emptyState({
      iconName: 'search',
      title: '没有找到匹配的谬误',
      desc: '试试更短的词，或换成描述场景的说法，比如「只挑有利数据」「用人代替论点」。',
      action: '<a class="btn btn--sm" href="#/library">清除筛选</a>',
    });
  }

  return STEPS.map((step) => {
    const group = items.filter((f) => f.category === step.id);
    if (group.length === 0) return '';

    return `<section class="step-section" id="step-${step.id}" style="--step-color:${step.color};--step-soft:${step.colorSoft}">
      <header class="step-head">
        <span class="step-head__badge">第 ${step.order} 步</span>
        <span class="step-head__glyph">${step.glyph}</span>
        <div class="step-head__main">
          <h2>${step.name}<span class="step-head__en">${step.en}</span></h2>
          <p class="step-head__q">${step.question}</p>
        </div>
        <span class="step-head__count">${group.length} 条</span>
        <p class="step-head__desc">${step.desc}</p>
        <p class="step-head__check">${icon('target', { size: 13 })} 这一步怎么查：${step.check}</p>
      </header>
      <div class="fallacy-grid">
        ${group.map(fallacyCard).join('')}
      </div>
    </section>`;
  }).join('');
}

export function applyLibraryFilter(root, query) {
  const q = query.q || '';
  const step = query.step || 'all';
  const severity = query.severity || 'all';
  let items = q ? searchFallacies(q) : FALLACIES;
  if (step !== 'all') items = items.filter((f) => f.category === step);
  if (severity !== 'all') items = items.filter((f) => f.severity === severity);
  const grid = root.querySelector('[data-role="library-grid"]');
  if (grid) grid.innerHTML = renderGrid(items, { q, step, severity });
  const count = document.querySelector('[data-role="library-count"]');
  if (count) count.textContent = `${items.length} 条结果`;
}

function fallacyCard(f) {
  const step = STEP_INDEX[f.category];
  return `<a class="fallacy-card" href="${fallacyHref(f.id)}" style="--step-color:${step.color};--step-soft:${step.colorSoft}">
    <div class="fallacy-card__top">
      <div>
        <h3>${escapeHtml(f.name)}</h3>
        <span class="fallacy-card__en">${escapeHtml(f.en)}</span>
      </div>
      ${severityBadge(f.severity)}
    </div>
    <p class="fallacy-card__what">${escapeHtml(f.what)}</p>
    <p class="fallacy-card__check"><b>自查</b>${escapeHtml(f.check)}</p>
    <div class="tag-row">
      ${(f.tags || []).map((t) => `<span class="mini-tag">${escapeHtml(t)}</span>`).join('')}
    </div>
    <div class="fallacy-card__foot">
      <span class="fallacy-card__usage">第 ${step.order} 步 · ${step.name}</span>
      <span class="fallacy-card__go">判定要点 ${icon('arrowUpRight', { size: 12 })}</span>
    </div>
  </a>`;
}

/* ------------------------------------------------------------------ */
/* 详情页                                                              */
/* ------------------------------------------------------------------ */

export function renderFallacyDetail({ route, shell }) {
  const f = FALLACY_INDEX[route.id];
  if (!f) {
    return `${shell.header()}
    <main class="page">
      ${emptyState({ iconName: 'search', title: '没有这条谬误', desc: '它可能使用了别名，或者尚未收录。', action: '<a class="btn btn--primary" href="#/library">回到谬误库</a>' })}
    </main>`;
  }

  const step = STEP_INDEX[f.category];
  const next = STEPS.find((s) => s.order === step.order + 1);
  const prev = STEPS.find((s) => s.order === step.order - 1);
  const state = getState();
  const usedFlags = state.flags.filter((x) => x.fallacyId === f.id);
  const usedDebates = [...new Set(usedFlags.map((x) => x.debateId))];
  const siblings = FALLACIES.filter((x) => x.category === f.category && x.id !== f.id);
  const count = stepCount(f.category);

  return `${shell.header()}
  <main class="page">
    <a class="tiny row" style="gap:5px;margin-bottom:6px;color:var(--ink-3)" href="#/library">${icon('chevronLeft', { size: 13 })} 谬误库 / 第 ${step.order} 步 ${step.name}</a>

    <div class="fallacy-detail" style="--step-color:${step.color};--step-soft:${step.colorSoft}">
      <article class="fallacy-detail__main">
        <header class="fallacy-detail__head">
          <div class="step-chip" style="--step-color:${step.color};--step-soft:${step.colorSoft}">
            <span class="step-chip__badge">第 ${step.order} 步</span>
            <span class="step-chip__glyph">${step.glyph}</span>
            <span class="step-chip__name">${step.name}</span>
            <span class="step-chip__q">${step.question}</span>
          </div>
          <h1 class="fallacy-detail__title">${escapeHtml(f.name)}</h1>
          <span class="fallacy-detail__en">${escapeHtml(f.en)}</span>
          <p class="fallacy-detail__lead">${escapeHtml(f.what)}</p>
          <div class="row" style="gap:8px;flex-wrap:wrap;margin-top:14px">
            ${severityBadge(f.severity)}
            ${(f.tags || []).map((t) => `<span class="mini-tag">${escapeHtml(t)}</span>`).join('')}
          </div>
        </header>

        <section class="detail-section detail-section--quote">
          <h2>${icon('flag', { size: 17 })} 它失败在第 ${step.order} 步：为什么算谬误</h2>
          <p>${escapeHtml(f.why)}</p>
        </section>

        <section class="detail-section">
          <h2>${icon('target', { size: 17 })} 自查：怎么确认这一步真的失败了</h2>
          <div class="check-box">
            <span class="check-box__mark">查</span>
            <p>${escapeHtml(f.check)}</p>
          </div>
        </section>

        <section class="detail-section">
          <h2>${icon('quote', { size: 17 })} 怎么说出口</h2>
          <p style="margin-bottom:12px">直接说「你犯了 X 谬误」只会引发防御。把它写成一个对方能回答的问题：</p>
          <div class="ask-box">
            <span class="quote-icon">${icon('quote', { size: 16 })}</span>
            <p>${escapeHtml(f.ask)}</p>
          </div>
        </section>

        <section class="detail-section">
          <h2>${icon('book', { size: 17 })} 标准例子</h2>
          <div class="example-quote" style="font-size:15px">${escapeHtml(f.example)}</div>
        </section>

        <section class="detail-section">
          <h2>${icon('shield', { size: 17 })} 避免误用</h2>
          <div class="misuse-note">
            ${icon('shield', { size: 15 })}
            <span>${escapeHtml(f.misuse)}</span>
          </div>
        </section>

        <section class="detail-section">
          <h2>${icon('target', { size: 17 })} 常用理由</h2>
          <p style="margin-bottom:10px">在辩论室里指控时，这些理由可以一键填入说明栏：</p>
          <div class="reason-chips">
            ${f.reasons.map((r) => `<span class="reason-chip" style="cursor:default">${icon('check', { size: 12 })}${escapeHtml(r)}</span>`).join('')}
          </div>
        </section>

        <section class="detail-section" style="border-bottom:0">
          <h2>${icon('layers', { size: 17 })} 相邻谬误</h2>
          <p style="margin-bottom:10px">判定时最容易混淆的几种，点开对比：</p>
          <div class="related-list">
            ${(f.related || []).map((id) => {
              const rel = FALLACY_INDEX[id];
              if (!rel) return '';
              const relStep = STEP_INDEX[rel.category];
              return `<a class="related-chip" href="${fallacyHref(rel.id)}"><span class="dot" style="background:${relStep.color}"></span>${escapeHtml(rel.name)}<span class="tiny">第 ${relStep.order} 步</span></a>`;
            }).join('')}
          </div>
        </section>
      </article>

      <aside class="fallacy-detail__aside">
        <div class="share-card">
          <h4>${icon('copy', { size: 14 })} 拿来就用</h4>
          <p class="tiny">复制成一段可直接引用的文本，贴到辩论、笔记或讨论里。</p>
          <div class="share-card__preview" data-role="share-preview" data-lh="select-share" title="点击可全选文本">${escapeHtml(shareText(f, 'short'))}</div>
          <div class="share-card__actions">
            <button class="btn btn--sm btn--primary" data-lh="copy-fallacy" data-mode="short" data-id="${f.id}">${icon('copy', { size: 13 })} 复制简称版</button>
            <button class="btn btn--sm" data-lh="copy-fallacy" data-mode="full" data-id="${f.id}">${icon('copy', { size: 13 })} 复制完整版</button>
          </div>
        </div>

        <div class="aside-card">
          <h4>${icon('gavel', { size: 14 })} 在本站被使用</h4>
          <div class="aside-kv"><span>累计指控</span><b>${usedFlags.length} 次</b></div>
          <div class="aside-kv"><span>相关议题</span><b>${usedDebates.length} 个</b></div>
          <div class="aside-kv"><span>所在步骤</span><b>第 ${step.order} 步 · ${step.name}（${count} 条）</b></div>
          ${usedDebates.slice(0, 3).map((id) => {
            const debate = state.debates.find((d) => d.id === id);
            if (!debate) return '';
            return `<a class="btn btn--sm btn--block" style="justify-content:flex-start;overflow:hidden;text-overflow:ellipsis" href="${debateHref(id)}">${icon('arrowRight', { size: 13 })}${escapeHtml(debate.motion)}</a>`;
          }).join('')}
        </div>

        <div class="aside-card">
          <h4>${icon('info', { size: 14 })} 使用提醒</h4>
          <p class="tiny" style="line-height:1.7">谬误指控不是「判对方输」，而是「要求对方补一步」。一次发言被指出谬误，并不自动使全篇作废；被指控方可以回应、承认或有异议，状态都会公开记录。</p>
        </div>

        <div class="aside-card">
          <h4>${icon('layers', { size: 14 })} 同一阶梯的其他条目</h4>
          <div class="related-list">
            ${siblings.slice(0, 5).map((rel) => `<a class="related-chip" href="${fallacyHref(rel.id)}"><span class="dot" style="background:${step.color}"></span>${escapeHtml(rel.name)}</a>`).join('')}
          </div>
          <div class="step-nav">
            ${prev ? `<a class="step-nav__item" href="#/library?step=${prev.id}">${icon('chevronLeft', { size: 12 })} 上一步 · ${prev.name}</a>` : ''}
            ${next ? `<a class="step-nav__item step-nav__item--next" href="#/library?step=${next.id}">下一步 · ${next.name} ${icon('chevron', { size: 12 })}</a>` : ''}
          </div>
        </div>
      </aside>
    </div>
  </main>
  ${shell.footer()}`;
}

/* ------------------------------------------------------------------ */
/* 可复制文本                                                          */
/* ------------------------------------------------------------------ */

export function shareText(f, mode = 'short') {
  const step = STEP_INDEX[f.category];
  const short = `【${f.name}｜${f.en}（第 ${step.order} 步 · ${step.name}，${SEVERITY_LABEL[f.severity]}）】\n${f.what}\n自查：${f.check}\n可这样问：${f.ask}\n—— ${brandSignature()}`;

  if (mode === 'short') return short;

  return `【${f.name}｜${f.en}】
所在步骤：第 ${step.order} 步 · ${step.name}（${step.question}）
严重度：${SEVERITY_LABEL[f.severity]}

定义：${f.what}

为什么算谬误：${f.why}

自查：${f.check}

可以这样问：${f.ask}

标准例子：${f.example}

避免误用：${f.misuse}
—— ${brandSignature()}`;
}

export function checklistText() {
  return `【${BRAND.name} · 论述自查五问】
拿到一条论述，按顺序问这五句：

${STEPS.map((s) => `${s.order}. ${s.name}（${s.en}）—— ${s.question}
   怎么查：${s.check}`).join('\n\n')}

顺序的理由：越往前，判断越依赖可核查的证据；越往后，越依赖规则与价值共识。前一步没通过，后一步不必急着争论。
—— ${brandSignature()}`;
}
