import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { createReadStream } from 'node:fs';
import { extname, join, normalize, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

/**
 * 极简零依赖静态服务器。
 * 高保真原型的数据保存在浏览器 localStorage（见 public/js/store.js）。
 * 预留 /api 目录：未来接入 Express + SQLite 时，只需在这里挂载 /api 路由。
 */

const ROOT = resolve(fileURLToPath(new URL('./public', import.meta.url)));
const PORT = Number(process.env.PORT || 4321);
const HOST = process.env.HOST || '127.0.0.1';

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8',
};

const SECURITY_HEADERS = {
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'same-origin',
  'Cache-Control': 'no-cache',
};

function safeJoin(urlPath) {
  const decoded = decodeURIComponent(urlPath.split('?')[0]);
  const candidate = normalize(join(ROOT, decoded === '/' ? 'index.html' : decoded));
  if (candidate !== ROOT && !candidate.startsWith(ROOT + sep)) return null;
  return candidate;
}

async function sendFile(res, path) {
  const info = await stat(path);
  if (info.isDirectory()) return sendFile(res, join(path, 'index.html'));
  const type = MIME[extname(path).toLowerCase()] || 'application/octet-stream';
  res.writeHead(200, { ...SECURITY_HEADERS, 'Content-Type': type });
  createReadStream(path).pipe(res);
}

const server = createServer(async (req, res) => {
  try {
    const url = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);

    if (url.pathname.startsWith('/api/')) {
      // 原型阶段：前端本地持久化。这里返回明确提示，方便后续接入真实后端。
      res.writeHead(501, { ...SECURITY_HEADERS, 'Content-Type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify({
        error: 'not_implemented',
        message: '高保真原型使用浏览器本地持久化；接入 Express + SQLite 后由 /api 提供数据。',
      }));
      return;
    }

    const filePath = safeJoin(url.pathname);
    if (!filePath) {
      res.writeHead(403, SECURITY_HEADERS);
      res.end('Forbidden');
      return;
    }

    try {
      await sendFile(res, filePath);
    } catch {
      // SPA 回退：未知路径交给前端路由
      await sendFile(res, join(ROOT, 'index.html'));
    }
  } catch (error) {
    res.writeHead(500, { ...SECURITY_HEADERS, 'Content-Type': 'text/plain; charset=utf-8' });
    res.end(`Server error: ${error?.message || error}`);
  }
});

server.listen(PORT, HOST, () => {
  console.log(`原型已启动：http://${HOST}:${PORT}`);
  console.log('按 Ctrl+C 停止。');
});
