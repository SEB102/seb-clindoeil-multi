// Encodage d'un message OSC 1.0 avec un seul argument entier (int32)
function pad4(buf) {
  const n = (4 - (buf.length % 4)) % 4;
  return Buffer.concat([buf, Buffer.alloc(n)]);
}
function oscInt(address, value) {
  const addr = pad4(Buffer.concat([Buffer.from(address, 'utf8'), Buffer.from([0])]));
  const tags = pad4(Buffer.concat([Buffer.from(',i', 'utf8'), Buffer.from([0])]));
  const arg = Buffer.alloc(4); arg.writeInt32BE(value | 0, 0);
  return Buffer.concat([addr, tags, arg]);
}
module.exports = { oscInt };
