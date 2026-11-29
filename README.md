# Sopheed — Baby Feeding Tracker

A small installable, offline-first Progressive Web App for logging your baby's feeds. Data stays in the browser on your device; there is no account, no sign-in, and nothing is uploaded.

Live app: https://shayeylonrobinson.github.io/Sopheed/

## Features

- Log bottle feeds (amount + source), breastfeeds (side + duration), or solid foods
- Built-in timer for breastfeeding sessions
- Today summary: feed count, ml, nursing minutes, and time since last feed
- Feeds grouped by day, with edit and delete
- Last-7-days stats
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
