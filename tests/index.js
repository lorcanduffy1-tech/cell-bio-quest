// Lets `node --test tests/` work on Node versions that treat the directory argument as a module path
// (Node 22+): loads every *.test.mjs in this folder. `node --test` (no args) also discovers them directly.
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
for (const f of fs.readdirSync(__dirname).filter((x) => x.endsWith('.test.mjs')).sort()) import(pathToFileURL(path.join(__dirname, f)).href);
