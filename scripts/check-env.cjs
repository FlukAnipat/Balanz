// Fail before Next.js can embed a Supabase secret in a browser bundle.
function checkPublicKeys(env) {
  for (const name of ["NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "NEXT_PUBLIC_SUPABASE_ANON_KEY"]) {
    const value = (env[name] || "").trim();
    let secret = value.startsWith("sb_secret_");
    if (value.startsWith("eyJ")) {
      try {
        const payload = JSON.parse(Buffer.from(value.split(".")[1], "base64url").toString("utf8"));
        secret ||= payload.role === "service_role";
      } catch { /* Invalid public keys are rejected by the application config validator. */ }
    }
    if (secret) {
      throw new Error(`${name} contains a SECRET key. Replace it with a Supabase Publishable (sb_publishable_) or legacy anon key. Never put secret/service_role keys in NEXT_PUBLIC_ variables. Rotate this key if it was already deployed.`);
    }
  }
}
module.exports = { checkPublicKeys };

if (require.main === module) {
  require("@next/env").loadEnvConfig(process.cwd());
  try { checkPublicKeys(process.env); console.log("Public Supabase key safety check passed."); }
  catch (error) { console.error(error.message); process.exitCode = 1; }
}
