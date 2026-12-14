/** 生成「谬误指控弹层」的静态预览（真实 DOM 由 app.js 动态构建，这里用于视觉核对）。 */
import { writeFileSync, mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { FALLACIES, CATEGORIES } from '../public/js/fallacies.js';

const cssHref = 'file:///' + resolve('public/css/styles.css').replace(/\\/g, '/');
mkdirSync('.preview', { recursive: true });

const selected = FALLACIES.find((f) => f.id === 'straw-man');
const anchor = '企业购买初级程序员的时间，本质上是在购买四类劳动力：样板代码、简单 CRUD、测试与修修补补。';

const sheet = `
<div class="sheet-backdrop" style="position:static;display:block;padding:28px;background:transparent;backdrop-filter:none">
  <div class="sheet" style="margin:0 auto;max-height:none;border-radius:22px;border:1px solid var(--line);box-shadow:var(--shadow-lg)">
    <div class="sheet__head">
      <div class="sheet__title-wrap">
        <div class="sheet__title"><svg class="icon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M5 21V4"/><path d="M5 4h11l-2 4 2 4H5"/></svg> 指出逻辑谬误</div>
        <p class="sheet__sub">先选中对方原文中的一个片段，再选择谬误类型。指控会显示在对方发言下方，对方可以选择回应、承认或有异议。</p>
      </div>
      <button class="icon-btn"><svg class="icon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M6 6l12 12M18 6L6 18"/></svg></button>
    </div>
    <div class="sheet__body">
      <section class="sheet__col">
        <div class="anchor-pick">
          <div class="anchor-pick__label"><span>① 锚定原文</span><span>4 个可选片段</span></div>
          <div class="anchor-block">
            <button class="sentence">企业购买初级程序员的时间，本质上是在购买四类劳动力：样板代码、简单 CRUD、测试与修修补补。</button>
            <button class="sentence is-active">因此我的判断不是「工程师消失」，而是「初级岗位的数量与定价会被重写」。</button>
            <button class="sentence">企业会用更少的初级人力维持同样的产出，并把节省下来的预算投向能设计系统的高级人力。</button>
            <p class="anchor-block__hint">点击一句原文进行锚定；指控只针对这一句，而不是整条发言——这能避免把「部分有误」说成「全部有误」。</p>
          </div>
        </div>
        <div class="picker-list">
          <div class="picker-search">
            <div class="search-field"><input placeholder="搜索谬误，如：滑坡、因果、稻草人…" value="稻草" /></div>
            <div class="picker-filter">
              <button class="filter-chip is-active">全部 27</button>
              <button class="filter-chip"><i style="background:#c2413a"></i>相关</button>
              <button class="filter-chip"><i style="background:#8a5cc4"></i>预设</button>
              <button class="filter-chip"><i style="background:#2f8f6b"></i>因果</button>
              <button class="filter-chip"><i style="background:#b4771f"></i>证据</button>
              <button class="filter-chip"><i style="background:#2f6f86"></i>语言</button>
              <button class="filter-chip"><i style="background:#5d6478"></i>程序</button>
            </div>
          </div>
          <div class="picker-group">
            <div class="picker-group__label" style="color:#c2413a">相关性谬误 · Relevance</div>
            ${[selected, FALLACIES.find((f) => f.id === 'false-dilemma')].map((f) => `
              <button class="picker-item ${f.id === 'straw-man' ? 'is-active' : ''}">
                <span class="picker-item__dot" style="background:#c2413a"></span>
                <span class="picker-item__main">
                  <span class="picker-item__name">${f.name}<span class="picker-item__en">${f.short}</span></span>
                  <span class="picker-item__what">${f.what}</span>
                  <span class="picker-item__meta"><span class="severity severity--${f.severity}"><i></i>${f.severity === 'high' ? '严重' : '中等'}</span><span class="tiny">${f.reasons.length} 个常用理由</span></span>
                </span>
              </button>`).join('')}
          </div>
        </div>
      </section>
      <section class="sheet__col">
        <div class="detail-pane">
          <div class="detail-pane__scroll">
            <div class="detail-head">
              <div><h3>${selected.name}</h3><span class="detail-head__en">${selected.en} · 相关性谬误</span></div>
              <span class="severity severity--high"><i></i>严重</span>
            </div>
            <div class="verdict-box verdict-box--flag">
              <h5>◎ 为什么算谬误</h5>
              <p>${selected.what}</p>
            </div>
            <div class="verdict-box">
              <h5>✓ 判定要点</h5>
              <p>${selected.why}</p>
            </div>
            <div class="field">
              <div class="field__label"><span>② 常用理由（点选填入）</span><span>可自由修改</span></div>
              <div class="reason-chips">
                ${selected.reasons.map((r, i) => `<button class="reason-chip ${i === 0 ? 'is-active' : ''}">＋${r}</button>`).join('')}
              </div>
            </div>
            <div class="field">
              <div class="field__label"><span>③ 你的说明</span><span>32/240</span></div>
              <textarea rows="3">我的观点被替换成了更极端的版本</textarea>
              <p class="field-hint">◎ 指控是「要求解释」，不是判决。说明里最好包含：对方说了什么、缺了哪一步、补什么才算成立。</p>
            </div>
            <div class="field">
              <div class="field__label"><span>标准例子</span><span>来自谬误库</span></div>
              <div class="example-quote">${selected.example}</div>
            </div>
            <div class="misuse-note"><span>◎</span><span><b>避免误用：</b>${selected.misuse}</span></div>
          </div>
        </div>
      </section>
    </div>
    <div class="sheet__foot">
      <div class="sheet__foot-info">◈ 已锚定 1 个片段 · 同一发言可标注多处</div>
      <button class="btn btn--ghost">取消</button>
      <button class="btn btn--flag">⚑ 提交指控</button>
    </div>
  </div>
</div>`;

const page = (w) => `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"/>
<meta name="viewport" content="width=device-width, initial-scale=1"/>
<link rel="stylesheet" href="${cssHref}"/>
<style>body{padding:0;background:var(--paper)} .frame{padding:0}</style></head>
<body data-theme="light">${sheet}</body></html>`;

writeFileSync('.preview/flag-sheet-desktop.html', page(1440), 'utf8');
console.log('wrote .preview/flag-sheet-desktop.html');
