# BulkBuddy Food Explorer & Nutrition Data Design

## User journey

The interaction is modelled on the familiar Cronometer Add Food pattern without copying its branding or exact interface:

- A vertically scrollable search result list shows the food image, name, brand/category, data source, energy/protein preview and serving hint.
- Selecting a result opens a dedicated dialog, instead of leaving the user with an inline side panel.
- The dialog contains food image and photo actions, quantity, serving size, meal group, local timestamp, explicit gram amount, energy/macronutrient summary, contribution to the user's daily targets, and the complete nutrient table.
- Nutrient rows retain units and source records. Values are scaled from their per-100 g or CNF nutrient basis to the selected amount. Values not present in the source remain “Not reported”.
- Adding creates an immutable nutrient/source snapshot in the food diary. Diary and history entries can be reopened to edit amount, unit/serving, meal, time and notes or removed.
- Search filters include all, generic CNF foods, branded results, favourites, custom foods and recent foods. Saved meals/recipes can also be searched and logged.

## Data providers

### Health Canada Canadian Nutrient File 2026

The CNF 2026 is the generic-food foundation. Health Canada describes 5,993 foods and up to 173 nutrients. It is a relational dataset: food descriptions, nutrient definitions, nutrient amounts, nutrient sources, food groups and measure/weight conversion tables are joined using official identifiers. The browser importer accepts the official ZIP (using a small ZIP decoder) or extracted CSVs. At minimum, select Food Name, Nutrient Amount and Nutrient Name; select the optional tables to include all available serving conversions and additional metadata.

Official download: [Canadian Nutrient File 2026 ZIP](https://open.canada.ca/data/dataset/1b6139bd-ed7e-4043-bc28-ff00e10f3109/resource/019f2a90-e3a9-489d-b6e1-f74f4ba1d006/download/cnf_fcen_all-files-data_2026.zip). Background: [Health Canada — About the Canadian Nutrient File](https://www.canada.ca/en/health-canada/services/food-nutrition/healthy-eating/nutrient-data/canadian-nutrient-file-about-us.html).

The application does not commit the full government dataset to Git. It imports the source data in the user's browser IndexedDB. The automatic download may be blocked by browser CORS or network restrictions; the official ZIP/manual extracted-CSV flow is provided as a fallback. The importer and dataset should receive a real browser test before production use.

### Open Food Facts

Open Food Facts is the live lookup for branded and barcoded products, photos, brand metadata and declared label nutrients. Product information is community-contributed and completeness varies. The UI keeps the source and product URL visible and does not imply that label declarations are laboratory analysis.

### Meal and product photos

Users can upload a package photo, food photo or finished meal. The browser resizes uploads before storing them locally. A Wikimedia Commons image search is available for foods without an image; the user chooses a result, and available file-page, licence and attribution metadata are retained. Image uploads and local database records are not synced to another device.

## Storage and data integrity

- `BulkBuddyFoodLibrary` IndexedDB database / `foods` object store stores the large generic-food catalogue and custom foods/meals.
- Existing diary records remain in `localStorage` at `pai.food`, retaining compatibility with the existing dashboard and reports.
- The `pai.foodLibraryAudit` log records local custom add/update/remove and import actions.
- Canonical CNF records cannot be changed or deleted through the assistant API. Corrections are saved as custom copies, retaining the unmodified source record.
- Each diary row stores its nutrient snapshot, food identity, serving/gram amount, image reference, meal group, timestamp, barcode and source details.
- Null means unknown/not supplied; it must never silently become zero.

## Assistant CRUD surface

`window.BulkBuddyFoodAPI` provides `search`, `list`, `add`, `update`, `remove` and `schema`. The parent application can use the same-origin `postMessage` bridge. Mutations require user confirmation in the visible JSON action panel; API mutations are local browser operations. An AI model, FastAPI service, authentication, central database and multi-device sync have not been connected yet. The API is an integration contract, not an active autonomous agent.

Detailed examples and rules: [Food Library & Assistant API](FOOD_LIBRARY_AI_API.md).

## Next production steps

1. Exercise the complete importer in Chromium/Firefox with the official CNF ZIP, verify food count, nutrient relationships, serving weights and large-file memory usage.
2. Add automated tests for units, nutrient scaling, CSV parsing, duplicate imports, immutable log snapshots and IndexedDB migrations.
3. Move the catalogue and provider adapters to a FastAPI/SQLite service on the Raspberry Pi if cross-device access is required; keep provider credentials out of browser code.
4. Connect a local LLM only with explicit tool permissions, confirmation for destructive actions, audit logs and protected canonical source records.
5. Add barcode camera scanning, receipt/label capture and confirmed meal-photo estimates. Never log an AI photo estimate without user review.
6. Add authenticated encrypted sync and recovery tests before offering multi-device cloud sync.