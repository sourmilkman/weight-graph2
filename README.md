# Weight Graph

A static, installable PWA for tracking daily weight loss progress.

## Features

- Goal and daily weight input in stones and pounds.
- Pounds support two decimal places.
- All calculations use kilograms internally.
- First logged weight becomes the starting weight.
- One entry is kept per day; if multiple weights are entered for the same date, the lowest weight is preserved.
- Progress is calculated from starting weight to goal weight.
- Remaining weight is shown in stones/pounds and kilograms.
- Canvas line graph with `7D`, `30D`, and `All` ranges.
- Editable and deletable history.
- Dark theme by default with a light theme toggle.
- Data persists in `localStorage`.
- Offline support through `sw.js`.

## Files

- `index.html` - app shell and PWA metadata links.
- `style.css` - responsive visual design and theme styles.
- `app.js` - app logic, calculations, graph, storage, and UI rendering.
- `manifest.json` - PWA install metadata.
- `sw.js` - service worker for offline caching.
- `icon-192.png` and `icon-512.png` - PWA icons. Replace these with your prepared icons if desired, keeping the same filenames.

## Running

Open `index.html` through a local web server so the service worker can register. For example:

```powershell
python -m http.server 8080
```

Then open:

```text
http://localhost:8080
```

The app can be installed from a mobile browser once served over `localhost` or HTTPS.
