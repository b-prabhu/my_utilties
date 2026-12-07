# FitTrack: personal fitness, nutrition and body recomposition tracker

A React page with no build step (React 18 + htm, vendored in `vendor/`), published as a Claude artifact.

- `js/data.js`: seed data (profile, schedule, targets, the breakfast of 2026-12-07) and reference data (food library, MET values, templates)
- `js/calc.js`: pure functions (BMR/TDEE, unit conversion, nutrient totals, text food parser, MET calories, Navy body-fat estimate, weekly scorecard, insights, CSV)
- `js/store.js`: persistence. Uses the artifact's private per-person database (`data/users/<id>/`), with `meta`, `lib` and one `d-YYYY-MM-DD` document per day. Falls back to localStorage, then to memory only. Also handles JSON import/export, validation and merging.
- `js/ui.js`: shared components (rings, meters, SVG charts, modals, fields)
- `js/views/*.js`: one file per section; `js/app.js` holds the root state and navigation

Run locally: `python3 -m http.server` in this folder and open `index.html` (it stores data in localStorage).
