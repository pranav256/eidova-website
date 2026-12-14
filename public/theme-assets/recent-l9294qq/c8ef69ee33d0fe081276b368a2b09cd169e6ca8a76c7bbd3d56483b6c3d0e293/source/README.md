# Other Meridian

Open `index.html` in a browser with JavaScript enabled. All assets are inline or local; no install, server, network, account or API is needed.

## Reconstruct a crossing

Enter a local departure, its fixed UTC offset, the arrival offset and elapsed hours/minutes. Choose **Reconstruct arrival**. The worksheet subtracts the departure offset, adds elapsed time, then adds the destination offset. A separate date-line day is not added.

The opening eastbound record departs 16 June 2026 at 00:30, UTC+12. After 8h 30m, it arrives on 15 June at 11:00, UTC−10. The westbound exercise crosses November into December; the third explores leap day. All controls work with a keyboard.

**Keep this crossing** recalculates from current fields and saves up to ten records in this page's memory. **Download log (.csv)** exports only those records. Refreshing clears them; no persistent storage or external action is claimed.

## Boundaries

Departure years 2000–2099; duration 0–72 hours plus 0–59 minutes. Offsets are explicit fixed values, including half/quarter-hour examples. This is not a timezone database, flight planner or daylight-saving lookup. The globe is symbolic, not a plotted route. Invalid values retain the input and use native field validation.

## Eidova adapter

`eidova.css` is scoped to `.site-theme-frame[data-site-theme='recent-l9294qq']`. Keep the host's real content, routes and state. The adapter changes composition into an offset ledger, lists into numbered rows and Docs into a reading spread. It supports light, dark and system appearance and collapses to one column below 55rem. It does not duplicate product business logic.

Keep all source files, `LICENSE` and `NOTICE.txt` together. Fonts are system Arial/sans-serif. No third-party images or network assets are used.
