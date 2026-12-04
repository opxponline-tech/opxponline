#!/usr/bin/env node
/**
 * Publish one completed scan to the OPXP Arbitrage Desk.
 *
 * Usage:
 *   node tools/arbitrage-desk/publish-scan.mjs /path/to/generated/latest.js
 *
 * The desk reads its visible date and card count from `as_of` and `card_count`
 * inside data/latest.js. This script validates the generated snapshot, copies
 * it into data/, and prints the date that will appear on the page. There is no
 * hand-edited date anywhere in the HTML.
 *
 * After it runs, commit data/latest.js and push. Cloudflare/GitHub Pages serves
 * the new file, and the desk's service worker fetches it with cache: no-store,
 * so the banner updates on the next load.
 */

import { copyFileSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

const here = dirname(fileURLToPath(import.meta.url));
const source = process.argv[2];

if (!source) {
  console.error('Usage: node publish-scan.mjs /path/to/generated/latest.js');
  process.exit(1);
}

const code = readFileSync(source, 'utf8');
if (!code.includes('window.__OPXP_MIN__') && !code.includes('window.OPXP_SNAPSHOT')) {
  console.error('Not an OPXP snapshot: missing window.__OPXP_MIN__ or window.OPXP_SNAPSHOT.');
  process.exit(1);
}

const sandbox = { window: {} };
try {
  vm.runInNewContext(code, sandbox, { timeout: 60000 });
} catch (err) {
  console.error('Snapshot did not evaluate cleanly: ' + err.message);
  process.exit(1);
}

const snap = sandbox.window.OPXP_SNAPSHOT;
if (!snap || !Array.isArray(snap.cards)) {
  console.error('Snapshot is missing its cards array.');
  process.exit(1);
}
if (!/^\d{4}-\d{2}-\d{2}$/.test(String(snap.as_of))) {
  console.error('Snapshot as_of is not YYYY-MM-DD: ' + snap.as_of);
  process.exit(1);
}
if (!Number.isFinite(Number(snap.card_count))) {
  console.error('Snapshot card_count is not a number: ' + snap.card_count);
  process.exit(1);
}

const target = join(here, 'data', 'latest.js');
copyFileSync(source, target);

console.log('Published scan ' + (snap.scan_id ?? '(no id)') + '.');
console.log('Desk will show: Market data as of ' + snap.as_of + ' (' + snap.card_count + ' cards).');
console.log('Wrote ' + target);
console.log('Next: git add tools/arbitrage-desk/data/latest.js && git commit && git push');
