#!/usr/bin/env node
/**
 * Utility: Slice 2x2 Hero Portrait Sheets (`raw_sheets/*.png`) into individual
 * `./public/assets/heroes/{id}.png` (or `{id}_true.png`) files.
 *
 * Naming conventions supported in `raw_sheets/`:
 *  - Explicit IDs: `1_2_3_4.png` or `1-2-3-4_true.png`
 *  - Range start:  `sheet_01.png` -> outputs `1.png, 2.png, 3.png, 4.png`
 *                  `sheet_02.png` -> outputs `5.png, 6.png, 7.png, 8.png`
 *                  `sheet_01_true.png` -> outputs `1_true.png .. 4_true.png`
 *
 * Uses `sharp` if available; otherwise falls back to a built-in zero-dependency
 * pure Node.js (`node:zlib`) RGBA/RGB PNG 2x2 slicer.
 */
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const RAW_DIR = path.join(ROOT, 'raw_sheets');
const OUT_DIR = path.join(ROOT, 'public', 'assets', 'heroes');

function resolveTargetIds(filename) {
  const base = path.basename(filename, path.extname(filename));
  const isTrue = /_true$/i.test(base);
  const clean = base.replace(/_true$/i, '');

  const fourIds = clean.match(/^(\d+)[_-](\d+)[_-](\d+)[_-](\d+)$/);
  if (fourIds) {
    return fourIds.slice(1, 5).map((n) => `${Number(n)}${isTrue ? '_true' : ''}`);
  }

  const sheetIdx = clean.match(/(\d+)$/);
  if (sheetIdx) {
    const idx = Math.max(1, Number(sheetIdx[1]));
    const startId = (idx - 1) * 4 + 1;
    return [0, 1, 2, 3].map((k) => `${startId + k}${isTrue ? '_true' : ''}`);
  }

  return null;
}

// ---- Pure Node PNG CRC32 & Chunk Helpers (fallback when `sharp` is absent) ----
const CRC_TABLE = new Uint32Array(256);
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  CRC_TABLE[n] = c >>> 0;
}

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function makeChunk(type, data) {
  const typeBuf = Buffer.from(type, 'ascii');
  const lenBuf = Buffer.alloc(4);
  lenBuf.writeUInt32BE(data.length, 0);
  const crcBuf = Buffer.alloc(4);
  crc32(Buffer.concat([typeBuf, data]));
  crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([lenBuf, typeBuf, data, crcBuf]);
}

function paeth(a, b, c) {
  const p = a + b - c;
  const pa = Math.abs(p - a);
  const pb = Math.abs(p - b);
  const pc = Math.abs(p - c);
  if (pa <= pb && pa <= pc) return a;
  return pb <= pc ? b : c;
}

function decodePngPure(buf) {
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  if (!buf.subarray(0, 8).equals(sig)) throw new Error('Not a valid PNG file');
  let offset = 8;
  let width = 0;
  let height = 0;
  let colorType = 6;
  const idatParts = [];

  while (offset < buf.length) {
    const len = buf.readUInt32BE(offset);
    const type = buf.subarray(offset + 4, offset + 8).toString('ascii');
    const data = buf.subarray(offset + 8, offset + 8 + len);
    offset += 12 + len;
    if (type === 'IHDR') {
      width = data.readUInt32BE(0);
      height = data.readUInt32BE(4);
      const bitDepth = data[8];
      colorType = data[9];
      if (bitDepth !== 8 || (colorType !== 6 && colorType !== 2)) {
        throw new Error(`Unsupported PNG format (bitDepth=${bitDepth}, colorType=${colorType}); install sharp for indexed PNGs.`);
      }
    } else if (type === 'IDAT') {
      idatParts.push(data);
    } else if (type === 'IEND') {
      break;
    }
  }

  const bpp = colorType === 6 ? 4 : 3;
  const stride = width * bpp;
  const raw = zlib.inflateSync(Buffer.concat(idatParts));
  const pixels = Buffer.alloc(height * stride);

  for (let y = 0; y < height; y++) {
    const filter = raw[y * (stride + 1)];
    const srcStart = y * (stride + 1) + 1;
    const dstStart = y * stride;
    for (let x = 0; x < stride; x++) {
      const byte = raw[srcStart + x];
      const left = x >= bpp ? pixels[dstStart + x - bpp] : 0;
      const up = y > 0 ? pixels[dstStart - stride + x] : 0;
      const upLeft = y > 0 && x >= bpp ? pixels[dstStart - stride + x - bpp] : 0;
      let val = byte;
      if (filter === 1) val = (byte + left) & 0xff;
      else if (filter === 2) val = (byte + up) & 0xff;
      else if (filter === 3) val = (byte + ((left + up) >> 1)) & 0xff;
      else if (filter === 4) val = (byte + paeth(left, up, upLeft)) & 0xff;
      pixels[dstStart + x] = val;
    }
  }

  return { width, height, bpp, colorType, pixels };
}

function encodePngPure(width, height, bpp, colorType, cropPixels) {
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8;
  ihdr[9] = colorType;
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const stride = width * bpp;
  const raw = Buffer.alloc(height * (stride + 1));
  for (let y = 0; y < height; y++) {
    raw[y * (stride + 1)] = 0; // Filter type 0 (None)
    cropPixels.copy(raw, y * (stride + 1) + 1, y * stride, (y + 1) * stride);
  }
  const compressed = zlib.deflateSync(raw, { level: 9 });
  return Buffer.concat([
    sig,
    makeChunk('IHDR', ihdr),
    makeChunk('IDAT', compressed),
    makeChunk('IEND', Buffer.alloc(0)),
  ]);
}

async function loadSharpOptional() {
  try {
    const mod = await import('sharp');
    return mod.default || mod;
  } catch {
    return null;
  }
}

async function main() {
  fs.mkdirSync(RAW_DIR, { recursive: true });
  fs.mkdirSync(OUT_DIR, { recursive: true });

  const files = fs
    .readdirSync(RAW_DIR)
    .filter((f) => /\.(png|jpg|jpeg|webp)$/i.test(f))
    .sort();

  if (files.length === 0) {
    console.log(
      `[slice:art] Folder raw_sheets/ is ready (0 sheets queued). Existing portraits in public/assets/heroes/: ${
        fs.readdirSync(OUT_DIR).filter((f) => f.endsWith('.png')).length
      } files.`,
    );
    return;
  }

  const sharp = await loadSharpOptional();
  let slicedCount = 0;

  for (const file of files) {
    const ids = resolveTargetIds(file);
    if (!ids) {
      console.warn(`[slice:art] Skipping "${file}" (could not infer 4 hero IDs from filename).`);
      continue;
    }
    const fullPath = path.join(RAW_DIR, file);

    if (sharp) {
      const meta = await sharp(fullPath).metadata();
      const halfW = Math.floor((meta.width || 0) / 2);
      const halfH = Math.floor((meta.height || 0) / 2);
      const quadrants = [
        { left: 0, top: 0 },
        { left: halfW, top: 0 },
        { left: 0, top: halfH },
        { left: halfW, top: halfH },
      ];
      for (let i = 0; i < 4; i++) {
        const outFile = path.join(OUT_DIR, `${ids[i]}.png`);
        await sharp(fullPath)
          .extract({ left: quadrants[i].left, top: quadrants[i].top, width: halfW, height: halfH })
          .png()
          .toFile(outFile);
        slicedCount++;
      }
    } else {
      const buf = fs.readFileSync(fullPath);
      const img = decodePngPure(buf);
      const halfW = Math.floor(img.width / 2);
      const halfH = Math.floor(img.height / 2);
      const quadrants = [
        [0, 0],
        [halfW, 0],
        [0, halfH],
        [halfW, halfH],
      ];
      for (let i = 0; i < 4; i++) {
        const [qx, qy] = quadrants[i];
        const crop = Buffer.alloc(halfH * halfW * img.bpp);
        for (let row = 0; row < halfH; row++) {
          const srcStart = ((qy + row) * img.width + qx) * img.bpp;
          img.pixels.copy(crop, row * halfW * img.bpp, srcStart, srcStart + halfW * img.bpp);
        }
        const outPng = encodePngPure(halfW, halfH, img.bpp, img.colorType, crop);
        fs.writeFileSync(path.join(OUT_DIR, `${ids[i]}.png`), outPng);
        slicedCount++;
      }
    }
    console.log(`[slice:art] Sliced ${file} -> ${ids.map((x) => `${x}.png`).join(', ')}`);
  }

  console.log(`[slice:art] Done! Exported ${slicedCount} portraits into public/assets/heroes/.`);
}

main().catch((err) => {
  console.error('[slice:art] Error:', err);
  process.exit(1);
});
