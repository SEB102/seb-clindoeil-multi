const assert = require('assert');
const dgram = require('dgram');
const crypto = require('crypto');
const net = require('net');
const { oscInt } = require('./osc.js');
const { server, clamp127 } = require('./server.js');

// Encodage OSC : "/a" ,i 127
assert.deepStrictEqual([...oscInt('/a', 127)], [0x2f,0x61,0,0, 0x2c,0x69,0,0, 0,0,0,127]);
assert.strictEqual(oscInt('/clindoeil', 0).length % 4, 0);
assert.strictEqual(clamp127(300), 127); assert.strictEqual(clamp127(-5), 0); assert.strictEqual(clamp127(63.6), 64);

// Bout en bout : WebSocket -> serveur -> UDP
const rx = dgram.createSocket('udp4');
rx.bind(0, '127.0.0.1', () => {
  const udpPort = rx.address().port;
  server.listen(0, '127.0.0.1', () => {
    const sock = net.connect(server.address().port, '127.0.0.1');
    const key = crypto.randomBytes(16).toString('base64');
    sock.write(`GET /ws HTTP/1.1\r\nHost: x\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Key: ${key}\r\nSec-WebSocket-Version: 13\r\n\r\n`);
    const send = obj => {
      const p = Buffer.from(JSON.stringify(obj)), m = crypto.randomBytes(4);
      const x = Buffer.from(p); for (let i = 0; i < x.length; i++) x[i] ^= m[i & 3];
      sock.write(Buffer.concat([Buffer.from([0x81, 0x80 | p.length]), m, x]));
    };
    let opened = false;
    sock.on('data', d => {
      if (opened) return;
      assert.ok(d.toString().startsWith('HTTP/1.1 101'));
      opened = true;
      send({ type: 'dest', host: '127.0.0.1', port: udpPort, address: '/test' });
      setTimeout(() => { send({ type: 'v', v: 0 }); send({ type: 'v', v: 64 }); send({ type: 'v', v: 127 }); }, 100);
    });
    const got = [];
    rx.on('message', msg => {
      assert.ok(msg.subarray(0, 8).equals(Buffer.from('/test\0\0\0')));
      assert.ok(msg.subarray(8, 12).equals(Buffer.from(',i\0\0')));
      got.push(msg.readInt32BE(12));
      if (got.length === 3) {
        assert.deepStrictEqual(got, [0, 64, 127]);
        console.log('OK'); process.exit(0);
      }
    });
    setTimeout(() => { console.error('délai dépassé', got); process.exit(1); }, 3000);
  });
});
