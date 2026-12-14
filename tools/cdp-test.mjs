/**
 * 用 Chrome DevTools Protocol 驱动无头浏览器：
 *  1. 打开应用与深链
 *  2. 在真实 DOM 上点击「指出谬误」，确认弹层打开
 *  3. 选择谬误、填理由、提交，确认状态写入并出现在辩论室
 *  4. 逐页截图（桌面 / 手机）
 *
 * 用法：node tools/cdp-test.mjs
 * 前置：无头 Edge 以 --remote-debugging-port=9222 启动。
 */
import { writeFileSync, mkdirSync } from 'node:fs';
import { MiniWebSocket, fetchJson } from './mini-ws.mjs';

const BASE = 'http://127.0.0.1:4321';
const CDP_PORT = 9222;
const OUT = '.preview/cdp';
mkdirSync(OUT, { recursive: true });

const list = () => fetchJson(`http://127.0.0.1:${CDP_PORT}/json/list`);

class Cdp {
  constructor(ws) {
    this.ws = ws;
    this.id = 0;
    this.pending = new Map();
    ws.on('message', (text) => {
      const msg = JSON.parse(text);
      if (msg.id && this.pending.has(msg.id)) {
        const { resolve, reject } = this.pending.get(msg.id);
        this.pending.delete(msg.id);
        if (msg.error) reject(new Error(msg.error.message));
        else resolve(msg.result);
      }
    });
  }
  static async open(wsUrl) {
    const ws = await MiniWebSocket.connect(wsUrl);
    return new Cdp(ws);
  }
  send(method, params = {}) {
    return new Promise((resolve, reject) => {
      const id = ++this.id;
      this.pending.set(id, { resolve, reject });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }
  async eval(expression) {
    const result = await this.send('Runtime.evaluate', {
      expression,
      awaitPromise: true,
      returnByValue: true,
    });
    if (result.exceptionDetails) {
      throw new Error(result.exceptionDetails.exception?.description || 'evaluate failed');
    }
    return result.result.value;
  }
  async goto(url) {
    await this.send('Page.navigate', { url });
    await new Promise((r) => setTimeout(r, 1500));
  }
  async shot(file) {
    const { data } = await this.send('Page.captureScreenshot', { format: 'png' });
    writeFileSync(file, Buffer.from(data, 'base64'));
    console.log(`  📸 ${file}`);
  }
  close() { this.ws.close(); }
}

const wait = (ms) => new Promise((r) => setTimeout(r, ms));

let failures = 0;
const check = (name, ok, extra = '') => {
  console.log(`${ok ? '  ✓' : '  ✗'} ${name}${extra ? ` — ${extra}` : ''}`);
  if (!ok) failures += 1;
};

/* ------------------------------------------------------------------ */

const targets = await list();
const target = targets.find((t) => t.type === 'page');
if (!target) {
  console.error('没有可用的页面目标，请先启动带 --remote-debugging-port=9222 的无头 Edge');
  process.exit(1);
}

const cdp = await Cdp.open(target.webSocketDebuggerUrl);
await cdp.send('Page.enable');
await cdp.send('Runtime.enable');
await cdp.send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false });

/** 清空本地数据，保证每次端到端测试从同一份演示数据出发 */
async function resetStorage() {
  await cdp.goto(BASE + '/');
  await cdp.eval(`localStorage.clear(); 'cleared'`);
  await cdp.goto(BASE + '/');
}

console.log('\n论衡 · 真实浏览器交互测试\n');
await resetStorage();

/* 1. 首页与导航 */
console.log('[首页]');
await cdp.goto(BASE + '/');
await cdp.eval('window.scrollTo(0,0)');
const homeOk = await cdp.eval(`document.querySelectorAll('.debate-card').length`);
check('首页渲染出议题卡', homeOk >= 3, `${homeOk} 张`);
await cdp.shot(`${OUT}/01-home.png`);

/* 2. 进入辩论室 */
console.log('\n[辩论室]');
await cdp.goto(BASE + '/#/debate/d_ai_jobs');
const postCount = await cdp.eval(`document.querySelectorAll('.post').length`);
check('发言卡渲染', postCount >= 8, `${postCount} 张`);
const flagBtns = await cdp.eval(`document.querySelectorAll('[data-lh="open-flag"]').length`);
check('每条发言都有「指出谬误」入口', flagBtns >= postCount, `${flagBtns} 个`);

/* 3. 打开指控弹层（真实点击） */
console.log('\n[谬误指控]');
await cdp.eval(`document.querySelector('#post-p2 [data-lh="open-flag"]').click(); 'clicked'`);
await wait(500);
const sheetOpen = await cdp.eval(`!!document.querySelector('.sheet-backdrop .sheet')`);
check('点击后弹层打开', sheetOpen === true);
const anchors = await cdp.eval(`document.querySelectorAll('.anchor-block .sentence').length`);
check('弹层拆出可锚定的句子', anchors >= 2, `${anchors} 句`);

await cdp.shot(`${OUT}/02-flag-sheet-empty.png`);

/* 4. 锚定 + 选谬误 + 填理由 + 提交 */
await cdp.eval(`document.querySelectorAll('.anchor-block .sentence')[0].click(); 'anchor'`);
await wait(300);
await cdp.eval(`document.querySelector('[data-fallacy="false-dilemma"]').click(); 'fallacy'`);
await wait(300);
const submitEnabled = await cdp.eval(`!document.querySelector('[data-role="submit-flag"]').disabled`);
check('锚定并选择谬误后提交按钮可用', submitEnabled === true);
await cdp.eval(`(() => {
  const t = document.querySelector('[data-role="reason-input"]');
  t.value = '把「任务被工具接管」与「岗位消失」压成了同一个结论，缺少中间推导。';
  t.dispatchEvent(new Event('input', { bubbles: true }));
  return 'typed';
})()`);
await cdp.shot(`${OUT}/03-flag-sheet-filled.png`);

const before = await cdp.eval(`document.querySelectorAll('.flag-item').length`);
await cdp.eval(`document.querySelector('[data-role="submit-flag"]').click(); 'submit'`);
await wait(700);
const after = await cdp.eval(`document.querySelectorAll('.flag-item').length`);
check('提交后指控出现在对应发言下', after === before + 1, `${before} → ${after}`);
const toastText = await cdp.eval(`document.querySelector('.toast')?.textContent || ''`);
check('出现提交成功提示', toastText.includes('已提交'), toastText.trim());

/* 5. 切换身份 → 被指控方回应 */
console.log('\n[切换身份与回应]');
await cdp.eval(`document.querySelector('[data-action="open-identity"]').click(); 'identity'`);
await wait(400);
const identityOpen = await cdp.eval(`document.querySelectorAll('[data-user]').length`);
check('身份切换器打开', identityOpen >= 5, `${identityOpen} 个身份`);
await cdp.eval(`document.querySelector('[data-user="u_lin"]').click(); 'switch'`);
await wait(600);
const nowLin = await cdp.eval(`(() => { const b = document.querySelector('.header-actions .btn:not(.mobile-only)'); return b ? b.textContent.replace(/\\s+/g, '') : ''; })()`);
check('已切换为林一舟', nowLin.includes('林一舟'), nowLin);

const respondBtn = await cdp.eval(`!!document.querySelector('[data-lh="open-respond"]:not([disabled])')`);
check('被指控方可见「回应」按钮', respondBtn === true);
if (respondBtn) {
  await cdp.eval(`document.querySelector('[data-lh="open-respond"]:not([disabled])').click(); 'open'`);
  await wait(400);
  await cdp.eval(`document.querySelector('[data-role="respond-seg"] [data-status="conceded"]').click(); 'conceded'`);
  await cdp.eval(`(() => { const t = document.querySelector('[data-role="note"]'); t.value = '承认这一处推导缺失，已补在下一段。'; t.dispatchEvent(new Event('input', { bubbles: true })); return 1; })()`);
  await cdp.shot(`${OUT}/04-respond.png`);
  await cdp.eval(`document.querySelector('[data-role="submit-respond"]').click(); 'submit'`);
  await wait(600);
  const conceded = await cdp.eval(`[...document.querySelectorAll('.status-badge')].some(b => b.textContent.includes('已承认'))`);
  check('回应后状态变为「已承认」', conceded === true);
}

/* 6. 发新论点 */
console.log('\n[发表论点]');
await cdp.eval(`document.querySelector('[data-lh="open-composer"]').click(); 'composer'`);
await wait(400);
const composerOpen = await cdp.eval(`!!document.querySelector('.modal [data-role="publish"]')`);
check('发言编辑器打开', composerOpen === true);
if (composerOpen) {
  await cdp.eval(`(() => {
    const t = document.querySelector('[data-role="title"]'); t.value = '测试：入口岗位消失会切断训练路径';
    t.dispatchEvent(new Event('input', { bubbles: true }));
    const b = document.querySelector('[data-role="body"]'); b.value = '如果初级任务不再由新人完成，新人从哪里获得成为高级人力的经验？这是需求弹性无法回答的问题。';
    b.dispatchEvent(new Event('input', { bubbles: true }));
    return 1;
  })()`);
  await cdp.shot(`${OUT}/05-composer.png`);
  const postsBefore = await cdp.eval(`document.querySelectorAll('.post').length`);
  await cdp.eval(`document.querySelector('[data-role="publish"]').click(); 'publish'`);
  await wait(700);
  const postsAfter = await cdp.eval(`document.querySelectorAll('.post').length`);
  check('发布后发言数增加', postsAfter === postsBefore + 1, `${postsBefore} → ${postsAfter}`);
}

/* 7. 移动端布局截图 */
console.log('\n[移动端]');
await cdp.send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
await cdp.goto(BASE + '/#/debate/d_ai_jobs');
await cdp.eval('window.scrollTo(0,0)');
await wait(300);
const overflow = await cdp.eval(`document.documentElement.scrollWidth > document.documentElement.clientWidth + 1`);
check('手机视口无横向溢出', overflow === false, `scrollWidth=${await cdp.eval('document.documentElement.scrollWidth')}`);
await cdp.shot(`${OUT}/06-mobile-debate.png`);
await cdp.goto(BASE + '/');
await cdp.shot(`${OUT}/07-mobile-home.png`);

/* 8. 谬误库与检索 */
await cdp.send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false });
await cdp.goto(BASE + '/#/library');
const cards = await cdp.eval(`document.querySelectorAll('.fallacy-card').length`);
check('谬误库渲染全部条目', cards >= 30, `${cards} 张卡片`);
const ladderSteps = await cdp.eval(`document.querySelectorAll('.ladder__step').length`);
check('五步阶梯导航', ladderSteps === 5, `${ladderSteps} 步`);
const stepSections = await cdp.eval(`document.querySelectorAll('.step-section').length`);
check('按步骤分区', stepSections === 5, `${stepSections} 个区块`);
await cdp.shot(`${OUT}/08-library.png`);

/* 8.1 步骤筛选（局部更新，不重绘整页） */
const scrollBefore = await cdp.eval('window.scrollY');
await cdp.eval(`(() => { const i = [...document.querySelectorAll('.ladder__step')].find((el) => el.dataset.step === 'ethics'); i.click(); return 1; })()`);
await wait(700);
const afterStep = await cdp.eval(`({cards: document.querySelectorAll('.fallacy-card').length, sections: document.querySelectorAll('.step-section').length, hash: location.hash, active: document.querySelector('.ladder__step.is-active')?.dataset.step, scrolled: window.scrollY > 0})`);
check('点击阶梯筛选到伦理', afterStep.sections === 1 && afterStep.cards === 4, `sections=${afterStep.sections} cards=${afterStep.cards}`);
check('阶梯高亮同步', afterStep.active === 'ethics', String(afterStep.active));
check('筛选后滚动到对应步骤', afterStep.scrolled === true);
await cdp.shot(`${OUT}/09-library-ethics.png`);

/* 8.2 即刻搜索（保留步骤条件） */
await cdp.eval(`(() => { const i = document.querySelector('[data-library-search]'); i.value = '引文'; i.dispatchEvent(new Event('input', { bubbles: true })); return 1; })()`);
await wait(400);
const filtered = await cdp.eval(`({cards: document.querySelectorAll('.fallacy-card').length, hash: location.hash, hasQuote: document.body.textContent.includes('歪曲引文')})`);
check('输入即过滤', filtered.cards >= 1 && filtered.cards < 4, `${filtered.cards} 张`);
check('搜索保留步骤筛选', filtered.hash.includes('step=ethics'), filtered.hash);
check('搜索命中伦理条目', filtered.hasQuote === true);
await cdp.shot(`${OUT}/10-library-search.png`);

/* 8.3 详情页与可复制文本 */
await cdp.send('Browser.grantPermissions', {
  origin: BASE,
  permissions: ['clipboardReadWrite', 'clipboardSanitizedWrite'],
}).catch(() => {});
await cdp.goto(BASE + '/#/library/misquote');
const detailOk = await cdp.eval(`({step: document.body.textContent.includes('第 5 步'), check: !!document.querySelector('.check-box'), share: !!document.querySelector('[data-role="share-preview"]')})`);
check('详情页带步骤定位', detailOk.step === true);
check('详情页带自查区', detailOk.check === true);
check('详情页带可复制卡片', detailOk.share === true);
await cdp.shot(`${OUT}/11-fallacy-detail.png`);

const copyResult = await cdp.eval(`(async () => {
  const btn = document.querySelector('[data-lh="copy-fallacy"][data-mode="full"]');
  btn.click();
  await new Promise((r) => setTimeout(r, 350));
  return { toast: document.querySelector('.toast')?.textContent || '', previewLen: (document.querySelector('[data-role="share-preview"]')?.textContent || '').length };
})()`);
check('复制完整版：有反馈或兜底选中', copyResult.toast.includes('已复制') || copyResult.toast.includes('已选中'), copyResult.toast.trim());
check('复制内容非空', copyResult.previewLen > 30, `${copyResult.previewLen} 字`);

const errors = await cdp.eval(`window.__errors ? window.__errors.length : 0`);
check('页面无未捕获异常标记', errors === 0);

cdp.close();
console.log(`\n结果：${failures === 0 ? '全部通过' : `${failures} 项失败`}\n`);
process.exit(failures === 0 ? 0 : 1);
