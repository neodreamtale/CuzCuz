/** 生成 iframe 视口模拟页：无头浏览器窗口有最小宽度，用 iframe 才能看到真实的手机布局。 */
import { writeFileSync, mkdirSync } from 'node:fs';
import { resolve } from 'node:path';

const cssHref = 'file:///' + resolve('public/css/styles.css').replace(/\\/g, '/');

const frames = [
  ['m-home.html', 'home.html', 390, 3200],
  ['m-debate-ai.html', 'debate-ai.html', 390, 4200],
  ['m-debate-phone.html', 'debate-phone.html', 390, 3200],
  ['m-library.html', 'library.html', 390, 2600],
  ['m-fallacy.html', 'fallacy-slippery.html', 390, 2600],
  ['m-guide.html', 'guide.html', 390, 2800],
  ['t-debate.html', 'debate-ai.html', 820, 2600],
];

mkdirSync('.preview/frames', { recursive: true });

const page = (src, w, h) => `<!doctype html><html><head><meta charset="utf-8"/>
<link rel="stylesheet" href="${cssHref}"/>
<style>
html,body{margin:0;background:#3a3a3a}
.wrap{padding:16px;display:flex;justify-content:center}
.device{background:#fff;border-radius:24px;overflow:hidden;box-shadow:0 20px 50px rgba(0,0,0,.4)}
iframe{display:block;border:0;background:#f6f3ec}
</style></head>
<body data-theme="light"><div class="wrap"><div class="device">
<iframe src="../${src}" width="${w}" height="${h}" title="${src}"></iframe>
</div></div></body></html>`;

for (const [name, src, w, h] of frames) {
  writeFileSync(`.preview/frames/${name}`, page(src, w, h), 'utf8');
  console.log(`wrote ${name}  ${w}×${h}  <- ${src}`);
}
