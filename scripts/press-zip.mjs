// Packs public/press/* and a fact sheet per language into one ZIP. The files are already compressed, so they are only stored.
import fs from 'node:fs';
import path from 'node:path';
import { crc32 } from 'node:zlib';

export function writeZip(file, entries) {
  const local = [], central = [];
  let offset = 0;
  for (const [name, data] of entries) {
    const id = Buffer.from(name), crc = crc32(data);
    // version 20, UTF-8 names, stored, fixed date 2026-01-01 so the same files always give the same ZIP
    const common = Buffer.alloc(26);
    [[20, 0], [0x0800, 2], [0, 4], [0, 6], [0x5c21, 8]].forEach(([v, at]) => common.writeUInt16LE(v, at));
    common.writeUInt32LE(crc, 10); common.writeUInt32LE(data.length, 14); common.writeUInt32LE(data.length, 18); common.writeUInt16LE(id.length, 22);
    const head = Buffer.concat([Buffer.from([0x50, 0x4b, 3, 4]), common, id]);
    const tail = Buffer.alloc(14); tail.writeUInt32LE(offset, 10);
    central.push(Buffer.concat([Buffer.from([0x50, 0x4b, 1, 2, 20, 0]), common, tail, id]));
    local.push(head, data);
    offset += head.length + data.length;
  }
  const dir = Buffer.concat(central), end = Buffer.alloc(22);
  end.write('PK\x05\x06', 0, 'latin1'); end.writeUInt16LE(entries.length, 8); end.writeUInt16LE(entries.length, 10); end.writeUInt32LE(dir.length, 12); end.writeUInt32LE(offset, 16);
  const zip = Buffer.concat([...local, dir, end]);
  fs.writeFileSync(file, zip);
  return zip.length;
}

export function pressZip(texts) {
  const dir = 'public/press', zip = 'hamstergang-press-kit.zip';
  const files = fs.readdirSync(dir).filter((f) => f !== zip).sort().map((f) => [f, fs.readFileSync(path.join(dir, f))]);
  return writeZip(path.join(dir, zip), [...files, ...texts.map(([name, text]) => [name, Buffer.from('\ufeff' + text.replace(/\n/g, '\r\n'))])].map(([n, d]) => [`hamstergang-press-kit/${n}`, d]));
}
