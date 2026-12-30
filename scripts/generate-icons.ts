import fs from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";

const SRC = path.resolve(process.cwd(), "content/assets/identity/avatar.jpg");

async function makeRoundedIcon(size: number, radiusRatio: number): Promise<Buffer> {
  const r = Math.round(size * radiusRatio);
  const mask = Buffer.from(
    `<svg width="${size}" height="${size}"><rect x="0" y="0" width="${size}" height="${size}" rx="${r}" ry="${r}" fill="#fff"/></svg>`,
  );
  return sharp(SRC)
    .resize(size, size, { fit: "cover" })
    .composite([{ input: mask, blend: "dest-in" }])
    .png()
    .toBuffer();
}

function wrapPngAsIco(pngBuf: Buffer, size: number): Buffer {
  const header = Buffer.alloc(6);
  header.writeUInt16LE(0, 0);
  header.writeUInt16LE(1, 2);
  header.writeUInt16LE(1, 4);

  const entry = Buffer.alloc(16);
  entry.writeUInt8(size === 256 ? 0 : size, 0);
  entry.writeUInt8(size === 256 ? 0 : size, 1);
  entry.writeUInt8(0, 2);
  entry.writeUInt8(0, 3);
  entry.writeUInt16LE(1, 4);
  entry.writeUInt16LE(32, 6);
  entry.writeUInt32LE(pngBuf.length, 8);
  entry.writeUInt32LE(22, 12);

  return Buffer.concat([header, entry, pngBuf]);
}

async function main() {
  const [png32, png64, png180, png192, png512] = await Promise.all([
    makeRoundedIcon(32, 0.28),
    makeRoundedIcon(64, 0.28),
    makeRoundedIcon(180, 0.22),
    makeRoundedIcon(192, 0.22),
    makeRoundedIcon(512, 0.22),
  ]);

  await fs.mkdir(path.resolve(process.cwd(), "public/icons"), { recursive: true });
  await Promise.all([
    fs.writeFile(path.resolve(process.cwd(), "public/favicon.ico"), wrapPngAsIco(png32, 32)),
    fs.writeFile(path.resolve(process.cwd(), "public/favicon.png"), png64),
    fs.writeFile(path.resolve(process.cwd(), "public/apple-touch-icon.png"), png180),
    fs.writeFile(path.resolve(process.cwd(), "public/icons/icon-192.png"), png192),
    fs.writeFile(path.resolve(process.cwd(), "public/icons/icon-512.png"), png512),
  ]);

  console.log("Generated favicon.ico, favicon.png, apple-touch-icon.png, icon-192.png, icon-512.png");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
