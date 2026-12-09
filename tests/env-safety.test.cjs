const { test } = require("node:test");
const assert = require("node:assert/strict");
const { checkPublicKeys } = require("../scripts/check-env.cjs");

test("build blocks Supabase secrets in either public key variable without exposing the value", () => {
  for (const name of ["NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "NEXT_PUBLIC_SUPABASE_ANON_KEY"]) {
    assert.throws(() => checkPublicKeys({ [name]: "sb_secret_TEST_PRIVATE_VALUE" }), error => {
      assert.ok(error.message.includes(name));
      assert.ok(!error.message.includes("TEST_PRIVATE_VALUE"));
      return true;
    });
  }
});
test("build blocks legacy service_role keys and allows public keys", () => {
  const token = role => `eyJhbGciOiJIUzI1NiJ9.${Buffer.from(JSON.stringify({ role })).toString("base64url")}.signature`;
  assert.throws(() => checkPublicKeys({ NEXT_PUBLIC_SUPABASE_ANON_KEY: token("service_role") }));
  assert.doesNotThrow(() => checkPublicKeys({ NEXT_PUBLIC_SUPABASE_ANON_KEY: token("anon") }));
  assert.doesNotThrow(() => checkPublicKeys({ NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "sb_publishable_example" }));
  assert.doesNotThrow(() => checkPublicKeys({}));
});
