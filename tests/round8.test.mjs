// Round 8: compact route panel in the tree view. Run: node --test tests/
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const app = readFileSync(new URL('../site/js/app.js', import.meta.url), 'utf8');
const css = readFileSync(new URL('../site/css/app.css', import.meta.url), 'utf8');

test('route step chips are folded by default behind a "Show all n steps" toggle', () => {
  const fn = app.slice(app.indexOf('function routeAll('), app.indexOf('function routeDesc('));
  assert.match(fn, /Show all \$\{n\} steps/);
  assert.doesNotMatch(fn, /open:/, 'details must not be opened by default');
});

test('track filters are hidden and reset while a route is selected', () => {
  assert.match(app, /legend\.hidden = !!route/);
  assert.match(app, /if \(route && treeFilter\) \{ treeFilter = null;/);
});

test('route description is clamped at every width (1 line wide, 2 on phones)', () => {
  const fn = app.slice(app.indexOf('function routeDesc('), app.indexOf('function treeMode('));
  assert.doesNotMatch(fn, /innerWidth >= 720\) return p/);
  assert.match(css, /min-width: 721px\) \{ \.route-desc\.clamp \{ -webkit-line-clamp: 1/);
});
