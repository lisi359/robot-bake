// One Image: A Friendly Robot Trying to Bake Bread — writes the entry
// picture to /output/entry.png.
//
// The picture (entry.jpg, 1024x1024 JPEG) ships in this repository beside
// this file: a tiny flour-dusted kitchen robot proudly holding up a
// hilariously lopsided sourdough loaf. The gate accepts a whole PNG or JPEG
// at /output/entry.png, so the program copies the shipped JPEG bytes there.
import { copyFileSync, mkdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const source = join(here, "entry.jpg");

// Refuse to write anything but a whole JPEG under the gate's 1 MiB cap.
const bytes = readFileSync(source);
const isJpeg = bytes.length > 4 && bytes[0] === 0xff && bytes[1] === 0xd8
  && bytes[bytes.length - 2] === 0xff && bytes[bytes.length - 1] === 0xd9;
if (!isJpeg || bytes.length > 1_048_576) {
  throw new Error(`entry.jpg is not a valid JPEG under 1 MiB (${bytes.length} bytes)`);
}

// The gate also wants exactly 1024x1024: read the size from the JPEG's
// start-of-frame segment instead of trusting the shipped file's name.
function jpegSize(buf: Buffer): { width: number; height: number } {
  let i = 2;
  while (i + 9 < buf.length) {
    if (buf[i] !== 0xff) break;
    const marker = buf[i + 1];
    const length = buf.readUInt16BE(i + 2);
    if (marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc) {
      return { height: buf.readUInt16BE(i + 5), width: buf.readUInt16BE(i + 7) };
    }
    i += 2 + length;
  }
  throw new Error("entry.jpg has no JPEG start-of-frame segment");
}
const { width, height } = jpegSize(bytes);
if (width !== 1024 || height !== 1024) {
  throw new Error(`entry.jpg is ${width}x${height}, not the gate's 1024x1024`);
}

let target = "/output/entry.png";
try {
  mkdirSync("/output", { recursive: true });
  copyFileSync(source, target);
} catch {
  // Local runs without a writable /output fall back to ./output/entry.png.
  target = join(process.cwd(), "output", "entry.png");
  mkdirSync(dirname(target), { recursive: true });
  copyFileSync(source, target);
}
console.log(`wrote ${target}`);
