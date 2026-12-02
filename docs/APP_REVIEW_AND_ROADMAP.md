# BulkBuddy — Application Review & Product Roadmap

## Review scope

This review covered the current static application shell, the dashboard, reports, vitals and health records, DNA/ancestry tools, workout builder and exercise library, food search and diary, recipes, meal planner and meal prep, groceries and pantry, reminders, project tracker, assistant preview, device inventory and Settings.

BulkBuddy is currently a **browser-based prototype**. Most app data is saved in browser `localStorage` under `pai.*` keys. It does not yet have a production API, database, user accounts, multi-device sync, a connected local language model, live health-device services or live grocery-flyer provider. The visual experience is a custom dark navy/blue/purple design with dashboard cards, charts, progress bars, data tables, responsive navigation and a detailed exercise library.

## Improvements included in this review

- **Truthful connection status:** replaced claims that the local AI, Raspberry Pi, cloud AI or Windows worker are online/connected with clear prototype and not-connected labels.
- **Dashboard integrity:** removed the hard-coded `-4°C` weather value and unsupported “indoor advised” recommendation. The daily planner now uses actual saved calorie, protein and meal-plan data.
- **Monthly meal planning:** added a Monday-first month calendar with meal chips, month navigation, selected-day recipe editing and ingredient-list generation for a selected date, week or month.
- **Editable nutrition goals:** added daily energy, protein, carbohydrate, fat and water goal fields in Settings. These use the same `pai.targets` values read by the dashboard and Food Explorer.
- **Verified grocery offers:** removed sample/placeholder sale prices. The grocery screen now reads manually saved offers from Food Explorer, labels expired offers, compares normalized package prices when package size is parseable, links to the saved source and can add an offer to the shopping list.
- **Backup restore:** added JSON import alongside export, with file validation and a confirmation step before existing matching data sections are replaced. Sections not present in the file remain unchanged.
- **Cronometer-inspired food logging:** search results are presented in a scrollable list. Selecting a food opens a dedicated detail dialog with quantity, serving-size conversions, meal group, timestamp, gram weight, energy/macro summary, target contribution, and a complete nutrient table with per-nutrient sources. Existing diary entries can be reopened and edited.
- **Food photos:** branded products show provider imagery when available. Users can upload and resize food, package-label or finished-meal photos, search Wikimedia Commons and select a result with attribution/licence metadata, or remove/replace a photo. Diary, favourite and custom-food records retain their image.
- **CNF-independent search:** branded and custom-food search remains usable before CNF is imported. The search page no longer treats an absent CNF catalogue as a blocking error; the Food Library page retains the honest import status and manual ZIP/CSV route.
- **Saved generic-food fallback:** added `data/basic-foods-cnf-2026.json`, automatically loaded into IndexedDB at startup. The starter set includes CNF 2026 records for apple, cooked white rice, banana, baked potato, raw broccoli and raw carrot, with names, aliases, source food codes, nutrients and published household measures. It is clearly distinguished from the full optional CNF import.
- **Search failure diagnostics:** local matching now checks aliases and source food codes. Open Food Facts failures are shown as provider errors rather than being conflated with a genuine no-match result; local starter matches remain visible even when the online provider returns no products.
- **Canadian brand/product directory:** added 202 company/brand entries (200 distinct brand names) across 59 manufacturer, grocery-retailer and restaurant groups. Selecting a brand launches an Open Food Facts product search rather than creating fictional products or nutrition labels.
- **Branded product details:** show source-provided package quantity, declared serving text, generic name, ingredients, allergens, traces, origin, stores, Nutri-Score/NOVA, label photos and available nutrient values. An explicit gram serving is converted to its gram mass; volume-only labels are not silently treated as grams.
- **CNF import:** added an IndexedDB-backed importer for Health Canada's 2026 Canadian Nutrient File (CNF), which Health Canada describes as 5,993 foods and up to 173 nutrients. The official relational ZIP/CSV tables are joined by identifiers. CNF is optional and must be imported by the user; it is not bundled or preloaded in Git or the browser.
- **Custom food and ingredient builder:** added top-level custom food/ingredient/recipe actions, per-100-g nutrient editing, photo upload, gram-based ingredient composition, recipe yield and weighted nutrition calculations. Nutrients missing from any ingredient remain unknown instead of being treated as zero.
- **Assistant integration surface:** the `BulkBuddyFoodAPI` and same-origin parent-frame bridge provide local search, online product search, brand lookup and custom-record CRUD with a local audit trail. Canonical CNF records are read-only; edits create custom copies. This is not a connected AI model; no local/cloud LLM is installed yet.
- **Separate food destinations:** Nutrition navigation retains distinct Search Food and Food Diary pages, with the new modal flow shared across those destinations.
- **Device integration honesty:** the device screen distinguishes a locally maintained inventory from actual Google Health Connect, Apple Health, wearable and scale connections.
- **Prototype labelling:** the assistant is described as a local rules-based preview, and the workout generator as a starter builder rather than a connected adaptive AI coach.

## Current feature inventory and limits

| Area | Present in prototype | Important limit |
|---|---|---|
| Dashboard and reports | Daily summaries, calorie chart, macro split, weekly calorie/protein/water views | Only as complete as the manually entered or food-log data |
| Vitals and body | Manual entries, source labels, weight trend, notes | No Bluetooth or provider sync |
| Health records | Lab entries, reference-range display, appointments, document index, visit-summary text | Not a medical record system; document index does not upload/store the document itself |
| DNA and genetics | Ancestry CSV segment visualization, raw-file name/size/hash metadata | No interpretation of disease risk; the raw DNA file itself is not retained by the metadata tool |
| Workouts | Starter workout generation, exercise logging, PR indication, rest timer | No model-driven coaching or validated exercise prescription |
| Food search and diary | CNF-independent Open Food Facts search, scrollable list and selected-food modal, amount/serving/time/meal, source-attributed nutrient table, editable diary, photo upload/Commons lookup, 202-entry Canadian brand index, product details, custom food/ingredient/recipe builder, weighted recipe calculations, IndexedDB CNF 2026 ZIP/CSV importer, assistant API | CNF still must be explicitly imported for Health Canada generic-food coverage; no connected AI model, backend or cross-device sync; Open Food Facts coverage and accuracy vary |
| Recipes and meal planning | Custom ingredient composition with gram amounts, weighted calculated recipe nutrients, serving yield and photos; starter recipes, weekly/monthly planning, ingredient list and prep checklist | Calculations are only as complete as each ingredient's source values; unknown nutrients remain unknown |
| Groceries and pantry | Shopping list, pantry entries and expiry reminders, saved manual offers | Flipp and retailer feeds are not connected; no live price claims |
| Reminders | Browser-tab timer, beep, optional browser notification, snooze | A browser tab must stay open; it is not a reliable background alarm or push service |
| AI assistant | Local pattern/rule responses and reminder creation | No LLM endpoint is connected; chat is not persisted as a full conversation history |
| Devices | Local inventory toggles and connection roadmap | No real Health Connect, Apple Health, BLE, ZoeTouch, Fitbit, Garmin or Withings sync |
| Settings | Browser-local preferences, data export/import, nutrition targets and data deletion | No account-level security, encryption-at-rest layer or cloud sync |

## Product and visual opportunities

### 1. Shared application foundation

Move repeated UI patterns into reusable components: page headers, cards, empty states, status pills, data-source badges, loading/error states, chart wrappers, date controls and confirmation dialogs. Establish a shared spacing/type/colour token set and accessible contrast/focus rules. Add a persistent “last saved” and “offline/cache” state rather than implying that a remote service is available.

### 2. Nutrition and food

- Keep the CNF 2026 importer versioned and test the full 5,993-food import, relational joins, nutrient coverage and serving conversions across supported browsers; keep Open Food Facts for branded/barcode products.
- Normalize nutrients to canonical IDs, units and basis (per 100 g, per serving or per package); preserve source record IDs, source URLs, retrieval time, completeness and user corrections.
- Add a nutrition-goal editor with optional target presets only after the user has supplied relevant goals; never silently assign medical targets.
- Add nutrient adequacy views, configurable highlighted nutrients, daily and weekly summaries, exportable reports and date-range comparisons.
- Continue expanding the Canadian company/brand directory and add product catalogue caching, source-quality badges, duplicate matching and better barcode lookup. Do not seed fictional nutrition values for products not found in a source.
- Add camera/barcode capture only after a mobile-friendly permission flow and a tested barcode/product lookup path exist.
- Add custom ingredient import/export and ingredient label OCR only with review/confirmation; keep estimated values distinct from source-reported nutrient facts.
- Keep meal-photo recognition explicitly estimated and require user confirmation before adding a log entry.

### 3. Meal planning and shopping

- Add drag/drop meal scheduling, reusable weekly templates, recipe scaling, leftovers, prep tasks and planned-versus-actual nutrition.
- Normalize shopping quantities, merge ingredient duplicates, retain units and flag non-convertible entries rather than guessing.
- Add store-specific baskets, cost per 100 g/kg/L/unit, package-size matching, loyalty conditions and budget totals.
- Integrate only approved retailer/Flipp feeds. Keep flyer price, checkout receipt price, regular price and historical observed price as distinct data types.
- Add receipt capture and price history with source, store, date and confidence; do not convert estimates into verified prices.

### 4. Health data and fitness

- Create explicit connector states: not configured, awaiting permission, connected, last sync, error and disconnected.
- Implement Health Connect through an Android companion/provider flow, and Apple Health through an iOS companion/export path where permitted. Treat wearable vendor APIs and direct Bluetooth support as separate connectors.
- Keep the original source, measured-at time, unit and device for every measurement. Avoid silently merging overlapping sources.
- Add training calendars, workout templates, exercise substitutions, progressive-overload tracking, recovery notes and body measurement trends.
- Clearly separate wellness tracking and education from medical interpretation.

### 5. AI and local-first architecture

- Build a FastAPI service on the Raspberry Pi 5 with SQLite to begin, schema migrations, indexed food/barcode/log tables and tested import/export.
- Add provider adapters for CNF, Open Food Facts and approved price feeds; put provider credentials, rate limits and caching on the server rather than browser code.
- Introduce a local model service only after an explicit health-data permission boundary, prompt/data minimization, model-status reporting and reliable offline fallback are implemented.
- Keep rules-based utilities deterministic; label generated/estimated results and let the user inspect the inputs used.
- Plan multi-device sync separately from local backup. Add authentication, encryption, conflict resolution and recovery testing before enabling remote sync.

## Recommended build sequence

1. **Stabilize the prototype:** smoke-test every route, test mobile widths, add accessibility checks, establish reusable UI primitives and add test coverage for localStorage migrations/export/import.
2. **Reliable nutrition core:** CNF import, Open Food Facts backend adapter/cache, canonical nutrient model, barcode search, accurate portion conversions and date-range nutrition reports.
3. **Meal planning and grocery intelligence:** nutrition-aware recipes, monthly planner refinements, ingredient normalization, verified Canadian offers, receipt history and unit-price comparison.
4. **Health/device integrations:** actual Health Connect and Apple Health pathways, then vendor/device connectors with source-aware sync and failure states.
5. **Local AI and secure sync:** Pi-hosted inference, clear consent, encrypted storage/backup, account and sync services, monitoring and end-to-end tests.

## Acceptance checks before calling a later release production-ready

- All navigation routes load without uncaught errors at desktop and mobile widths.
- New and legacy `pai.*` data can be exported, imported and migrated without losing unrelated keys.
- Food search distinguishes missing values from true zero values and records source provenance and nutrient basis.
- A food log's timestamp, meal, amount, serving, custom nutrient snapshot and source provenance survive reload and appear consistently in dashboard/reports.
- Food Search still works with an empty IndexedDB/CNF catalogue by querying Open Food Facts on explicit Search and by allowing custom food/ingredient creation.
- Explicit serving labels containing grams use the parsed gram mass; a volume-only serving label is not assumed to weigh the same number of grams as millilitres.
- Recipe nutrient calculations are mass-weighted, and a nutrient remains unknown when one or more ingredients have no value.
- Weekly and monthly planners preserve selections when navigating and generate shopping quantities without silent unit assumptions.
- Offer cards always show currency, retailer, source, checked time and validity; no placeholder prices appear as live deals.
- Each external connector has a truthful connection state and a tested error/offline path.
- Health and DNA data remain local unless the user explicitly enables a separately implemented and documented sync path.
- The app has automated unit/smoke tests and a real browser end-to-end pass before deployment.

