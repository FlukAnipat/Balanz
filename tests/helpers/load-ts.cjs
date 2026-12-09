const fs = require("node:fs");
const path = require("node:path");
const Module = require("node:module");
const ts = require("typescript");

// Resolve relative TypeScript modules and compile them in memory without a server.
const modules = new Map();
function loadTs(name) {
  const filename = path.resolve(__dirname, "../../lib", name + ".ts");
  if (modules.has(filename)) return modules.get(filename).exports;
  const mod = new Module(filename, module);
  modules.set(filename, mod);
  mod.require = id => id.startsWith("./") ? loadTs(path.relative(path.resolve(__dirname, "../../lib"), path.resolve(path.dirname(filename), id))) : require(id);
  mod._compile(ts.transpileModule(fs.readFileSync(filename, "utf8"), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2017 },
  }).outputText, filename);
  return mod.exports;
}
module.exports = { loadTs };
