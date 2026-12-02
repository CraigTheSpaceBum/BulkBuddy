#!/usr/bin/env node
'use strict';

// Lightweight regression tests for the standalone BulkBuddy Food Explorer.
// Run from the repository root with: node tests/food-smoke-test.js

const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { webcrypto } = require('node:crypto');

const htmlPath = path.join(__dirname, '..', 'food.html');
const html = fs.readFileSync(htmlPath, 'utf8');
const scripts = [...html.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/g)];
if (!scripts.length) throw new Error('No inline food-app script found.');
const source = scripts[scripts.length - 1][1];
new vm.Script(source, { filename: 'food.html:inline-script' });

function extractFunction(name) {
  const match = source.match(new RegExp('(?:async )?function ' + name + '\\([^\\n]*'));
  if (!match) throw new Error('Missing function: ' + name);
  const start = match.index;
  const opening = source.indexOf('{', start);
  let depth = 0, quote = null, escaped = false;
  for (let i = opening; i < source.length; i++) {
    const ch = source[i];
    if (quote) {
      if (escaped) escaped = false;
      else if (ch === '\\') escaped = true;
      else if (ch === quote) quote = null;
      continue;
    }
    if (ch === '"' || ch === "'" || ch === '`') { quote = ch; continue; }
    if (ch === '{') depth++;
    else if (ch === '}' && --depth === 0) return source.slice(start, i + 1);
  }
  throw new Error('Unclosed function: ' + name);
}

const context = {
  console, Date, Map, Set, Math, Number, String, Array, Object, RegExp, JSON,
  crypto: webcrypto,
  OFF_URL: 'https://world.openfoodfacts.org',
  NUTRIENTS: [
    ['Energy', 'kcal', 'k'], ['Protein', 'g', 'p'],
    ['Carbohydrates', 'g', 'c'], ['Total fat', 'g', 'f'],
    ['Dietary fibre', 'g', 'fiber'], ['Sodium', 'mg', 'sodium'],
    ['Potassium', 'mg', 'potassium']
  ],
  normalizeSearch: value => String(value || '').normalize('NFD')
    .replace(/[\\u0300-\\u036f]/g, '').toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ').trim()
};
context.col = (object, ...names) => {
  for (const name of names) if (object[name] !== undefined) return object[name];
  return '';
};
vm.createContext(context);
for (const name of [
  'parseCSV', 'nValue', 'compositionNutrition',
  'parseServingGrams', 'servingsFor', 'mapOFFProduct'
]) {
  vm.runInContext(extractFunction(name), context, { filename: name + '.js' });
}

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

// CSV importer: BOM, quoted commas and ordinary fields.
const csv = context.parseCSV(
  '\uFEFFFood_Code,Food_Description_EN,Comment_EN\n' +
  '100,"Chicken, roasted","line one"\n'
);
assert(csv.length === 1, 'CSV row count mismatch.');
assert(csv[0].Food_Code === '100', 'CSV BOM/header parsing failed.');
assert(csv[0].Food_Description_EN === 'Chicken, roasted', 'Quoted CSV comma parsing failed.');

// CNF nutrient lookup: kJ is normalized to kcal, and extended nutrients stay accessible.
const cnf = {
  nutrients: [
    { name: 'Energy', unit: 'kJ', value: 418.4 },
    { name: 'Potassium', unit: 'mg', value: 250 },
    { name: 'Vitamin C', unit: 'mg', value: 12 }
  ]
};
assert(Math.abs(context.nValue(cnf, 'k') - 100) < 1e-9, 'CNF kJ-to-kcal conversion failed.');
assert(context.nValue(cnf, 'potassium') === 250, 'CNF potassium lookup failed.');
assert(context.nValue(cnf, 'vitC') === 12, 'CNF extended nutrient lookup failed.');

// Product serving sizes: only explicit gram units are converted to a gram weight.
assert(context.parseServingGrams('1 bar (40 g)') === 40, 'Serving gram parsing failed.');
assert(context.parseServingGrams('2 slices 55g') === 55, 'Unparenthesized gram parsing failed.');
assert(context.parseServingGrams('1 cup (240 ml)') === null, 'Volume was incorrectly treated as mass.');

const bar = context.mapOFFProduct({
  code: '12345', product_name: 'Test Bar', brands: 'Test Brand',
  serving_size: '1 bar (40 g)',
  nutriments: { 'energy-kcal_100g': 250, proteins_100g: 5 }
});
assert(bar.servings[0].grams === 40, 'Branded serving mass was not retained.');
assert(bar.nutrients.k === 250, 'Branded energy mapping failed.');
assert(bar.brand === 'Test Brand', 'Branded product name mapping failed.');

const soup = context.mapOFFProduct({
  code: '67890', product_name: 'Test Soup',
  serving_size: '1 cup (240 ml)', nutriments: {}
});
assert(soup.servings.length === 0, 'Volume-only product serving should not be converted to grams.');
assert(context.servingsFor(soup).length === 1 &&
  context.servingsFor(soup)[0].grams === 100,
  'Explicit 100 g fallback serving was not retained.');

// Custom fields and recipe composition: unknown values remain null, not zero.
assert(context.nValue({ nutrients: [], customData: { k: 110, p: 8 } }, 'k') === 110,
  'Custom nutrient lookup failed.');
context.state = {
  composition: [
    { grams: 100, baseNutrients: { k: 100, p: 10 } },
    { grams: 100, baseNutrients: { k: 200, p: null } }
  ]
};
const mix = context.compositionNutrition();
assert(mix.totalGrams === 200 && mix.result.k === 150,
  'Recipe mass-weighted energy calculation failed.');
assert(mix.result.p === null,
  'Recipe incorrectly converted a missing ingredient nutrient to zero.');

// Catalogue size and no-CNF usability regression checks.
const brandBlock = source.match(/const CANADIAN_BRANDS=\[([\s\S]*?)\];/);
assert(brandBlock, 'Canadian brand catalogue not found.');
const groups = [...brandBlock[1].matchAll(/brands:\[([\s\S]*?)\]/g)];
const entries = groups.flatMap(match =>
  (match[1].match(/'(?:[^'\\\\]|\\\\.)*'/g) || []).map(item => item.slice(1, -1))
);
const uniqueNames = new Set(entries.map(name => name.toLowerCase()));
assert(groups.length === 59, 'Expected 59 Canadian brand groups.');
assert(entries.length === 202, 'Expected 202 company/brand entries.');
assert(uniqueNames.size === 200, 'Expected 200 distinct brand names.');
assert(!html.includes('CNF database not imported'),
  'Blocking CNF-not-imported message still appears in the food page.');
assert(html.includes('Live food &amp; brand search ready'),
  'CNF-independent search status is missing.');
assert(html.includes('data-tab="customs"') && html.includes('createCustomIngredient'),
  'Custom food and ingredient interface is missing.');
assert(source.includes('rec.customData||rec.nutrients||{}'),
  'Custom nutrient snapshots are not retained when logging.');

console.log(JSON.stringify({
  syntax: 'pass',
  csvImport: 'pass',
  cnfNutrientMapping: 'pass',
  brandedProductMapping: 'pass',
  servingUnitSafety: 'pass',
  customNutrientSnapshot: 'pass',
  recipeUnknownPropagation: 'pass',
  searchWithoutCNF: 'pass',
  canadianBrandGroups: groups.length,
  brandEntries: entries.length,
  distinctBrandNames: uniqueNames.size
}, null, 2));
