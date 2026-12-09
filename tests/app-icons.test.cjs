const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const sharp = require("sharp");
const directory = path.resolve(__dirname, "../public");
const manifest = JSON.parse(fs.readFileSync(path.join(directory, "manifest.webmanifest"), "utf8"));

test("PWA has real correctly sized regular and maskable PNGs", async () => {
  assert.equal(manifest.name, "Balanz");
  assert.equal(manifest.short_name, "Balanz");
  assert.equal(manifest.icons.length, 4);
  for (const icon of manifest.icons) {
    const metadata = await sharp(path.join(directory, icon.src.split("?")[0])).metadata();
    assert.equal(`${metadata.width}x${metadata.height}`, icon.sizes);
    assert.equal(metadata.format, "png");
    assert.ok(["any", "maskable"].includes(icon.purpose));
  }
});
test("Apple Touch icon is 180px and opaque at the corners", async () => {
  const image = sharp(path.join(directory, "apple-touch-icon.png"));
  const metadata = await image.metadata();
  assert.equal(metadata.width, 180);
  assert.equal(metadata.height, 180);
  const { data, info } = await image.ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  assert.equal(data[3], 255);
  assert.equal(data[(info.width * info.height - 1) * 4 + 3], 255);
});
test("favicon is a 32px PNG", async () => {
  const metadata = await sharp(path.join(directory, "favicon-32.png")).metadata();
  assert.equal(metadata.width, 32);
  assert.equal(metadata.height, 32);
});
