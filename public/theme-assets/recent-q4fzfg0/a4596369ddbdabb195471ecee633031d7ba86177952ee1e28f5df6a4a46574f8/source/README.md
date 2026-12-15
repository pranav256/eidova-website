# Afterlight

Open `index.html` in a browser. Choose the orchard or terrace, then move the time slider from 18:00 to 20:00 with the mouse or arrow keys. At 19:00 the terrace leads the roof by 130 lux. At 19:45 they tie. Expand the table for the full series, even with scripts disabled.

`compare.js` plots the cells of the local table. To adapt it, keep the first column for time, the next for the reference site and one heading ID per comparison option. Use equally spaced samples between 0 and 1,000 lux. Update the range maximum, time labels, caption and guide if the interval count changes. No location or account is needed.

The standalone stylesheet and the separate `eidova.css` use the same licensed Inter file under `assets/`. Ship the font notice with it. The host appearance loads the font through the manifest.

Changing the garden keeps the chosen time. Use the native slider's arrow keys for one fifteen-minute sample at a time. Reload restores Old orchard at 19:00. The readings are the supplied teaching dataset, not current weather or a live sensor feed; selections are not saved between visits.
