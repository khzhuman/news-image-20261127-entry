// News-image engine — Friday 27 November 2026 edition.
// Pure Node stdlib (fs, zlib). Draws the whole broadsheet by hand:
// FreeType glyph bitmaps (atlas.dat) blitted 1:1, pictorial scenes drawn
// with primitives, world map from real coastline points. Deterministic:
// no clock, no randomness, no network. Writes entry.png to
// $MAKEFUN_OUTPUT_DIR (or /output).
import * as fs from "node:fs";
import * as path from "node:path";
import { fileURLToPath } from "node:url";
import * as zlib from "node:zlib";
import * as crypto from "node:crypto";
import { PICTURED, BRIEFS, UTC_STRIP, DATE_CHECK, NOT_YET, SOURCES_LINE, REGION_COLORS, EDITION_DATE } from "./data.ts";

const W = 1024;
const H = 1024;
const MARGIN = 20;

// ---------- colours ----------
type RGB = [number, number, number];
const INK: RGB = [26, 26, 26];
const NAVY: RGB = [22, 35, 63];
const NAVY2: RGB = [30, 48, 84];
const CREAM: RGB = [246, 241, 230];
const PAPER: RGB = [255, 255, 255];
const BORDER: RGB = [207, 200, 180];
const GOLD: RGB = [201, 162, 39];
const RED: RGB = [179, 38, 30];
const TEAL: RGB = [0, 121, 107];
const MUTED: RGB = [90, 90, 90];
const SEA: RGB = [188, 214, 232];
const LAND: RGB = [233, 214, 164];
const LANDLINE: RGB = [184, 155, 94];

// ---------- PNG encoder ----------
const CRC_TABLE: number[] = (() => {
  const t: number[] = [];
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t.push(c >>> 0);
  }
  return t;
})();
function crc32(buf: Buffer): number {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type: string, data: Buffer): Buffer {
  const out = Buffer.alloc(12 + data.length);
  out.writeUInt32BE(data.length, 0);
  out.write(type, 4, "ascii");
  data.copy(out, 8);
  out.writeUInt32BE(crc32(Buffer.concat([Buffer.from(type, "ascii"), data])), 8 + data.length);
  return out;
}
function encodePNG(w: number, h: number, rgb: Uint8Array): Buffer {
  const raw = Buffer.alloc(h * (1 + w * 3));
  for (let y = 0; y < h; y++) {
    raw[y * (1 + w * 3)] = 0;
    raw.set(rgb.subarray(y * w * 3, (y + 1) * w * 3), y * (1 + w * 3) + 1);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4);
  ihdr[8] = 8; ihdr[9] = 2; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk("IHDR", ihdr),
    chunk("IDAT", zlib.deflateSync(raw, { level: 9 })),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

// ---------- canvas ----------
class Canvas {
  buf = new Uint8Array(W * H * 3);
  clipX = 0; clipY = 0; clipW = W; clipH = H;
  setClip(x: number, y: number, w: number, h: number): void {
    this.clipX = Math.max(0, Math.round(x)); this.clipY = Math.max(0, Math.round(y));
    this.clipW = Math.round(w); this.clipH = Math.round(h);
  }
  resetClip(): void { this.clipX = 0; this.clipY = 0; this.clipW = W; this.clipH = H; }
  px(x: number, y: number, c: RGB, a = 255): void {
    if (x < this.clipX || y < this.clipY || x >= this.clipX + this.clipW || y >= this.clipY + this.clipH) return;
    if (x < 0 || y < 0 || x >= W || y >= H) return;
    const i = (y * W + x) * 3;
    if (a >= 255) { this.buf[i] = c[0]; this.buf[i + 1] = c[1]; this.buf[i + 2] = c[2]; return; }
    const inv = 255 - a;
    this.buf[i] = (c[0] * a + this.buf[i] * inv) / 255 | 0;
    this.buf[i + 1] = (c[1] * a + this.buf[i + 1] * inv) / 255 | 0;
    this.buf[i + 2] = (c[2] * a + this.buf[i + 2] * inv) / 255 | 0;
  }
  rect(x: number, y: number, w: number, h: number, c: RGB): void {
    x = Math.round(x); y = Math.round(y); w = Math.round(w); h = Math.round(h);
    for (let yy = Math.max(0, y); yy < Math.min(H, y + h); yy++)
      for (let xx = Math.max(0, x); xx < Math.min(W, x + w); xx++) this.px(xx, yy, c);
  }
  vgrad(x: number, y: number, w: number, h: number, c1: RGB, c2: RGB): void {
    for (let yy = 0; yy < h; yy++) {
      const t = h <= 1 ? 0 : yy / (h - 1);
      const c: RGB = [c1[0] + (c2[0] - c1[0]) * t | 0, c1[1] + (c2[1] - c1[1]) * t | 0, c1[2] + (c2[2] - c1[2]) * t | 0];
      this.rect(x, y + yy, w, 1, c);
    }
  }
  circle(cx: number, cy: number, r: number, c: RGB): void {
    cx = Math.round(cx); cy = Math.round(cy); r = Math.round(r);
    for (let yy = cy - r; yy <= cy + r; yy++)
      for (let xx = cx - r; xx <= cx + r; xx++)
        if ((xx - cx) * (xx - cx) + (yy - cy) * (yy - cy) <= r * r) this.px(xx, yy, c);
  }
  ring(cx: number, cy: number, r: number, w: number, c: RGB): void {
    for (let a = 0; a < 360; a += 2) {
      const rad = a * Math.PI / 180;
      for (let k = 0; k < w; k++)
        this.px(Math.round(cx + Math.cos(rad) * (r - k)), Math.round(cy + Math.sin(rad) * (r - k)), c);
    }
  }
  ellipse(cx: number, cy: number, rx: number, ry: number, c: RGB): void {
    for (let yy = Math.round(cy - ry); yy <= Math.round(cy + ry); yy++)
      for (let xx = Math.round(cx - rx); xx <= Math.round(cx + rx); xx++) {
        const dx = (xx - cx) / rx, dy = (yy - cy) / ry;
        if (dx * dx + dy * dy <= 1) this.px(xx, yy, c);
      }
  }
  poly(pts: [number, number][], c: RGB): void {
    // scanline fill
    let minY = Infinity, maxY = -Infinity;
    for (const [, y] of pts) { minY = Math.min(minY, y); maxY = Math.max(maxY, y); }
    for (let y = Math.ceil(minY); y <= Math.floor(maxY); y++) {
      const xs: number[] = [];
      for (let i = 0; i < pts.length; i++) {
        const [x1, y1] = pts[i], [x2, y2] = pts[(i + 1) % pts.length];
        if ((y1 <= y && y2 > y) || (y2 <= y && y1 > y)) xs.push(x1 + (y - y1) * (x2 - x1) / (y2 - y1));
      }
      xs.sort((a, b) => a - b);
      for (let k = 0; k + 1 < xs.length; k += 2)
        this.rect(Math.ceil(xs[k]), y, Math.floor(xs[k + 1]) - Math.ceil(xs[k]), 1, c);
    }
  }
  line(x0: number, y0: number, x1: number, y1: number, w: number, c: RGB): void {
    const dx = x1 - x0, dy = y1 - y0;
    const n = Math.max(1, Math.ceil(Math.hypot(dx, dy)));
    for (let i = 0; i <= n; i++) this.circle(x0 + dx * i / n, y0 + dy * i / n, w / 2, c);
  }
  rrect(x: number, y: number, w: number, h: number, r: number, c: RGB): void {
    this.rect(x + r, y, w - 2 * r, h, c);
    this.rect(x, y + r, w, h - 2 * r, c);
    this.circle(x + r, y + r, r, c); this.circle(x + w - r, y + r, r, c);
    this.circle(x + r, y + h - r, r, c); this.circle(x + w - r, y + h - r, r, c);
  }
}

// ---------- glyph atlas ----------
interface Glyph { x: number; y: number; w: number; h: number; adv: number; ox: number; oy: number }
class Atlas {
  imgW = 0; imgH = 0; data: Buffer = Buffer.alloc(0);
  glyphs = new Map<string, Glyph>();
  metrics = new Map<string, { asc: number; desc: number }>();
  load(file: string): void {
    const buf = fs.readFileSync(file);
    if (buf.subarray(0, 4).toString("ascii") !== "ATL1") throw new Error("bad atlas magic");
    const hlen = buf.readUInt32LE(4);
    const head = JSON.parse(buf.subarray(8, 8 + hlen).toString("utf8"));
    this.imgW = head.imgW; this.imgH = head.imgH;
    this.data = buf.subarray(8 + hlen);
    for (const [k, v] of Object.entries(head.glyphs)) this.glyphs.set(k, v as Glyph);
    for (const [k, v] of Object.entries(head.metrics)) this.metrics.set(k, v as { asc: number; desc: number });
  }
  width(text: string, font: string, size: number): number {
    let w = 0;
    for (const ch of text) {
      const g = this.glyphs.get(`${font}:${size}:${ch.codePointAt(0)}`);
      if (g) w += g.adv;
    }
    return w;
  }
  wrap(text: string, font: string, size: number, maxW: number): string[] {
    const words = text.split(" ");
    const lines: string[] = [];
    let cur = "";
    for (const wd of words) {
      const t = cur ? cur + " " + wd : wd;
      if (this.width(t, font, size) <= maxW || !cur) cur = t;
      else { lines.push(cur); cur = wd; }
    }
    if (cur) lines.push(cur);
    return lines;
  }
  draw(cv: Canvas, x: number, baselineY: number, text: string, font: string, size: number, color: RGB): void {
    const asc = this.metrics.get(`${font}:${size}`)?.asc ?? size;
    let penX = Math.round(x);
    const top = Math.round(baselineY) - asc;
    for (const ch of text) {
      const g = this.glyphs.get(`${font}:${size}:${ch.codePointAt(0)}`);
      if (!g) { penX += size / 3 | 0; continue; }
      for (let yy = 0; yy < g.h; yy++) {
        for (let xx = 0; xx < g.w; xx++) {
          const a = this.data[(g.y + yy) * this.imgW + (g.x + xx)];
          if (a) cv.px(penX + g.ox + xx, top + g.oy + yy, color, a);
        }
      }
      penX += g.adv;
    }
  }
  drawTop(cv: Canvas, x: number, topY: number, text: string, font: string, size: number, color: RGB): void {
    const asc = this.metrics.get(`${font}:${size}`)?.asc ?? size;
    this.draw(cv, x, topY + asc, text, font, size, color);
  }
  drawCenter(cv: Canvas, cx: number, topY: number, text: string, font: string, size: number, color: RGB): void {
    this.drawTop(cv, cx - this.width(text, font, size) / 2, topY, text, font, size, color);
  }
}

// ---------- scenes (pictorial, drawn in code) ----------
function sky(cv: Canvas, x: number, y: number, w: number, h: number, c1: RGB, c2: RGB): void { cv.vgrad(x, y, w, h, c1, c2); }
function sea(cv: Canvas, x: number, y: number, w: number, h: number): void {
  cv.vgrad(x, y, w, h, [38, 84, 124], [18, 52, 84]);
  for (let i = 0; i < 5; i++) cv.line(x + 6, y + 4 + i * (h / 5), x + w - 6, y + 6 + i * (h / 5), 1, [120, 170, 205]);
}
function shipShape(cv: Canvas, x: number, y: number, w: number, h: number, hull: RGB, deck: RGB): void {
  cv.poly([[x, y + h * 0.45], [x + w, y + h * 0.45], [x + w * 0.88, y + h], [x + w * 0.12, y + h]], hull);
  cv.rect(x + w * 0.15, y + h * 0.12, w * 0.7, h * 0.33, deck);
  cv.rect(x + w * 0.3, y, w * 0.4, h * 0.14, deck);
}
function smoke(cv: Canvas, x: number, y: number, s: number): void {
  const g: RGB = [120, 120, 120];
  cv.circle(x, y, s, g); cv.circle(x + s * 0.7, y - s * 0.5, s * 0.8, [150, 150, 150]);
  cv.circle(x - s * 0.6, y - s * 0.7, s * 0.7, [100, 100, 100]);
}
function flagPole(cv: Canvas, x: number, y: number, h: number, c: RGB): void {
  cv.line(x, y, x, y - h, 2, [60, 60, 60]);
  cv.rect(x, y - h, 16, 10, c);
}

function drawScene(cv: Canvas, key: string, x: number, y: number, w: number, h: number): void {
  cv.setClip(x, y, w, h);
  drawSceneInner(cv, key, x, y, w, h);
  cv.resetClip();
}

function drawSceneInner(cv: Canvas, key: string, x: number, y: number, w: number, h: number): void {
  const cx = x + w / 2, cy = y + h / 2;
  switch (key) {
    case "ship": {
      sky(cv, x, y, w, h, [232, 148, 80], [90, 70, 110]);
      cv.circle(x + w * 0.82, y + h * 0.22, Math.max(5, h * 0.12), [255, 220, 150]);
      sea(cv, x, y + h * 0.55, w, h * 0.45);
      shipShape(cv, x + w * 0.08, y + h * 0.42, w * 0.55, h * 0.28, [40, 40, 48], [90, 90, 100]);
      smoke(cv, x + w * 0.58, y + h * 0.3, Math.max(5, h * 0.1));
      cv.circle(x + w * 0.62, y + h * 0.42, Math.max(4, h * 0.09), [255, 140, 40]);
      // grey warship, right
      cv.poly([[x + w * 0.68, y + h * 0.62], [x + w * 0.97, y + h * 0.62], [x + w * 0.9, y + h * 0.8], [x + w * 0.74, y + h * 0.8]], [110, 115, 120]);
      cv.line(x + w * 0.82, y + h * 0.62, x + w * 0.82, y + h * 0.38, 2, [110, 115, 120]);
      break;
    }
    case "summit": {
      sky(cv, x, y, w, h, [240, 228, 200], [210, 190, 160]);
      // flags row
      const cols: RGB[] = [[0, 51, 153], [255, 205, 0], [200, 30, 30], [0, 120, 80], [120, 60, 160]];
      for (let i = 0; i < 5; i++) flagPole(cv, x + w * (0.12 + i * 0.19), y + h * 0.42, h * 0.3, cols[i]);
      cv.rect(x + w * 0.06, y + h * 0.62, w * 0.88, h * 0.2, [122, 84, 52]);
      cv.rect(x + w * 0.06, y + h * 0.58, w * 0.88, h * 0.06, [160, 120, 80]);
      for (let i = 0; i < 5; i++) cv.rect(x + w * (0.12 + i * 0.19) - 6, y + h * 0.84, 12, h * 0.12, [50, 50, 55]);
      break;
    }
    case "storm": {
      sky(cv, x, y, w, h, [70, 85, 105], [140, 150, 165]);
      for (let i = 0; i < 8; i++) cv.line(x + w * (0.08 + i * 0.11), y + h * 0.05, x + w * (0.02 + i * 0.11), y + h * 0.5, 1, [200, 210, 220]);
      // balloon (parade)
      cv.ellipse(cx - w * 0.28, y + h * 0.22, w * 0.08, h * 0.16, [255, 200, 60]);
      cv.line(cx - w * 0.28, y + h * 0.38, cx - w * 0.28, y + h * 0.52, 1, [80, 80, 80]);
      // leaning power pole + sagging line
      cv.line(x + w * 0.78, y + h * 0.95, x + w * 0.72, y + h * 0.35, 3, [60, 55, 50]);
      cv.line(x + w * 0.72, y + h * 0.4, x + w * 0.4, y + h * 0.62, 1, [40, 40, 40]);
      cv.line(x + w * 0.72, y + h * 0.4, x + w * 0.98, y + h * 0.58, 1, [40, 40, 40]);
      cv.rect(x, y + h * 0.88, w, h * 0.12, [90, 110, 130]);
      break;
    }
    case "interview": {
      sky(cv, x, y, w, h, [30, 60, 110], [16, 32, 64]);
      // Black Sea map shape, right
      cv.rect(x + w * 0.58, y + h * 0.18, w * 0.3, h * 0.3, [70, 140, 200]);
      shipShape(cv, x + w * 0.6, y + h * 0.42, w * 0.24, h * 0.16, [200, 200, 200], [150, 150, 150]);
      // desk + microphones
      cv.rect(x + w * 0.08, y + h * 0.68, w * 0.5, h * 0.14, [122, 84, 52]);
      cv.line(x + w * 0.2, y + h * 0.68, x + w * 0.24, y + h * 0.45, 2, [30, 30, 30]);
      cv.circle(x + w * 0.24, y + h * 0.42, Math.max(3, h * 0.06), [20, 20, 20]);
      cv.line(x + w * 0.42, y + h * 0.68, x + w * 0.38, y + h * 0.45, 2, [30, 30, 30]);
      cv.circle(x + w * 0.38, y + h * 0.42, Math.max(3, h * 0.06), [20, 20, 20]);
      break;
    }
    case "gaza": {
      sky(cv, x, y, w, h, [235, 210, 170], [200, 170, 130]);
      const b: RGB = [150, 140, 125];
      cv.rect(x + w * 0.04, y + h * 0.5, w * 0.16, h * 0.5, b);
      cv.rect(x + w * 0.24, y + h * 0.35, w * 0.18, h * 0.65, [130, 120, 105]);
      cv.rect(x + w * 0.46, y + h * 0.55, w * 0.2, h * 0.45, b);
      cv.rect(x + w * 0.7, y + h * 0.42, w * 0.24, h * 0.58, [140, 130, 115]);
      smoke(cv, x + w * 0.33, y + h * 0.28, Math.max(5, h * 0.1));
      cv.circle(x + w * 0.8, y + h * 0.55, Math.max(4, h * 0.08), [255, 140, 40]);
      // clinic, white, with red cross
      cv.rect(x + w * 0.46, y + h * 0.72, w * 0.14, h * 0.28, [245, 245, 240]);
      cv.rect(x + w * 0.51, y + h * 0.76, 3, 10, RED); cv.rect(x + w * 0.485, y + h * 0.79, 10, 3, RED);
      break;
    }
    case "kuwait": {
      sky(cv, x, y, w, h, [240, 220, 180], [200, 170, 120]);
      cv.rect(x, y + h * 0.68, w, h * 0.32, [214, 178, 120]);
      // radar dish
      cv.line(x + w * 0.2, y + h * 0.68, x + w * 0.2, y + h * 0.42, 2, [90, 90, 90]);
      cv.ellipse(x + w * 0.2, y + h * 0.38, w * 0.09, h * 0.1, [240, 240, 240]);
      // launcher
      cv.rect(x + w * 0.55, y + h * 0.6, w * 0.25, h * 0.1, [90, 100, 90]);
      cv.line(x + w * 0.6, y + h * 0.6, x + w * 0.52, y + h * 0.4, 3, [70, 80, 70]);
      cv.line(x + w * 0.66, y + h * 0.6, x + w * 0.6, y + h * 0.38, 3, [70, 80, 70]);
      // drone + flash
      cv.circle(x + w * 0.82, y + h * 0.2, Math.max(3, h * 0.05), [30, 30, 30]);
      cv.circle(x + w * 0.45, y + h * 0.55, Math.max(4, h * 0.08), [255, 160, 50]);
      break;
    }
    case "nz": {
      sky(cv, x, y, w, h, [200, 225, 240], [160, 195, 220]);
      // Beehive parliament
      cv.rect(x + w * 0.08, y + h * 0.45, w * 0.2, h * 0.5, [140, 140, 145]);
      cv.ellipse(x + w * 0.18, y + h * 0.38, w * 0.11, h * 0.1, [120, 120, 125]);
      // ballot box
      cv.rect(x + w * 0.38, y + h * 0.6, w * 0.16, h * 0.3, [245, 245, 240]);
      cv.rect(x + w * 0.42, y + h * 0.58, w * 0.08, 3, [40, 40, 40]);
      // tally bars 65 / 65
      cv.rect(x + w * 0.62, y + h * 0.62, w * 0.14, h * 0.28, [46, 125, 50]);
      cv.rect(x + w * 0.78, y + h * 0.62, w * 0.14, h * 0.28, [150, 150, 150]);
      break;
    }
    case "court": {
      sky(cv, x, y, w, h, [235, 228, 210], [205, 195, 175]);
      cv.poly([[x + w * 0.08, y + h * 0.42], [x + w * 0.5, y + h * 0.12], [x + w * 0.92, y + h * 0.42]], [180, 160, 120]);
      for (let i = 0; i < 4; i++) cv.rect(x + w * (0.14 + i * 0.2), y + h * 0.44, w * 0.05, h * 0.5, [220, 210, 185]);
      cv.rect(x, y + h * 0.94, w, h * 0.06, [160, 145, 115]);
      // scales
      cv.line(cx, y + h * 0.55, cx, y + h * 0.8, 2, [90, 70, 40]);
      cv.line(cx - w * 0.06, y + h * 0.58, cx + w * 0.06, y + h * 0.58, 2, [90, 70, 40]);
      cv.ellipse(cx - w * 0.06, y + h * 0.62, w * 0.035, h * 0.03, [200, 170, 60]);
      cv.ellipse(cx + w * 0.06, y + h * 0.62, w * 0.035, h * 0.03, [200, 170, 60]);
      break;
    }
    case "market": {
      sky(cv, x, y, w, h, [20, 70, 50], [10, 45, 32]);
      // rising chart
      const pts: [number, number][] = [];
      for (let i = 0; i <= 6; i++) pts.push([x + w * (0.06 + i * 0.14), y + h * (0.78 - i * 0.1)]);
      for (let i = 0; i + 1 < pts.length; i++) cv.line(pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], 3, [80, 220, 120]);
      cv.poly([[pts[6][0] - 8, pts[6][1] + 2], [pts[6][0] + 4, pts[6][1] - 6], [pts[6][0] + 2, pts[6][1] + 6]], [80, 220, 120]);
      // candles
      for (let i = 0; i < 4; i++) cv.rect(x + w * (0.14 + i * 0.2), y + h * (0.7 - i * 0.06), w * 0.06, h * 0.16, i % 2 ? [220, 80, 60] : [80, 200, 110]);
      break;
    }
    case "shanghai": {
      sky(cv, x, y, w, h, [250, 200, 120], [220, 140, 90]);
      cv.circle(x + w * 0.8, y + h * 0.22, Math.max(5, h * 0.12), [255, 230, 160]);
      // Oriental Pearl tower
      cv.line(cx - w * 0.18, y + h * 0.95, cx - w * 0.18, y + h * 0.1, 2, [120, 60, 80]);
      cv.circle(cx - w * 0.18, y + h * 0.3, Math.max(4, h * 0.1), [200, 80, 110]);
      cv.circle(cx - w * 0.18, y + h * 0.62, Math.max(3, h * 0.07), [200, 80, 110]);
      cv.rect(x + w * 0.62, y + h * 0.5, w * 0.1, h * 0.45, [90, 90, 110]);
      cv.rect(x + w * 0.76, y + h * 0.38, w * 0.1, h * 0.57, [70, 70, 95]);
      cv.rect(x + w * 0.05, y + h * 0.62, w * 0.12, h * 0.33, [100, 100, 120]);
      break;
    }
    case "space": {
      sky(cv, x, y, w, h, [8, 12, 40], [20, 30, 70]);
      for (let i = 0; i < 24; i++) {
        const sx = x + ((i * 37) % 97) / 97 * w, sy = y + ((i * 53) % 89) / 89 * h * 0.7;
        cv.circle(sx, sy, 1, [255, 255, 255]);
      }
      // Earth arc
      cv.ellipse(cx, y + h * 1.25, w * 0.7, h * 0.6, [50, 120, 200]);
      cv.ellipse(cx - w * 0.2, y + h * 1.22, w * 0.2, h * 0.2, [60, 160, 90]);
      // satellites
      for (const [fx, fy] of [[0.2, 0.25], [0.55, 0.15], [0.82, 0.35]] as const) {
        cv.rect(x + w * fx - 6, y + h * fy - 2, 12, 4, [200, 200, 200]);
        cv.rect(x + w * fx - 12, y + h * fy - 1, 6, 2, [80, 140, 220]);
        cv.rect(x + w * fx + 6, y + h * fy - 1, 6, 2, [80, 140, 220]);
      }
      break;
    }
    case "berlin": {
      sky(cv, x, y, w, h, [210, 225, 240], [170, 190, 215]);
      // Reichstag + dome
      cv.rect(x + w * 0.08, y + h * 0.55, w * 0.5, h * 0.4, [200, 190, 170]);
      cv.ellipse(x + w * 0.33, y + h * 0.45, w * 0.12, h * 0.12, [140, 190, 210]);
      for (let i = 0; i < 4; i++) cv.rect(x + w * (0.13 + i * 0.11), y + h * 0.62, w * 0.05, h * 0.3, [150, 140, 120]);
      // flag black-red-gold
      cv.rect(x + w * 0.68, y + h * 0.25, w * 0.2, h * 0.08, [20, 20, 20]);
      cv.rect(x + w * 0.68, y + h * 0.33, w * 0.2, h * 0.08, [220, 30, 30]);
      cv.rect(x + w * 0.68, y + h * 0.41, w * 0.2, h * 0.08, [255, 205, 0]);
      // rising bars
      for (let i = 0; i < 3; i++) cv.rect(x + w * (0.68 + i * 0.07), y + h * (0.85 - i * 0.1), w * 0.05, h * (0.1 + i * 0.1), [21, 101, 192]);
      break;
    }
    case "ebola": {
      sky(cv, x, y, w, h, [225, 240, 225], [190, 215, 190]);
      // clinic tent
      cv.poly([[x + w * 0.06, y + h * 0.7], [x + w * 0.2, y + h * 0.35], [x + w * 0.38, y + h * 0.7]], [245, 245, 240]);
      cv.rect(x + w * 0.2, y + h * 0.7, w * 0.02, h * 0.25, [90, 90, 90]);
      // vial
      cv.rect(x + w * 0.52, y + h * 0.45, w * 0.1, h * 0.4, [200, 225, 235]);
      cv.rect(x + w * 0.52, y + h * 0.6, w * 0.1, h * 0.25, [60, 160, 200]);
      cv.rect(x + w * 0.54, y + h * 0.38, w * 0.06, h * 0.07, [60, 60, 60]);
      // microscope
      cv.line(x + w * 0.78, y + h * 0.85, x + w * 0.78, y + h * 0.45, 3, [50, 50, 50]);
      cv.line(x + w * 0.78, y + h * 0.45, x + w * 0.88, y + h * 0.55, 3, [50, 50, 50]);
      cv.rect(x + w * 0.7, y + h * 0.85, w * 0.18, h * 0.06, [50, 50, 50]);
      // green cross
      cv.rect(x + w * 0.16, y + h * 0.5, w * 0.08, h * 0.03, [0, 150, 80]);
      cv.rect(x + w * 0.185, y + h * 0.465, w * 0.03, h * 0.08, [0, 150, 80]);
      break;
    }
    case "skating": {
      sky(cv, x, y, w, h, [190, 215, 235], [150, 185, 215]);
      cv.rect(x, y + h * 0.7, w, h * 0.3, [220, 235, 245]);
      // skater mid-jump
      cv.circle(cx, y + h * 0.28, Math.max(3, h * 0.07), [30, 30, 40]);
      cv.line(cx, y + h * 0.35, cx + w * 0.03, y + h * 0.6, 3, [30, 30, 40]);
      cv.line(cx + w * 0.03, y + h * 0.6, cx - w * 0.05, y + h * 0.68, 2, [30, 30, 40]);
      cv.line(cx + w * 0.03, y + h * 0.6, cx + w * 0.1, y + h * 0.55, 2, [30, 30, 40]);
      cv.line(cx, y + h * 0.42, cx - w * 0.1, y + h * 0.3, 2, [30, 30, 40]);
      cv.line(cx, y + h * 0.42, cx + w * 0.12, y + h * 0.48, 2, [30, 30, 40]);
      // skate trail on the ice
      cv.line(x + w * 0.15, y + h * 0.82, x + w * 0.85, y + h * 0.78, 1, [160, 190, 210]);
      cv.line(x + w * 0.25, y + h * 0.88, x + w * 0.7, y + h * 0.86, 1, [160, 190, 210]);
      break;
    }
    case "football": {
      sky(cv, x, y, w, h, [140, 180, 110], [90, 140, 80]);
      cv.rect(x, y + h * 0.55, w, h * 0.45, [60, 140, 70]);
      // stands
      cv.rect(x, y + h * 0.12, w, h * 0.3, [90, 90, 110]);
      for (let i = 0; i < 10; i++) cv.circle(x + w * (0.05 + i * 0.1), y + h * 0.27, 2, [220, 220, 220]);
      // goal + ball
      cv.rect(x + w * 0.6, y + h * 0.5, w * 0.3, h * 0.34, [255, 255, 255]);
      cv.rect(x + w * 0.62, y + h * 0.54, w * 0.26, h * 0.28, [60, 140, 70]);
      cv.circle(x + w * 0.3, y + h * 0.72, Math.max(4, h * 0.09), [255, 255, 255]);
      cv.circle(x + w * 0.3, y + h * 0.72, Math.max(2, h * 0.04), [30, 30, 30]);
      break;
    }
  }
}

// ---------- world map ----------
const CONTINENTS: [number, number][][] = [
  [[-168, 66], [-140, 70], [-120, 72], [-95, 69], [-85, 66], [-80, 73], [-65, 60], [-55, 52], [-60, 47], [-70, 44], [-75, 39], [-80, 32], [-81, 26], [-90, 21], [-97, 16], [-94, 17], [-86, 13], [-83, 9], [-79, 9], [-85, 11], [-92, 15], [-97, 26], [-110, 23], [-114, 29], [-120, 34], [-125, 40], [-124, 48], [-135, 58], [-150, 61], [-165, 60]],
  [[-79, 9], [-77, 4], [-75, -3], [-80, -6], [-81, -12], [-77, -18], [-70, -23], [-70, -30], [-72, -37], [-73, -44], [-70, -52], [-66, -55], [-65, -47], [-58, -38], [-48, -28], [-40, -20], [-35, -9], [-44, -3], [-50, 0], [-53, 5], [-60, 8], [-70, 11], [-77, 8]],
  [[-10, 36], [-9, 43], [-2, 48], [-4, 50], [0, 51], [3, 53], [8, 57], [10, 59], [5, 60], [12, 61], [18, 59], [21, 55], [24, 59], [28, 60], [30, 62], [32, 70], [40, 68], [45, 66], [40, 60], [35, 55], [30, 50], [28, 45], [23, 40], [22, 37], [26, 36], [30, 36], [36, 36], [35, 42], [30, 46], [28, 44], [23, 44], [19, 42], [15, 44], [12, 44], [8, 44], [3, 43], [-1, 38], [-9, 37]],
  [[-17, 15], [-16, 20], [-10, 31], [-5, 35], [10, 37], [20, 32], [32, 31], [35, 28], [37, 22], [40, 15], [43, 11], [48, 11], [51, 10], [46, 5], [41, -2], [40, -10], [36, -18], [33, -26], [28, -33], [20, -35], [16, -28], [13, -18], [12, -8], [13, 0], [9, 4], [-8, 4], [-13, 8], [-17, 12]],
  [[30, 36], [36, 36], [40, 38], [44, 39], [48, 38], [52, 37], [56, 38], [58, 39], [54, 42], [50, 44], [48, 46], [50, 50], [55, 52], [60, 55], [65, 58], [70, 60], [75, 62], [80, 66], [85, 68], [90, 70], [100, 72], [110, 74], [120, 73], [130, 72], [140, 72], [150, 70], [160, 69], [170, 66], [178, 65], [170, 62], [162, 60], [158, 55], [150, 59], [142, 55], [140, 50], [135, 45], [130, 42], [127, 40], [126, 38], [122, 38], [120, 35], [118, 30], [115, 25], [110, 20], [108, 15], [105, 10], [103, 8], [100, 7], [98, 10], [95, 15], [92, 20], [90, 22], [88, 22], [85, 18], [82, 16], [80, 10], [77, 8], [75, 12], [73, 18], [70, 22], [66, 25], [62, 25], [58, 26], [56, 28], [52, 28], [50, 29], [48, 30], [44, 29], [40, 30], [36, 33], [34, 36], [32, 36]],
  [[113, -22], [114, -30], [115, -35], [120, -34], [129, -32], [132, -32], [135, -35], [138, -35], [140, -38], [145, -38], [150, -37], [153, -32], [153, -27], [150, -23], [146, -19], [142, -15], [142, -11], [136, -12], [132, -12], [126, -14], [122, -17], [118, -20]],
  [[-45, 60], [-40, 64], [-32, 68], [-25, 70], [-20, 74], [-25, 78], [-35, 80], [-45, 78], [-55, 75], [-58, 70], [-55, 64], [-50, 60]],
  [[-5, 50], [-3, 53], [-5, 56], [-3, 58], [-1, 57], [0, 53], [1, 51]],
  [[130, 31], [132, 33], [134, 34], [137, 35], [139, 37], [141, 39], [141, 42], [143, 44], [145, 44], [142, 42], [140, 38], [138, 36], [135, 34], [132, 32]],
  [[167, -45], [170, -42], [173, -40], [175, -38], [177, -38], [178, -37], [175, -40], [172, -43], [168, -46]],
  [[95, 5], [98, 8], [100, 0], [102, -3], [105, -5], [110, -7], [114, -8], [119, -9], [120, -10], [115, -8], [110, -7], [105, -6], [100, 0], [97, 5]],
  [[109, 1], [113, 4], [117, 6], [119, 1], [116, -3], [112, -3], [109, 0]],
  [[131, -1], [136, -2], [141, -3], [146, -6], [150, -9], [147, -9], [142, -8], [137, -5], [132, -2]],
];

// ---------- layout ----------
const LAYOUT = {
  masthead: 84, subline: 20, leadH: 188, sceneRowH: 114, mapH: 258,
  utcH: 36, dateH: 36, footerH: 12, gapS: 3, gapM: 6,
};

function badge(cv: Canvas, at: Atlas, x: number, y: number, n: number, color: RGB, r: number): void {
  cv.circle(x + r, y + r, r, color);
  cv.ring(x + r, y + r, r, 1, PAPER);
  const s = String(n);
  at.drawCenter(cv, x + r, y + r - 5, s, "sansBold", 10, PAPER);
}

function tagLine(cv: Canvas, at: Atlas, x: number, y: number, region: string, topic: string, size: number): void {
  at.drawTop(cv, x, y, `${region.toUpperCase()} \u00B7 ${topic}`, "sansBold", size, REGION_COLORS[region] ?? INK);
}

function cardFrame(cv: Canvas, x: number, y: number, w: number, h: number): void {
  cv.rect(x, y, w, h, PAPER);
  cv.rect(x, y, w, 1, BORDER); cv.rect(x, y + h - 1, w, 1, BORDER);
  cv.rect(x, y, 1, h, BORDER); cv.rect(x + w - 1, y, 1, h, BORDER);
}

function render(at: Atlas): Canvas {
  const cv = new Canvas();
  cv.rect(0, 0, W, H, CREAM);
  let y = 0;

  // masthead
  cv.rect(0, y, W, LAYOUT.masthead, NAVY);
  at.drawTop(cv, MARGIN, y + 12, "THE WORLD IN ONE PAGE", "sansBold", 13, [220, 225, 235]);
  const rightLabel = "Original illustrations \u00B7 Wire-verified";
  at.drawTop(cv, W - MARGIN - at.width(rightLabel, "sansBold", 11), y + 13, rightLabel, "sansBold", 11, [200, 205, 215]);
  at.drawCenter(cv, W / 2, y + 30, EDITION_DATE, "serifBold", 38, PAPER);
  cv.rect(0, y + LAYOUT.masthead - 3, W, 3, GOLD);
  y += LAYOUT.masthead + LAYOUT.gapS;

  // subline + tricolour rule
  at.drawCenter(cv, W / 2, y + 2, "Every story below happened, or was first reported, on this day.", "serifItalic", 15, [70, 70, 70]);
  y += LAYOUT.subline;
  const segW = (W - 2 * MARGIN) / 4;
  const segC: RGB[] = [RED, GOLD, TEAL, [21, 101, 192]];
  for (let i = 0; i < 4; i++) cv.rect(MARGIN + i * segW, y, segW, 3, segC[i]);
  y += 3 + LAYOUT.gapM;

  // leads
  const leadXs = [MARGIN, 350, 680];
  const leadWs = [322, 322, 324];
  const leads = PICTURED.filter((s) => s.lead);
  for (let i = 0; i < 3; i++) {
    const s = leads[i], lx = leadXs[i], lw = leadWs[i], ly = y;
    cardFrame(cv, lx, ly, lw, LAYOUT.leadH);
    drawScene(cv, s.scene, lx + 1, ly + 1, lw - 2, 80);
    const tx = lx + 10, tw = lw - 20;
    let ty = ly + 80 + 6;
    badge(cv, at, tx, ty, s.n, REGION_COLORS[s.region] ?? INK, 9);
    tagLine(cv, at, tx + 22, ty + 2, s.region, s.topic, 11);
    // certainty + source, right of tag
    const cert = s.certainty;
    const certW = at.width(cert, "sansBold", 10);
    at.drawTop(cv, lx + lw - 10 - certW, ty + 2, cert, "sansBold", 10, cert === "CONFIRMED" ? [46, 125, 50] : cert === "REPORTED" ? [245, 124, 0] : [179, 38, 30]);
    ty += 16;
    const hl = at.wrap(s.headline, "serifBold", 24, tw);
    if (hl.length > 2) console.log(`WARN lead ${s.n} headline wraps to ${hl.length} lines`);
    for (let li = 0; li < Math.min(2, hl.length); li++)
      at.drawTop(cv, tx, ty + li * 26, hl[li], "serifBold", 24, INK);
    ty += 2 * 26 + 4;
    const sm = at.wrap(`${s.summary} \u2014 ${s.source}`, "sans", 13, tw);
    if (sm.length > 2) console.log(`WARN lead ${s.n} summary wraps to ${sm.length} lines`);
    for (let li = 0; li < Math.min(2, sm.length); li++)
      at.drawTop(cv, tx, ty + li * 16, sm[li], "sans", 13, [60, 60, 60]);
  }
  y += LAYOUT.leadH + LAYOUT.gapM;

  // scene grid: 3 rows x 4
  const cards = PICTURED.filter((s) => !s.lead);
  const colW = 240, colGap = 8;
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 4; c++) {
      const s = cards[r * 4 + c];
      const cx0 = MARGIN + c * (colW + colGap), cy0 = y + r * (LAYOUT.sceneRowH + LAYOUT.gapM);
      cardFrame(cv, cx0, cy0, colW, LAYOUT.sceneRowH);
      drawScene(cv, s.scene, cx0 + 1, cy0 + 1, colW - 2, 36);
      const tx = cx0 + 8, tw = colW - 16;
      let ty = cy0 + 36 + 4;
      badge(cv, at, tx, ty, s.n, REGION_COLORS[s.region] ?? INK, 8);
      const cert = s.certainty;
      const certW = at.width(cert, "sansBold", 10);
      at.drawTop(cv, cx0 + colW - 8 - certW, ty + 1, cert, "sansBold", 10, cert === "CONFIRMED" ? [46, 125, 50] : cert === "REPORTED" ? [245, 124, 0] : [179, 38, 30]);
      tagLine(cv, at, tx + 20, ty + 1, s.region, s.topic, 10);
      ty += 15;
      const hl = at.wrap(s.headline, "sansBold", 15, tw);
      if (hl.length > 2) console.log(`WARN card ${s.n} headline wraps to ${hl.length} lines`);
      for (let li = 0; li < Math.min(2, hl.length); li++)
        at.drawTop(cv, tx, ty + li * 16, hl[li], "sansBold", 15, INK);
      ty += 2 * 16 + 1;
      const sm = at.wrap(`${s.summary} \u2014 ${s.source}`, "sans", 12, tw);
      if (sm.length > 2) console.log(`WARN card ${s.n} summary wraps to ${sm.length} lines`);
      for (let li = 0; li < Math.min(2, sm.length); li++)
        at.drawTop(cv, tx, ty + li * 13, sm[li], "sans", 12, [60, 60, 60]);
    }
  }
  y += 3 * LAYOUT.sceneRowH + 2 * LAYOUT.gapM + LAYOUT.gapM;

  // map + briefs
  const mapY = y;
  at.drawTop(cv, MARGIN, mapY, "WHERE IT HAPPENED \u2014 THE 15 STORIES ABOVE", "sansBold", 11, INK);
  at.drawTop(cv, 332, mapY, "ALSO ON FRIDAY 27 NOVEMBER", "sansBold", 11, INK);
  const mapX = MARGIN, mapW = 300, mapH = 212, mapTop = mapY + 16;
  cv.rect(mapX, mapTop, mapW, mapH, SEA);
  cv.rect(mapX, mapTop, mapW, 1, BORDER); cv.rect(mapX, mapTop + mapH - 1, mapW, 1, BORDER);
  cv.rect(mapX, mapTop, 1, mapH, BORDER); cv.rect(mapX + mapW - 1, mapTop, 1, mapH, BORDER);
  const proj = (lon: number, lat: number): [number, number] => [
    mapX + ((lon + 180) / 360) * mapW,
    mapTop + ((75 - Math.max(-55, Math.min(75, lat))) / 130) * mapH,
  ];
  cv.setClip(mapX, mapTop, mapW, mapH);
  for (const polyPts of CONTINENTS) {
    cv.poly(polyPts.map(([lo, la]) => proj(lo, la)), LAND);
  }
  cv.resetClip();
  // pins (leads slightly bigger); small repulsion pass so clustered pins
  // (Europe, US East Coast, East Asia) stay individually readable.
  const pinPts = PICTURED.map((s) => {
    const [px, py] = proj(s.lon, s.lat);
    return { n: s.n, region: s.region, lead: s.lead, x: px, y: py };
  });
  for (let iter = 0; iter < 4; iter++) {
    for (let i = 0; i < pinPts.length; i++) {
      for (let j = i + 1; j < pinPts.length; j++) {
        const a = pinPts[i], b = pinPts[j];
        const dx = b.x - a.x, dy = b.y - a.y;
        const d = Math.hypot(dx, dy);
        if (d > 0.01 && d < 19) {
          const push = (19 - d) / 2;
          const ux = dx / d, uy = dy / d;
          a.x -= ux * push; a.y -= uy * push;
          b.x += ux * push; b.y += uy * push;
        }
      }
    }
  }
  for (const p of pinPts) {
    const r = p.lead ? 10 : 9;
    cv.circle(p.x, p.y, r, REGION_COLORS[p.region] ?? INK);
    cv.ring(p.x, p.y, r, 1, PAPER);
    at.drawCenter(cv, p.x, p.y - 5, String(p.n), "sansBold", 10, PAPER);
  }
  // legend
  const legend: [string, RGB][] = [
    ["Americas", REGION_COLORS.Americas], ["Europe", REGION_COLORS.Europe],
    ["Mideast", REGION_COLORS.Mideast], ["Asia", REGION_COLORS.Asia],
    ["Africa", REGION_COLORS.Africa], ["Oceania", REGION_COLORS.Oceania],
  ];
  let lx = mapX;
  const ly2 = mapTop + mapH + 6;
  for (const [name, col] of legend) {
    cv.circle(lx + 4, ly2 + 4, 4, col);
    at.drawTop(cv, lx + 11, ly2, name, "sans", 10, INK);
    lx += 11 + at.width(name, "sans", 10) + 6;
  }
  // briefs: 3 columns x 11; wrap the whole "PLACE — text" at full column width,
  // draw the place in bold colour on line 1, the rest in regular ink.
  const briefXs = [332, 560, 788], briefW = 216;
  for (let col = 0; col < 3; col++) {
    let by = mapTop;
    for (let k = 0; k < 11; k++) {
      const b = BRIEFS[col * 11 + k];
      if (!b) break;
      const head = `${b.place} \u2014 `;
      const full = head + b.text;
      const lines = at.wrap(full, "sans", 10, briefW);
      if (lines.length > 2) console.log(`WARN brief ${b.n} wraps to ${lines.length} lines: ${full}`);
      at.drawTop(cv, briefXs[col], by, head, "sansBold", 10, REGION_COLORS[b.region] ?? INK);
      const rest0 = lines[0].slice(head.length);
      at.drawTop(cv, briefXs[col] + at.width(head, "sans", 10), by, rest0, "sans", 10, INK);
      if (lines.length > 1)
        at.drawTop(cv, briefXs[col], by + 11, lines[1], "sans", 10, INK);
      by += lines.length * 11;
    }
  }
  y = mapY + LAYOUT.mapH + LAYOUT.gapS;

  // UTC strip
  cv.rect(MARGIN, y, W - 2 * MARGIN, LAYOUT.utcH, NAVY);
  const utcText = "THE DAY IN UTC   " + UTC_STRIP.map((u) => `${u.time} ${u.text}`).join("  \u00B7  ");
  const utcLines = at.wrap(utcText, "sansBold", 10, W - 2 * MARGIN - 16);
  for (let li = 0; li < Math.min(2, utcLines.length); li++)
    at.drawTop(cv, MARGIN + 8, y + 5 + li * 12, utcLines[li], "sansBold", 10, PAPER);
  y += LAYOUT.utcH + LAYOUT.gapS;

  // date check
  at.drawTop(cv, MARGIN, y, "DATE CHECK \u2014 BIG STORIES LEFT OUT, WITH THEIR REAL DATES", "sansBold", 10, INK);
  const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const shortDate = (iso: string): string => {
    const p = iso.split("-");
    return `${parseInt(p[2], 10)} ${MON[parseInt(p[1], 10) - 1]}`;
  };
  const dcText = DATE_CHECK.map((d) => `${d.headline} \u2014 ${shortDate(d.date)}`).join("  \u00B7  ") + "  \u00B7  " + NOT_YET;
  const dcLines = at.wrap(dcText, "sans", 10, W - 2 * MARGIN);
  for (let li = 0; li < Math.min(2, dcLines.length); li++)
    at.drawTop(cv, MARGIN, y + 12 + li * 12, dcLines[li], "sans", 10, [70, 70, 70]);
  y += LAYOUT.dateH + LAYOUT.gapS;

  // footer
  at.drawTop(cv, MARGIN, y, SOURCES_LINE, "sans", 10, MUTED);
  const footR = "Original illustrations";
  at.drawTop(cv, W - MARGIN - at.width(footR, "sans", 10), y, footR, "sans", 10, MUTED);
  return cv;
}

function main(): void {
  const here = path.dirname(fileURLToPath(import.meta.url));
  const at = new Atlas();
  at.load(path.join(here, "atlas.dat"));
  const cv = render(at);
  const png = encodePNG(W, H, cv.buf);
  const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
  fs.mkdirSync(outDir, { recursive: true });
  const outPath = path.join(outDir, "entry.png");
  fs.writeFileSync(outPath, png);
  const sha = crypto.createHash("sha256").update(png).digest("hex");
  console.log(`wrote ${outPath} ${png.length} bytes sha256=${sha}`);
}

main();
