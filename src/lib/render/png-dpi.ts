/**
 * 给 PNG 写入分辨率（pHYs 块）。
 * 浏览器 canvas 导出的 PNG 不带 DPI，软件会当成 72dpi，4×6 的 1200×1800 图就会显示成 16.7×25 英寸。
 * 写入 300dpi 后，打开即是正确的 4×6 英寸。
 */

/** CRC32（PNG 块校验用） */
const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();

function crc32(bytes: Uint8Array): number {
  let c = 0xffffffff;
  for (const byte of bytes) c = CRC_TABLE[(c ^ byte) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

export async function setPngDpi(png: Blob, dpi: number): Promise<Blob> {
  const src = new Uint8Array(await png.arrayBuffer());
  const view = new DataView(src.buffer);
  // 签名 8 字节 + IHDR 块（4 长度 + 4 类型 + 13 数据 + 4 CRC）= 33 字节
  const ihdrEnd = 8 + 4 + 4 + view.getUint32(8) + 4;

  // 去掉原有的 pHYs（如果有）
  const chunks: Uint8Array[] = [src.subarray(0, ihdrEnd)];
  let pos = ihdrEnd;
  while (pos < src.length) {
    const len = view.getUint32(pos);
    const type = String.fromCharCode(...src.subarray(pos + 4, pos + 8));
    const end = pos + 12 + len;
    if (type !== 'pHYs') chunks.push(src.subarray(pos, end));
    pos = end;
  }

  // pHYs：每米像素数 × 2（X、Y）+ 单位（1 = 米）
  const ppm = Math.round(dpi / 0.0254);
  const phys = new Uint8Array(21);
  const pv = new DataView(phys.buffer);
  pv.setUint32(0, 9);
  phys.set([0x70, 0x48, 0x59, 0x73], 4); // "pHYs"
  pv.setUint32(8, ppm);
  pv.setUint32(12, ppm);
  phys[16] = 1;
  pv.setUint32(17, crc32(phys.subarray(4, 17)));

  return new Blob([chunks[0], phys, ...chunks.slice(1)] as BlobPart[], { type: 'image/png' });
}
