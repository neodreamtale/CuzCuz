import { MiniWebSocket, fetchJson } from './mini-ws.mjs';
const list = await fetchJson('http://127.0.0.1:9222/json/list');
const page = list.find(t => t.type === 'page');
const ws = await MiniWebSocket.connect(page.webSocketDebuggerUrl);
let id = 0; const pending = new Map();
ws.on('message', (text) => { const m = JSON.parse(text); if (m.id && pending.has(m.id)) { const p = pending.get(m.id); pending.delete(m.id); m.error ? p.reject(new Error(m.error.message)) : p.resolve(m.result); } });
const send = (method, params={}) => new Promise((resolve,reject)=>{ const i=++id; pending.set(i,{resolve,reject}); ws.send(JSON.stringify({id:i,method,params})); });
const ev = async (expression) => { const r = await send('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true}); if (r.exceptionDetails) throw new Error(JSON.stringify(r.exceptionDetails)); return r.result.value; };
await send('Page.navigate',{url:'http://127.0.0.1:4321/#/library'});
await new Promise(r=>setTimeout(r,1500));
// 1) 直接派发 refresh 事件
console.log('dispatch refresh:', await ev(`(() => { document.dispatchEvent(new CustomEvent('lunheng:refresh-library')); return document.querySelectorAll('.fallacy-card').length; })()`));
// 2) 监听 input 事件是否被处理
console.log('event probe:', await ev(`(() => {
  let fired = false;
  document.addEventListener('lunheng:refresh-library', () => { fired = true; }, { once: true });
  const i = document.querySelector('[data-library-search]');
  i.value = '稻草人';
  i.dispatchEvent(new Event('input', { bubbles: true }));
  return { fired, hash: location.hash, cards: document.querySelectorAll('.fallacy-card').length };
})()`));
await new Promise(r=>setTimeout(r,300));
console.log('after 300ms:', await ev(`({cards: document.querySelectorAll('.fallacy-card').length, title: document.querySelector('[data-role=library-count]')?.textContent})`));
// 3) 查看程序内部函数能否手动调用
console.log('manual filter:', await ev(`(async () => { const m = await import('/js/views/library.js'); m.applyLibraryFilter(document, { q: '滑坡' }); return document.querySelectorAll('.fallacy-card').length; })()`));
ws.close();
