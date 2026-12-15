# At the Pass

Open `index.html` in a browser with JavaScript enabled. Keep the files together. The site runs offline.

Choose a serving time and select dishes. Each ticket line shows when to start. Press a line to mark it started or press again to undo. Changing the time clears started marks because the ticket now refers to a new schedule. Removing a dish clears its mark. Work that crosses midnight is labelled Previous day. Edit the duration and title of a dish in the menu markup together.
For a 19:00 meal the default squash, rice and beans start at 18:05, 18:30 and 18:48. At 00:20 the squash starts at Previous day 23:25. An empty serving time clears the ticket and asks for a time; Reset menu restores 19:00 and the first three dishes with no started marks. Tab and Enter or Space operate the native dish and ticket buttons. State exists only in the current page and clears on reload.

The Eidova adapter uses the atlas layout. Read `DESIGN.md` for the composition and `NOTICE.txt` for attribution.
