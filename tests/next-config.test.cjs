const { test } = require("node:test");
const assert = require("node:assert/strict");
const { PHASE_DEVELOPMENT_SERVER, PHASE_PRODUCTION_BUILD, PHASE_PRODUCTION_SERVER } = require("next/constants");
const { loadSource } = require("./helpers/load-source.cjs");
const nextConfig = loadSource("next.config").default;

test("development and production never share webpack output", () => {
  assert.equal(nextConfig(PHASE_DEVELOPMENT_SERVER).distDir, ".next-dev");
  assert.equal(nextConfig(PHASE_PRODUCTION_BUILD).distDir, ".next");
  assert.notEqual(nextConfig(PHASE_DEVELOPMENT_SERVER).distDir, nextConfig(PHASE_PRODUCTION_BUILD).distDir);
});
test("next start uses the same directory as next build", () => {
  assert.equal(nextConfig(PHASE_PRODUCTION_SERVER).distDir, nextConfig(PHASE_PRODUCTION_BUILD).distDir);
});
