# BulkBuddy Food Explorer & Nutrition Data Design

## Search must work before CNF import

Food Search is deliberately not gated on the Canadian Nutrient File. Users can search:
- Custom foods, ingredients, saved meals and previously used foods stored locally.
- Branded and barcoded products through Open Food Facts.
- Generic Canadian reference foods from CNF 2026 after importing the official data package.

The search page must never present “CNF database not imported” as a blocking error. The Food Library page may truthfully show that the optional CNF reference set has not yet been imported, while the online and custom-food paths remain usable.

Open Food Facts text search uses the legacy full-text endpoint because its current v3 API does not yet offer full-text search. Searches run only on an explicit Search action (not on every keystroke), cache results for the session and enforce a local cooldown to respect provider rate limits. Results are user-contributed and can be incomplete; do not make up missing label values.

## Complete food catalogue and unified search

The first-use startup sequence loads the saved CNF bootstrap foods and the separate CoFID basmati supplements, then attempts to download and install the official CNF 2026 ZIP into IndexedDB. The importer validates that the Food Name data contains approximately 5,993 rows and joins the Nutrient Amount / Nutrient Name tables, plus the optional measure and food-group files. If the direct government download is blocked, the search remains usable with the expanded starter catalogue and the manual ZIP / CSV import control remains available in Food Library. Failed automatic attempts are throttled to avoid repeatedly downloading a large archive on every page visit.

Search results combine all local CNF foods, saved custom foods and live Open Food Facts product results in one result list. The desktop search provides filters for:
- brand (from the curated Canadian directory plus brands present in local/online records);
- food type (meat/poultry, seafood, vegetables, fruit, dairy/eggs, grains/pasta, beans/nuts/seeds, bakery, snacks/sweets, beverages, sauces/condiments and fats/oils);
- catalogue section (all, generic CNF foods, branded products, custom foods, favourites and recents).

The list is paged in the interface so the full catalogue is searchable without rendering all thousands of rows at once. Every CNF food code remains a separate record: cooked vs dry, long vs medium grain, parboiled vs instant, and other preparation/ingredient variants are not merged. A small name formatter makes common CNF titles easier to read while keeping the original description searchable and retained as provenance. The bootstrap subset contains distinct rice and French-fry examples; the full official CNF import supplies the broader set.

Search aliases include singular/plural and common short forms. In particular, french fries, fries and fry match French-fried potato records, and the same concept is expanded to french fries for the branded online search. The online result set is community-contributed and limited by the provider's search endpoint and coverage; it is not an exhaustive real-time inventory of every retailer SKU.

## Saved basic-food starter catalogue

The app automatically fetches `data/basic-foods-cnf-2026.json` on startup and upserts its 19 CNF-derived starter foods into IndexedDB. This is a deliberately small, saved bootstrap dataset so common generic foods work while the first-use full CNF download is attempted. It includes the original apple (1696), cooked white long-grain rice (4523), banana (1704), baked potato (2478), raw broccoli (2374) and raw carrot (2380), plus separate parboiled, medium-grain, instant and glutinous rice preparations and eight separate French-fry preparations. Every CNF starter record carries its own code, per-100-g values, aliases and source link. The dataset file declares its own schema/version and starter-subset status; it must never be described as the full CNF.

A separate small supplement, `data/supplemental-foods-cofid-2021.json`, supplies white and brown basmati rice cooked records (CoFID codes 11-858 and 11-867). These are clearly labelled `UK CoFID 2021`, not Health Canada CNF. Their original published food names and source provenance are retained.

Search normalization matches display name, retained original CNF description, alternate name, aliases, brand, category, food code and descriptions. That is important for everyday terms: “apple” matches “Apple, raw, with skin”, while “rice” and “white rice” match the long CNF title for cooked white rice. French-fry synonyms include french fries, fries and fry. Imported full-CNF records replace the matching starter copy by food code so results are not duplicated.

If the starter JSON cannot be fetched or parsed, the page records a visible starter-catalogue error rather than silently implying that a legitimate food has no match. If Open Food Facts fails, the local starter catalogue remains searchable and the provider error is shown separately from a genuine no-results state.

## Cronometer-inspired food selection flow

- Search is a vertically scrollable list showing food image, name, brand/category, source, product serving hint and available energy/protein preview.
- Selecting an item opens a dedicated full-window Food Details workspace on desktop. The workspace fills the browser viewport rather than appearing as a small centred dialog; its content scrolls independently and the Add to diary / Save actions remain in a sticky footer.
- The current Food Explorer is intentionally desktop-first (minimum layout width 1120px). A separate mobile layout/app is planned rather than compressing this desktop interface into a phone-sized layout.
- The workspace contains quantity, serving selection, portion weight in grams, meal group, exact local timestamp, energy summary, macro split, progress against the user's daily goals, photo actions and complete nutrient table.
- Branded product label-serving mass is parsed only when a gram unit is explicit. A volume label such as “1 cup (240 ml)” is not treated as 240 g; use a gram-weight conversion or a custom portion instead.
- Each nutrient row retains unit and source attribution. Per-100 g source values are scaled to the chosen portion. Unknown values remain “Not reported”.
- A log entry stores a nutrient/source snapshot, product identity, serving/gram amount, meal, timestamp and image. Diary/history rows can be reopened to edit or removed. Full custom nutrient values must also be retained when a custom food is logged.

## Canadian branded food and beverage discovery

A curated Canadian brand directory contains 202 manufacturer / retail / restaurant brand entries (200 distinct brand names) across 59 groups, based on the user-supplied company, brand and chain list. It is a discovery index, not fabricated product rows.

Selecting a company or brand sends a product search to Open Food Facts. When the source has them, the selected product shows:
- product photo, brand and barcode;
- generic name, package quantity and declared serving text;
- energy, macronutrients and available vitamins/minerals;
- ingredients, allergens and traces;
- category, labels/claims, countries, origin, manufacturing locations and stores;
- Nutri-Score and NOVA group;
- ingredients-panel and nutrition-label photos.

Availability and completeness vary by exact product and locale. Restaurant chain menu items are not guaranteed to be present in Open Food Facts. The UI must label the provider and avoid presenting a brand directory entry as a nutrition-verified product.

Product display names prefer Open Food Facts' English product_name_en field when it exists, while preserving a distinct original French name for reference and search. For a French-language item from a Quebec-headquartered company in the curated directory, if no English product title exists but generic_name_en does, the interface displays that English generic name and explains that it is not a dedicated translated product title. If neither English field exists, it retains the submitted French name and states that an English translation was not supplied; it must not invent or silently machine-translate product wording. Searching still matches the retained original name.

## Custom foods, ingredients and recipes

The **My Foods & Ingredients** page provides visible creation actions for a standalone food, an ingredient, and a recipe/meal.

Custom editor fields:
- food/ingredient/meal name, brand or recipe owner and category;
- serving name and serving mass in grams;
- yield for a recipe, notes/preparation and optional photo;
- tracked nutrient values per 100 g, with unknown fields left blank;
- ingredient builder with local catalogue search, explicit online branded-food search, amounts in grams, removal and a live calculated recipe summary.

The recipe calculator weights nutrient values by ingredient mass. A nutrient is retained only if every ingredient in the recipe provides that nutrient; otherwise the result remains unknown. Ingredient snapshots, nutrient rows, source fields and serving definitions are retained with the custom recipe. Custom foods, ingredients and meals can be searched, edited, duplicated, removed, favourited and logged.

## CNF 2026 source and import

Health Canada describes CNF 2026 as a relational bilingual composition database containing 5,993 foods and values for up to 173 nutrients. The foods represent average nutrient values and are not generally brand-specific.

Official resources:
- [Canadian Nutrient File overview](https://www.canada.ca/en/health-canada/services/food-nutrition/healthy-eating/nutrient-data/canadian-nutrient-file-about-us.html)
- [CNF 2026 download package](https://open.canada.ca/data/dataset/1b6139bd-ed7e-4043-bc28-ff00e10f3109/resource/019f2a90-e3a9-489d-b6e1-f74f4ba1d006/download/cnf_fcen_all-files-data_2026.zip)

The importer identifies and joins the official Food Name, Nutrient Amount and Nutrient Name CSVs, then optionally loads Nutrient Source, CNF Food Group, Measure Weight Conversion, Measure Name and Measure Type. It uses a CSV parser that handles BOMs and quoted commas/fields, with ZIP decompression through fflate when available and native DEFLATE fallback where supported.

CNF is **not bundled or pre-imported**. The user imports the official ZIP or CSVs into browser IndexedDB. Browser CORS restrictions can block automatic download, so the manual ZIP/CSV picker remains necessary. The search page remains functional before and after import. Validate the importer in a real Chromium browser with the complete official package before describing the CNF import as verified end-to-end.

## Storage and data integrity

- `BulkBuddyFoodLibrary` IndexedDB database / `foods` object store stores the large CNF catalogue and custom foods/ingredients/recipes.
- Existing diary records continue to use `localStorage` key `pai.food` for compatibility with dashboards and reports.
- `pai.foodLibraryAudit` stores recent import and custom catalogue mutation events.
- Canonical CNF rows are read-only through the assistant API. Corrections are saved as custom copies.
- Nutrient values retain their source basis and unit. Do not silently convert unknown values to zero or volume measures to grams without a density/conversion source.
- User-uploaded photos are resized before storage; they are local to the current browser profile and not synced to another device.

## Assistant API boundary

`window.BulkBuddyFoodAPI` exposes local catalogue `search`, online `searchProducts`, brand lookup `brands`, `list`, `add`, `update`, `remove` and `schema`. The parent app can call it through a same-origin `postMessage` bridge. Custom mutations are audited. Canonical source records cannot be overwritten or deleted. This is an integration surface, not a connected autonomous LLM: a local/cloud model, FastAPI service, server-side database and multi-device sync are not installed yet.

See [Food Library & Assistant API](FOOD_LIBRARY_AI_API.md).

## Validation still required

1. Run the complete CNF ZIP importer in Chromium/Firefox and verify all 5,993 food records, nutrient joins, serving conversion weights and duplicate import behaviour.
2. Add automated fixtures for product-serving parsing, per-portion scaling, custom nutrient snapshots, ingredient calculations, null propagation and IndexedDB persistence.
3. Test branded search throttling, network errors, no-result states, barcode results and photo fields.
4. Complete a browser end-to-end pass for add/edit/remove flows, food photos, custom ingredient builder, recipe nutrition and existing dashboard compatibility.
5. Add a FastAPI/SQLite service only when shared multi-device catalogue/sync is required; keep provider credentials out of browser code.
