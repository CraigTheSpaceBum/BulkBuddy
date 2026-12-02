# BulkBuddy

**Weight Gain Assistant** — a local-first nutrition, food diary and fitness prototype.

## Food Search & Diary

Food search starts with a saved CNF 2026 bootstrap catalogue and automatically attempts to download and install Health Canada's full 5,993-food Canadian Nutrient File on first use. The full generic-food catalogue is stored in IndexedDB. If the official download is blocked by browser/network CORS or another connection problem, the expanded starter catalogue remains available and the Food Library retains manual ZIP/CSV import. The bootstrap file contains everyday foods plus separate rice and French-fry variants; it is not presented as a complete replacement for the full CNF. The unified search combines generic CNF foods, custom foods/ingredients and live Open Food Facts branded product results.

The workflow is modelled on Cronometer's Add Food pattern:

1. Browse one combined result list containing generic foods, custom foods/ingredients and branded packaged products. Use the Brand and Food Type dropdowns to narrow results, or filter to generic / branded / custom records. Large result sets load in pages.
2. Select a result to open its full-window Food Details workspace.
3. Choose quantity, serving, meal group, timestamp and gram amount.
4. Review energy, macro split, contribution to daily targets and all available nutrients with data-source labels.
5. Add it to the diary; reopen logged items later to edit the serving, amount, meal, timestamp or photo.

The Food Explorer is currently **desktop-first**. Food Details opens as a full-window workspace with independent content scrolling and a persistent action footer. The mobile layout/app will be designed separately.

### Branded product information

- A Canadian brand directory contains **202 company/brand entries (200 distinct brand names) across 59 manufacturer / retail / restaurant groups**, using the brands supplied for this project.
- Branded product results are searched alongside generic foods in the main search view. The Brand dropdown includes the curated Canadian brand directory and brands returned by the provider; the Food Type dropdown groups results such as meat, seafood, vegetables, fruit, dairy, grains/pasta, bakery, snacks and beverages.
- Choose a brand to query its product listings. Product records are returned by Open Food Facts; results are not fabricated catalogue entries.
- Where the provider has the data, product details include images, barcode, brand, package size, label serving size, ingredient declaration, allergens, traces, categories, labels, countries, origin, manufacturing place, stores, Nutri-Score and NOVA group.
- English product titles are preferred when Open Food Facts supplies `product_name_en`; the original French name remains available for reference and search. For French-language products from Quebec-headquartered companies in the directory, an English generic name is used only when no English product title exists. When Open Food Facts supplies no English wording, the original name is retained and the UI explains the limitation rather than inventing a translation.
- Branded nutrition values and package facts vary by product and source completeness. Missing fields remain “Not reported”; always check the physical label when accuracy matters.

### Custom foods, ingredients and recipes

Open **My Foods & Ingredients** to create a standalone custom food, a reusable ingredient, or a recipe / meal. The editor supports a photo, brand / recipe owner, serving name and weight, notes, recipe yield and the tracked nutrient fields. The recipe ingredient builder can select entries from the local catalogue or search branded products online, then set the amount of each ingredient in grams. It calculates recipe nutrient values by weighting the ingredient snapshots; a nutrient is left unknown when one or more ingredients do not report it. Recipes and ingredients can be edited, copied, removed, searched and logged.

### Canadian Nutrient File (CNF)

Health Canada's **Canadian Nutrient File 2026** is the generic-food reference catalogue. The official release contains 5,993 foods and up to 173 nutrients. BulkBuddy automatically attempts to download and install the full CNF on first use; you can also retry from **Food Library** or import the official ZIP / relational CSV files manually. The ZIP reader uses the optional `fflate` helper where available and has a native browser DEFLATE fallback; CSV parsing handles UTF-8 BOMs and quoted fields. The first-use automatic download may be blocked by browser/network CORS; when that happens the saved starter foods and branded search remain available, and the official ZIP / CSV picker in Food Library is the fallback. Search and custom food logging must continue to work without the CNF import.

The 19-record CNF starter subset is version-controlled in `data/basic-foods-cnf-2026.json` and automatically installed into browser IndexedDB (`BulkBuddyFoodLibrary`). It includes distinct rice preparations and eight French-fry preparations, but is not a replacement for all 5,993 CNF foods. Two additional basmati rice variants are supplied separately in `data/supplemental-foods-cofid-2021.json`, explicitly labelled as UK CoFID 2021 data rather than Health Canada records. The full government relational ZIP is not committed to Git; the app attempts a first-use download and offers manual import for complete CNF coverage. Imported source rows remain read-only; changes should be saved as custom copies.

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

Run Food Explorer regression checks from the repository root with `node tests/food-smoke-test.js`. They cover CSV/CNF nutrient mapping, branded serving conversions, custom nutrient retention, recipe unknown-value propagation, saved starter-data loading, direct apple/rice matching, empty online results and visible network-failure handling. GitHub Actions runs the same tests on food-related changes. These are focused Node tests, not a substitute for a full browser end-to-end test.

Serve through HTTPS or a local HTTP server. Opening `index.html` directly with `file://` can block external searches, image lookups and iframe messaging. Export library / browser backups before clearing browser data or switching devices.

## Data-source references

- [Health Canada — Canadian Nutrient File](https://www.canada.ca/en/health-canada/services/food-nutrition/healthy-eating/nutrient-data/canadian-nutrient-file-about-us.html)
- [Open Food Facts API documentation](https://openfoodfacts.github.io/documentation/docs/Product-Opener/api/)

## Documentation

- [Food Explorer and nutrition data design](docs/FOOD_EXPLORER_DESIGN.md)
- [Food Library & Assistant API](docs/FOOD_LIBRARY_AI_API.md)
- [Application review and roadmap](docs/APP_REVIEW_AND_ROADMAP.md)