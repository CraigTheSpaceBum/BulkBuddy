# BulkBuddy Food Explorer & Nutrition Data Design

## Product intent
Extend the Personal AI OS nutrition area into a Cronometer-inspired food search, nutrient inspection, food diary, history and Canadian grocery offer workflow. Preserve the existing dark navy/blue/purple design system and local-first privacy model. This is a feature specification and integration contract, not a claim that every external feed is connected.

## User experience
- Food Search & Diary page with Food Search, Food History, Saved Foods and Sales & Flyers tabs.
- Search generic foods, branded packaged foods and barcodes. Show product photo, brand and brand mark when supplied, serving information, source attribution and label completeness.
- Food details support amount, serving size, meal category, timestamp and a complete nutrient summary.
- Daily energy summary, macro energy split, configurable energy/protein/carbohydrate/fat targets, progress bars and highlighted nutrients.
- History supports timestamped entries; saved foods support repeat lookup.
- Sales & Flyers stores verified retailer offers, package size, sale/regular price, expiry, source URL and checked timestamp. Normalize unit prices when package quantity can be parsed.
- Food search results can feed recipes, meal planner, grocery list, pantry and reports.

## Data-source policy
1. **Canadian Nutrient File (CNF):** preferred reference for generic Canadian foods. Production backend should ingest a versioned local dataset and retain CNF food identifier, release/version, nutrient identifiers and units.
2. **Open Food Facts:** current browser search adapter for packaged/barcoded foods, product photos, brand metadata and declared label nutrients. Persist barcode, source URL, retrieval timestamp, completeness and attribution. User-contributed label data varies in quality; do not present it as laboratory analysis.
3. **Barcode and image capture:** mobile companion/browser camera flow; resolve barcode against OFF first, then CNF/manual fallback. Meal-photo estimates must be marked estimates and require confirmation before logging.
4. **Canadian flyer/pricing sources:** Flipp and retailer feeds/sites only through permitted/approved access. Keep retailer, offer ID, source URL, observed time, valid dates, loyalty conditions, package size, regular price, sale price and normalized CAD/unit. Receipts are observed checkout prices, not flyer claims. Never fabricate current deals or imply live coverage without a configured provider.
5. **Provenance:** every food/nutrient and offer carries source, source record ID/URL, retrieved/verified timestamp, confidence/completeness and user override state. Keep source values and user edits separately.

## Nutrition data model
- FoodProduct: id, barcode, name, brand, brandLogoUrl, imageUrl, servingDescriptions, baseGrams, source, sourceRecordId, sourceUrl, retrievedAt, nutrients, completeness.
- NutrientValue: nutrientId, canonicalKey, label, amount, unit, basis (per 100g/per serving), source and optional daily-value metadata.
- FoodLogEntry: id, productId, snapshotName, snapshotBrand, imageUrl, amount, unit, amountGrams, servingLabel, meal, timestamp, localDate, nutrientsSnapshot, sourceSnapshot, notes.
- FoodOffer: id, productMatch, retailer, currency=CAD, salePrice, regularPrice, packageQuantity, packageUnit, unitPrice, validFrom, validUntil, loyaltyConditions, source, sourceUrl, checkedAt, verificationStatus.
- Keep nutrient snapshots immutable so historical reports do not change when a provider revises its catalogue.

## Nutrient coverage
Energy; protein; total carbohydrate; total fat; saturated/trans fat; cholesterol; fibre; total/added sugars; sodium; potassium; calcium; iron; magnesium; phosphorus; zinc; vitamins A, C, D, E, K, B1, B2, B3, B6, folate, B12; choline and water. Preserve additional provider nutrients dynamically rather than discarding fields.

## Architecture
- Current prototype uses browser localStorage. Preserve compatibility and provide export/import during migration.
- Production direction: React UI + FastAPI service on Raspberry Pi 5, SQLite initially with migrations and indexed food/barcode/log tables; background cache for catalogue lookups; provider adapters isolated behind service interfaces.
- Do not put provider secrets in browser code. Backend owns credentials, rate limits, caching, normalization and audit logs.
- Offline-first: cached foods, saved foods, diary and planner remain usable without network. Indicate whether results are live, cached or unavailable.
- Settings owns data-source connections, sync, privacy, device integrations and location/store preferences.

## Acceptance criteria
- Search supports food name, brand and barcode; images/brand marks display when source provides them.
- Selecting a result exposes amount, serving size, meal and timestamp controls.
- Nutrients scale from source basis to logged amount; units and provenance remain visible.
- Missing nutrients are represented as unavailable, never silently asserted as zero in user-facing detail.
- Log entries preserve source snapshot and exact timestamp; history and reports use the same entries.
- Daily energy and macro summaries update immediately after logging.
- Sales entries distinguish sale from regular price, show CAD and checked/valid dates, and do not claim unconnected feeds are live.
- Legacy entries, recipes, planner and reports remain compatible.
- Mobile layout remains usable and visual tokens are retained.

## Roadmap
1. Current UI: Open Food Facts search, product imagery, brand metadata, portion controls, nutrient detail, timestamped diary/history and manual verified-offer records.
2. Backend: CNF import, OFF proxy/cache, barcode endpoint, schema migration and source provenance.
3. Canadian grocery feeds: approved Flipp/retailer connectors, flyer matching, unit-price normalization and receipt reconciliation.
4. Capture and intelligence: barcode camera, confirmed meal-photo estimates, AI food matching, meal-planner and shopping-list optimization.
