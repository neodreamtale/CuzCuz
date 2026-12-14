/** 生成可独立打开的完整预览页（带样式表），便于人工在浏览器里检查。 */
import { writeFileSync, mkdirSync } from 'node:fs';
import { resolve } from 'node:path';

const store = await import('../public/js/store.js');
const home = await import('../public/js/views/home.js');
const debate = await import('../public/js/views/debate.js');
const library = await import('../public/js/views/library.js');
const guide = await import('../public/js/views/guide.js');

const cssHref = 'file:///' + resolve('public/css/styles.css').replace(/\\/g, '/');

const shell = {
  header: () => `<header class="site-header">
    <a class="brand" href="#/"><span class="brand__mark">论</span><span class="brand__text"><span class="brand__name">论衡</span><span class="brand__tagline">Fallacy-first Debate</span></span></a>
    <nav class="header-nav"><a class="nav-link is-active" href="#/">议题广场</a><a class="nav-link" href="#/library">谬误库</a><a class="nav-link" href="#/guide">辩论规则</a></nav>
    <div class="header-actions"><button class="btn btn--sm">陈屿</button></div>
  </header>`,
  footer: () => '<footer class="site-footer"><div class="site-footer__inner"><span>论衡 · 高保真交互原型</span></div></footer>',
};

const pages = {
  'home.html': home.renderHome({ route: { name: 'home', query: {} }, shell }),
  'debate-ai.html': debate.renderDebate({ route: { name: 'debate', id: 'd_ai_jobs', query: {} }, shell }),
  'debate-phone.html': debate.renderDebate({ route: { name: 'debate', id: 'd_phone_school', query: {} }, shell }),
  'library.html': library.renderLibrary({ route: { name: 'library', query: {} }, shell }),
  'fallacy-slippery.html': library.renderFallacyDetail({ route: { name: 'fallacy', id: 'slippery-slope', query: {} }, shell }),
  'guide.html': guide.renderGuide({ route: { name: 'guide', query: {} }, shell }),
};

const doc = (title, body) => `<!doctype html>
<html lang="zh-CN"><head><meta charset="utf-8"/>
<meta name="viewport" content="width=device-width, initial-scale=1"/>
<title>${title} · 论衡预览</title>
<link rel="stylesheet" href="${cssHref}"/>
</head><body data-theme="light">${body}</body></html>`;

mkdirSync('.preview', { recursive: true });
for (const [file, body] of Object.entries(pages)) {
  const html = doc(file.replace('.html', ''), body);
  writeFileSync(`.preview/${file}`, html, 'utf8');
  console.log(`${file.padEnd(24)} ${String(html.length).padStart(7)} bytes`);
}
console.log('\ncss:', cssHref);
