import { FALLACY_INDEX, CATEGORY_INDEX, SEVERITY_LABEL } from './fallacies.js';
import { getUser, currentUser } from './store.js';

/* ------------------------------------------------------------------ */
/* 基础工具                                                            */
/* ------------------------------------------------------------------ */

export function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, (ch) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  })[ch]);
}

export function cx(...parts) {
  return parts.filter(Boolean).join(' ');
}

const MINUTE = 60 * 1000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

export function timeAgo(ts) {
  const diff = Date.now() - ts;
  if (diff < MINUTE) return '刚刚';
  if (diff < HOUR) return `${Math.floor(diff / MINUTE)} 分钟前`;
  if (diff < DAY) return `${Math.floor(diff / HOUR)} 小时前`;
  const days = Math.floor(diff / DAY);
  if (days < 30) return `${days} 天前`;
  return `${Math.floor(days / 30)} 个月前`;
}

export function formatDate(ts) {
  const d = new Date(ts);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function plural(n, unit) {
  return `${n} ${unit}`;
}

/* ------------------------------------------------------------------ */
/* 图标（内联 SVG，避免外部依赖）                                      */
/* ------------------------------------------------------------------ */

const ICON_PATHS = {
  search: '<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  flag: '<path d="M5 21V4"/><path d="M5 4h11l-2 4 2 4H5"/>',
  reply: '<path d="M9 14L4 9l5-5"/><path d="M4 9h9a6 6 0 0 1 6 6v4"/>',
  support: '<path d="M7 11v9H4v-9z"/><path d="M7 11l4-7a2 2 0 0 1 3 2l-1 5h5a2 2 0 0 1 2 2.4l-1.5 6A2 2 0 0 1 16.5 21H7"/>',
  scale: '<path d="M12 3v18"/><path d="M5 7h14"/><path d="M5 7l-3 7a4 4 0 0 0 6 0z"/><path d="M19 7l3 7a4 4 0 0 1-6 0z"/>',
  chevron: '<path d="M9 6l6 6-6 6"/>',
  chevronLeft: '<path d="M15 6l-6 6 6 6"/>',
  close: '<path d="M6 6l12 12M18 6L6 18"/>',
  arrowRight: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  arrowUpRight: '<path d="M7 17L17 7M9 7h8v8"/>',
  clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7v5l3 2"/>',
  users: '<circle cx="9" cy="9" r="3.2"/><path d="M3.5 20a5.5 5.5 0 0 1 11 0"/><path d="M16 6.2a3.2 3.2 0 0 1 0 5.6"/><path d="M17.5 20a5.5 5.5 0 0 0-2.6-4.6"/>',
  target: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r="1"/>',
  alert: '<path d="M12 3l9.5 17H2.5z"/><path d="M12 9v5"/><path d="M12 17.5v.5"/>',
  check: '<path d="M4 12.5l5 5L20 6.5"/>',
  book: '<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v16H6.5A2.5 2.5 0 0 0 4 21.5z"/><path d="M4 5.5V21.5"/>',
  spark: '<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/><path d="M18.5 15.5l.9 2.6 2.6.9-2.6.9-.9 2.6-.9-2.6-2.6-.9 2.6-.9z"/>',
  filter: '<path d="M3 5h18l-7 8.5V20l-4-2v-4.5z"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.2 4.2l1.4 1.4M18.4 18.4l1.4 1.4M2 12h2M20 12h2M4.2 19.8l1.4-1.4M18.4 5.6l1.4-1.4"/>',
  moon: '<path d="M20 14.5A8.5 8.5 0 0 1 9.5 4 8.5 8.5 0 1 0 20 14.5z"/>',
  menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
  copy: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/>',
  link: '<path d="M10 14a5 5 0 0 0 7 0l2-2a5 5 0 0 0-7-7l-1 1"/><path d="M14 10a5 5 0 0 0-7 0l-2 2a5 5 0 0 0 7 7l1-1"/>',
  shield: '<path d="M12 3l7 3v6c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V6z"/><path d="M9 12l2 2 4-4"/>',
  gavel: '<path d="M14 3l7 7-2.5 2.5L11.5 5.5z"/><path d="M3 21l9-9"/><path d="M6 15l3 3"/>',
  quote: '<path d="M7 7h4v4a4 4 0 0 1-4 4V7z"/><path d="M14 7h4v4a4 4 0 0 1-4 4V7z"/>',
  layers: '<path d="M12 3l9 5-9 5-9-5z"/><path d="M3 13l9 5 9-5"/>',
  compass: '<circle cx="12" cy="12" r="9"/><path d="M15.5 8.5l-2 5-5 2 2-5z"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6"/><path d="M12 7.5v.5"/>',
  external: '<path d="M14 4h6v6"/><path d="M20 4l-9 9"/><path d="M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/>',
};

export function icon(name, { size = 18, stroke = 1.8, className = '' } = {}) {
  const path = ICON_PATHS[name] || ICON_PATHS.info;
  return `<svg class="icon ${className}" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${stroke}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${path}</svg>`;
}

/* ------------------------------------------------------------------ */
/* 身份与立场                                                          */
/* ------------------------------------------------------------------ */

export function avatar(user, { size = 'md', ring = false } = {}) {
  if (!user) return '';
  return `<span class="avatar avatar--${size} ${ring ? 'is-ring' : ''}" style="--avatar-color:${user.color}" title="${escapeHtml(user.name)}">${escapeHtml(user.initial)}</span>`;
}

export function userChip(userId, { withTitle = false, size = 'md' } = {}) {
  const user = getUser(userId);
  if (!user) return '';
  return `<span class="user-chip user-chip--${size}">
    ${avatar(user, { size: 'sm' })}
    <span class="user-chip__meta">
      <span class="user-chip__name">${escapeHtml(user.name)}</span>
      ${withTitle && user.title ? `<span class="user-chip__title">${escapeHtml(user.title)}</span>` : ''}
    </span>
  </span>`;
}

export const SIDE_LABEL = { pro: '正方', con: '反方' };
export const SIDE_VERB = { pro: '立论', con: '立论' };

export function sidePill(side, { outline = false } = {}) {
  return `<span class="side-pill side-pill--${side} ${outline ? 'is-outline' : ''}">${SIDE_LABEL[side]}</span>`;
}

export const POST_TYPE = {
  claim: { label: '论点', icon: 'spark', tone: 'claim' },
  rebuttal: { label: '反驳', icon: 'reply', tone: 'rebuttal' },
  challenge: { label: '质询', icon: 'target', tone: 'challenge' },
  clarification: { label: '澄清', icon: 'info', tone: 'clarification' },
  concession: { label: '让步', icon: 'check', tone: 'concession' },
};

export function postTypePill(type) {
  const meta = POST_TYPE[type] || POST_TYPE.claim;
  return `<span class="type-pill type-pill--${meta.tone}">${icon(meta.icon, { size: 12, stroke: 2.1 })}${meta.label}</span>`;
}

export function severityBadge(severity) {
  const label = SEVERITY_LABEL[severity] || '中等';
  return `<span class="severity severity--${severity || 'medium'}"><i></i>${label}</span>`;
}

export function categoryChip(categoryId) {
  const cat = CATEGORY_INDEX[categoryId];
  if (!cat) return '';
  return `<span class="category-chip"><span class="category-chip__glyph">${cat.glyph}</span>${cat.name}</span>`;
}

export function fallacyChip(fallacyId) {
  const f = FALLACY_INDEX[fallacyId];
  if (!f) return '';
  const cat = CATEGORY_INDEX[f.category];
  return `<span class="fallacy-chip" data-cat="${f.category}" title="${escapeHtml(f.what)}">
    <span class="fallacy-chip__dot" style="background:${categoryColor(f.category)}"></span>
    <span class="fallacy-chip__name">${escapeHtml(f.name)}</span>
    <span class="fallacy-chip__en">${escapeHtml(f.short)}</span>
  </span>`;
}

export const CATEGORY_COLORS = {
  semantic: '#8c5a3c',
  fact: '#946f22',
  logic: '#41688a',
  dialectic: '#4f7a62',
  ethics: '#7a5e8c',
  /* 旧分类名兼容 */
  relevance: '#8c5a3c',
  assumption: '#41688a',
  causal: '#41688a',
  evidence: '#946f22',
  language: '#8c5a3c',
  meta: '#7a5e8c',
};

export function categoryColor(categoryId) {
  return CATEGORY_COLORS[categoryId] || '#6d6a62';
}

export function statusBadge(status) {
  const map = {
    challenged: { label: '待回应', tone: 'open' },
    answered: { label: '已回应', tone: 'answered' },
    conceded: { label: '已承认', tone: 'conceded' },
    disputed: { label: '有异议', tone: 'disputed' },
  };
  const meta = map[status] || map.challenged;
  return `<span class="status-badge status-badge--${meta.tone}">${meta.label}</span>`;
}

/* ------------------------------------------------------------------ */
/* 公共小部件                                                          */
/* ------------------------------------------------------------------ */

export function statBlock({ value, label, tone = '' }) {
  return `<div class="stat ${tone ? `stat--${tone}` : ''}">
    <span class="stat__value">${escapeHtml(value)}</span>
    <span class="stat__label">${escapeHtml(label)}</span>
  </div>`;
}

export function emptyState({ iconName = 'compass', title, desc, action = '' }) {
  return `<div class="empty">
    <span class="empty__icon">${icon(iconName, { size: 26 })}</span>
    <h3>${escapeHtml(title)}</h3>
    ${desc ? `<p>${escapeHtml(desc)}</p>` : ''}
    ${action}
  </div>`;
}

export function divider(label = '') {
  return label
    ? `<div class="divider"><span>${escapeHtml(label)}</span></div>`
    : '<div class="divider"></div>';
}

export function meter(value, { max = 100, tone = 'pro', label = '' } = {}) {
  const pct = Math.max(0, Math.min(100, Math.round((value / max) * 100)));
  return `<div class="meter meter--${tone}" ${label ? `aria-label="${escapeHtml(label)}"` : ''}>
    <div class="meter__track"><div class="meter__fill" style="width:${pct}%"></div></div>
  </div>`;
}

/** 把引文里的目标片段高亮出来 */
export function highlightQuote(text, quote) {
  if (!quote) return escapeHtml(text);
  const index = text.indexOf(quote);
  if (index === -1) return escapeHtml(text);
  return [
    escapeHtml(text.slice(0, index)),
    `<mark class="quote-mark">${escapeHtml(quote)}</mark>`,
    escapeHtml(text.slice(index + quote.length)),
  ].join('');
}

/** 从正文中切出可选择的句子，用于精确锚定指控 */
export function splitSentences(text) {
  if (!text) return [];
  return text
    .split(/(?<=[。！？；\n])/)
    .map((s) => s.trim())
    .filter((s) => s.length >= 8);
}

export function currentUserName() {
  return currentUser()?.name || '你';
}
