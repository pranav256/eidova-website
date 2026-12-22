# Quiet Hour

Open `index.html` with JavaScript enabled. The planner works offline. Keep the local font files, styles and script in their existing directories.

Select how often the export runs, then choose its first UTC hour. Read the clash count above the schedule. Crosses mark the hours when two jobs coincide. **Find quietest start** selects the earliest option with the fewest clashes. The Run list gives the same information in text. Its **Reset schedule** button restores midnight every six hours and returns focus to the interval. Use the mode button to switch the colour scheme.

This page simulates a day and sends no job requests. Its intervals divide 24 evenly. To change the example workloads, update the two fixed schedules in `script.js` and the explanation under How it works. Check a no-clash case and a case where every option overlaps.

`eidova.css` adapts the host studio layout. The setup and font paths are recorded in `manifest.json`. See `DESIGN.md` and `NOTICE.txt` for materials and attribution.
