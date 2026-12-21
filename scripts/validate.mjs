#!/usr/bin/env node
// Validates module JSON files (and content/glossary.json if present) against docs/CONTENT_SPEC.md.
// Usage: node scripts/validate.mjs [file ...]   (no args = all modules + glossary)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const curriculum = JSON.parse(fs.readFileSync(path.join(root, 'content/curriculum.json'), 'utf8'));
const ids = new Set(curriculum.modules.map((m) => m.id));
const BESPOKE = new Set(['cell', 'dna-helix', 'replication-fork', 'central-dogma', 'membrane', 'enzyme-kinetics',
  'dose-response', 'cell-cycle', 'apoptosis', 'rtk-cascade', 'warburg', 'n-glycan', 'antibody', 'adc', 'protac',
  'checkpoint', 'car-t', 'synthetic-lethality', 'kaplan-meier', 'forest-plot']);
const SRC_TYPES = new Set(['textbook', 'review', 'primary', 'regulatory', 'database', 'guideline', 'web']);

let files = process.argv.slice(2);
const validateAll = !files.length;
if (!files.length) {
  const dir = path.join(root, 'content/modules');
  files = fs.readdirSync(dir).filter((f) => f.endsWith('.json')).map((f) => path.join(dir, f));
}

let totalErrors = 0;
const glossPath = path.join(root, 'content/glossary.json');
for (const file of files.filter((f) => path.resolve(f) !== glossPath)) {
  const errs = [];
  const warn = [];
  let m;
  try { m = JSON.parse(fs.readFileSync(file, 'utf8')); } catch (e) { console.log(`${file}: INVALID JSON: ${e.message}`); totalErrors++; continue; }
  const E = (msg) => errs.push(msg);
  const srcIds = new Set();
  if (!ids.has(m.id)) E(`id "${m.id}" not in curriculum`);
  if (path.basename(file, '.json') !== m.id) E(`file name should be ${m.id}.json`);
  for (const k of ['title', 'summary']) if (typeof m[k] !== 'string' || !m[k].trim()) E(`missing ${k}`);
  if (!Array.isArray(m.objectives) || m.objectives.length < 2) E('need >=2 objectives');
  if (!Array.isArray(m.sources) || m.sources.length < 3) E('need >=3 sources');
  for (const s of m.sources || []) {
    if (typeof s.id !== 'number') E(`source without numeric id: ${JSON.stringify(s).slice(0, 80)}`);
    if (srcIds.has(s.id)) E(`duplicate source id ${s.id}`);
    srcIds.add(s.id);
    if (!s.citation) E(`source ${s.id} missing citation`);
    if (!/^https:\/\//.test(s.url || '')) E(`source ${s.id} missing https url`);
    if (!SRC_TYPES.has(s.type)) E(`source ${s.id} bad type ${s.type}`);
  }
  const used = new Set();
  const cites = (where, c, required = true) => {
    if (!Array.isArray(c) || !c.length) { if (required) E(`${where}: missing cite`); return; }
    for (const id of c) { if (!srcIds.has(id)) E(`${where}: cites unknown source ${id}`); used.add(id); }
  };
  const checkQ = (where, q) => {
    if (!q || typeof q !== 'object') return E(`${where}: bad question`);
    if (!q.explanation) E(`${where}: missing explanation`);
    cites(where, q.cite);
    switch (q.type) {
      case 'mcq':
        if (!q.q || !Array.isArray(q.options) || q.options.length < 3) E(`${where}: mcq needs q + >=3 options`);
        if (!Number.isInteger(q.answer) || q.answer < 0 || q.answer >= (q.options || []).length) E(`${where}: mcq answer index out of range`);
        break;
      case 'multi':
        if (!q.q || !Array.isArray(q.options) || q.options.length < 3) E(`${where}: multi needs q + >=3 options`);
        if (!Array.isArray(q.answers) || !q.answers.length || q.answers.some((a) => !Number.isInteger(a) || a < 0 || a >= q.options.length)) E(`${where}: multi answers invalid`);
        break;
      case 'tf':
        if (!q.q || typeof q.answer !== 'boolean') E(`${where}: tf needs q + boolean answer`);
        break;
      case 'cloze':
        if (!q.q || (q.q.match(/___/g) || []).length !== 1) E(`${where}: cloze needs exactly one ___`);
        if (!Array.isArray(q.accept) || !q.accept.length) E(`${where}: cloze needs accept[]`);
        break;
      case 'order':
        if (!q.q || !Array.isArray(q.items) || q.items.length < 3) E(`${where}: order needs >=3 items`);
        break;
      case 'match':
        if (!q.q || !Array.isArray(q.pairs) || q.pairs.length < 3 || q.pairs.some((p) => !Array.isArray(p) || p.length !== 2)) E(`${where}: match needs >=3 [l,r] pairs`);
        break;
      default: E(`${where}: unknown question type ${q.type}`);
    }
  };
  const checkV = (where, v) => {
    if (!v || typeof v !== 'object') return E(`${where}: bad visual`);
    switch (v.kind) {
      case 'steps': if (!Array.isArray(v.steps) || v.steps.length < 3) E(`${where}: steps needs >=3`); break;
      case 'cycle': if (!Array.isArray(v.stages) || v.stages.length < 3) E(`${where}: cycle needs >=3 stages`); break;
      case 'flow': {
        if (!Array.isArray(v.nodes) || v.nodes.length < 3) { E(`${where}: flow needs >=3 nodes`); break; }
        const n = new Set(v.nodes.map((x) => x.id));
        for (const e of v.edges || []) if (!n.has(e.from) || !n.has(e.to)) E(`${where}: edge ${e.from}->${e.to} references missing node`);
        break;
      }
      case 'compare': if (!Array.isArray(v.columns) || !Array.isArray(v.rows) || v.rows.some((r) => r.length !== v.columns.length)) E(`${where}: compare rows must match columns length`); break;
      case 'timeline': if (!Array.isArray(v.events) || v.events.length < 3) E(`${where}: timeline needs >=3 events`); break;
      case 'scale': if (!Array.isArray(v.items) || v.items.length < 2 || v.items.some((i) => typeof i.value !== 'number')) E(`${where}: scale needs numeric items`); break;
      case 'bespoke': if (!BESPOKE.has(v.name)) E(`${where}: unknown bespoke diagram ${v.name}`); break;
      default: E(`${where}: unknown visual kind ${v.kind}`);
    }
  };
  let visuals = 0;
  if (!Array.isArray(m.lessons) || m.lessons.length < 2) E('need >=2 lessons');
  (m.lessons || []).forEach((l, li) => {
    const w = `lesson ${li + 1}`;
    if (!l.title) E(`${w}: missing title`);
    if (!Array.isArray(l.blocks) || !l.blocks.length) return E(`${w}: no blocks`);
    let hasCheck = false;
    l.blocks.forEach((b, bi) => {
      const bw = `${w} block ${bi + 1}`;
      if (['text', 'keyfact', 'pharma'].includes(b.type)) {
        if (!b.md) E(`${bw}: missing md`);
        if (/<[a-z]/i.test(b.md || '')) E(`${bw}: raw HTML not allowed`);
        cites(bw, b.cite);
      } else if (b.type === 'visual') {
        checkV(bw, b.visual); cites(bw, b.cite, b.visual?.kind !== 'bespoke'); visuals++;
        // Optional predict-then-reveal question, asked before the visual is shown.
        if (b.predict !== undefined) checkQ(`${bw} predict`, b.predict);
        if (b.visual && b.visual.predict !== undefined) E(`${bw}: put "predict" on the block, not inside "visual"`);
      }
      else if (b.type === 'check') { checkQ(bw, b.question); hasCheck = true; }
      else E(`${bw}: unknown block type ${b.type}`);
    });
    if (!hasCheck) warn.push(`${w}: no check question`);
  });
  if (visuals < 2) warn.push(`only ${visuals} visual(s); aim for >=2`);
  if (!Array.isArray(m.quiz) || m.quiz.length < 8) E('quiz needs >=8 questions');
  (m.quiz || []).forEach((q, i) => checkQ(`quiz ${i + 1}`, q));
  const types = new Set((m.quiz || []).map((q) => q.type));
  if (types.size < 3) warn.push('quiz uses fewer than 3 question types');
  if (!Array.isArray(m.flashcards) || m.flashcards.length < 6) E('need >=6 flashcards');
  (m.flashcards || []).forEach((f, i) => { if (!f.front || !f.back) E(`flashcard ${i + 1}: front/back`); cites(`flashcard ${i + 1}`, f.cite); });
  for (const s of srcIds) if (!used.has(s)) warn.push(`source ${s} never cited`);
  const name = path.basename(file);
  if (errs.length) { console.log(`✗ ${name}: ${errs.length} error(s)`); errs.forEach((e) => console.log(`   - ${e}`)); }
  else console.log(`✓ ${name}`);
  warn.forEach((w) => console.log(`   (warning) ${w}`));
  totalErrors += errs.length;
}
// Glossary (optional): content/glossary.json = [{ term, aliases[], definition, module, cite? }].
const glossFile = path.join(root, 'content/glossary.json');
if (fs.existsSync(glossFile) && (validateAll || files.some((f) => path.resolve(f) === glossFile))) {
  const errs = [];
  let g = null;
  try { g = JSON.parse(fs.readFileSync(glossFile, 'utf8')); } catch (e) { errs.push(`INVALID JSON: ${e.message}`); }
  if (g && !Array.isArray(g)) errs.push('must be an array of { term, aliases, definition, module }');
  const seenForms = new Map();
  const moduleSources = (id) => {
    const f = path.join(root, 'content/modules', id + '.json');
    try { return new Set(JSON.parse(fs.readFileSync(f, 'utf8')).sources.map((x) => x.id)); } catch (e) { return null; }
  };
  (Array.isArray(g) ? g : []).forEach((t, i) => {
    const w = `entry ${i + 1}${t && t.term ? ` ("${t.term}")` : ''}`;
    if (!t || typeof t !== 'object') return errs.push(`${w}: not an object`);
    if (typeof t.term !== 'string' || !t.term.trim()) errs.push(`${w}: missing term`);
    if (typeof t.definition !== 'string' || !t.definition.trim()) errs.push(`${w}: missing definition`);
    if (/<[a-z]/i.test(t.definition || '')) errs.push(`${w}: raw HTML not allowed`);
    if (t.aliases !== undefined && (!Array.isArray(t.aliases) || t.aliases.some((a) => typeof a !== 'string' || !a.trim()))) errs.push(`${w}: aliases must be an array of non-empty strings`);
    if (typeof t.module !== 'string' || !ids.has(t.module)) errs.push(`${w}: module "${t.module}" not in curriculum`);
    [t.term].concat(t.aliases || []).forEach((f) => {
      if (typeof f !== 'string') return;
      const k = f.trim().toLowerCase();
      if (seenForms.has(k)) errs.push(`${w}: duplicate term/alias "${f}" (also in ${seenForms.get(k)})`);
      else seenForms.set(k, w);
    });
    if (t.cite !== undefined) {
      const srcs = typeof t.module === 'string' ? moduleSources(t.module) : null;
      if (!Array.isArray(t.cite) || !t.cite.length) errs.push(`${w}: cite must be a non-empty array of source ids`);
      else if (!srcs) errs.push(`${w}: cite given but module file content/modules/${t.module}.json is missing`);
      else t.cite.forEach((c) => { if (!srcs.has(c)) errs.push(`${w}: cites unknown source ${c} of ${t.module}`); });
    }
  });
  if (errs.length) { console.log(`✗ glossary.json: ${errs.length} error(s)`); errs.forEach((e) => console.log(`   - ${e}`)); }
  else console.log(`✓ glossary.json (${g.length} terms)`);
  totalErrors += errs.length;
}
// Learning routes (optional curriculum.routes): ids exist, no duplicates, order respects prerequisites.
if (validateAll) {
  const L = createRequire(import.meta.url)('../site/js/logic.js');
  const rErrs = L.routeProblems(curriculum);
  if (rErrs.length) { console.log(`✗ curriculum.json routes: ${rErrs.length} error(s)`); rErrs.forEach((e) => console.log(`   - ${e}`)); }
  else if (Array.isArray(curriculum.routes)) console.log(`✓ curriculum.json routes (${curriculum.routes.length})`);
  totalErrors += rErrs.length;
}
process.exit(totalErrors ? 1 : 0);
