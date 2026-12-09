const { loadSource } = require("./load-source.cjs");
module.exports = { loadTs: name => loadSource(`lib/${name}`) };
