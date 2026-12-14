/** 静态一致性检查：视图里声明的交互钩子，必须都能被 app.js 的事件委托接住。 */
import { readFileSync } from 'node:fs';

const files = [
  'public/js/app.js',
  'public/js/views/home.js',
  'public/js/views/debate.js',
  'public/js/views/library.js',
  'public/js/views/guide.js',
];
const src = files.map((f) => readFileSync(f, 'utf8')).join('\n');

const pick = (re) => [...new Set([...src.matchAll(re)].map((m) => m[1]))].sort();

const used = pick(/data-lh="([^"]+)"/g);
const handled = pick(/case '([a-z-]+)':/g);
const dataActions = pick(/data-action="([^"]+)"/g);
const handledActions = pick(/action === '([a-z-]+)'/g);

const missing = used.filter((a) => !handled.includes(a));
const unused = handled.filter((a) => !used.includes(a));
const missingActions = dataActions.filter((a) => !handledActions.includes(a));

console.log('data-lh 声明 :', used.join(', ') || '(none)');
console.log('委托分支     :', handled.join(', ') || '(none)');
console.log('data-action  :', dataActions.join(', ') || '(none)');
console.log('');
console.log(missing.length ? `✗ 缺少处理: ${missing.join(', ')}` : '✓ 所有 data-lh 均有处理分支');
console.log(unused.length ? `! 未使用的分支: ${unused.join(', ')}` : '✓ 无多余分支');
console.log(missingActions.length ? `✗ 缺少 data-action 处理: ${missingActions.join(', ')}` : '✓ 所有 data-action 均有处理');

if (missing.length || missingActions.length) process.exit(1);
