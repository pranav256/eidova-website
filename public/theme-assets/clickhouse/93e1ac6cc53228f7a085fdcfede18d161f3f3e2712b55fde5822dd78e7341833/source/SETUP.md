# Try Line 42

Open `index.html` in a browser. Keep `style.css`, `headways.svg` and `explore.js` beside it. Everything runs locally. With scripting disabled, the timetable and the worked example remain readable.

Focus the arrival slider and use the arrow keys to change the time by one minute. At 08:17 the uneven service takes 17 minutes to arrive and the even service takes three. Move left once to board the uneven service immediately. Home and End take you to 08:00 and 09:00, when both buses depart. The timetable link jumps to the exact departure times.

## Adapt the example

Edit the two departure columns in `index.html` in ascending order. Keep a departure at 09:00 in both columns so every arrival has a result. Each circle in `headways.svg` sits ten horizontal units per minute after 08:00. Match the stripe, alternative text, worked example and explanation to the revised times. A different time window also requires changing the range limits, clock and marker calculation in `explore.js`.

Eidova loads `eidova.css` on its Studio frame with `data-site-theme="clickhouse"`. The explorer runs independently. Keep `LICENSE`, `NOTICE.txt` and `original/` with the source when redistributing it.
