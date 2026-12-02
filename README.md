# BulkBuddy

**Weight Gain Assistant** — a local-first nutrition, food diary and fitness prototype.

## Food Search & Diary

The nutrition experience now uses a Cronometer-inspired workflow:

1. Search the scrollable list across Health Canada generic foods, branded products and your own foods/meals.
2. Select a result to open a dedicated food detail dialog.
3. Set quantity, serving size, meal group and exact timestamp; the gram amount and nutrient totals update with the portion.
4. Review the energy/macro summary, progress against your saved targets and the full available nutrient list with source attribution.
5. Add it to the diary, then reopen an entry to edit the amount, serving, timestamp, meal or photo.

Product and meal imagery is shown where available. You can upload your own food/package/meal photo, search Wikimedia Commons for an image and inspect the attribution details, or remove/replace the photo. Uploaded images are resized and saved in the current browser.

### Food catalogue

- **Branded/barcoded foods:** searched from Open Food Facts, including product photos, brand, barcode and label nutrients where available.
- **Canadian generic foods:** import Health Canada's **Canadian Nutrient File (CNF) 2026**. The official release lists 5,993 foods and up to 173 nutrients. Import the official ZIP or the extracted relational CSV tables from **Food Library**. CNF is stored in browser IndexedDB; the large dataset is not committed to this Git repository.
- **Your foods and meals:** create, edit, duplicate and delete custom foods/recipes, including photos, serving weight and nutrient values.
- **AI integration surface:** `window.BulkBuddyFoodAPI` exposes catalogue search/list/add/update/remove methods and a same-origin parent-frame message bridge. Official CNF records are read-only; an assistant can create an editable copy. Every custom mutation is locally audited.

The application does **not** currently include a connected AI model. The food API is an integration surface for a future local AI runtime, not a claim that an assistant is already autonomously managing the catalogue. See [Food Library & Assistant API](docs/FOOD_LIBRARY_AI_API.md).

## Preview

After GitHub Pages finishes deploying, use:

- Main app: `https://craigthespacebum.github.io/BulkBuddy/`
- Direct food search: `https://craigthespacebum.github.io/BulkBuddy/food.html?view=search`
- Direct food diary: `https://craigthespacebum.github.io/BulkBuddy/food.html?view=diary`

## Application status and storage

BulkBuddy remains a browser-first prototype. Diary and other existing application data use `localStorage` (`pai.*` keys); the large food catalogue uses IndexedDB (`BulkBuddyFoodLibrary`). There is no production API/database, account sign-in, multi-device sync, connected Raspberry Pi/LLM, Health Connect/Apple Health sync, Bluetooth device sync or live retailer/Flipp feed yet. Food photos and catalogue changes are stored locally in the browser profile. Export backups before clearing browser data or switching browsers/devices.

Serve through HTTPS or a local HTTP server. Opening `index.html` directly with `file://` can block external searches, image lookups and iframe messaging.

## Documentation

- [Food Explorer and nutrition data design](docs/FOOD_EXPLORER_DESIGN.md)
- [Food Library & Assistant API](docs/FOOD_LIBRARY_AI_API.md)
- [Application review and roadmap](docs/APP_REVIEW_AND_ROADMAP.md)