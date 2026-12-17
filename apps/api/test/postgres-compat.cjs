const { createRequire } = require('node:module');

const nativeRequire = createRequire(__filename);
const loaded = nativeRequire('postgres');

const postgres = [
  loaded,
  loaded.default,
  loaded.default?.default
].find(value => typeof value === 'function');

if (!postgres) {
  throw new Error('Invalid PostgreSQL export');
}

module.exports = postgres;
module.exports.default = postgres;
