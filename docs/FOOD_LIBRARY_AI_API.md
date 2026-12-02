# BulkBuddy Food Library & Assistant API

## Catalogue sources and storage

BulkBuddy can import Health Canada's 2026 Canadian Nutrient File (CNF). Health Canada lists 5,993 foods and up to 173 nutrients. Download the official [CNF 2026 data package](https://open.canada.ca/data/dataset/1b6139bd-ed7e-4043-bc28-ff00e10f3109/resource/019f2a90-e3a9-489d-b6e1-f74f4ba1d006/download/cnf_fcen_all-files-data_2026.zip), then use **Food Library → Download & install CNF** or choose the extracted CSV tables. The importer joins Food Name, Nutrient Amount, Nutrient Name, Nutrient Source, CNF Food Group, Measure Weight Conversion, Measure Name and Measure Type by their official identifiers.

The catalogue is stored in IndexedDB (`BulkBuddyFoodLibrary`, store `foods`). Diary items remain in the existing `localStorage` key `pai.food`, preserving compatibility with the dashboard and reports.

## Browser API

The page exposes `window.BulkBuddyFoodAPI` when `food.html` is loaded. It supports:

```js
// Find matching catalogue entries.
const hits = await window.BulkBuddyFoodAPI.search("chicken breast", 25);

// List the user's editable entries.
const mine = await window.BulkBuddyFoodAPI.list({ customOnly: true, limit: 100 });

// Add a food or meal. Macro amounts are per 100 g.
const created = await window.BulkBuddyFoodAPI.add({
  name: "Homemade turkey rice bowl",
  category: "Meal / recipe",
  nutrients: { k: 145, p: 12, c: 18, f: 3, fiber: 1.2, sodium: 180 },
  servings: [{ name: "1 bowl", grams: 350 }],
  description: "Turkey, rice and vegetables; user-confirmed recipe values."
});

// Update a custom entry only.
await window.BulkBuddyFoodAPI.update(created.id, {
  description: "Updated ingredients and serving notes."
});

// Remove a custom entry only.
await window.BulkBuddyFoodAPI.remove(created.id);

// Read the contract and safety rules.
const schema = await window.BulkBuddyFoodAPI.schema();
```

### Operation contract

- `search(query, limit)` — read/search local CNF and custom catalogue records.
- `list({ customOnly, limit })` — list catalogue entries.
- `add(food)` — add a custom record with name, optional brand/category, nutrient object, serving definitions, description and optional image data URL.
- `update(id, patch)` — update a custom record.
- `remove(id)` — delete a custom record.
- `schema()` — return the current API schema and mutation rules.

Nutrient keys include `k` (kcal), `p` protein (g), `c` carbohydrates (g), `f` fat (g), `fiber`, `sugar`, `sodium` (mg) and `calcium` (mg). Values are normalized to a per-100-g basis. Unavailable values should be `null`, not zero. `servings` uses `{ name, grams }` objects.

## Same-origin parent-frame bridge

When `food.html` is embedded by the BulkBuddy parent page, the parent may send:

```js
foodFrame.contentWindow.postMessage({
  type: "bulkbuddy-food-api-request",
  requestId: "request-001",
  operation: "search",
  args: ["banana", 10]
}, location.origin);
```

The child replies with `type: "bulkbuddy-food-api-response"`, the same `requestId`, `ok`, and either `result` or `error`. The parent must validate `event.origin`, `event.source` and the request ID before acting on a response. The bridge is same-origin only.

## Data integrity rules

1. Health Canada CNF rows are canonical source records. They cannot be updated or deleted through the assistant API.
2. Corrections to an official food are stored as custom copies, preserving the original source values.
3. Every custom mutation/import creates a local audit record with timestamp, action, food ID/name and actor label.
4. Keep the original source and per-nutrient source with every record. Do not replace unknown values with zero.
5. Keep diary nutrient snapshots immutable when a source record changes later.
6. Photo assets from a user upload are resized before storage. Optional Wikimedia Commons photo selections retain attribution, licence and file-page URL when available.

## Important implementation boundary

This API is an assistant integration surface, not an autonomous AI model. The static app currently has no connected local or cloud LLM endpoint, FastAPI service, authentication, multi-device sync or shared central database. A future assistant runtime can call this API through a same-origin bridge or a server-side tool adapter, but it should not be described as connected until that runtime is implemented and configured.