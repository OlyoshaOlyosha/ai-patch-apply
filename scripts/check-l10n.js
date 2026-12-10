// Cross-checks l10n bundle keys against keys actually used in compiled code.
// Run after compiling: `npm run compile && npm run check-l10n`.
// Gate for contributors: every t('...') literal in out/*.js must have an
// entry in every l10n/bundle.l10n.<locale>.json, and bundles must not carry
// dead keys.
const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');
const outDir = path.join(root, 'out');
if (!fs.existsSync(outDir)) {
  console.error('out/ not found — run `npm run compile` first.');
  process.exit(1);
}
// Scan every compiled module — new src/*.js files must not silently escape
// the gate when the codebase is split further.
const files = fs
  .readdirSync(outDir)
  .filter((f) => f.endsWith('.js'));

let code = '';
for (const f of files) {
  code += fs.readFileSync(path.join(outDir, f), 'utf8');
}

const used = new Set();
// literal string passed to l10n.t(...) or its alias t(...)
for (const m of code.matchAll(/\bl10n\.t\(\s*(['"])((?:\\.|(?!\1).)*?)\1/g)) {
  used.add(m[2]);
}
for (const m of code.matchAll(/(?<![.\w])t\(\s*(['"])((?:\\.|(?!\1).)*?)\1/g)) {
  used.add(m[2]);
}

console.log('keys referenced in code:', used.size);
let bad = 0;
for (const f of fs.readdirSync(path.join(root, 'l10n'))) {
  if (!f.endsWith('.json')) continue;
  const bundle = JSON.parse(fs.readFileSync(path.join(root, 'l10n', f), 'utf8'));
  const missing = [...used].filter((k) => !(k in bundle));
  const extra = Object.keys(bundle).filter((k) => !used.has(k));
  console.log(f, '| missing:', missing.length, '| extra:', extra.length);
  if (missing.length) console.log('  MISSING:', JSON.stringify(missing));
  if (extra.length) console.log('  EXTRA:', JSON.stringify(extra));
  bad += missing.length + extra.length;
}

// Manifest strings: a %key% in package.json must exist in package.nls.json
// (English base) and in every package.nls.<locale>.json, with no dead keys.
// A missing one renders as the raw %key% in the command palette.
const manifest = JSON.stringify(
  JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8')),
);
const nlsRefs = new Set(
  (manifest.match(/%[A-Za-z0-9_.]+%/g) || []).map((s) => s.slice(1, -1)),
);
console.log('manifest keys referenced:', nlsRefs.size);
for (const f of fs.readdirSync(root)) {
  if (!/^package\.nls.*\.json$/.test(f)) continue;
  const bundle = JSON.parse(fs.readFileSync(path.join(root, f), 'utf8'));
  const missing = [...nlsRefs].filter((k) => !(k in bundle));
  const extra = Object.keys(bundle).filter((k) => !nlsRefs.has(k));
  console.log(f, '| missing:', missing.length, '| extra:', extra.length);
  if (missing.length) console.log('  MISSING:', JSON.stringify(missing));
  if (extra.length) console.log('  EXTRA:', JSON.stringify(extra));
  bad += missing.length + extra.length;
}

console.log(bad === 0 ? 'ALL KEYSETS MATCH' : 'MISMATCHES FOUND: ' + bad);
process.exitCode = bad === 0 ? 0 : 1;
