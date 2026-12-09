const { test } = require("node:test");
const assert = require("node:assert/strict");
const { loadSource } = require("./helpers/load-source.cjs");
const { parseSupabaseConfig } = loadSource("lib/supabase/config");
const { supabaseConfigIssue } = loadSource("lib/supabase/config");
const { getHealthStorageKey } = loadSource("lib/storage");
const { accountDisplayName } = loadSource("features/auth/lib/account");
const { performAuthAction, authErrorMessage } = loadSource("features/auth/lib/actions");

test("Supabase configuration accepts publishable keys, not secrets or invalid endpoints", () => {
  assert.deepEqual(parseSupabaseConfig("https://test.supabase.co", "sb_publishable_example"), { url: "https://test.supabase.co", key: "sb_publishable_example" });
  for (const [url, key] of [
    ["https://test.supabase.co", "sb_secret_no"],
    ["http://public.example.com", "sb_publishable_example"],
    ["invalid", "sb_publishable_example"],
    ["", ""],
  ]) assert.equal(parseSupabaseConfig(url, key), null);
});
test("legacy JWT accepts only anon role, never service_role", () => {
  const jwt = role => `eyJhbGciOiJIUzI1NiJ9.${Buffer.from(JSON.stringify({ role })).toString("base64url")}.signature`;
  assert.ok(parseSupabaseConfig("https://test.supabase.co", jwt("anon")));
  assert.equal(parseSupabaseConfig("https://test.supabase.co", jwt("service_role")), null);
});
test("config trims whitespace and rejects dashboard URLs without exposing credentials", () => {
  assert.ok(parseSupabaseConfig(" https://test.supabase.co/ ", " sb_publishable_example "));
  assert.equal(parseSupabaseConfig("https://supabase.com/dashboard/project/abc", "sb_publishable_example"), null);
  assert.equal(parseSupabaseConfig("https://person:password@test.supabase.co", "sb_publishable_example"), null);
  assert.equal(supabaseConfigIssue("https://test.supabase.co", "sb_publishable_example"), "");
  assert.match(supabaseConfigIssue("", "sb_publishable_example"), /NEXT_PUBLIC_SUPABASE_URL/);
  assert.ok(!supabaseConfigIssue("https://test.supabase.co", "sb_secret_private-123").includes("private-123"));
});
test("anonymous and two user accounts never share the same local storage key", () => {
  assert.equal(getHealthStorageKey(), "balanz-v1");
  assert.notEqual(getHealthStorageKey("user-a"), getHealthStorageKey("user-b"));
  assert.notEqual(getHealthStorageKey("user-a"), getHealthStorageKey());
});
test("display names are sanitized to strings and length limited", () => {
  assert.equal(accountDisplayName({ display_name: " มายด์ " }), "มายด์");
  assert.equal(accountDisplayName({ display_name: { admin: true } }), "บัญชีของคุณ");
  assert.equal(accountDisplayName(null), "บัญชีของคุณ");
  assert.equal(accountDisplayName({ display_name: "x".repeat(100) }).length, 40);
});
test("login sends credentials only to Supabase auth and trims email", async () => {
  let input;
  await performAuthAction({ auth: { signInWithPassword: async value => { input = value; return { error: null }; } } }, { mode: "login", email: " person@example.com ", password: "test-password" }, "https://balanz.example");
  assert.deepEqual(input, { email: "person@example.com", password: "test-password" });
});
test("signup requires notice agreement and returns email-confirmation instructions", async () => {
  let calls = 0, input;
  const client = { auth: { signUp: async value => { calls++; input = value; return { data: { session: null }, error: null }; } } };
  const request = { mode: "signup", email: "person@example.com", password: "test-password", name: " มายด์ ", agreed: false };
  await assert.rejects(performAuthAction(client, request, "https://balanz.example"));
  assert.equal(calls, 0);
  const result = await performAuthAction(client, { ...request, agreed: true }, "https://balanz.example");
  assert.equal(input.options.emailRedirectTo, "https://balanz.example/");
  assert.equal(input.options.data.display_name, "มายด์");
  assert.match(result.message, /ยืนยัน/);
});
test("password reset uses the application origin and a recovery redirect", async () => {
  let redirect;
  const client = { auth: { resetPasswordForEmail: async (email, options) => { redirect = options.redirectTo; return { error: null }; } } };
  const result = await performAuthAction(client, { mode: "forgot", email: "person@example.com" }, "https://balanz.example");
  assert.equal(redirect, "https://balanz.example/?auth=recovery");
  assert.match(result.message, /หากมีบัญชี/);
});
test("recovery updates password only after provider success", async () => {
  const failed = { auth: { updateUser: async () => ({ error: { code: "weak_password" } }) } };
  await assert.rejects(performAuthAction(failed, { mode: "recovery", password: "new-password" }, "https://balanz.example"));
  const result = await performAuthAction({ auth: { updateUser: async () => ({ error: null }) } }, { mode: "recovery", password: "new-password" }, "https://balanz.example");
  assert.equal(result.recoveryComplete, true);
});
test("login errors are never treated as a successful session or exposed verbatim", async () => {
  const error = { code: "invalid_credentials", message: "private debug details" };
  await assert.rejects(performAuthAction({ auth: { signInWithPassword: async () => ({ error }) } }, { mode: "login", email: "person@example.com", password: "wrong" }, "https://balanz.example"));
  assert.match(authErrorMessage(error), /ไม่ถูกต้อง/);
  assert.ok(!authErrorMessage(error).includes("private"));
});
