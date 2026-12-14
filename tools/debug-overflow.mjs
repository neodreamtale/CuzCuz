/** 移动端横向溢出检测：生成带诊断脚本的预览页，把越界元素写进标题与固定面板。 */
import { readFileSync, writeFileSync, mkdirSync, readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';

const src = '.preview';
const out = '.preview/dbg';
mkdirSync(out, { recursive: true });

const cssHref = 'file:///' + resolve('public/css/styles.css').replace(/\\/g, '/');

const diagnostic = `
<script>
window.addEventListener('load', () => {
  const vw = document.documentElement.clientWidth;
  const offenders = [];
  document.querySelectorAll('body *').forEach((el) => {
    const r = el.getBoundingClientRect();
    if (r.width > vw + 1 || r.right > vw + 1) {
      const cls = (el.className && el.className.baseVal !== undefined ? el.className.baseVal : el.className) || '';
      offenders.push({ tag: el.tagName, cls: String(cls).split(' ').filter(Boolean).slice(0, 2).join('.'), w: Math.round(r.width), right: Math.round(r.right) });
    }
  });
  offenders.sort((a, b) => b.w - a.w);
  const lines = offenders.slice(0, 10).map((o) => o.tag + '.' + o.cls + '  w=' + o.w + '  R=' + o.right);
  document.title = 'vw=' + vw + ' scrollW=' + document.documentElement.scrollWidth + ' overflowN=' + offenders.length;
  const pre = document.createElement('pre');
  pre.id = 'overflow-report';
  pre.textContent = lines.join('\\n') || 'none';
  pre.style.cssText = 'position:fixed;top:56px;left:0;background:#fff;color:#000;z-index:99999;font:10px/1.4 monospace;white-space:pre-wrap;max-width:100vw;padding:6px;border:1px solid #000';
  document.body.appendChild(pre);
});
</script>`;

const pages = readdirSync(src).filter((f) => f.endsWith('.html') && /^(debate|home|library|fallacy|guide)/.test(f));

for (const f of pages) {
  const full = readFileSync(join(src, f), 'utf8');
  const match = full.match(/<body[^>]*>([\s\S]*)<\/body>/i);
  const body = match ? match[1] : full;
  const html = `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"/>
<meta name="viewport" content="width=device-width, initial-scale=1"/>
<link rel="stylesheet" href="${cssHref}"/>
<style>body{padding-bottom:0!important} .mobile-nav,.site-footer{display:none!important}</style>
</head><body data-theme="light">${body}${diagnostic}</body></html>`;
  writeFileSync(join(out, f), html, 'utf8');
  console.log('wrote', join(out, f));
}
