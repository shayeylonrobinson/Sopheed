# Sopheed — Baby Feeding Tracker

A small installable, offline-first Progressive Web App for logging your baby's feeds. Data stays in the browser on your device; there is no account, no sign-in, and nothing is uploaded.

Live app: https://shayeylonrobinson.github.io/Sopheed/

## Features

- Log formula bottle feeds only: amount in ml, time, and optional notes
- Today summary: feed count, total ml, average ml per feed, and time since last feed
- Feeds grouped by day, with edit and delete (fix the amount, time, or notes after saving)
- Calendar tab: per-day ml totals; tap a day to see, edit, or delete its feeds
- Last-7-days bar graph of total ml per day
- Export/import JSON backups and clear-all
- Installable PWA with offline support via a service worker
- Works in light or dark mode according to your device setting

## Run locally

Service workers require `http://localhost` or HTTPS:

    python3 -m http.server 8000

Then open http://localhost:8000.

## Data

Feeds are stored in `localStorage` under the key `sopheed-feeds-v1`. Because the browser stores data per origin, switching between `localhost` and the GitHub Pages URL will not share data — use Export/Import to move it.

## Icons and updates

PNG icons are generated with `python3 tools/make_icons.py` (standard library only).

When you change any app file, bump `APP_CACHE_VERSION` in `version.js` so returning visitors get the update.
