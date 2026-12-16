# JSON Visualizer

Lightweight userscript that makes JSON files easy to read by rendering them as a clean, syntax-free hierarchical tree with datatype color coding, accordions, and an `Inline` / `Stacked` layout toggle.

## Features & Performance

- **Easy to read:** Clean tree layout with datatype color coding, collapsible accordions, and `Inline` / `Stacked` layout modes.
- **Lightweight:** Built with vanilla JavaScript and CSS without external libraries.
- **Resource-conscious rendering:** Batches DOM updates with `DocumentFragment` and lazily builds nested accordion children only when opened.

## Installation

1. Install a userscript manager (such as Violentmonkey, Tampermonkey, or Greasemonkey).
2. Open the raw script URL: `https://raw.githubusercontent.com/joel-edegran/json-visualizer/main/json-visualizer.user.js`
3. Confirm installation in your userscript manager and enable the script.
