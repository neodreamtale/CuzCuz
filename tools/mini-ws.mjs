/**
 * 最小 WebSocket 客户端（仅用于本机 CDP）。
 * Node 20 没有全局 WebSocket，这里用 net 实现握手、掩码与分帧。
 */
import { connect } from 'node:net';
import { createHash, randomBytes } from 'node:crypto';

const GUID = '258EAFA5-E914-47DA-95CA-C5AB0DC85B11';

export class MiniWebSocket {
  constructor(host, port, path) {
    this.host = host;
    this.port = port;
    this.path = path;
    this.socket = null;
    this.buffer = Buffer.alloc(0);
    this.listeners = { open: [], message: [], error: [], close: [] };
    this.closed = false;
  }

  static async connect(url) {
    const match = url.match(/^ws:\/\/([^/:]+):(\d+)(\/.*)$/);
    if (!match) throw new Error(`不支持的 WebSocket 地址: ${url}`);
    const ws = new MiniWebSocket(match[1], Number(match[2]), match[3]);
    await ws._handshake();
    return ws;
  }

  on(type, fn) {
    if (!this.listeners[type]) this.listeners[type] = [];
    this.listeners[type].push(fn);
    return this;
  }

  _emit(type, payload) {
    for (const fn of this.listeners[type] || []) fn(payload);
  }

  _handshake() {
    return new Promise((resolve, reject) => {
      const key = randomBytes(16).toString('base64');
      this.socket = connect(this.port, this.host, () => {
        this.socket.write(
          [
            `GET ${this.path} HTTP/1.1`,
            `Host: ${this.host}:${this.port}`,
            'Upgrade: websocket',
            'Connection: Upgrade',
            `Sec-WebSocket-Key: ${key}`,
            'Sec-WebSocket-Version: 13',
            '',
            '',
          ].join('\r\n'),
        );
      });
      this.socket.on('error', (err) => {
        this._emit('error', err);
        reject(err);
      });
      this.socket.on('close', () => {
        this.closed = true;
        this._emit('close');
      });
      this.socket.on('data', (chunk) => {
        this.buffer = Buffer.concat([this.buffer, chunk]);
        if (!this.upgraded) {
          const text = this.buffer.toString('latin1');
          const end = text.indexOf('\r\n\r\n');
          if (end === -1) return;
          const headers = text.slice(0, end);
          if (!/101/i.test(headers.split('\r\n')[0])) {
            reject(new Error(`WebSocket 握手失败: ${headers.split('\r\n')[0]}`));
            return;
          }
          const accept = headers.match(/sec-websocket-accept:\s*(\S+)/i)?.[1];
          const expected = createHash('sha1').update(key + GUID).digest('base64');
          if (accept !== expected) {
            reject(new Error('WebSocket 握手校验失败'));
            return;
          }
          this.upgraded = true;
          this.buffer = this.buffer.subarray(end + 4);
          this._emit('open');
          resolve();
          if (this.buffer.length) this._parseFrames();
          return;
        }
        this._parseFrames();
      });
    });
  }

  _parseFrames() {
    while (this.buffer.length >= 2) {
      const first = this.buffer[0];
      const second = this.buffer[1];
      const fin = (first & 0x80) !== 0;
      const opcode = first & 0x0f;
      const masked = (second & 0x80) !== 0;
      let len = second & 0x7f;
      let offset = 2;
      if (len === 126) {
        if (this.buffer.length < 4) return;
        len = this.buffer.readUInt16BE(2);
        offset = 4;
      } else if (len === 127) {
        if (this.buffer.length < 10) return;
        len = Number(this.buffer.readBigUInt64BE(2));
        offset = 10;
      }
      const maskOffset = masked ? 4 : 0;
      if (this.buffer.length < offset + maskOffset + len) return;
      const mask = masked ? this.buffer.subarray(offset, offset + 4) : null;
      const payload = Buffer.from(this.buffer.subarray(offset + maskOffset, offset + maskOffset + len));
      if (masked) for (let i = 0; i < payload.length; i += 1) payload[i] ^= mask[i % 4];
      this.buffer = this.buffer.subarray(offset + maskOffset + len);

      if (opcode === 0x8) {
        this._emit('close');
        this.socket.end();
        return;
      }
      if (opcode === 0x9) {
        this._sendFrame(0xa, payload);
        continue;
      }
      if (opcode === 0xa) continue;
      this._fragments = this._fragments || [];
      this._fragments.push(payload);
      if (fin) {
        const message = Buffer.concat(this._fragments).toString('utf8');
        this._fragments = [];
        this._emit('message', message);
      }
    }
  }

  _sendFrame(opcode, payload) {
    const data = Buffer.isBuffer(payload) ? payload : Buffer.from(String(payload), 'utf8');
    const mask = randomBytes(4);
    let header;
    if (data.length < 126) {
      header = Buffer.alloc(2);
      header[1] = 0x80 | data.length;
    } else if (data.length < 65536) {
      header = Buffer.alloc(4);
      header[1] = 0x80 | 126;
      header.writeUInt16BE(data.length, 2);
    } else {
      header = Buffer.alloc(10);
      header[1] = 0x80 | 127;
      header.writeBigUInt64BE(BigInt(data.length), 2);
    }
    header[0] = 0x80 | opcode;
    const masked = Buffer.from(data);
    for (let i = 0; i < masked.length; i += 1) masked[i] ^= mask[i % 4];
    this.socket.write(Buffer.concat([header, mask, masked]));
  }

  send(text) {
    this._sendFrame(0x1, text);
  }

  close() {
    try {
      this._sendFrame(0x8, Buffer.alloc(0));
    } catch {
      /* ignore */
    }
    this.socket.end();
  }
}

export const fetchJson = async (url, init) => {
  const res = await fetch(url, init);
  if (!res.ok) throw new Error(`HTTP ${res.status} ${url}`);
  return res.json();
};
