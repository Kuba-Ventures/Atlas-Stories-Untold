import { createCanvas, GlobalFonts } from "@napi-rs/canvas";
import { writeFileSync } from "node:fs";

GlobalFonts.registerFromPath("/tmp/fonts/InterTight.ttf", "Inter Tight");

const scale = 4;
const padX = 24 * scale;
const padY = 20 * scale;

const atlasSize = 64 * scale;
const studiosSize = 18 * scale;
const gap = 6 * scale;

const measureCanvas = createCanvas(10, 10);
const mctx = measureCanvas.getContext("2d");

mctx.font = `700 ${atlasSize}px "Inter Tight"`;
const atlasText = "ATLAS";
const atlasMetrics = mctx.measureText(atlasText);
const atlasWidth = atlasMetrics.width;

mctx.font = `500 ${studiosSize}px "Inter Tight"`;
const studiosText = "STUDIOS";
const studiosLetterSpacing = 3 * scale;
const studiosWidth =
  [...studiosText].reduce((w, ch) => w + mctx.measureText(ch).width + studiosLetterSpacing, 0) -
  studiosLetterSpacing;

const contentWidth = Math.max(atlasWidth, studiosWidth);
const atlasLineHeight = atlasSize * 0.85;
const studiosLineHeight = studiosSize * 1.1;

const width = Math.ceil(contentWidth + padX * 2);
const height = Math.ceil(atlasLineHeight + gap + studiosLineHeight + padY * 2);

const canvas = createCanvas(width, height);
const ctx = canvas.getContext("2d");

ctx.fillStyle = "#000000";
ctx.textBaseline = "top";

ctx.font = `700 ${atlasSize}px "Inter Tight"`;
ctx.fillText(atlasText, padX, padY);

ctx.font = `500 ${studiosSize}px "Inter Tight"`;
let x = padX;
const studiosY = padY + atlasLineHeight + gap;
for (const ch of studiosText) {
  ctx.fillText(ch, x, studiosY);
  x += ctx.measureText(ch).width + studiosLetterSpacing;
}

const out = canvas.toBuffer("image/png");
const dest = process.argv[2] ?? "atlas-studios-logo.png";
writeFileSync(dest, out);
console.log(`Wrote ${dest} (${width}x${height})`);
