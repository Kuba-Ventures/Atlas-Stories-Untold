import { createCanvas, loadImage } from "@napi-rs/canvas";
import { writeFileSync } from "node:fs";

const img = await loadImage("../attached_assets/atlas-studios-logo.png");
const canvas = createCanvas(img.width, img.height);
const ctx = canvas.getContext("2d");
ctx.fillStyle = "#ffffff";
ctx.fillRect(0, 0, img.width, img.height);
ctx.drawImage(img, 0, 0);
writeFileSync("/tmp/logo-on-white.png", canvas.toBuffer("image/png"));

const probe = createCanvas(img.width, img.height);
const pctx = probe.getContext("2d");
pctx.drawImage(img, 0, 0);
const data = pctx.getImageData(0, 0, img.width, img.height).data;
let opaque = 0;
for (let i = 3; i < data.length; i += 4) if (data[i] > 10) opaque++;
console.log(`opaque pixels: ${opaque} of ${img.width * img.height}`);
