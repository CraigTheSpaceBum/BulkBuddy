# BulkBuddy Food Library & Assistant API

## Sources and search behaviour

Food Search does not require CNF import.

- Local IndexedDB search reads imported CNF records plus user-created custom foods, ingredients and recipes.
- Branded/barcoded lookup uses Open Food Facts, a community-contributed product database. Product images, label nutrients, ingredient text, allergens and package metadata are shown when supplied; completeness is not guaranteed.
- A curated Canadian brand index provides 202 manufacturer/retail/restaurant brand entries (200 distinct names) across 59 company groups. It is a discovery index; actual product details come from the linked product provider.
- The optional CNF 2026 import adds Health Canada's Canadian generic-food reference records. Health Canada lists 5,993 foods and values for up to 173 nutrients. The official data is relational CSV/ZIP; the full dataset is not bundled or pre-imported into this browser.

Official sources:
- [Health Canada CNF overview](https://www.canada.ca/en/health-canada/services/food-nutrition/healthy-eating/nutrient-data/canadian-nutrient-file-about-us.html)
- [CNF 2026 official ZIP](https://open.canada.ca/data/dataset/1b6139bd-ed7e-4043-bc28-ff00e10f3109/resource/019f2a90-e3a9-489d-b6e1-f74f4ba1d006/download/cnf_fcen_all-files-data_2026.zip)
- [Open Food Facts API documentation](https://openfoodfacts.github.io/documentation/docs/Product-Opener/api/)

Open Food Facts full-text search runs only on explicit user requests, not as the user types. Results are cached and the browser applies a cooldown to avoid exceeding the documented 10 search requests per minute/IP guidance. The text search path uses the legacy `/cgi/search.pl` endpoint because full-text search is not provided by current v3 API endpoints. Do not build a request-per-keystroke loop.

## Storage

- Food catalogue: IndexedDB database `BulkBuddyFoodLibrary`, object store `foods`.
- Diary: existing `localStorage` key `pai.food`, preserving dashboard/report compatibility.
- Audit log: `localStorage` key `pai.foodLibraryAudit`.
- Photos: resized local data URLs; not synced across browsers/devices.

## Browser API

The page exposes `window.BulkBuddyFoodAPI` when `food.html` is loaded.

### Search the local catalogue

```js
const hits = await window.BulkBuddyFoodAPI.search("chicken breast", 25);
```

### Search branded products online

```js
const products = await window.BulkBuddyFoodAPI.searchProducts("Maple Leaf chicken breast", 30);
```

This method is network-dependent and rate-limited. Product data remains source-attributed and any missing nutrient is represented as `null`.

### Find Canadian brands

```js
const brandHits = await window.BulkBuddyFoodAPI.brands("Saputo");
```

### List editable foods

```js
const mine = await window.BulkBuddyFoodAPI.list({ customOnly: true, limit: 100 });
```

### Create a custom food, ingredient or recipe

Values in the `nutrients` object are per 100 g. For recipes, provide ingredient snapshots; in the UI the recipe builder calculates per-100-g nutrients by weighting ingredient data by ingredient grams.

```js
const created = await window.BulkBuddyFoodAPI.add({
  name: "Homemade turkey rice bowl",
  category: "Meal / recipe",
  nutrients: { k: 145, p: 12, c: 18, f: 3, fiber: 1.2, sodium: 180 },
  servings: [{ name: "1 bowl", grams: 350 }],
  ingredients: [
    {
      id: "custom-turkey",
      name: "Cooked turkey",
      grams: 150,
      baseNutrients: { k: 150, p: 29, c: 0, f: 2, fiber: 0 }
    },
    {
      id: "custom-rice",
      name: "Cooked rice",
      grams: 200,
      baseNutrients: { k: 130, p: 2.7, c: 28, f: 0.3, fiber: 0.4 }
    }
  ],
  recipeYield: 1,
  description: "Example values must be checked against the actual ingredients and preparation."
});
```

The example is an API illustration, not a verified nutrition label.

### Update/remove custom records only

```js
await window.BulkBuddyFoodAPI.update(created.id, {
  description: "Updated preparation notes."
});
await window.BulkBuddyFoodAPI.remove(created.id);
```

Only records with `custom: true` can be updated or removed. Imported CNF source records and Open Food Facts results are canonical/source records; create a custom copy before changing them.

### Read the API schema

```js
const schema = await window.BulkBuddyFoodAPI.schema();
```

## Methods

- `search(query, limit)`: search local CNF and custom catalogue records.
- `searchProducts(query, limit)`: query Open Food Facts branded products; network required and throttled.
- `brands(query)`: filter the curated Canadian brand directory by brand, manufacturer, category or headquarters.
- `list({ customOnly, limit })`: list local catalogue records.
- `add(food)`: create a custom food, ingredient or recipe/meal; accepts `nutrients`, `customData`, `nutrientRows`, `servings`, `ingredients`, `recipeYield`, `description` and `image`.
- `update(id, patch)`: update a custom record only.
- `remove(id)`: remove a custom record only.
- `schema()`: return supported methods, fields and guardrails.

Tracked nutrient keys include energy (`k`, kcal), protein (`p`, g), carbohydrates (`c`, g), fat (`f`, g), saturated/trans fat, cholesterol, fibre, total/added sugars, sodium, potassium, calcium, iron, magnesium, phosphorus, zinc, vitamins A/C/D/E/K, B1/B2/B3/B6, folate, B12, choline and water. The complete CNF nutrient array is retained rather than limited to these tracked summary fields.

## Same-origin parent-frame bridge

When `food.html` is embedded by the BulkBuddy parent page, the parent may request supported operations:

```js
foodFrame.contentWindow.postMessage({
  type: "bulkbuddy-food-api-request",
  requestId: "request-001",
  operation: "searchProducts",
  args: ["President's Choice frozen vegetables", 20]
}, location.origin);
```

Supported operations: `search`, `searchProducts`, `brands`, `list`, `add`, `update`, `remove`, `schema`. The child replies with `type: "bulkbuddy-food-api-response"`, the same `requestId`, `ok`, and either `result` or `error`. The bridge is same-origin only. The parent must validate event origin, source window and request ID.

## Data integrity rules

1. CNF rows are canonical Health Canada source records; do not update or delete them.
2. Corrections should be saved as custom copies, preserving the original source.
3. Every custom mutation/import creates a local audit record with timestamp, action, food ID/name and actor label.
4. Retain product/source URLs, source record IDs, units and nutrient basis. Null means unknown; it is not zero.
5. Keep diary nutrient snapshots stable if a source product later changes.
6. A product serving label is converted to grams only when the label explicitly provides a gram mass. Do not assume 1 ml equals 1 g.
7. Recipe totals must be mass-weighted. If an ingredient lacks a nutrient, the calculated nutrient remains unknown rather than treating the missing amount as zero.
8. Photos are resized for browser storage and remain local to the current profile.

## Important implementation boundary

This API is an assistant integration surface, not an autonomous AI model. The static app currently has no connected local/cloud LLM endpoint, FastAPI service, authentication, server database or multi-device sync. A future assistant runtime may call the local API or same-origin bridge, but it should not be described as connected until implemented and configured.
