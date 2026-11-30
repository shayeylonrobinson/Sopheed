# Sopheed — Baby Feeding & Weight Tracker

An installable, offline-first PWA for logging your baby's formula bottle feeds and weight, with optional Google Drive backup and sharing.

Live app: https://shayeylonrobinson.github.io/Sopheed/

## Features

- Formula-only bottle logging: amount in ml (defaults to 100 ml, with ±5 ml buttons) and a single-value vertical year/month/date/hour/minute picker with + above and − below on every column (minutes in 15-minute steps)
- Edit or delete any feed from the list or weekly history, with amounts colour-coded green (120 ml+), amber (80–119 ml), and red (under 80 ml)
- Today summary, History page with an hourly timetable and tappable 🍼 feed markers, and a 7-day graph with separate ml and bottle-count bars
- Weight tracking with kg/lb entry, per-entry change from the previous weight, grams/day over the elapsed time, and running grams/day from birth in each history row, a "latest weight of change" summary, a graph with WHO girl 10th/50th/90th curves plus the baby's closest percentile track, 10th/50th/90th weights in each history row, and editable history (first entry tagged as birth weight)
- Optional Google Drive sync: automatic backup, polling for caregiver changes, and sharing via Drive permissions
- Works offline; changes queue locally and sync when back online

## Google Drive setup

Sync is disabled until you add your own Google Cloud credentials to `config.js`.

1. In [Google Cloud Console](https://console.cloud.google.com/), create/select a project.
2. Enable the **Google Drive API**.
3. Create an **OAuth client ID** (Application type: Web application).
4. Add this Authorized JavaScript origin (origin only, no path or trailing slash):
   - `https://shayeylonrobinson.github.io`
   - Add `http://localhost:8000` if you test locally.
5. Create an **API key**. Restrict it to your HTTP referrers and to the **Google Picker API**.
6. Put the client ID and API key in `config.js` as `googleClientId` and `googleDriveApiKey`.

The app creates a `Sopheed/feeding-data.json` file in your own Drive. Use the Settings tab to sign in, invite a caregiver by email, or open a file shared with you.

Google's browser access token is short-lived. Sopheed caches it locally and retries silent renewal on startup, during sync, and whenever the app becomes visible again. If Google no longer has a usable session, a **Sync needs attention** dialog appears so you can tap **Connect Drive** once to renew it.

## Data location

Before connecting Drive, feeds are kept in the browser's local app-state store. After connecting, the same data is mirrored to your Drive file and merges per-field with changes from collaborators.

## Run locally

Service workers require `http://localhost` or HTTPS:

    python3 -m http.server 8000

Then open http://localhost:8000.

## Icons and updates

PNG icons are generated with `python3 tools/make_icons.py` (standard library only).

When you change any app file:
1. Bump `APP_CACHE_VERSION` in `version.js`.
2. Bump the `?v=` number on every script/stylesheet/manifest/icon URL in `index.html`, on `APP_SHELL` and `importScripts` in `sw.js`, and on `sw.js?v=` in `app.js`.

Those cache-busted URLs force iOS/Safari and the service worker to fetch the new files instead of reusing cached copies.
