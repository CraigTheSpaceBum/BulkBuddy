# BulkBuddy

**Weight Gain Assistant** — a local-first nutrition, food diary and fitness prototype.

## Food Search & Diary

Food search does not depend on importing CNF. Type a food, ingredient, barcode or brand and press **Search** to query Open Food Facts. Local favourites, custom foods and imported CNF records are searched alongside branded product results where available.

The workflow is modelled on Cronometer's Add Food pattern:

1. Browse the vertically scrollable search results with food photos, product names, brands, source and available nutrition previews.
2. Select a result to open its food-detail dialog.
3. Choose quantity, serving, meal group, timestamp and gram amount.
4. Review energy, macro split, contribution to daily targets and all available nutrients with data-source labels.
5. Add it to the diary; reopen logged items later to edit the serving, amount, meal, timestamp or photo.

### Branded product information

- A Canadian brand directory contains **202 company/brand entries (200 distinct brand names) across 59 manufacturer / retail / restaurant groups**, using the brands supplied for this project.
- Choose a brand to query its product listings. Product records are returned by Open Food Facts; results are not fabricated catalogue entries.
- Where the provider has the data, product details include images, barcode, brand, package size, label serving size, ingredient declaration, allergens, traces, categories, labels, countries, origin, manufacturing place, stores, Nutri-Score and NOVA group.
- Branded nutrition values and package facts vary by product and source completeness. Missing fields remain “Not reported”; always check the physical label when accuracy matters.

### Custom foods, ingredients and recipes

Open **My Foods & Ingredients** to create a standalone custom food, a reusable ingredient, or a recipe / meal. The editor supports a photo, brand / recipe owner, serving name and weight, notes, recipe yield and the tracked nutrient fields. The recipe ingredient builder can select entries from the local catalogue or search branded products online, then set the amount of each ingredient in grams. It calculates recipe nutrient values by weighting the ingredient snapshots; a nutrient is left unknown when one or more ingredients do not report it. Recipes and ingredients can be edited, copied, removed, searched and logged.

### Canadian Nutrient File (CNF)

Health Canada's **Canadian Nutrient File 2026** is an optional generic-food reference catalogue, not a requirement for food search. The official release contains 5,993 foods and up to 173 nutrients. Import the official ZIP or the relational CSV files in **Food Library**. The ZIP reader uses the optional `fflate` helper where available and has a native browser DEFLATE fallback; CSV parsing handles UTF-8 BOMs and quoted fields. CNF must still be explicitly imported in this browser; it is not preloaded. If the automatic download is blocked by browser/network CORS, use the official ZIP link and the manual ZIP / CSV picker. Search and custom food logging must continue to work without the CNF import.

CNF is stored in browser IndexedDB (`BulkBuddyFoodLibrary`). The government data is not committed to Git. Imported CNF source rows remain read-only; changes should be saved as custom copies.

### Food photography

Product photos and nutrition / ingredient label images appear when a provider supplies them. You can also upload your own food, package or finished-meal photo, or search Wikimedia Commons for a freely licensed image with attribution information. User uploads are resized and stored locally in the current browser profile.

### Assistant integration surface

`window.BulkBuddyFoodAPI` exposes local `search`, `searchProducts`, `brands`, `list`, `add`, `update`, `remove` and `schema` methods, plus a same-origin parent-frame message bridge. Custom food / ingredient / recipe mutations are audited locally. Canonical CNF records are protected from direct update or deletion. This is an integration surface only: there is **not yet a connected local or cloud AI model** managing the library autonomously.

See [Food Library & Assistant API](docs/FOOD_LIBRARY_AI_API.md) for methods, sample payloads and data-integrity rules.

## Preview

- Main app: `https://craigthespacebum.github.io/BulkBuddy/`
- Food search: `https://craigthespacebum.github.io/BulkBuddy/food.html?view=search`
- Food diary: `https://craigthespacebum.github.io/BulkBuddy/food.html?view=diary`

## Application status and storage

BulkBuddy remains a browser-first prototype. Diary and other existing application data use `localStorage` (`pai.*` keys); the large food catalogue uses IndexedDB. There is no production API/database, account sign-in, multi-device sync, connected Raspberry Pi / LLM, Health Connect / Apple Health sync, Bluetooth device sync or live retailer / Flipp feed yet. Product lookup uses Open Food Facts' legacy full-text search endpoint, which is rate limited; the app searches on an explicit Search action and caches results rather than querying on every keystroke. Product data is community-contributed.

Run the standalone Food Explorer regression checks from the repository root with `node tests/food-smoke-test.js`. They cover CNF-independent search, CSV/CNF nutrient mapping, branded serving conversions, custom nutrient retention, recipe unknown-value propagation and the brand index. These are focused Node smoke tests, not a substitute for a full browser end-to-end test.

Serve through HTTPS or a local HTTP server. Opening `index.html` directly with `file://` can block external searches, image lookups and iframe messaging. Export library / browser backups before clearing browser data or switching devices.

## Data-source references

- [Health Canada — Canadian Nutrient File](https://www.canada.ca/en/health-canada/services/food-nutrition/healthy-eating/nutrient-data/canadian-nutrient-file-about-us.html)
- [Open Food Facts API documentation](https://openfoodfacts.github.io/documentation/docs/Product-Opener/api/)

## Documentation

- [Food Explorer and nutrition data design](docs/FOOD_EXPLORER_DESIGN.md)
- [Food Library & Assistant API](docs/FOOD_LIBRARY_AI_API.md)
- [Application review and roadmap](docs/APP_REVIEW_AND_ROADMAP.md)