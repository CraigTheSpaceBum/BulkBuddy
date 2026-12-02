# BulkBuddy
Weight Gain Assistant


## Food Explorer

The Food Search & Diary page supports Open Food Facts product search, product imagery and brand metadata, portion-aware logging, full nutrient summaries, food history, saved foods, and manually verified Canadian flyer offers. See [the food explorer design](docs/FOOD_EXPLORER_DESIGN.md) for source attribution, Canadian Nutrient File integration, pricing provenance, architecture and roadmap.


The Nutrition navigation has separate **Search Food** and **Food Diary** destinations. Search Food looks up Open Food Facts products and opens portion/nutrient details; Food Diary shows timestamped entries by selected date with daily energy/macronutrient totals and removal controls.

## Application status

BulkBuddy is currently a local-first browser prototype. It includes dashboard and reports, manual vitals and health records, ancestry visualizations, workouts, food search and diary, recipes, weekly/monthly meal planning, pantry and offer tracking, reminders, and local JSON backup/restore. External health-device, retailer/flyer, Pi AI and cloud sync connections are not yet implemented.

- [Food Explorer data and UX design](docs/FOOD_EXPLORER_DESIGN.md)
- [Full application review and roadmap](docs/APP_REVIEW_AND_ROADMAP.md)

Serve the repository through a static web server (for example GitHub Pages or a local development server); opening `index.html` directly as a `file://` URL can block browser fetches and iframe messaging. Most prototype data is stored in this browser's `localStorage`; export a private JSON backup before clearing browser data.
