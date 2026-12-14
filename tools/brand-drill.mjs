import { MiniWebSocket, fetchJson } from './mini-ws.mjs';
import { readFileSync, writeFileSync } from 'node:fs';
const list = await fetchJson('http://127.0.0.1:9222/json/list');
const page = list.find(t => t.type === 'page');
const ws = await MiniWebSocket.connect(page.webSocketDebuggerUrl);
let id = 0; const pending = new Map();
ws.on('message', (text) => { const m = JSON.parse(text); if (m.id && pending.has(m.id)) { const p = pending.get(m.id); pending.delete(m.id); m.error ? p.reject(new Error(m.error.message)) : p.resolve(m.result); } });
const send = (method, params={}) => new Promise((resolve,reject)=>{ const i=++id; pending.set(i,{resolve,reject}); ws.send(JSON.stringify({id:i,method,params})); });
const ev = async (expression) => { const r = await send('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true}); if (r.exceptionDetails) throw new Error(JSON.stringify(r.exceptionDetails)); return r.result.value; };
const cfg = 'public/js/config.js';
const original = readFileSync(cfg, 'utf8');

// 1) 当前配置
await send('Page.navigate',{url:'http://127.0.0.1:4321/'});
await new Promise(r=>setTimeout(r,1200));
const before = await ev(`({ brand: document.querySelector('.brand__name')?.textContent, sub: document.querySelector('.brand__tagline')?.textContent || '', title: document.title, desc: document.querySelector('meta[name=description]')?.content.slice(0,12) })`);
console.log('当前:', JSON.stringify(before));

// 2) 临时改配置：名字与标语
let changed = original.replace("name: '论衡',", "name: '测试名',")
  .replace("tagline: '结构化辩论评估',", "tagline: '',")
  .replace("export const SLOGANS = [];", "export const SLOGANS = ['测试标语，看看会不会生效'];");
writeFileSync(cfg, changed, 'utf8');
await send('Page.navigate',{url:'http://127.0.0.1:4321/'});
await new Promise(r=>setTimeout(r,1500));
const after = await ev(`({ brand: document.querySelector('.brand__name')?.textContent, sub: document.querySelector('.brand__tagline')?.textContent || '', title: document.title, footer: document.querySelector('.site-footer__inner span')?.textContent })`);
console.log('改配置后:', JSON.stringify(after));

// 3) 还原
writeFileSync(cfg, original, 'utf8');
await send('Page.navigate',{url:'http://127.0.0.1:4321/'});
await new Promise(r=>setTimeout(r,1200));
const restored = await ev(`({ brand: document.querySelector('.brand__name')?.textContent, title: document.title })`);
console.log('还原后:', JSON.stringify(restored));
console.log('结果:', before.brand === '论衡' && after.brand === '测试名' && after.sub.includes('测试标语') && after.title.includes('测试名') && restored.brand === '论衡' ? '品牌配置生效' : '品牌配置异常');
ws.close();
