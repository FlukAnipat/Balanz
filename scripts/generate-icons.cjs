// Rebuild PNG assets from the editable SVG masters. Never uses external services.
const fs = require("node:fs/promises");
const path = require("node:path");
const sharp = require("sharp");
const directory = path.resolve(__dirname, "../public");

async function generate() {
  const regular = await fs.readFile(path.join(directory, "icon.svg"));
  const maskable = await fs.readFile(path.join(directory, "icon-maskable.svg"));
  await Promise.all([
    sharp(regular).resize(192, 192).png().toFile(path.join(directory, "icon-192.png")),
    sharp(regular).resize(512, 512).png().toFile(path.join(directory, "icon-512.png")),
    sharp(maskable).resize(192, 192).png().toFile(path.join(directory, "icon-maskable-192.png")),
    sharp(maskable).resize(512, 512).png().toFile(path.join(directory, "icon-maskable-512.png")),
    // iOS applies its own corner mask: opaque, full-bleed source avoids double rounding.
    sharp(maskable).resize(180, 180).png().toFile(path.join(directory, "apple-touch-icon.png")),
    sharp(regular).resize(32, 32).png().toFile(path.join(directory, "favicon-32.png")),
  ]);
  console.log("Generated Balanz PWA, maskable, Apple Touch and favicon PNG assets.");
}
generate().catch(error => { console.error(error); process.exitCode = 1; });
