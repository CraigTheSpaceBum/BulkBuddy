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

const htmlPathIndex = path.join(__dirname, '..', 'index.html');
const indexHtml = fs.readFileSync(htmlPathIndex, 'utf8');

const context = {
  console, Date, Map, Set, Math, Number, String, Array, Object, RegExp, JSON,
  encodeURIComponent,
  crypto: webcrypto,
  OFF_URL: 'https://world.openfoodfacts.org',
  CANADIAN_BRANDS: [
    { company: 'Saputo Inc.', hq: 'Montreal, QC', brands: ['Saputo'] },
    { company: 'Maple Leaf Foods', hq: 'Mississauga, ON', brands: ['Maple Leaf'] }
  ],
  NUTRIENTS: [
    ['Energy', 'kcal', 'k'], ['Protein', 'g', 'p'],
    ['Carbohydrates', 'g', 'c'], ['Total fat', 'g', 'f'],
    ['Dietary fibre', 'g', 'fiber'], ['Sodium', 'mg', 'sodium'],
    ['Potassium', 'mg', 'potassium']
  ],
  esc: value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])),
  normalizeSearch: value => String(value || '').normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '').toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ').trim()
};
if (context.normalizeSearch('Lait') !== 'lait') throw new Error('Test search normalization must preserve ASCII letters.');
context.col = (object, ...names) => {
  for (const name of names) if (object[name] !== undefined) return object[name];
  return '';
};
vm.createContext(context);
for (const name of [
  'parseCSV', 'nValue', 'compositionNutrition', 'matches', 'searchOnline',
  'friendlyCNFName', 'aliasesForCNFFood', 'friesConceptInQuery', 'expandOnlineQuery',
  'foodPhotoSearchTerm', 'foodPhotoWordMatches', 'foodPhotoCandidateScore', 'isValidFoodPhotoCandidate', 'nutrientRows',
  'foodTypeFor', 'recordMatchesBrand', 'recordMatchesType',
  'parseServingGrams', 'servingsFor', 'isFrenchLanguageProduct',
  'frenchCompanyForProduct', 'productNameForDisplay', 'mapOFFProduct'
]) {
  vm.runInContext(extractFunction(name), context, { filename: name + '.js' });
}

// Saved starter catalogue: it must work even when the full CNF ZIP and Open Food Facts are unavailable.
const starterPath = path.join(__dirname, '..', 'data', 'basic-foods-cnf-2026.json');
const starter = JSON.parse(fs.readFileSync(starterPath, 'utf8'));
const supplementalPath = path.join(__dirname, '..', 'data', 'supplemental-foods-cofid-2021.json');
const supplemental = JSON.parse(fs.readFileSync(supplementalPath, 'utf8'));
assert(supplemental.schemaVersion === 1 && supplemental.foods.length >= 2,
  'Supplemental CoFID rice dataset is missing.');
const whiteBasmati = supplemental.foods.find(x => x.sourceRecordId === '11-858');
const brownBasmati = supplemental.foods.find(x => x.sourceRecordId === '11-867');
assert(whiteBasmati && brownBasmati, 'White and brown basmati rice must remain separate records.');
assert(whiteBasmati.source === 'UK CoFID 2021' && brownBasmati.source === 'UK CoFID 2021',
  'Basmati foods must retain their UK CoFID source provenance.');
assert(context.matches(whiteBasmati, 'basmati rice') && context.matches(brownBasmati, 'basmati rice'),
  'Basmati rice search should find both white and brown cooked variants.');
assert(context.nValue(whiteBasmati, 'k') === 117 && context.nValue(brownBasmati, 'k') === 131,
  'Basmati rice energy mapping is incorrect.');

assert(starter.schemaVersion === 1, 'Starter catalogue schema version mismatch.');
assert(starter.foods.length >= 6, 'Starter catalogue unexpectedly small.');
assert(starter.foods.length >= 19, 'Expanded starter catalogue should include distinct rice and French-fry variants.');
const riceVariants = starter.foods.filter(x => ['4473','4475','4481','4482','4425','4523'].includes(String(x.code)));
assert(riceVariants.length >= 6, 'Separate cooked, dry/instant, parboiled, medium-grain and glutinous rice variants are missing.');
assert(new Set(riceVariants.map(x => x.code)).size === riceVariants.length, 'Rice variants must remain separate CNF food-code records.');
const fryVariants = starter.foods.filter(x => ['6516','6517','2185','2435','2186','2436','2434','7268'].includes(String(x.code)));
assert(fryVariants.length === 8, 'French-fry catalogue should include all eight seeded preparation variants.');
assert(fryVariants.every(x => x.aliases.includes('french fries') && x.aliases.includes('fries') && x.aliases.includes('fry')),
  'Every French-fry variant should have french fries / fries / fry search aliases.');
assert(context.friendlyCNFName('Grains, rice, white, long-grain, regular, cooked') === 'White long-grain rice, cooked',
  'Long CNF rice description was not converted to a user-friendly variant name.');
assert(context.friendlyCNFName('Potato, french-fried, frozen, shoestring, unprepared') === 'French fries, frozen, shoestring, unprepared',
  'French-fry CNF description was not converted to a friendly label.');
const apple = starter.foods.find(x => x.code === '1696');
const rice = starter.foods.find(x => x.code === '4523');
assert(apple && rice, 'Starter catalogue must include apple and cooked white rice.');
assert(context.matches(apple, 'apple'), 'Basic apple search did not match.');
assert(context.matches(apple, 'apples'), 'Apple plural alias search did not match.');
assert(context.matches(rice, 'rice'), 'Basic rice search did not match.');
assert(context.matches(rice, 'white rice'), 'Rice alias search did not match.');
const applePhotoTerm = context.foodPhotoSearchTerm({name:'Apple, raw, with skin',category:'Fruits and fruit juices'});
assert(applePhotoTerm.toLowerCase() === 'apple', 'Apple photo search should use its core food name.');
const fruitPhoto = {title:'File:Red apple on white background.jpg',imageinfo:[{mime:'image/jpeg',thumburl:'https://upload.wikimedia.org/apple.jpg',extmetadata:{}}]};
assert(context.isValidFoodPhotoCandidate(fruitPhoto,'apple'), 'Relevant apple image should be accepted.');
const pdfPhoto = {title:"File:Farmers Bulletin Food for children.pdf",imageinfo:[{mime:'application/pdf',thumburl:'https://example.invalid/book.jpg',extmetadata:{}}]};
assert(!context.isValidFoodPhotoCandidate(pdfPhoto,'apple'), 'PDF food bulletin must never be offered as an apple photo.');
const applePie = {title:'File:Fresh apple pie recipe.jpg',imageinfo:[{mime:'image/jpeg',thumburl:'https://upload.wikimedia.org/apple-pie.jpg',extmetadata:{}}]};
assert(!context.isValidFoodPhotoCandidate(applePie,'apple'), 'An apple pie should not be auto-selected as a plain apple photo.');
assert(context.foodPhotoSearchTerm({name:'White long-grain rice, cooked'}) === 'rice',
  'Rice photo lookup should use the core food rather than its preparation qualifiers.');
const irrelevantImage = {title:'File:Cat on a sofa.jpg',imageinfo:[{mime:'image/jpeg',thumburl:'https://upload.wikimedia.org/cat.jpg',extmetadata:{}}]};
assert(!context.isValidFoodPhotoCandidate(irrelevantImage,'apple'), 'Unrelated image must not be offered for an apple.');

const nutrientDisplay = context.nutrientRows({nutrients:{k:100}},100);
assert((nutrientDisplay.match(/class="nutrient-group"/g)||[]).length === 3,
  'Complete nutrient summary should render three side-by-side nutrient groups.');
assert(nutrientDisplay.includes('0.00 g') && !nutrientDisplay.includes('Not reported'),
  'Missing nutrient amounts should display as zero with their measurement unit.');
assert(source.includes('id="toggleFoodPhotoMenu"') && source.includes('photo-edit-menu hide'),
  'Food photo controls should be in a floating edit menu opened by the image pencil icon.');
assert(source.includes('Upload Photo') && source.includes('Find Product Photo') && source.includes('Remove Photo'),
  'Photo edit popup must contain upload, find, and remove actions.');
assert(!source.includes('Add a picture of this food, package label or finished meal.') &&
  !source.includes('Photos are saved locally in this browser.'),
  'Obsolete food-photo helper text should be removed.');
assert(source.includes('background:transparent') && source.includes('object-fit:contain'),
  'Food Details photo should have a transparent background and contain scaling.');
assert(source.includes('foodPhotoCandidateScore(b,term)-foodPhotoCandidateScore(a,term)') &&
  source.includes('autoFindFoodPhoto(rec)'),
  'Missing photos should trigger an automatically ranked food-photo lookup.');
assert(!source.includes('<th>Data source</th>') && !source.includes('<th>Nutrient</th>') &&
  !source.includes('Amount for selected portion'),
  'Complete nutrient summary should not render its old table headers or data-source column.');

const fries = starter.foods.find(x => x.code === '6516');
assert(fries, 'Frozen shoestring French fries starter variant is missing.');
assert(context.matches(fries, 'french fries'), 'French fries phrase search did not match the frozen generic variant.');
assert(context.matches(fries, 'fries'), 'Fries plural search did not match the frozen generic variant.');
assert(context.matches(fries, 'fry'), 'Fry singular search did not match the frozen generic variant.');
assert(context.expandOnlineQuery('fry') === 'french fries', 'Short fry query was not expanded for branded online product search.');
assert(context.expandOnlineQuery('frozen fries') === 'frozen french fries', 'Qualified fries query did not preserve its other search terms.');
const brandedFries = context.mapOFFProduct({
  code: '55555', product_name: 'French fries frozen',
  product_name_en: 'Frozen French Fries', brands: 'McCain',
  categories_tags: ['en:potato-products'], nutriments: {}
});
assert(context.matches(brandedFries, 'fry'), 'Branded French-fry result was not included by fry search.');
assert(context.recordMatchesBrand(brandedFries, 'McCain'), 'Brand filter did not retain the selected brand.');
const extendedBrandFries = { ...brandedFries, brand: 'McCain Foods Canada' };
assert(context.recordMatchesBrand(extendedBrandFries, 'McCain'),
  'Brand filter should match provider brand text that includes the selected brand.');
const superfries = context.mapOFFProduct({
  code: '66666', product_name: 'McCain Superfries Crinkle Cut',
  product_name_en: 'McCain Superfries Crinkle Cut', brands: 'McCain Foods Canada',
  categories_tags: ['en:frozen-potato-products'], nutriments: {}
});
assert(context.matches(superfries, 'fry'), 'The singular fry search should match branded Superfries products.');
assert(context.matches(superfries, 'fries'), 'The fries search should match branded Superfries products.');

assert(context.foodTypeFor(fries) === 'Vegetables', 'French fries should be filterable under vegetables.');
assert(context.recordMatchesType(fries, 'Vegetables'), 'Food-type filter rejected the French-fry variant.');
const appleProduce = {name:'Apple, raw, with skin', originalName:'Fruits, apple, raw, with skin', category:'Fruits and fruit juices'};
const broccoliProduce = {name:'Broccoli, raw', originalName:'Vegetables, broccoli, raw', category:'Vegetables and Vegetable Products'};
assert(context.foodTypeFor(appleProduce) === 'Fruit', 'CNF fruit group should be classified as Fruit.');
assert(context.foodTypeFor(broccoliProduce) === 'Vegetables', 'CNF vegetable group should be classified as Vegetables.');

assert(context.foodTypeFor({name:'Chicken breast, raw',category:'Meat'} ) === 'Meat & poultry',
  'Meat food-type classification failed.');

assert(context.nValue(apple, 'k') === 52, 'Starter apple energy data mismatch.');
assert(context.nValue(rice, 'k') === 130, 'Starter cooked-rice energy data mismatch.');
assert(context.servingsFor(apple).some(x => x.grams === 182), 'Apple medium serving is missing.');
assert(context.servingsFor(rice).some(x => x.grams === 166.9), 'Rice cup serving weight is missing.');
assert(source.includes("const STARTER_CATALOGUE_URL='./data/basic-foods-cnf-2026.json'"),
  'App is not wired to the saved starter catalogue file.');
assert(html.includes('min-width:1120px'),
  'Desktop-first minimum application width is missing.');
assert(!html.includes('@media(max-width:'),
  'Legacy mobile-specific layout rules should not remain in the desktop-only build.');
assert(html.includes('#foodModal .modal-panel{width:100vw;max-width:none;height:100vh'),
  'Food Details modal does not fill the desktop window.');
assert(html.includes('#foodModal #modalContent{flex:1;min-height:0;overflow:auto'),
  'Food Details content does not have its own scroll area.');
assert(source.includes('product_name_en,product_name_fr'),
  'English/French product-name source fields are not requested.');
assert(!source.includes('filter(x=>x.product_name||x.product_name_en).map(mapOFFProduct)'),
  'A branded-product search path still excludes French-localized product names.');
assert(html.includes('id="searchBrandFilter"') && html.includes('id="searchTypeFilter"'),
  'Unified search brand and food-type dropdowns are missing.');
assert(source.includes('state.records.filter(allow)') && source.includes('state.products.filter(allow)'),
  'Generic foods and branded products are not merged into the same search results.');
assert(source.includes('id="loadMoreResults"'),
  'Large catalogue browsing needs a load-more control.');
assert(source.includes('async function autoInstallFullCNF(force=false)') && source.includes('if(!state.cnfLoaded)autoInstallFullCNF()'),
  'Full CNF is not automatically installed on first use when absent.');
assert(source.includes('if(foodCount<5900)'),
  'Full CNF import is not validating for the complete approximately 5,993-food dataset.');
assert(source.includes("expandOnlineQuery(q)"),
  'Online branded searches are not expanding fry / fries synonyms.');
assert(source.includes("macros.pp.toFixed(0)+'%'") && source.includes("[['P',m.p,m.pp],['C',m.c,m.cp],['F',m.f,m.fp]]"),
  'Food Details Energy summary should show macro percentages rather than grams.');
assert(source.includes('<h3>Macronutrient targets</h3>') && !source.includes('Macronutrient targets · your diary'),
  'Macronutrient targets heading should be simplified.');
assert(source.includes("const SUPPLEMENTAL_CATALOGUE_URL='./data/supplemental-foods-cofid-2021.json'") &&
  source.includes('await installSupplementalCatalogue()'),
  'Supplemental CoFID basmati foods are not loaded on app startup.');
assert(!indexHtml.includes("R.food=()=>hd('NUTRITION','Search Food','Find generic and branded foods, inspect their nutrient labels, adjust portions and log them to your diary.')"),
  'Duplicate Search Food header should not be rendered above the food workspace.');
assert(indexHtml.includes("R.food=()=>'<iframe class=\"food-frame\""),
  'Search Food route should render the food workspace without its duplicate header.');
assert(html.includes('<button class="on" data-tab="search">Search food</button><button data-tab="history">All history</button>'),
  'Food Diary navigation button should be removed between Search Food and All History.');
assert(!html.includes('<button data-tab="diary">Food diary</button>'),
  'Food Diary tab still appears inside the Search Food workspace.');
assert(source.includes('filetype:bitmap -filemime:pdf -filemime:djvu') && source.includes('iiprop=url|mime|extmetadata'),
  'Wikimedia Commons search must request bitmap-only image files and MIME metadata.');
assert(source.includes('isValidFoodPhotoCandidate(page,term)') && source.includes('foodPhotoCandidateScore(b,term)-foodPhotoCandidateScore(a,term)'),
  'Commons results must be relevance-checked and ranked before they are offered as photos.');
assert(source.includes('id="retryCNFImport"') && source.includes('autoInstallFullCNF(true)'),
  'A previous failed CNF download needs a manual retry button.');
assert(source.includes("put('cnfAutoInstallError',state.cnfAutoError)"),
  'CNF download errors should persist across page reloads instead of silently disappearing.');
assert(source.includes("state.cnfLoaded=state.cnfRecordCount>=5900"),
  'A partial CNF import must not be marked as the complete food catalogue.');
assert(source.includes('Only \'+fullCount.toLocaleString()+\' of the expected 5,993 CNF food records are present.'),
  'A partial CNF dataset should be identified as incomplete.');

assert(source.includes("Fruit: '+fruitCount.toLocaleString()+' · Vegetables: '+vegetableCount.toLocaleString()"),
  'Fruit and vegetable catalogue counts should be visible.');
assert(source.includes('data-food-type="Fruit"') && source.includes('data-food-type="Vegetables"'),
  'Quick browse controls for all fruits and vegetables are missing.');
assert(source.includes('await installStarterCatalogue()'),
  'Starter catalogue is not loaded during app startup.');
assert(source.includes("state.starterCatalogueError?"),
  'Starter catalogue loading errors are not surfaced.');
assert(source.includes("state.searchError=''"),
  'Stale online search errors are not cleared when retrying.');
context.render = async () => {};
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

// English product names should win over a French primary label when the source provides one.
const bilingual = context.mapOFFProduct({
  code: '11111', product_name: 'Lait 2 %', product_name_fr: 'Lait 2 %',
  product_name_en: '2% milk', generic_name_en: '2% milk', lc: 'fr',
  languages_tags: ['en:french'], brands: 'Saputo', nutriments: {}
});
assert(bilingual.name === '2% milk', 'English product name was not preferred over French product_name.');
assert(bilingual.originalName === 'Lait 2 %', 'Original French product name was not preserved.');
assert(context.matches(bilingual, 'lait'), 'Search no longer matches the original French product name.');

// If a known Quebec-based French-language brand has no English product title, use its English generic name.
const frenchGenericFallback = context.mapOFFProduct({
  code: '22222', product_name: 'Lait sans lactose 2 %',
  product_name_fr: 'Lait sans lactose 2 %', generic_name_en: 'Lactose-free 2% milk',
  lc: 'fr', languages_tags: ['en:french'], brands: 'Saputo', nutriments: {}
});
assert(frenchGenericFallback.name === 'Lactose-free 2% milk',
  'French-language product did not fall back to its available English generic name.');
assert(frenchGenericFallback.productDetails.originalProductName === 'Lait sans lactose 2 %',
  'French source name was not retained in product details.');
assert(frenchGenericFallback.productDetails.englishNameNotice.includes('no English product name'),
  'Generic-name fallback was not explained to the user.');

// Do not substitute a generic translation for a French label from a non-French-company brand.
const otherCompanyFrench = context.mapOFFProduct({
  code: '33333', product_name: 'Poitrine de dinde fumée',
  product_name_fr: 'Poitrine de dinde fumée', generic_name_en: 'Smoked turkey breast',
  lc: 'fr', languages_tags: ['en:french'], brands: 'Maple Leaf', nutriments: {}
});
assert(otherCompanyFrench.name === 'Poitrine de dinde fumée',
  'Generic English fallback was applied outside the French-company/French-product case.');

// When no English wording exists for that French-company product, preserve the original and disclose the limitation.
const frenchNoTranslation = context.mapOFFProduct({
  code: '44444', product_name: 'Lait fermier entier',
  product_name_fr: 'Lait fermier entier', lc: 'fr',
  languages_tags: ['en:french'], brands: 'Saputo', nutriments: {}
});
assert(frenchNoTranslation.name === 'Lait fermier entier',
  'Missing English translation should not cause a fabricated product name.');
assert(frenchNoTranslation.productDetails.englishNameNotice.includes('does not provide an English translation'),
  'Missing English translation notice is missing.');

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
assert(source.includes("starterCount+' starter foods ready'") && source.includes("'Food catalogue loading'"),
  'CNF-independent starter catalogue status is missing.');
assert(html.includes('data-tab="customs"') && html.includes('createCustomIngredient'),
  'Custom food and ingredient interface is missing.');
assert(source.includes('rec.customData||rec.nutrients||{}'),
  'Custom nutrient snapshots are not retained when logging.');

(async () => {
  // Simulate a valid Open Food Facts response with no matches. The saved local foods must still match.
  context.state = { query: 'apple', offCache: {}, lastOffSearchAt: 0, products: [], searching: false, searchError: '' };
  context.fetch = async () => ({ ok: true, json: async () => ({ products: [] }) });
  await context.searchOnline();
  assert(context.state.products.length === 0, 'Mock empty online results were not empty.');
  assert(context.matches(apple, 'apple'), 'Local apple match disappeared when online search returned no products.');

  // Simulate a failed online request: the UI state must keep the explicit error rather than disguising it as no-match.
  context.state.query = 'rice';
  context.state.offCache = {};
  context.state.lastOffSearchAt = 0;
  context.fetch = async () => { throw new Error('Mock network unavailable'); };
  await context.searchOnline();
  assert(context.state.searchError.includes('Mock network unavailable'), 'Online failure was not stored for a visible error state.');
  assert(context.matches(rice, 'rice'), 'Local rice match disappeared after an online request failure.');

  console.log(JSON.stringify({
    syntax: 'pass',
    csvImport: 'pass',
    cnfNutrientMapping: 'pass',
    brandedProductMapping: 'pass',
    servingUnitSafety: 'pass',
    customNutrientSnapshot: 'pass',
    recipeUnknownPropagation: 'pass',
    searchWithoutCNF: 'pass',
    starterCatalogueFile: 'pass',
    basicAppleSearch: 'pass',
    basicRiceSearch: 'pass',
    localFallbackWithEmptyOnlineResults: 'pass',
    onlineFailureDiagnosis: 'pass',
    riceVariantCatalogue: 'pass',
    basmatiRiceSupplement: 'pass',
    frenchFriesSynonyms: 'pass',
    brandedFrenchFriesSearch: 'pass',
    brandAndFoodTypeFilters: 'pass',
    fullCNFAutoInstall: 'pass',
    desktopUnifiedResults: 'pass',
    macroPercentageSummary: 'pass',
    duplicateSearchHeaderRemoved: 'pass',
    foodDiaryTabRemoved: 'pass',
    commonsImageMIMEAndRelevance: 'pass',
    failedCNFAutoRetryVisible: 'pass',
    partialCNFImportDetection: 'pass',
    fruitVegetableCategoryClassification: 'pass',
    fruitVegetableBrowseControls: 'pass',
    starterFoodCount: starter.foods.length,
    canadianBrandGroups: groups.length,
    brandEntries: entries.length,
    distinctBrandNames: uniqueNames.size
  }, null, 2));
})().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
