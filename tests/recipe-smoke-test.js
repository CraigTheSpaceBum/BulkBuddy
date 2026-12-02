#!/usr/bin/env node
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const foodHtml = fs.readFileSync(path.join(__dirname, '..', 'food.html'), 'utf8');
const scripts = [...html.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/g)];
if (!scripts.length) throw new Error('Missing BulkBuddy application script.');
const source = scripts[scripts.length - 1][1];
new vm.Script(source, { filename: 'index.html:inline-script' });

function assert(condition, message) {
  if (!condition) throw new Error(message);
}
function extractFunction(name) {
  const match = source.match(new RegExp('function\\s+' + name + '\\s*\\('));
  if (!match) throw new Error('Missing recipe helper: ' + name);
  const start = match.index;
  const paramsEnd = source.indexOf(')', start);
  const opening = source.indexOf('{', paramsEnd);
  let depth = 0, quote = null, escaped = false;
  for (let i = opening; i < source.length; i++) {
    const ch = source[i];
    if (quote) {
      if (escaped) escaped = false;
      else if (ch === '\\') escaped = true;
      else if (ch === quote) quote = null;
      continue;
    }
    if (ch === '"' || ch === "'" || ch === '\`') { quote = ch; continue; }
    if (ch === '{') depth++;
    else if (ch === '}' && --depth === 0) return source.slice(start, i + 1);
  }
  throw new Error('Unclosed function: ' + name);
}
const context = {
  Math, Number, String, Array, Object, RegExp, JSON,
  RECIPE_NUTRIENTS: ['k','p','c','f','fiber','sugar','sodium','potassium','calcium','iron','vitC']
};
vm.createContext(context);
for (const name of [
  'recipeNutrient', 'recipeItemGrams', 'recipeNutrientTotals',
  'recipePerServing', 'recipeMealDbApiBase', 'recipeMapMealDB', 'recipeMapEdamamHit',
  'recipeMapSpoonacular', 'recipeFilterAndSort'
]) vm.runInContext(extractFunction(name), context, { filename: name + '.js' });

const egg = {
  name: 'Egg, whole, raw', source: 'Health Canada · CNF 2026',
  nutrients: { k: 143, p: 12.6, c: 0.72, f: 9.5, sodium: 142 },
  servings: [{ name: '1 large egg', grams: 50 }]
};
const bacon = {
  name: 'Bacon, cooked', source: 'Health Canada · CNF 2026',
  nutrients: { k: 541, p: 37, c: 1.4, f: 42 },
  servings: [{ name: '1 slice bacon', grams: 8 }]
};
const eggItem = {
  name: egg.name, amount: 2, unitIndex: 0,
  units: [{ label: '1 large egg', gramsPer: 50 }],
  per100: egg.nutrients
};
const baconItem = {
  name: bacon.name, amount: 4, unitIndex: 0,
  units: [{ label: '1 slice bacon', gramsPer: 8 }],
  per100: bacon.nutrients
};
assert(context.recipeItemGrams(eggItem) === 100, 'Two eggs must convert to 100 g using the selected serving.');
assert(context.recipeItemGrams(baconItem) === 32, 'Four bacon slices must convert to 32 g using the selected serving.');
const total = context.recipeNutrientTotals([eggItem, baconItem]);
assert(Math.abs(total.totals.k - (143 + 541 * .32)) < .001, 'Whole-recipe energy total is incorrect.');
assert(Math.abs(total.totals.p - (12.6 + 37 * .32)) < .001, 'Whole-recipe protein total is incorrect.');
assert(total.coverage.k === 2, 'Nutrition coverage must count ingredients with known values.');
const per = context.recipePerServing(total.totals, 2);
assert(Math.abs(per.k - total.totals.k / 2) < .001, 'Per-serving energy must divide the whole recipe by yield.');
const partial = context.recipeNutrientTotals([{...eggItem, per100:{k:143,p:null}}]);
assert(partial.totals.p === null, 'Unknown nutrients must stay unknown, not be converted to zero.');

assert(context.recipeMealDbApiBase({themealdbKey:'abc123'}) === 'https://www.themealdb.com/api/json/v1/abc123', 'Configured TheMealDB key must be used in API URLs.');
assert(context.recipeMealDbApiBase({}) === 'https://www.themealdb.com/api/json/v1/1', 'TheMealDB should default to the free test key when no key is configured.');

const meal = context.recipeMapMealDB({
  idMeal: '123', strMeal: 'Test chicken bowl', strMealThumb: 'https://www.themealdb.com/images/test.jpg',
  strCategory: 'Chicken', strArea: 'Canadian', strSource: 'https://example.com/recipe',
  strIngredient1: 'Chicken breast', strMeasure1: '2 pieces',
  strIngredient2: 'Rice', strMeasure2: '1 cup',
  strIngredient3: '', strMeasure3: '', strInstructions: 'Cook the chicken.\nServe over rice.'
});
assert(meal.name === 'Test chicken bowl' && meal.ingredients.length === 2, 'TheMealDB mapping must preserve recipe name and populated ingredients.');
assert(meal.image.includes('themealdb.com') && meal.sourceUrl.includes('example.com'), 'TheMealDB mapping must retain its image and source link.');
assert(meal.instructions.includes('Serve over rice'), 'TheMealDB mapping must retain cooking instructions.');

const edamam = context.recipeMapEdamamHit({recipe:{
  uri:'https://edamam.test/recipe_abc', label:'Edamam eggs', image:'https://example.com/eggs.jpg',
  source:'Example Kitchen', url:'https://example.com/eggs', yield:2, calories:500,
  totalNutrients:{PROCNT:{quantity:30},CHOCDF:{quantity:20},FAT:{quantity:18}},
  ingredientLines:['2 eggs'], mealType:['breakfast'], cuisineType:['american'], dietLabels:['high-protein']
}});
assert(edamam.source === 'Edamam' && edamam.sourceSite === 'Example Kitchen', 'Edamam results must retain provider and publisher attribution.');
assert(edamam.sourceNutrition.k === 250 && edamam.sourceNutrition.p === 15, 'Edamam per-serving nutrition must be scaled by recipe yield.');

const spoon = context.recipeMapSpoonacular({
  id:42,title:'Spoonacular pasta',image:'https://example.com/pasta.jpg',sourceName:'Example Pasta Site',
  sourceUrl:'https://example.com/pasta',servings:3,readyInMinutes:25,
  nutrition:{nutrients:[{name:'Calories',amount:420},{name:'Protein',amount:22},{name:'Carbohydrates',amount:51},{name:'Fat',amount:12}]},
  cuisines:['Italian'],dishTypes:['dinner'],diets:['high-protein'],
  extendedIngredients:[{original:'200 g pasta'}]
});
assert(spoon.source === 'Spoonacular' && spoon.sourceSite === 'Example Pasta Site', 'Spoonacular results must retain provider and website attribution.');
assert(spoon.prepMinutes === 25 && spoon.caloriesPerServing === 420 && spoon.ingredients.length === 1, 'Spoonacular recipe details were not mapped correctly.');

const catalog = [
  {name:'Fast Canadian breakfast',source:'TheMealDB',cuisine:'Canadian',mealType:'Breakfast',prepMinutes:15,tags:['vegetarian'],caloriesPerServing:350,proteinPerServing:20},
  {name:'Italian dinner',source:'Spoonacular',cuisine:'Italian',mealType:'Dinner',prepMinutes:40,tags:['high-protein'],caloriesPerServing:600,proteinPerServing:40},
  {name:'Canadian high protein lunch',source:'Edamam',cuisine:'Canadian',mealType:'Lunch',prepMinutes:20,tags:['high-protein'],caloriesPerServing:500,proteinPerServing:35}
];
const filtered = context.recipeFilterAndSort(catalog,{cuisine:'Canadian',maxTime:25,sort:'protein'});
assert(filtered.length === 2 && filtered[0].proteinPerServing === 35, 'Cuisine, time and protein sort filters must be applied.');
assert(context.recipeFilterAndSort(catalog,{source:'Spoonacular'}).length === 1, 'Source filter must isolate a provider.');

assert(html.includes('id="recipeModal"') && html.includes('data-act="recipeOpen"'), 'New Recipe must open the popup modal from the page header.');
assert(html.includes('id="recipeFoodSearch"') && html.includes("recipeFoodCall(online?'searchProducts':'search'"), 'Recipe ingredients must use the existing food search API.');
assert(html.includes("'https://www.themealdb.com/api/json/v1/'+encodeURIComponent(key)") && html.includes("+'/search.php?s='") && html.includes('https://api.edamam.com/api/recipes/v2') && html.includes('https://api.spoonacular.com/recipes/complexSearch'), 'Recipe discovery must support all configured recipe sources.');
assert(html.includes('recipePhotoUpload') && html.includes('recipeDiscoverSort'), 'Recipe photos and discovery sorting controls must be present.');
assert(html.includes('id="recipeMealDbKey"') && html.includes('recipeProviderSettings.themealdbKey'), 'TheMealDB key configuration must be available and persisted locally.');
assert(html.includes('bulkbuddy-food-api-ready') && foodHtml.includes('bulkbuddy-food-api-ready'), 'The embedded food library must signal when its catalogue is ready before recipe searches run.');

process.stdout.write('Recipe Builder regression tests passed.\n');
