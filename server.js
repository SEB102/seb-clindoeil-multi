// SEB-CLINDOEIL-MULTI — sert la page et relaie les valeurs 0..127 de la page vers OSC (UDP).
// Le navigateur ne sait pas émettre en UDP : la page parle à ce serveur par WebSocket.
const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const dgram = require('dgram');
const { oscInt } = require('./osc.js');
const { spawn, spawnSync } = require('child_process');

const HTTP_PORT = +(process.env.PORT || 8805);
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript',
  '.wasm': 'application/wasm', '.mp3': 'audio/mpeg', '.task': 'application/octet-stream' };
const udp = dgram.createSocket('udp4');
udp.on('error', e => console.error('UDP :', e.message));

// Sortie MIDI : petit programme CoreMIDI qui crée le port virtuel « SEB-CLINDOEIL »
let midi = null;
function startMidi() {
  if (process.platform !== 'darwin') return;   // Windows / autres : le MIDI passe par le Web MIDI du navigateur (loopMIDI)
  const bin = path.join(__dirname, 'midiout');
  if (!fs.existsSync(bin)) {
    spawnSync('clang', ['-o', bin, path.join(__dirname, 'midiout.c'), '-framework', 'CoreMIDI', '-framework', 'CoreFoundation'],
      { env: { ...process.env, DEVELOPER_DIR: '/Library/Developer/CommandLineTools' } });
  }
  if (!fs.existsSync(bin)) { console.error('MIDI indisponible (compilation de midiout impossible)'); return; }
  midi = spawn(bin, [], { stdio: ['pipe', 'ignore', 'inherit'] });
  midi.on('exit', () => { midi = null; });
  midi.stdin.on('error', () => {});
}
const clampN = (v, a, b) => Math.max(a, Math.min(b, Math.round(+v) || 0));

// Destination par défaut, modifiable depuis la page
let dest = { host: '127.0.0.1', port: 7400, address: '/clindoeil' };
const clamp127 = v => Math.max(0, Math.min(127, Math.round(+v) || 0));

const server = http.createServer((req, res) => {
  let p = decodeURIComponent(req.url.split('?')[0]);
  if (p === '/') p = '/index.html';
  const f = path.join(__dirname, path.normalize(p).replace(/^(\.\.[/\\])+/, ''));
  if (path.dirname(f) !== __dirname) { res.writeHead(404); return res.end(); }
  fs.readFile(f, (err, data) => {
    if (err) { res.writeHead(404); return res.end('introuvable'); }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream' });
    res.end(data);
  });
});

// WebSocket minimal (réception de trames texte du client uniquement)
server.on('upgrade', (req, socket) => {
  if (req.url !== '/ws') return socket.destroy();
  const origin = req.headers.origin;                         // refuse les autres sites web
  if (origin && !/^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin) && origin !== 'https://seb102.github.io') return socket.destroy();
  const key = req.headers['sec-websocket-key'];
  const acc = crypto.createHash('sha1').update(key + '258EAFA5-E914-47DA-95CA-C5AB0DC85B11').digest('base64');
  socket.write('HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: ' + acc + '\r\n\r\n');
  socket.write(frame(JSON.stringify({ type: 'dest', ...dest })));
  let buf = Buffer.alloc(0);
  socket.on('data', d => {
    buf = Buffer.concat([buf, d]);
    for (;;) {
      const m = parseFrame(buf);
      if (!m) break;
      buf = buf.subarray(m.used);
      if (m.opcode === 8) return socket.end();
      if (m.opcode === 9) { socket.write(Buffer.concat([Buffer.from([0x8a, m.payload.length]), m.payload])); continue; }
      if (m.opcode === 1) handle(m.payload.toString('utf8'), socket);
    }
  });
  socket.on('error', () => {});
});

function frame(text) {
  const p = Buffer.from(text);
  return Buffer.concat([Buffer.from([0x81, p.length]), p]);   // messages courts (< 126 octets)
}
function parseFrame(b) {
  if (b.length < 2) return null;
  const opcode = b[0] & 0x0f, masked = !!(b[1] & 0x80);
  let len = b[1] & 0x7f, off = 2;
  if (len === 126) { if (b.length < 4) return null; len = b.readUInt16BE(2); off = 4; }
  else if (len === 127) { if (b.length < 10) return null; len = Number(b.readBigUInt64BE(2)); off = 10; }
  const mask = masked ? b.subarray(off, off + 4) : null;
  if (masked) off += 4;
  if (b.length < off + len) return null;
  const payload = Buffer.from(b.subarray(off, off + len));
  if (mask) for (let i = 0; i < len; i++) payload[i] ^= mask[i & 3];
  return { opcode, payload, used: off + len };
}

function handle(text, socket) {
  let m; try { m = JSON.parse(text); } catch (e) { return; }
  if (m.type === 'v') {
    const v = clamp127(m.v);
    const pl = Number.isInteger(m.p) && m.p >= 1 && m.p <= 16 ? '/' + m.p : '';   // joueur : adresse + /1, /2…
    udp.send(oscInt(dest.address + pl, v), dest.port, dest.host);
  } else if (m.type === 'midi') {
    // kind : 'note' (on/off) ou 'cc' ; canal 1..16
    const ch = clampN(m.ch, 1, 16) - 1, n = clampN(m.n, 0, 127), v = clampN(m.v, 0, 127);
    const st = m.kind === 'cc' ? 0xB0 : (m.on ? 0x90 : 0x80);
    if (midi) midi.stdin.write(`${st | ch} ${n} ${v}\n`);
  } else if (m.type === 'dest') {
    const port = +m.port;
    if (m.host && /^[\w.\-]+$/.test(m.host)) dest.host = m.host;
    if (port >= 1 && port <= 65535) dest.port = port | 0;
    if (typeof m.address === 'string' && /^\/[\x21-\x7e]*$/.test(m.address)) dest.address = m.address;
    console.log('Destination OSC :', dest.host + ':' + dest.port, dest.address);
  }
}

if (require.main === module) {
  startMidi();
  server.listen(HTTP_PORT, '127.0.0.1', () => console.log('SEB-CLINDOEIL-MULTI : http://localhost:' + HTTP_PORT + '/'));
}
process.on('exit', () => { if (midi) midi.kill(); });
module.exports = { server, clamp127, startMidi };
