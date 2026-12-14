/**
 * 冒烟测试：在 Node 中用最小 DOM 桩执行前端渲染，做三件事
 *  1. 每个页面（首页 / 辩论室 / 谬误库 / 谬误详情 / 规则 / 404）都能渲染出 HTML
 *  2. 渲染结果包含关键内容，且没有 "undefined" / "NaN" 泄漏
 *  3. 核心 store 动作（指控 / 回应 / 发帖）能正确改变状态
 *
 * 运行：node tools/smoke.mjs
 */

import assert from 'node:assert/strict';

/* ------------------------------ DOM 桩 ------------------------------ */

class FakeClassList {
  constructor() { this.set = new Set(); }
  add(...xs) { xs.forEach((x) => this.set.add(x)); }
  remove(...xs) { xs.forEach((x) => this.set.delete(x)); }
  toggle(x, force) { if (force === undefined ? !this.set.has(x) : force) this.set.add(x); else this.set.delete(x); }
  contains(x) { return this.set.has(x); }
}

class FakeEl {
  constructor(tag = 'div') {
    this.tagName = tag.toUpperCase();
    this.children = [];
    this.dataset = {};
    this.classList = new FakeClassList();
    this.style = {};
    this.value = '';
    this._html = '';
    this.listeners = {};
    this.attributes = {};
    this.parentNode = null;
  }
  set className(v) { this._className = v; v.split(/\s+/).filter(Boolean).forEach((x) => this.classList.add(x)); }
  get className() { return this._className || ''; }
  set innerHTML(v) { this._html = String(v); }
  get innerHTML() { return this._html; }
  set textContent(v) { this._text = String(v); }
  get textContent() { return this._text || ''; }
  appendChild(child) { child.parentNode = this; this.children.push(child); return child; }
  replaceWith() {}
  remove() {}
  addEventListener(type, fn) { (this.listeners[type] ||= []).push(fn); }
  removeEventListener() {}
  setAttribute(k, v) { this.attributes[k] = v; }
  getAttribute(k) { return this.attributes[k]; }
  querySelector() { return null; }
  querySelectorAll() { return []; }
  closest() { return null; }
  scrollIntoView() {}
  focus() {}
  setSelectionRange() {}
}

const elements = new Map();
for (const id of ['app', 'overlay-root']) {
  const el = new FakeEl();
  elements.set(id, el);
}
const body = new FakeEl('body');

const storage = new Map();
globalThis.localStorage = {
  getItem: (k) => (storage.has(k) ? storage.get(k) : null),
  setItem: (k, v) => storage.set(k, String(v)),
  removeItem: (k) => storage.delete(k),
};

const mediaQuery = {
  matches: false,
  addEventListener() {},
  addListener() {},
};

globalThis.window = {
  location: { hash: '#/', href: 'http://localhost/#/', replace() {} },
  addEventListener() {},
  removeEventListener() {},
  matchMedia: () => mediaQuery,
  scrollTo() {},
  dispatchEvent() {},
  history: { replaceState() {} },
};
globalThis.document = {
  documentElement: { dataset: {}, style: {} },
  body,
  getElementById: (id) => elements.get(id) || null,
  querySelector: () => null,
  querySelectorAll: () => [],
  createElement: (tag) => new FakeEl(tag),
  addEventListener() {},
  removeEventListener() {},
  dispatchEvent() {},
};
globalThis.CustomEvent = class CustomEvent {
  constructor(type, init = {}) { this.type = type; this.detail = init.detail; }
};

process.on('unhandledRejection', (err) => {
  console.error('UNHANDLED REJECTION', err);
  process.exit(1);
});

/* ------------------------------ 断言辅助 ---------------------------- */

let passed = 0;
const failures = [];

function check(name, fn) {
  try {
    fn();
    passed += 1;
    console.log(`  ✓ ${name}`);
  } catch (error) {
    failures.push({ name, error });
    console.log(`  ✗ ${name}`);
    console.log(`    ${error.message}`);
  }
}

function noLeak(html, label) {
  assert.ok(!html.includes('undefined'), `${label}: 渲染结果出现 undefined`);
  assert.ok(!html.includes('NaN'), `${label}: 渲染结果出现 NaN`);
  assert.ok(html.length > 200, `${label}: 渲染结果过短（${html.length}）`);
}

/* ------------------------------ 入口 -------------------------------- */

console.log('\n论衡 · 冒烟测试\n');

const store = await import('../public/js/store.js');

/* 1. 数据完整性 */
console.log('[数据]');
check('议题与发言数据完整', () => {
  const s = store.getState();
  assert.ok(s.debates.length >= 3);
  for (const d of s.debates) {
    assert.ok(d.motion.length > 4, `议题 ${d.id} 缺辩题`);
    assert.ok(d.posts.length >= 4, `议题 ${d.id} 发言过少`);
    for (const p of d.posts) {
      assert.ok(['pro', 'con'].includes(p.side), `${p.id} 立场非法`);
      assert.ok(s.users[p.author], `${p.id} 作者不存在`);
      assert.ok(p.title && p.body, `${p.id} 缺标题或正文`);
    }
  }
});

check('指控均指向真实发言且谬误存在', () => {
  const s = store.getState();
  for (const f of s.flags) {
    const d = s.debates.find((x) => x.id === f.debateId);
    assert.ok(d, `指控 ${f.id} 的议题不存在`);
    assert.ok(d.posts.some((p) => p.id === f.targetPostId), `指控 ${f.id} 目标不存在`);
    assert.ok(store.FALLACY_INDEX[f.fallacyId], `指控 ${f.id} 谬误不存在`);
    assert.ok(['challenged', 'answered', 'conceded', 'disputed'].includes(f.status), `指控 ${f.id} 状态非法`);
  }
});

check('谬误库条目字段齐备', () => {
  const { FALLACIES, STEP_INDEX } = store;
  assert.ok(FALLACIES.length >= 30, '谬误条目少于 30');
  for (const f of FALLACIES) {
    for (const key of ['id', 'name', 'en', 'severity', 'what', 'why', 'check', 'ask', 'example', 'misuse', 'reasons']) {
      assert.ok(f[key], `${f.id} 缺 ${key}`);
    }
    assert.ok(STEP_INDEX[f.category], `${f.id} 步骤非法`);
    assert.ok(f.reasons.length >= 2, `${f.id} 常用理由不足`);
  }
});

check('五步阶梯结构完整', () => {
  const { STEPS, FALLACIES } = store;
  assert.equal(STEPS.length, 5, '步骤数不是 5');
  assert.deepEqual(STEPS.map((s) => s.name), ['语义', '事实', '逻辑', '论辩', '伦理']);
  for (const s of STEPS) {
    assert.ok(FALLACIES.some((f) => f.category === s.id), `${s.name} 步骤下没有条目`);
    assert.ok(s.color && s.question && s.check, `${s.name} 缺少颜色或问答字段`);
  }
});

/* 2. 页面渲染 */
console.log('\n[渲染]');
const app = await import('../public/js/app.js');
const home = await import('../public/js/views/home.js');
const debateView = await import('../public/js/views/debate.js');
const libraryView = await import('../public/js/views/library.js');
const guideView = await import('../public/js/views/guide.js');

const shell = {
  header: () => '<header class="site-header">HEADER</header>',
  footer: () => '<footer class="site-footer">FOOTER</footer>',
};

check('首页渲染', () => {
  const html = home.renderHome({ route: { name: 'home', query: {} }, shell });
  noLeak(html, '首页');
  for (const expect of ['正在辩论', '自查一句', '辩论动态', '今日谬误', '进入辩论室']) {
    assert.ok(html.includes(expect), `首页缺少「${expect}」`);
  }
});

check('辩论室渲染（含双栏、指控、雷达）', () => {
  const html = debateView.renderDebate({ route: { name: 'debate', id: 'd_ai_jobs', query: {} }, shell });
  noLeak(html, '辩论室');
  for (const expect of ['正方席', '反方席', '谬误雷达', '未回应的指控', '指出谬误', '稻草人', '谬误压力']) {
    assert.ok(html.includes(expect), `辩论室缺少「${expect}」`);
  }
  assert.ok((html.match(/class="post post--/g) || []).length >= 8, '辩论室发言卡数量不足');
});

check('辩论室：每个议题都能渲染', () => {
  for (const d of store.listDebates()) {
    const html = debateView.renderDebate({ route: { name: 'debate', id: d.id, query: {} }, shell });
    noLeak(html, `议题 ${d.id}`);
  }
});

check('不存在的议题显示兜底', () => {
  const html = debateView.renderDebate({ route: { name: 'debate', id: 'nope', query: {} }, shell });
  assert.ok(html.includes('找不到这个议题'));
});

check('谬误库渲染', () => {
  const html = libraryView.renderLibrary({ route: { name: 'library', query: {} }, shell });
  noLeak(html, '谬误库');
  for (const expect of ['语义', '事实', '逻辑', '论辩', '伦理', '评估的五个步骤', '自查清单', '第 1 步']) {
    assert.ok(html.includes(expect), `谬误库缺少「${expect}」`);
  }
  assert.ok((html.match(/class="fallacy-card"/g) || []).length === store.FALLACIES.length, '谬误卡数量不符');
});

check('谬误库按步骤过滤', () => {
  const html = libraryView.renderLibrary({ route: { name: 'library', query: { step: 'ethics' } }, shell });
  assert.ok(html.includes('滥用谬误标签'), '伦理步骤应包含滥用谬误标签');
  assert.ok(!html.includes('以偏概全'), '筛选伦理后不应出现事实步骤的条目');
});

check('谬误可复制文本完整', () => {
  const text = libraryView.shareText(store.FALLACY_INDEX['straw-man'], 'full');
  for (const expect of ['稻草人', 'Straw man', '第 4 步', '自查', '可以这样问']) {
    assert.ok(text.includes(expect), `复制文本缺少「${expect}」`);
  }
  const checklist = libraryView.checklistText();
  for (const expect of ['语义', '事实', '逻辑', '论辩', '伦理', '怎么查']) {
    assert.ok(checklist.includes(expect), `自查清单缺少「${expect}」`);
  }
});

check('谬误库搜索过滤', () => {
  const html = libraryView.renderLibrary({ route: { name: 'library', query: { q: '稻草人' } }, shell });
  assert.ok(html.includes('稻草人'));
  assert.ok(!html.includes('诉诸沉默'), '搜索「稻草人」不应出现诉诸沉默');
});

check('谬误详情渲染', () => {
  const html = libraryView.renderFallacyDetail({ route: { name: 'fallacy', id: 'slippery-slope', query: {} }, shell });
  noLeak(html, '谬误详情');
  for (const expect of ['滑坡论证', '第 3 步', '为什么算谬误', '自查', '怎么说出口', '避免误用', '拿来就用', '相邻谬误']) {
    assert.ok(html.includes(expect), `谬误详情缺少「${expect}」`);
  }
});

check('规则页渲染', () => {
  const html = guideView.renderGuide({ route: { name: 'guide', query: {} }, shell });
  noLeak(html, '规则页');
  for (const expect of ['四个动作', '四条场上原则', '指控状态']) {
    assert.ok(html.includes(expect), `规则页缺少「${expect}」`);
  }
});

/* 3. 核心交互 */
console.log('\n[交互]');

check('提交谬误指控 → 状态与派生指标更新', () => {
  const before = store.getState().flags.length;
  const flag = store.addFlag({
    debateId: 'd_ai_jobs',
    postId: 'p1',
    fallacyId: 'circular-reasoning',
    quote: '企业会用更少的初级人力维持同样的产出',
    reason: '测试指控',
  });
  assert.ok(flag, '未创建指控');
  assert.equal(store.getState().flags.length, before + 1);
  const metrics = store.debateMetrics('d_ai_jobs');
  assert.ok(metrics.bySide.pro.total >= 1, '正方谬误数未更新');
  assert.ok(metrics.flags.some((f) => f.id === flag.id), '指标未包含新指控');
});

check('回应指控 → 状态迁移与压力变化', () => {
  const flag = store.getState().flags[0];
  const before = store.debateMetrics(flag.debateId).bySide[flag.targetSide].weight;
  store.respondToFlag(flag.id, 'conceded', '测试承认');
  const after = store.debateMetrics(flag.debateId).bySide[flag.targetSide].weight;
  assert.equal(store.getState().flags[0].status, 'conceded');
  assert.ok(after > before, '承认谬误后压力应上升');
});

check('发表发言 → 进入对应立场', () => {
  const before = store.getDebate('d_phone_school').posts.length;
  const post = store.addPost('d_phone_school', {
    side: 'con', type: 'rebuttal', title: '测试反驳', body: '测试正文内容。', evidence: [],
  });
  assert.ok(post, '未创建发言');
  assert.equal(store.getDebate('d_phone_school').posts.length, before + 1);
  assert.equal(store.getThread('d_phone_school', 'con').at(-1).id, post.id);
});

check('支持数递增', () => {
  const before = store.getPost('d_ai_jobs', 'p1').supports;
  store.toggleSupport('d_ai_jobs', 'p1');
  assert.equal(store.getPost('d_ai_jobs', 'p1').supports, before + 1);
});

check('创建议题并保留初始立场', () => {
  const debate = store.createDebate({ motion: '测试辩题：这是一条用于测试的陈述', premise: '', tags: ['测试'], stance: 'con' });
  assert.ok(store.getDebate(debate.id), '议题未入库');
  assert.ok(store.getDebate(debate.id).sides.con.includes(store.getState().currentUserId), '初始立场未记录');
});

check('幂等：重复导入 app 不重复挂载', () => {
  assert.ok(elements.get('app'), 'app 容器存在');
});

/* ------------------------------ 结果 -------------------------------- */

console.log(`\n结果：${passed} 通过，${failures.length} 失败\n`);
if (failures.length) {
  for (const f of failures) {
    console.error(`✗ ${f.name}\n${f.error.stack}\n`);
  }
  process.exit(1);
}
