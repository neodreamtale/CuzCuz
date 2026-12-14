import { SEED, SEED_NOW, CURRENT_USER } from './seed.js';
import { FALLACIES, FALLACY_INDEX, STEP_INDEX, STEPS, stepCount } from './fallacies.js';

/**
 * 论衡 · 状态容器
 * ------------------------------------------------------------
 * 原型阶段：单一可序列化状态树 + localStorage 持久化。
 * 未来接后端：把 load()/save() 换成 REST adapter 即可，
 * 所有 action 都收敛在这一层，视图不直接改状态。
 */

const STORAGE_KEY = 'lunheng:state:v1';

let state = null;
const listeners = new Set();

/* ------------------------------------------------------------------ */
/* 持久化                                                              */
/* ------------------------------------------------------------------ */

function clone(value) {
  return JSON.parse(JSON.stringify(value));
}

function seedState() {
  const next = clone(SEED);
  next.flags.forEach((f) => {
    if (!f.status) f.status = 'challenged';
    if (!f.statusAt) f.statusAt = f.createdAt;
  });
  next.activity = next.activity || [];
  next.preferences = next.preferences || { theme: 'auto' };
  return next;
}

function load() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return seedState();
    const parsed = JSON.parse(raw);
    if (!parsed || parsed.version !== SEED.version) return seedState();
    return parsed;
  } catch {
    return seedState();
  }
}

function save() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    /* 存储不可用时静默降级为内存态 */
  }
}

/* ------------------------------------------------------------------ */
/* 订阅                                                                */
/* ------------------------------------------------------------------ */

export function getState() {
  if (!state) state = load();
  return state;
}

export function subscribe(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

function emit() {
  save();
  listeners.forEach((fn) => {
    try {
      fn(state);
    } catch (error) {
      console.error('[store] listener failed', error);
    }
  });
}

function uid(prefix) {
  return `${prefix}_${Math.random().toString(36).slice(2, 9)}`;
}

/* ------------------------------------------------------------------ */
/* 查询                                                                */
/* ------------------------------------------------------------------ */

export function currentUser() {
  const s = getState();
  return s.users[s.currentUserId] || s.users[CURRENT_USER];
}

export function getUser(id) {
  return getState().users[id] || null;
}

export function listDebates() {
  return [...getState().debates].sort((a, b) => b.posts.length - a.posts.length);
}

export function getDebate(id) {
  return getState().debates.find((d) => d.id === id) || null;
}

export function getPost(debateId, postId) {
  const debate = getDebate(debateId);
  return debate ? debate.posts.find((p) => p.id === postId) || null : null;
}

export function getFlags(debateId) {
  return getState().flags.filter((f) => f.debateId === debateId);
}

export function getFlagsForPost(debateId, postId) {
  return getState().flags.filter((f) => f.debateId === debateId && f.targetPostId === postId);
}

export function getThread(debateId, side) {
  const debate = getDebate(debateId);
  if (!debate) return [];
  return debate.posts.filter((p) => p.side === side).sort((a, b) => a.createdAt - b.createdAt);
}

export function getCounterpart(debateId) {
  const debate = getDebate(debateId);
  if (!debate) return null;
  return debate.sides.pro.includes(getState().currentUserId) ? 'con' : debate.sides.con.includes(getState().currentUserId) ? 'pro' : null;
}

/* ------------------------------------------------------------------ */
/* 派生指标                                                            */
/* ------------------------------------------------------------------ */

const STATUS_WEIGHT = { conceded: 1, challenged: 0.6, disputed: 0.25, answered: 0 };

export function debateMetrics(debateId) {
  const debate = getDebate(debateId);
  if (!debate) return null;

  const posts = debate.posts;
  const proSupport = posts.filter((p) => p.side === 'pro').reduce((sum, p) => sum + (p.supports || 0), 0);
  const conSupport = posts.filter((p) => p.side === 'con').reduce((sum, p) => sum + (p.supports || 0), 0);
  const total = proSupport + conSupport || 1;

  const flags = getFlags(debateId);
  const bySide = { pro: emptySide(), con: emptySide() };

  flags.forEach((flag) => {
    const side = flag.targetSide;
    const cat = FALLACY_INDEX[flag.fallacyId]?.category || 'relevance';
    bySide[side].total += 1;
    bySide[side].byCategory[cat] += 1;
    bySide[side].weight += STATUS_WEIGHT[flag.status] ?? 0.5;
    if (flag.status === 'challenged') bySide[side].open += 1;
    if (flag.status === 'conceded') bySide[side].conceded += 1;
    if (flag.status === 'disputed') bySide[side].disputed += 1;
    if (flag.status === 'answered') bySide[side].answered += 1;
  });

  // 谬误压力用相对值表示，避免双方规模不同导致直接可比性问题
  const pressure = (side) => {
    const sideFlags = flags.filter((f) => f.targetSide === side).length;
    const sidePosts = posts.filter((p) => p.side === side).length || 1;
    return (bySide[side].weight / sidePosts) * 10;
  };

  return {
    debate,
    flags,
    proSupport,
    conSupport,
    totalSupport: total,
    proShare: Math.round((proSupport / total) * 100),
    conShare: 100 - Math.round((proSupport / total) * 100),
    bySide,
    pressurePro: Math.round(pressure('pro') * 10) / 10,
    pressureCon: Math.round(pressure('con') * 10) / 10,
    posts: posts.length,
    contributors: new Set(posts.map((p) => p.author)).size,
  };
}

function emptySide() {
  const byCategory = Object.fromEntries(STEPS.map((c) => [c.id, 0]));
  return { total: 0, open: 0, conceded: 0, answered: 0, disputed: 0, weight: 0, byCategory };
}

export function categorySpread(debateId, side) {
  const metrics = debateMetrics(debateId);
  if (!metrics) return [];
  return STEPS.map((c) => ({
    ...c,
    count: metrics.bySide[side].byCategory[c.id] || 0,
  })).filter((c) => c.count > 0 || true);
}

/** 每方的「未回应指控」，用于攻防清单与侧栏 */
export function openChallenges(debateId) {
  return getFlags(debateId)
    .filter((f) => f.status === 'challenged')
    .sort((a, b) => b.supports - a.supports);
}

/* ------------------------------------------------------------------ */
/* 动作                                                                */
/* ------------------------------------------------------------------ */

let lastActivity = null;

export function getLastActivity() {
  return lastActivity;
}

function pushActivity(user, text, kind) {
  const entry = { id: uid('a'), at: Date.now(), user, text, kind };
  state.activity.unshift(entry);
  state.activity = state.activity.slice(0, 40);
  lastActivity = entry;
}

export function switchUser(userId) {
  const s = getState();
  if (!s.users[userId]) return;
  s.currentUserId = userId;
  emit();
}

export function setTheme(theme) {
  const s = getState();
  s.preferences.theme = theme;
  emit();
}

export function toggleSupport(debateId, postId) {
  const post = getPost(debateId, postId);
  if (!post) return;
  post.supports = (post.supports || 0) + 1;
  emit();
}

export function addEvidence(debateId, postId, evidence) {
  const post = getPost(debateId, postId);
  if (!post) return;
  post.evidence = [...(post.evidence || []), { id: uid('e'), ...evidence }];
  emit();
}

export function addPost(debateId, payload) {
  const debate = getDebate(debateId);
  if (!debate) return null;
  const post = {
    id: uid('p'),
    side: payload.side,
    author: state.currentUserId,
    type: payload.type || 'claim',
    createdAt: Date.now(),
    title: payload.title,
    body: payload.body,
    evidence: payload.evidence || [],
    supports: 0,
    target: payload.target || null,
    quote: payload.quote || null,
  };
  debate.posts.push(post);
  const verb = { claim: '发起了一个论点', rebuttal: '发布了一段反驳', challenge: '提出了质询', clarification: '发布了一条澄清', concession: '做了让步' }[post.type] || '发言';
  pushActivity(state.currentUserId, `在《${debate.motion}》${verb}`, 'reply');
  emit();
  return post;
}

export function createDebate(payload) {
  const stance = payload.stance || 'none';
  const me = state.currentUserId;
  const debate = {
    id: uid('d'),
    motion: payload.motion,
    premise: payload.premise || '',
    tags: payload.tags || [],
    status: 'live',
    viewerSide: stance,
    sides: {
      pro: stance === 'pro' ? [me] : [],
      con: stance === 'con' ? [me] : [],
    },
    startedDaysAgo: 0,
    createdAt: Date.now(),
    posts: [],
  };
  state.debates.unshift(debate);
  pushActivity(me, `发起了新议题《${debate.motion}》`, 'create');
  emit();
  navigateTo(debate.id);
  return debate;
}

/** 由 app 注入导航函数，避免 store 依赖路由模块造成循环引用 */
let navigateTo = () => {};
export function setNavigator(fn) {
  navigateTo = fn;
}

/**
 * 提交谬误指控。
 * payload: { debateId, postId, fallacyId, quote, reason, side }
 */
export function addFlag(payload) {
  const debate = getDebate(payload.debateId);
  if (!debate) return null;
  const target = getPost(payload.debateId, payload.postId);
  if (!target) return null;

  const flag = {
    id: uid('flg'),
    debateId: payload.debateId,
    targetPostId: payload.postId,
    targetSide: target.side,
    byUser: state.currentUserId,
    fallacyId: payload.fallacyId,
    severity: FALLACY_INDEX[payload.fallacyId]?.severity || 'medium',
    status: 'challenged',
    quote: payload.quote,
    reason: payload.reason,
    supports: 0,
    createdAt: Date.now(),
    responderNote: '',
    statusAt: Date.now(),
  };
  state.flags.unshift(flag);
  const fallacy = FALLACY_INDEX[payload.fallacyId];
  pushActivity(state.currentUserId, `在《${debate.motion}》指出了一条「${fallacy?.name || '谬误'}」`, 'flag');
  emit();
  return flag;
}

export function respondToFlag(flagId, status, note = '') {
  const flag = state.flags.find((f) => f.id === flagId);
  if (!flag) return;
  flag.status = status;
  flag.responderNote = note;
  flag.statusAt = Date.now();
  const debate = getDebate(flag.debateId);
  const verb = { answered: '进行了回应', conceded: '承认了指控', disputed: '提出异议' }[status] || '处理了指控';
  pushActivity(state.currentUserId, `在《${debate?.motion || '议题'}》${verb}`, 'respond');
  emit();
}

export function supportFlag(flagId) {
  const flag = state.flags.find((f) => f.id === flagId);
  if (!flag) return;
  flag.supports = (flag.supports || 0) + 1;
  emit();
}

export function resetAll() {
  state = seedState();
  lastActivity = null;
  emit();
}

export function isSeededDemo() {
  try {
    return !localStorage.getItem(STORAGE_KEY);
  } catch {
    return true;
  }
}

export { SEED_NOW, FALLACIES, STEPS, STEP_INDEX, FALLACY_INDEX, stepCount };
/* 兼容旧命名 */
export const CATEGORIES = STEPS;
export const CATEGORY_INDEX = STEP_INDEX;
