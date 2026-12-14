import {
  getState,
  subscribe,
  currentUser,
  getUser,
  listDebates,
  getDebate,
  getPost,
  debateMetrics,
  addFlag,
  addEvidence,
  respondToFlag,
  supportFlag,
  switchUser,
  setTheme,
  addPost,
  createDebate,
  resetAll,
  getFlags,
  getFlagsForPost,
  toggleSupport,
  setNavigator,
} from './store.js';
import { FALLACIES, FALLACY_INDEX, CATEGORIES, CATEGORY_INDEX, SEVERITY_LABEL, searchFallacies } from './fallacies.js';
import { parseRoute, onRouteChange, navigate, debateHref, fallacyHref } from './router.js';
import { BRAND, brandMark, pageTitle, headerSub } from './config.js';
import {
  icon, escapeHtml, cx, timeAgo, avatar, userChip, sidePill, postTypePill, fallacyChip,
  severityBadge, categoryColor, statusBadge, splitSentences, emptyState, SIDE_LABEL,
  POST_TYPE, currentUserName,
} from './components.js';
import { renderHome } from './views/home.js';
import { renderDebate } from './views/debate.js';
import { renderLibrary, renderFallacyDetail, applyLibraryFilter, shareText, checklistText } from './views/library.js';
import { renderGuide } from './views/guide.js';

/* ================================================================== */
/* 根状态与渲染                                                       */
/* ================================================================== */

const app = document.getElementById('app');
const overlayRoot = document.getElementById('overlay-root');

let route = parseRoute();
let overlay = null; // { name, props, close }

const pages = {
  home: renderHome,
  debate: renderDebate,
  library: renderLibrary,
  fallacy: renderFallacyDetail,
  guide: renderGuide,
  notfound: renderNotFound,
};

function applyTheme() {
  const pref = getState().preferences?.theme || 'auto';
  const dark = pref === 'dark' || (pref === 'auto' && window.matchMedia('(prefers-color-scheme: dark)').matches);
  document.documentElement.dataset.theme = dark ? 'dark' : 'light';
  document.documentElement.style.colorScheme = dark ? 'dark' : 'light';
}

function render() {
  applyTheme();
  applyBrandMeta();
  const page = pages[route.name] || renderNotFound;
  app.innerHTML = page({ route, shell });
  bindAppChrome();
  renderOverlay();
}

/** 品牌文案在配置里改，这里把 <title> 与 meta 描述同步过去 */
const SECTION_TITLES = {
  home: '',
  debate: '辩论室',
  library: '谬误库',
  fallacy: '谬误详情',
  guide: '辩论规则',
};

function applyBrandMeta() {
  const section = SECTION_TITLES[route.name] || '';
  document.title = pageTitle(section);
  const meta = document.querySelector('meta[name="description"]');
  if (meta) meta.setAttribute('content', BRAND.description);
  const ogTitle = document.querySelector('meta[property="og:title"]');
  if (ogTitle) ogTitle.setAttribute('content', pageTitle(section));
  const ogDesc = document.querySelector('meta[property="og:description"]');
  if (ogDesc) ogDesc.setAttribute('content', BRAND.description);
}

/* ------------------------------------------------------------------ */
/* 谬误库查询串与剪贴板                                                 */
/* ------------------------------------------------------------------ */

function currentLibraryQuery() {
  return route.name === 'library' ? route.query || {} : {};
}

function buildLibraryQuery(step, severity, extra = {}) {
  const params = new URLSearchParams();
  const q = (extra.q || '').trim();
  if (q) params.set('q', q);
  if (step && step !== 'all') params.set('step', step);
  if (severity && severity !== 'all') params.set('severity', severity);
  return params.toString();
}

async function copyToClipboard(text) {
  if (!text) return false;
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    /* 回退到 execCommand */
  }
  try {
    const helper = document.createElement('textarea');
    helper.value = text;
    helper.setAttribute('readonly', '');
    helper.style.cssText = 'position:fixed;top:-1000px;left:-1000px;opacity:0';
    document.body.appendChild(helper);
    helper.select();
    const ok = document.execCommand('copy');
    helper.remove();
    return ok;
  } catch {
    return false;
  }
}

/** 复制受限时的兜底：选中文本，用户按 Ctrl/Cmd+C 即可 */
function selectElementText(el) {
  if (!el) return;
  const range = document.createRange();
  range.selectNodeContents(el);
  const selection = window.getSelection();
  selection.removeAllRanges();
  selection.addRange(range);
  toast('已选中文本，按 Ctrl/Cmd + C 复制', 'info');
}

window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => {
  if ((getState().preferences?.theme || 'auto') === 'auto') render();
});

subscribe(() => render());

/* ================================================================== */
/* 外壳                                                                */
/* ================================================================== */

function activeNav(name) {
  if (name === 'debate' || name === 'home') return 'home';
  if (name === 'library' || name === 'fallacy') return 'library';
  if (name === 'guide') return 'guide';
  return '';
}

function themeIcon() {
  const pref = getState().preferences?.theme || 'auto';
  const dark = document.documentElement.dataset.theme === 'dark';
  if (pref === 'auto') return dark ? icon('moon', { size: 17 }) : icon('sun', { size: 17 });
  return dark ? icon('moon', { size: 17 }) : icon('sun', { size: 17 });
}

const shell = {
  header() {
    const me = currentUser();
    const active = activeNav(route.name);
    return `<header class="site-header">
      <a class="brand" href="#/" aria-label="${escapeHtml(BRAND.name)}首页">
        <span class="brand__mark">${escapeHtml(brandMark())}</span>
        <span class="brand__text">
          <span class="brand__name">${escapeHtml(BRAND.name)}</span>
          ${headerSub() ? `<span class="brand__tagline">${escapeHtml(headerSub())}</span>` : ''}
        </span>
      </a>
      <nav class="header-nav" aria-label="主导航">
        <a class="nav-link ${active === 'home' ? 'is-active' : ''}" href="#/">议题广场</a>
        <a class="nav-link ${active === 'library' ? 'is-active' : ''}" href="#/library">谬误库</a>
        <a class="nav-link ${active === 'guide' ? 'is-active' : ''}" href="#/guide">辩论规则</a>
      </nav>
      <label class="header-search" aria-label="搜索议题">
        ${icon('search', { size: 16 })}
        <input type="search" placeholder="搜索议题、辩手或谬误…" data-global-search />
      </label>
      <div class="header-actions">
        <button class="icon-btn" data-action="cycle-theme" title="切换主题（自动 / 亮 / 暗）" aria-label="切换主题">${themeIcon()}</button>
        <button class="btn btn--sm mobile-only" data-action="new-debate">${icon('plus', { size: 14 })}新议题</button>
        <button class="btn btn--sm" data-action="open-identity" title="切换演示身份">
          ${avatar(me, { size: 'sm' })}
          <span class="hide-sm">${escapeHtml(me.name)}</span>
          ${icon('chevron', { size: 13 })}
        </button>
      </div>
    </header>
    <nav class="mobile-nav" aria-label="底部导航">
      <a class="mobile-nav__link ${active === 'home' ? 'is-active' : ''}" href="#/">${icon('compass', { size: 20 })}<span>广场</span></a>
      <a class="mobile-nav__link ${active === 'library' ? 'is-active' : ''}" href="#/library">${icon('book', { size: 20 })}<span>谬误库</span></a>
      <a class="mobile-nav__link is-cta" href="#/guide">${icon('gavel', { size: 20 })}<span>规则</span></a>
      <button class="mobile-nav__link" data-action="new-debate">${icon('plus', { size: 20 })}<span>发议题</span></button>
    </nav>`;
  },

  footer() {
    return `<footer class="site-footer">
      <div class="site-footer__inner">
        <span>${escapeHtml(BRAND.name)} · ${escapeHtml(BRAND.footerNote)}</span>
        <span class="site-footer__links">
          <a href="#/guide">辩论规则</a>
          <a href="#/library">谬误库</a>
          <button class="tiny" data-action="reset-demo" style="color:inherit">重置演示数据</button>
        </span>
      </div>
    </footer>`;
  },

  /** 页面内通用的对话框入口 */
  picker: openFlagPicker,
  composer: openComposer,
  toast,
};

/* 路由：首次订阅会立即渲染一次，因此必须放在 shell 定义之后 */
onRouteChange((next) => {
  route = next;
  closeOverlay();
  render();
  window.scrollTo({ top: 0, behavior: 'auto' });
  applyDeepLink();
});

/**
 * 深链：?openFlag=postId / ?openComposer=pro|con / ?openIdentity=1
 * 便于分享「直接打开某个指控面板」，也用于自动化截图与回归检查。
 */
function applyDeepLink() {
  if (route.name !== 'debate' || !route.query) return;
  const { openFlag, openComposer, openIdentity } = route.query;
  if (openFlag) {
    openFlagPicker({ debateId: route.id, postId: openFlag });
    setTimeout(() => document.getElementById(`post-${openFlag}`)?.scrollIntoView({ block: 'center' }), 60);
  } else if (openComposer === 'pro' || openComposer === 'con') {
    openComposer({ debateId: route.id, side: openComposer });
  } else if (openIdentity) {
    openIdentity();
  }
}

/* ------------------------------------------------------------------ */
/* 头部事件                                                            */
/* ------------------------------------------------------------------ */

function bindAppChrome() {
  document.querySelectorAll('[data-global-search]').forEach((input) => {
    input.addEventListener('keydown', (event) => {
      if (event.key === 'Enter') {
        const q = input.value.trim();
        navigate(q ? `#/library?q=${encodeURIComponent(q)}` : '#/library');
      }
    });
  });
}

/**
 * 谬误库即时检索：用事件委托而不是直接绑定。
 * 因为每次输入都会局部替换列表 DOM，直接绑定在输入框上的监听会在替换后丢失。
 */
document.addEventListener('input', (event) => {
  const input = event.target.closest?.('[data-library-search]');
  if (!input || route.name !== 'library') return;
  const q = input.value.trim();
  const nextQuery = { ...(route.query || {}), q };
  const next = `/library?${buildLibraryQuery(nextQuery.step, nextQuery.severity, nextQuery)}`;
  window.history.replaceState(null, '', `#${next}`);
  route = parseRoute(`#${next}`);
  applyLibraryFilter(document, route.query || {});
});

document.addEventListener('click', (event) => {
  const el = event.target.closest('[data-action]');
  if (!el) return;
  const action = el.dataset.action;

  if (action === 'cycle-theme') {
    const order = ['auto', 'light', 'dark'];
    const current = getState().preferences?.theme || 'auto';
    setTheme(order[(order.indexOf(current) + 1) % order.length]);
    return;
  }

  if (action === 'open-identity') {
    openIdentity();
    return;
  }

  if (action === 'new-debate') {
    openNewDebate();
    return;
  }

  if (action === 'reset-demo') {
    resetAll();
    toast('已恢复演示数据', 'success');
    return;
  }

  if (action === 'close-overlay') {
    closeOverlay();
  }
});

document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && overlay) {
    closeOverlay();
  }
});

/* ================================================================== */
/* 覆层：弹层与对话框                                                   */
/* ================================================================== */

function openOverlay(name, props = {}) {
  overlay = { name, props };
  renderOverlay();
}

function closeOverlay() {
  if (!overlay) return;
  overlay = null;
  overlayRoot.innerHTML = '';
}

function renderOverlay() {
  overlayRoot.innerHTML = '';
  if (!overlay) return;

  if (overlay.name === 'flag') {
    overlayRoot.appendChild(renderFlagSheet(overlay.props));
  } else if (overlay.name === 'composer') {
    overlayRoot.appendChild(renderComposerSheet(overlay.props));
  } else if (overlay.name === 'new-debate') {
    overlayRoot.appendChild(renderNewDebateSheet());
  } else if (overlay.name === 'identity') {
    overlayRoot.appendChild(renderIdentitySheet());
  } else if (overlay.name === 'respond') {
    overlayRoot.appendChild(renderRespondSheet(overlay.props));
  } else if (overlay.name === 'evidence') {
    overlayRoot.appendChild(renderEvidenceSheet(overlay.props));
  }
}

/* ------------------------------------------------------------------ */
/* 谬误指控弹层                                                        */
/* ------------------------------------------------------------------ */

function openFlagPicker({ debateId, postId }) {
  openOverlay('flag', { debateId, postId, anchor: '', fallacyId: '', reason: '', filter: 'all', query: '' });
}

function renderFlagSheet(props) {
  const debate = getDebate(props.debateId);
  const post = getPost(props.debateId, props.postId);
  if (!debate || !post) return document.createElement('div');

  const sentences = splitSentences(post.body);
  const me = getState().currentUserId;
  const alreadyFlagged = getFlagsForPost(props.debateId, props.postId).filter((f) => f.byUser === me);
  const selected = props.fallacyId ? FALLACY_INDEX[props.fallacyId] : null;

  const wrap = document.createElement('div');
  wrap.className = 'sheet-backdrop';
  wrap.setAttribute('role', 'dialog');
  wrap.setAttribute('aria-modal', 'true');
  wrap.setAttribute('aria-label', '指出逻辑谬误');

  const list = (props.query ? searchFallacies(props.query) : FALLACIES).filter(
    (f) => props.filter === 'all' || f.category === props.filter,
  );

  const grouped = CATEGORIES.map((cat) => ({
    cat,
    items: list.filter((f) => f.category === cat.id),
  })).filter((g) => g.items.length > 0);

  wrap.innerHTML = `
    <div class="sheet" id="flag-sheet">
      <div class="sheet__head">
        <div class="sheet__title-wrap">
          <div class="sheet__title">${icon('flag', { size: 18 })} 指出逻辑谬误</div>
          <p class="sheet__sub">先选中对方原文中的一个片段，再选择谬误类型。指控会显示在对方发言下方，对方可以选择回应、承认或有异议。</p>
        </div>
        <button class="icon-btn" data-action="close-overlay" aria-label="关闭">${icon('close', { size: 18 })}</button>
      </div>

      <div class="sheet__body">
        <section class="sheet__col" aria-label="选择原文与谬误">
          <div class="anchor-pick">
            <div class="anchor-pick__label">
              <span>① 锚定原文</span>
              <span>${sentences.length} 个可选片段</span>
            </div>
            <div class="anchor-block" data-role="anchor-block">
              ${sentences.map((s) => `<button type="button" class="sentence ${props.anchor === s ? 'is-active' : ''}" data-anchor="${escapeHtml(s)}">${escapeHtml(s)}</button>`).join('') || '<p class="tiny">这条发言没有可拆分的句子。</p>'}
              <p class="anchor-block__hint">${icon('info', { size: 13 })} 点击一句原文进行锚定；指控只针对这一句，而不是整条发言——这能避免把「部分有误」说成「全部有误」。</p>
            </div>
          </div>

          <div class="picker-list" aria-label="谬误类型">
            <div class="picker-search">
              <div class="search-field">
                ${icon('search', { size: 15 })}
                <input type="search" placeholder="搜索谬误，如：滑坡、因果、稻草人…" value="${escapeHtml(props.query)}" data-role="fallacy-search" />
              </div>
              <div class="picker-filter">
                <button class="filter-chip ${props.filter === 'all' ? 'is-active' : ''}" data-filter="all">全部 ${FALLACIES.length}</button>
                ${CATEGORIES.map((cat) => `<button class="filter-chip ${props.filter === cat.id ? 'is-active' : ''}" data-filter="${cat.id}"><i style="background:${categoryColor(cat.id)}"></i>${cat.short}</button>`).join('')}
              </div>
            </div>
            ${grouped.length === 0
              ? `<div style="padding:24px 16px">${emptyState({ iconName: 'search', title: '没有匹配的谬误', desc: '换个关键词，或查看全部类型。' })}</div>`
              : grouped.map(({ cat, items }) => `
                <div class="picker-group">
                  <div class="picker-group__label" style="color:${categoryColor(cat.id)}">${cat.name} · ${cat.en}</div>
                  ${items.map((f) => `
                    <button type="button" class="picker-item ${props.fallacyId === f.id ? 'is-active' : ''}" data-fallacy="${f.id}">
                      <span class="picker-item__dot" style="background:${categoryColor(f.category)}"></span>
                      <span class="picker-item__main">
                        <span class="picker-item__name">${escapeHtml(f.name)}<span class="picker-item__en">${escapeHtml(f.short)}</span></span>
                        <span class="picker-item__what">${escapeHtml(f.what)}</span>
                        <span class="picker-item__meta">${severityBadge(f.severity)}<span class="tiny">${f.reasons.length} 个常用理由</span></span>
                      </span>
                    </button>`).join('')}
                </div>`).join('')}
          </div>
        </section>

        <section class="sheet__col" aria-label="谬误说明与理由">
          <div class="detail-pane">
            ${selected ? detailPane(selected, props, post) : `
              <div style="padding:22px 20px">
                ${emptyState({ iconName: 'target', title: '还没有选择谬误类型', desc: '从左侧列表选择一种谬误，这里会显示它的定义、判定要点、标准例子与常见误用。' })}
              </div>`}
          </div>
        </section>
      </div>

      <div class="sheet__foot">
        <div class="sheet__foot-info">
          ${icon('shield', { size: 14 })}
          ${props.anchor ? '已锚定 1 个片段' : '尚未锚定原文'} · ${alreadyFlagged.length > 0 ? `你已在这条发言上标注 ${alreadyFlagged.length} 次` : '同一发言可标注多处'}
        </div>
        <button class="btn btn--ghost" data-action="close-overlay">取消</button>
        <button class="btn btn--flag" data-role="submit-flag" ${!props.anchor || !props.fallacyId ? 'disabled' : ''}>
          ${icon('flag', { size: 15 })} 提交指控
        </button>
      </div>
    </div>`;

  bindFlagSheet(wrap, props, post);
  return wrap;
}

function detailPane(fallacy, props, post) {
  const cat = CATEGORY_INDEX[fallacy.category];
  return `
    <div class="detail-pane__scroll">
      <div class="detail-head">
        <div>
          <h3>${escapeHtml(fallacy.name)}</h3>
          <span class="detail-head__en">${escapeHtml(fallacy.en)} · ${cat.name}</span>
        </div>
        ${severityBadge(fallacy.severity)}
      </div>

      <div class="verdict-box verdict-box--flag">
        <h5>${icon('target', { size: 12 })} 为什么算谬误</h5>
        <p>${escapeHtml(fallacy.what)}</p>
      </div>

      <div class="verdict-box">
        <h5>${icon('check', { size: 12 })} 判定要点</h5>
        <p>${escapeHtml(fallacy.why)}</p>
      </div>

      <div class="field">
        <div class="field__label"><span>② 常用理由（点选填入）</span><span>可自由修改</span></div>
        <div class="reason-chips">
          ${fallacy.reasons.map((r) => `<button type="button" class="reason-chip ${props.reason === r ? 'is-active' : ''}" data-reason="${escapeHtml(r)}">${icon('plus', { size: 12 })}${escapeHtml(r)}</button>`).join('')}
        </div>
      </div>

      <div class="field">
        <div class="field__label"><span>③ 你的说明</span><span data-role="reason-count">${props.reason.length}/240</span></div>
        <textarea rows="3" maxlength="240" placeholder="说明这一句如何满足上面的判定要点。越具体，对方越容易回应。" data-role="reason-input">${escapeHtml(props.reason)}</textarea>
        <p class="field-hint">${icon('info', { size: 13 })} 指控是「要求解释」，不是判决。说明里最好包含：对方说了什么、缺了哪一步、补什么才算成立。</p>
      </div>

      <div class="field">
        <div class="field__label"><span>标准例子</span><span>来自谬误库</span></div>
        <div class="example-quote">${escapeHtml(fallacy.example)}</div>
      </div>

      <div class="misuse-note">
        ${icon('shield', { size: 15 })}
        <span><b>避免误用：</b>${escapeHtml(fallacy.misuse)}</span>
      </div>

      ${fallacy.related?.length ? `
        <div class="field">
          <div class="field__label"><span>相邻谬误</span><span>别急着归类</span></div>
          <div class="related-list">
            ${fallacy.related.map((id) => {
              const rel = FALLACY_INDEX[id];
              if (!rel) return '';
              return `<button type="button" class="related-chip" data-fallacy="${rel.id}"><span class="dot" style="background:${categoryColor(rel.category)}"></span>${escapeHtml(rel.name)}</button>`;
            }).join('')}
          </div>
        </div>` : ''}

      <div class="field">
        <div class="field__label"><span>提出方式</span><span>把它变成一个可回答的问题</span></div>
        <div class="ask-box">
          <span class="quote-icon">${icon('quote', { size: 16 })}</span>
          <p>${escapeHtml(fallacy.ask)}</p>
        </div>
      </div>
    </div>`;
}

function bindFlagSheet(wrap, props, post) {
  const rerender = () => {
    const fresh = renderFlagSheet(props);
    wrap.replaceWith(fresh);
  };

  wrap.querySelectorAll('[data-anchor]').forEach((btn) => {
    btn.addEventListener('click', () => {
      props.anchor = btn.dataset.anchor;
      rerender();
    });
  });

  wrap.querySelectorAll('[data-fallacy]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const next = FALLACY_INDEX[btn.dataset.fallacy];
      if (props.fallacyId === btn.dataset.fallacy) {
        props.fallacyId = '';
      } else {
        props.fallacyId = btn.dataset.fallacy;
        if (!props.reason && next?.reasons?.[0]) props.reason = '';
      }
      rerender();
    });
  });

  wrap.querySelectorAll('[data-filter]').forEach((btn) => {
    btn.addEventListener('click', () => {
      props.filter = btn.dataset.filter;
      rerender();
    });
  });

  wrap.querySelectorAll('[data-reason]').forEach((btn) => {
    btn.addEventListener('click', () => {
      props.reason = props.reason === btn.dataset.reason ? '' : btn.dataset.reason;
      rerender();
    });
  });

  const search = wrap.querySelector('[data-role="fallacy-search"]');
  if (search) {
    search.addEventListener('input', () => {
      props.query = search.value;
      const fresh = renderFlagSheet(props);
      wrap.replaceWith(fresh);
      const again = fresh.querySelector('[data-role="fallacy-search"]');
      if (again) {
        again.focus();
        again.setSelectionRange(again.value.length, again.value.length);
      }
    });
  }

  const reasonInput = wrap.querySelector('[data-role="reason-input"]');
  if (reasonInput) {
    reasonInput.addEventListener('input', () => {
      props.reason = reasonInput.value;
      const counter = wrap.querySelector('[data-role="reason-count"]');
      if (counter) counter.textContent = `${props.reason.length}/240`;
      updateSubmitState(wrap, props);
    });
  }

  wrap.querySelector('[data-role="submit-flag"]')?.addEventListener('click', () => {
    if (!props.anchor || !props.fallacyId) return;
    const debate = getDebate(props.debateId);
    if (!debate) return;
    if (post.author === getState().currentUserId) {
      toast('不能对使用当前身份发布的发言提出谬误指控', 'flag');
      return;
    }
    joinSideIfNeeded(debate, post.side === 'pro' ? 'con' : 'pro');
    const flag = addFlag({
      debateId: props.debateId,
      postId: props.postId,
      fallacyId: props.fallacyId,
      quote: props.anchor,
      reason: props.reason.trim() || (FALLACY_INDEX[props.fallacyId]?.reasons?.[0] ?? ''),
    });
    const fallacy = FALLACY_INDEX[props.fallacyId];
    closeOverlay();
    toast(`已提交「${fallacy.name}」指控，等待对方回应`, 'flag');
    document.dispatchEvent(new CustomEvent('lunheng:flag-created', { detail: { flag, debateId: props.debateId } }));
  });

  wrap.addEventListener('mousedown', (event) => {
    if (event.target === wrap) closeOverlay();
  });
}

function updateSubmitState(wrap, props) {
  const btn = wrap.querySelector('[data-role="submit-flag"]');
  if (btn) btn.disabled = !(props.anchor && props.fallacyId);
}

/** 若当前身份还不是该议题的辩手，自动加入举报方向的反方 */
function joinSideIfNeeded(debate, side) {
  const me = getState().currentUserId;
  const already = [...debate.sides.pro, ...debate.sides.con].includes(me);
  if (already) return;
  debate.sides[side] = [...debate.sides[side], me];
}

/* ------------------------------------------------------------------ */
/* 发言编辑器                                                          */
/* ------------------------------------------------------------------ */

function openComposer({ debateId, side, replyTo = null, quote = null, presetType = 'rebuttal' }) {
  const debate = getDebate(debateId);
  const target = replyTo ? getPost(debateId, replyTo) : null;
  openOverlay('composer', { debateId, side, target, presetType, quote: quote || target?.quote || '' });
}

const TYPE_OPTIONS = ['claim', 'rebuttal', 'challenge', 'clarification', 'concession'];

function renderComposerSheet(props) {
  const debate = getDebate(props.debateId);
  const me = currentUser();
  const wrap = document.createElement('div');
  wrap.className = 'modal-backdrop';
  wrap.innerHTML = `
    <div class="modal" role="dialog" aria-modal="true" aria-label="发表论点">
      <div class="modal__head">
        <h3>${props.target ? '回复并反驳' : '发表新论点'}</h3>
        <button class="icon-btn" data-action="close-overlay" aria-label="关闭">${icon('close', { size: 18 })}</button>
      </div>
      <div class="modal__body">
        <div class="row" style="gap:10px;flex-wrap:wrap">
          ${avatar(me, { size: 'md' })}
          <span class="tiny">以 <b style="color:var(--ink)">${escapeHtml(me.name)}</b> 的身份 · ${sidePill(props.side)} 发言</span>
        </div>

        ${props.target ? `
          <div class="post__target" style="margin:0">
            ${icon('quote', { size: 14 })}
            <span>回复 <b>${escapeHtml(getUser(props.target.author)?.name || '对方')}</b>：${escapeHtml(props.target.title)}</span>
          </div>` : ''}

        <div class="field">
          <div class="field__label"><span>发言类型</span><span>决定它在辩论树里的位置</span></div>
          <div class="segmented" data-role="type-seg">
            ${TYPE_OPTIONS.map((t) => `<button type="button" class="${props.presetType === t ? 'is-active' : ''}" data-type="${t}">${POST_TYPE[t].label}</button>`).join('')}
          </div>
          <p class="field-hint">${icon('info', { size: 13 })} 论点立靶、反驳拆解、质询追问、澄清收窄、让步示弱——一场好的辩论五种都要有。</p>
        </div>

        <div class="field">
          <div class="field__label"><span>主张（一句话）</span><span data-role="title-count">0/80</span></div>
          <input type="text" maxlength="80" placeholder="例如：需求扩张并不能修复初级岗位入口" data-role="title" />
        </div>

        <div class="field">
          <div class="field__label"><span>论证</span><span data-role="body-count">0/1200</span></div>
          <textarea rows="6" maxlength="1200" placeholder="给出你的推理链：从什么前提出发、经过哪几步、得到什么结论。如果是在反驳，先复述对方的主张。" data-role="body"></textarea>
        </div>

        <div class="field">
          <div class="field__label"><span>论据（可选，最多 3 条）</span><span>数据 / 研究 / 案例</span></div>
          <div data-role="evidence-list" class="stack" style="gap:8px"></div>
          <button class="btn btn--sm btn--ghost" data-role="add-evidence" style="align-self:flex-start">${icon('plus', { size: 13 })} 添加论据</button>
        </div>
      </div>
      <div class="modal__foot">
        <button class="btn btn--ghost" data-action="close-overlay">取消</button>
        <button class="btn btn--primary" data-role="publish">发布发言</button>
      </div>
    </div>`;

  const draft = { type: props.presetType, title: '', body: '', evidence: [] };

  wrap.querySelectorAll('[data-type]').forEach((btn) => {
    btn.addEventListener('click', () => {
      draft.type = btn.dataset.type;
      wrap.querySelectorAll('[data-type]').forEach((b) => b.classList.toggle('is-active', b === btn));
    });
  });

  const title = wrap.querySelector('[data-role="title"]');
  const body = wrap.querySelector('[data-role="body"]');
  title.addEventListener('input', () => {
    draft.title = title.value;
    wrap.querySelector('[data-role="title-count"]').textContent = `${title.value.length}/80`;
  });
  body.addEventListener('input', () => {
    draft.body = body.value;
    wrap.querySelector('[data-role="body-count"]').textContent = `${body.value.length}/1200`;
  });

  const evList = wrap.querySelector('[data-role="evidence-list"]');
  function renderEvidence() {
    evList.innerHTML = draft.evidence.map((ev, i) => `
      <div class="evidence" style="grid-template-columns:1fr auto">
        <input type="text" placeholder="论据标题（如：招聘平台年报）" value="${escapeHtml(ev.title)}" data-ev-title="${i}" style="padding:6px 8px;border:1px solid var(--line);border-radius:6px;background:var(--surface);font-size:12.5px" />
        <span class="tiny">${i + 1}</span>
        <textarea rows="2" placeholder="内容或数据" data-ev-text="${i}" style="grid-column:1/-1;padding:6px 8px;border:1px solid var(--line);border-radius:6px;background:var(--surface);font-size:12.5px;resize:vertical">${escapeHtml(ev.text)}</textarea>
        <input type="text" placeholder="来源（可选）" value="${escapeHtml(ev.source)}" data-ev-source="${i}" style="grid-column:1/-1;padding:6px 8px;border:1px solid var(--line);border-radius:6px;background:var(--surface);font-size:12.5px" />
      </div>`).join('');
    evList.querySelectorAll('[data-ev-title]').forEach((el) => el.addEventListener('input', () => { draft.evidence[+el.dataset.evTitle].title = el.value; }));
    evList.querySelectorAll('[data-ev-text]').forEach((el) => el.addEventListener('input', () => { draft.evidence[+el.dataset.evText].text = el.value; }));
    evList.querySelectorAll('[data-ev-source]').forEach((el) => el.addEventListener('input', () => { draft.evidence[+el.dataset.evSource].source = el.value; }));
  }
  renderEvidence();

  wrap.querySelector('[data-role="add-evidence"]').addEventListener('click', () => {
    if (draft.evidence.length >= 3) {
      toast('最多添加 3 条论据', 'flag');
      return;
    }
    draft.evidence.push({ kind: '数据', title: '', text: '', source: '' });
    renderEvidence();
  });

  wrap.querySelector('[data-role="publish"]').addEventListener('click', () => {
    if (!draft.title.trim() || !draft.body.trim()) {
      toast('请填写主张与论证', 'flag');
      return;
    }
    joinSideIfNeeded(debate, props.side);
    addPost(props.debateId, {
      side: props.side,
      type: draft.type,
      title: draft.title.trim(),
      body: draft.body.trim(),
      evidence: draft.evidence.filter((e) => e.text.trim()),
      target: props.target?.id || null,
      quote: props.quote || null,
    });
    closeOverlay();
    toast('发言已发布', 'success');
  });

  wrap.addEventListener('mousedown', (event) => {
    if (event.target === wrap) closeOverlay();
  });

  return wrap;
}

/* ------------------------------------------------------------------ */
/* 回应指控                                                            */
/* ------------------------------------------------------------------ */

function openRespond(flagId) {
  const flag = getState().flags.find((f) => f.id === flagId);
  if (!flag) return;
  openOverlay('respond', { flagId });
}

function renderRespondSheet({ flagId }) {
  const flag = getState().flags.find((f) => f.id === flagId);
  const fallacy = FALLACY_INDEX[flag.fallacyId];
  const wrap = document.createElement('div');
  wrap.className = 'modal-backdrop';
  wrap.innerHTML = `
    <div class="modal" role="dialog" aria-modal="true" aria-label="回应指控">
      <div class="modal__head">
        <h3>回应「${escapeHtml(fallacy.name)}」指控</h3>
        <button class="icon-btn" data-action="close-overlay" aria-label="关闭">${icon('close', { size: 18 })}</button>
      </div>
      <div class="modal__body">
        <div class="verdict-box verdict-box--flag">
          <h5>${icon('flag', { size: 12 })} 被锚定的原文</h5>
          <p style="font-family:var(--font-serif)">${escapeHtml(flag.quote)}</p>
        </div>
        <div class="verdict-box">
          <h5>${icon('info', { size: 12 })} 对方说明</h5>
          <p>${escapeHtml(flag.reason)}</p>
        </div>
        <div class="field">
          <div class="field__label"><span>你的选择</span><span>三种处理方式</span></div>
          <div class="segmented" data-role="respond-seg">
            <button type="button" data-status="answered">已回应</button>
            <button type="button" class="is-active" data-status="disputed">有异议</button>
            <button type="button" data-status="conceded">承认谬误</button>
          </div>
          <p class="field-hint">${icon('info', { size: 13 })} 承认不等于认输：主动承认一条被证实的谬误，会得到「诚实让步」标记；硬扛未回应的指控，才会持续扣分。</p>
        </div>
        <div class="field">
          <div class="field__label"><span>回应说明</span><span>会公开显示</span></div>
          <textarea rows="3" maxlength="240" placeholder="承认：说明你如何修正；有异议：指出指控哪里不成立；已回应：给出补充的论证。" data-role="note"></textarea>
        </div>
      </div>
      <div class="modal__foot">
        <button class="btn btn--ghost" data-action="close-overlay">取消</button>
        <button class="btn btn--primary" data-role="submit-respond">提交回应</button>
      </div>
    </div>`;

  let status = 'disputed';
  wrap.querySelectorAll('[data-status]').forEach((btn) => {
    btn.addEventListener('click', () => {
      status = btn.dataset.status;
      wrap.querySelectorAll('[data-status]').forEach((b) => b.classList.toggle('is-active', b === btn));
    });
  });

  wrap.querySelector('[data-role="submit-respond"]').addEventListener('click', () => {
    const note = wrap.querySelector('[data-role="note"]').value.trim();
    respondToFlag(flagId, status, note);
    closeOverlay();
    toast(status === 'conceded' ? '已承认该谬误，记入诚实让步' : '回应已提交', 'success');
  });

  wrap.addEventListener('mousedown', (event) => {
    if (event.target === wrap) closeOverlay();
  });
  return wrap;
}

/* ------------------------------------------------------------------ */
/* 添加论据                                                            */
/* ------------------------------------------------------------------ */

function openEvidence({ debateId, postId }) {
  openOverlay('evidence', { debateId, postId });
}

function renderEvidenceSheet({ debateId, postId }) {
  const wrap = document.createElement('div');
  wrap.className = 'modal-backdrop';
  wrap.innerHTML = `
    <div class="modal" role="dialog" aria-modal="true" aria-label="补充论据">
      <div class="modal__head">
        <h3>为这条发言补充论据</h3>
        <button class="icon-btn" data-action="close-overlay" aria-label="关闭">${icon('close', { size: 18 })}</button>
      </div>
      <div class="modal__body">
        <div class="field">
          <div class="field__label"><span>论据类型</span><span>区分证据强度</span></div>
          <div class="segmented" data-role="kind-seg">
            ${['数据', '研究', '案例', '经验', '机制'].map((k, i) => `<button type="button" class="${i === 0 ? 'is-active' : ''}" data-kind="${k}">${k}</button>`).join('')}
          </div>
        </div>
        <div class="field">
          <div class="field__label"><span>标题</span><span>一句话概括</span></div>
          <input type="text" placeholder="例如：2024 年软件工程实证研究" data-role="ev-title" />
        </div>
        <div class="field">
          <div class="field__label"><span>内容</span><span>具体到可核查</span></div>
          <textarea rows="4" placeholder="给出数字、结论与适用范围。避免「很多研究表明」这类无法核查的表述。" data-role="ev-text"></textarea>
        </div>
        <div class="field">
          <div class="field__label"><span>来源</span><span>可选</span></div>
          <input type="text" placeholder="机构 / 期刊 / 报告名" data-role="ev-source" />
        </div>
      </div>
      <div class="modal__foot">
        <button class="btn btn--ghost" data-action="close-overlay">取消</button>
        <button class="btn btn--primary" data-role="save-evidence">添加</button>
      </div>
    </div>`;

  let kind = '数据';
  wrap.querySelectorAll('[data-kind]').forEach((btn) => {
    btn.addEventListener('click', () => {
      kind = btn.dataset.kind;
      wrap.querySelectorAll('[data-kind]').forEach((b) => b.classList.toggle('is-active', b === btn));
    });
  });

  wrap.querySelector('[data-role="save-evidence"]').addEventListener('click', () => {
    const title = wrap.querySelector('[data-role="ev-title"]').value.trim();
    const text = wrap.querySelector('[data-role="ev-text"]').value.trim();
    const source = wrap.querySelector('[data-role="ev-source"]').value.trim();
    if (!text) {
      toast('请填写论据内容', 'flag');
      return;
    }
    addEvidence(debateId, postId, { kind, title: title || '补充论据', text, source });
    closeOverlay();
    toast('论据已补充', 'success');
  });

  wrap.addEventListener('mousedown', (event) => {
    if (event.target === wrap) closeOverlay();
  });
  return wrap;
}

/* ------------------------------------------------------------------ */
/* 新议题                                                              */
/* ------------------------------------------------------------------ */

function openNewDebate() {
  openOverlay('new-debate', {});
}

function renderNewDebateSheet() {
  const wrap = document.createElement('div');
  wrap.className = 'modal-backdrop';
  wrap.innerHTML = `
    <div class="modal" role="dialog" aria-modal="true" aria-label="发起新议题">
      <div class="modal__head">
        <h3>发起新议题</h3>
        <button class="icon-btn" data-action="close-overlay" aria-label="关闭">${icon('close', { size: 18 })}</button>
      </div>
      <div class="modal__body">
        <div class="field">
          <div class="field__label"><span>辩题（可被正反双方成立/否定的陈述句）</span><span data-role="motion-count">0/60</span></div>
          <input type="text" maxlength="60" placeholder="例如：短视频平台应默认关闭个性化推荐" data-role="motion" />
          <p class="field-hint">${icon('info', { size: 13 })} 好辩题应当是「可被否定的陈述」，而不是「如何评价 X」这类开放问题。</p>
        </div>
        <div class="field">
          <div class="field__label"><span>争点</span><span>正反双方真正分歧的那一点</span></div>
          <textarea rows="2" maxlength="160" placeholder="例如：默认关闭的收益，是否大于它对创作者曝光的损害？" data-role="premise"></textarea>
        </div>
        <div class="field">
          <div class="field__label"><span>领域标签</span><span>最多 3 个</span></div>
          <input type="text" placeholder="用顿号或逗号分隔，如：科技、政策、伦理" data-role="tags" />
        </div>
        <div class="field">
          <div class="field__label"><span>你的初始立场</span><span>可稍后调整</span></div>
          <div class="segmented" data-role="stance-seg">
            <button type="button" class="is-active is-pro" data-stance="pro">正方</button>
            <button type="button" class="is-con" data-stance="con">反方</button>
            <button type="button" data-stance="none">观察</button>
          </div>
        </div>
      </div>
      <div class="modal__foot">
        <button class="btn btn--ghost" data-action="close-overlay">取消</button>
        <button class="btn btn--primary" data-role="create-debate">创建议题</button>
      </div>
    </div>`;

  let stance = 'pro';
  wrap.querySelectorAll('[data-stance]').forEach((btn) => {
    btn.addEventListener('click', () => {
      stance = btn.dataset.stance;
      wrap.querySelectorAll('[data-stance]').forEach((b) => b.classList.toggle('is-active', b === btn));
    });
  });

  const motion = wrap.querySelector('[data-role="motion"]');
  motion.addEventListener('input', () => {
    wrap.querySelector('[data-role="motion-count"]').textContent = `${motion.value.length}/60`;
  });

  wrap.querySelector('[data-role="create-debate"]').addEventListener('click', () => {
    const motionText = motion.value.trim();
    if (motionText.length < 6) {
      toast('辩题至少 6 个字', 'flag');
      return;
    }
    createDebate({
      motion: motionText,
      premise: wrap.querySelector('[data-role="premise"]').value.trim(),
      tags: wrap.querySelector('[data-role="tags"]').value.split(/[、,，\s]+/).filter(Boolean).slice(0, 3),
      stance,
    });
    closeOverlay();
    toast('议题已创建，去立论吧', 'success');
  });

  wrap.addEventListener('mousedown', (event) => {
    if (event.target === wrap) closeOverlay();
  });
  return wrap;
}

/* ------------------------------------------------------------------ */
/* 身份切换                                                            */
/* ------------------------------------------------------------------ */

function openIdentity() {
  openOverlay('identity', {});
}

function renderIdentitySheet() {
  const s = getState();
  const me = currentUser();
  const wrap = document.createElement('div');
  wrap.className = 'modal-backdrop';
  wrap.innerHTML = `
    <div class="modal" role="dialog" aria-modal="true" aria-label="切换演示身份">
      <div class="modal__head">
        <h3>演示身份</h3>
        <button class="icon-btn" data-action="close-overlay" aria-label="关闭">${icon('close', { size: 18 })}</button>
      </div>
      <div class="modal__body">
        <p class="tiny" style="margin:0">原型阶段用一个本地身份切换器模拟多位辩手。切换身份后，你可以站在不同立场给对手贴谬误、回应指控或发起立论。</p>
        <div class="stack" style="gap:8px">
          ${Object.values(s.users).map((u) => `
            <button type="button" class="identity-row ${u.id === me.id ? 'is-active' : ''}" data-user="${u.id}" style="display:flex;align-items:center;gap:11px;width:100%;padding:11px 12px;border-radius:10px;border:1px solid ${u.id === me.id ? 'var(--line-strong)' : 'var(--line)'};background:${u.id === me.id ? 'var(--surface-2)' : 'var(--surface)'};text-align:left">
              ${avatar(u, { size: 'lg' })}
              <span style="display:flex;flex-direction:column;gap:1px;min-width:0">
                <span style="font-size:13.5px;font-weight:650;color:var(--ink)">${escapeHtml(u.name)}${u.id === me.id ? ' · 当前' : ''}</span>
                <span style="font-size:11.5px;color:var(--ink-3)">${escapeHtml(u.title)} · 信誉 ${u.kudos}</span>
              </span>
              ${icon('chevron', { size: 15 })}
            </button>`).join('')}
        </div>
      </div>
    </div>`;

  wrap.querySelectorAll('[data-user]').forEach((btn) => {
    btn.addEventListener('click', () => {
      switchUser(btn.dataset.user);
      closeOverlay();
      const user = getUser(btn.dataset.user);
      toast(`已切换为 ${user.name}`, 'success');
    });
  });

  wrap.addEventListener('mousedown', (event) => {
    if (event.target === wrap) closeOverlay();
  });
  return wrap;
}

/* ================================================================== */
/* 通知                                                                */
/* ================================================================== */

let toastHost = null;

function toast(message, tone = 'info') {
  if (!toastHost) {
    toastHost = document.createElement('div');
    toastHost.className = 'toast-host';
    document.body.appendChild(toastHost);
  }
  const el = document.createElement('div');
  el.className = `toast toast--${tone}`;
  el.innerHTML = `${icon(tone === 'success' ? 'check' : tone === 'flag' ? 'flag' : 'info', { size: 15 })}<span>${escapeHtml(message)}</span>`;
  toastHost.appendChild(el);
  setTimeout(() => {
    el.style.transition = 'opacity .2s ease, transform .2s ease';
    el.style.opacity = '0';
    el.style.transform = 'translateY(6px)';
    setTimeout(() => el.remove(), 220);
  }, 2600);
}

/* ================================================================== */
/* 404                                                                 */
/* ================================================================== */

function renderNotFound() {
  return `${shell.header()}
    <main class="page">
      ${emptyState({
        iconName: 'compass',
        title: '这个页面不存在',
        desc: '可能是链接过期或议题已被移除。',
        action: '<a class="btn btn--primary" href="#/">回到议题广场</a>',
      })}
    </main>`;
}

/* ================================================================== */
/* 事件委托：页面内交互（由各视图声明 data-*，这里统一接线）              */
/* ================================================================== */

document.addEventListener('click', (event) => {
  const el = event.target.closest('[data-lh]');
  if (!el) return;
  const { lh, ...data } = el.dataset;

  switch (lh) {
    case 'open-flag':
      openFlagPicker(data);
      break;
    case 'open-composer':
      openComposer(data);
      break;
    case 'open-respond':
      openRespond(data.flagId);
      break;
    case 'open-evidence':
      openEvidence(data);
      break;
    case 'support':
      toggleSupport(data.debateId, data.postId);
      break;
    case 'support-flag':
      supportFlag(data.flagId);
      break;
    case 'lib-step': {
      const q = currentLibraryQuery();
      if (route.name === 'library') {
        // 已在谬误库：只更新 URL、高亮与列表，不整页重绘，保留滚动位置
        const next = buildLibraryQuery(data.step, data.severity ?? q.severity, q);
        window.history.replaceState(null, '', `#/library${next ? `?${next}` : ''}`);
        route = parseRoute(window.location.hash);
        document.querySelectorAll('[data-lh="lib-step"]').forEach((el) => {
          el.classList.toggle('is-active', (el.dataset.step || 'all') === (data.step || 'all'));
        });
        applyLibraryFilter(document, route.query || {});
        if (data.step && data.step !== 'all') {
          document.getElementById(`step-${data.step}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        } else {
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }
        break;
      }
      navigate(`#/library?${buildLibraryQuery(data.step, data.severity, q)}`);
      break;
    }
    case 'lib-severity':
      navigate(`#/library?${buildLibraryQuery(data.step, data.severity, currentLibraryQuery())}`);
      break;
    case 'copy-fallacy':
      copyToClipboard(shareText(FALLACY_INDEX[data.id], data.mode)).then((ok) =>
        ok ? toast(`已复制「${FALLACY_INDEX[data.id]?.name}」的${data.mode === 'full' ? '完整' : '简称'}版`, 'success') : toast('复制失败，可手动选中复制', 'flag'));
      break;
    case 'copy-checklist':
      copyToClipboard(checklistText()).then((ok) =>
        ok ? toast('已复制五问自查清单', 'success') : toast('复制失败，可手动选中复制', 'flag'));
      break;
    case 'select-share':
      selectElementText(document.querySelector('[data-role="share-preview"]'));
      break;
    case 'join-side': {
      const debate = getDebate(data.debateId);
      if (!debate) {
        toast('议题不存在', 'flag');
        break;
      }
      joinSideIfNeeded(debate, data.side);
      openComposer({ debateId: data.debateId, side: data.side, presetType: 'claim' });
      break;
    }
    case 'scroll-to': {
      const target = document.querySelector(data.target);
      if (target) {
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
        target.classList.add('fade-in');
      }
      break;
    }
    case 'demo-fallacy': {
      const cat = event.target.closest('[data-demo]');
      if (!cat) break;
      showMeasureResult(cat.dataset.demo);
      break;
    }
    default:
      break;
  }
});

/* 首页「谬误标尺」互动：点标签就地演示判定逻辑 */
function showMeasureResult(fallacyId) {
  const fallacy = FALLACY_INDEX[fallacyId];
  const host = document.querySelector('[data-role="measure-result"]');
  if (!fallacy || !host) return;
  host.innerHTML = `
    <div class="measure-card__result">
      <h4>${icon('flag', { size: 14 })} ${escapeHtml(fallacy.name)} · ${SEVERITY_LABEL[fallacy.severity]}严重度</h4>
      <p>${escapeHtml(fallacy.what)}</p>
      <div class="field-hint" style="margin-top:8px">${icon('quote', { size: 13 })} ${escapeHtml(fallacy.ask)}</div>
    </div>`;
  host.querySelectorAll('[data-demo]').forEach((b) => b.classList.toggle('is-on', b.dataset.demo === fallacyId));
}

/* 渲染启动 */
setNavigator((id) => {
  navigate(`#/debate/${id}`);
  // 若 hash 未变化（新建后在同一路径），手动触发一次渲染
  setTimeout(() => render(), 0);
});