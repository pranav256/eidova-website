# Foldroom

Open `index.html` locally with JavaScript enabled. The calculator works offline without installation. Enter whole millimeters for length, width and depth. Choose the thickness of the board and the padding to leave inside the tray. Use **View cut list** to go to the five pieces, then download the measurements as text.

The length walls run the full length of the base. The two end walls fit between them. All four sit on top of the base. The selected padding goes on both sides of each horizontal dimension and under the object. For the default 240 × 180 × 32 mm album, 3 mm padding and 2 mm board give a base of 250 × 190 mm and walls 35 mm high.

The drawing is schematic. Use the dimensions in the list for the actual pieces. Set local stock options in the two selectors in `index.html` and adjust the sizing rule in `tray.js` when changing the joint design. `eidova.css` mounts independently on Eidova’s atlas layout.

Keep `LICENSE` and `THIRD_PARTY_NOTICES.txt` with redistributed copies.

Invalid or fractional dimensions hide the diagram, cut list and download until valid whole numbers are restored. Reset sizes restores all five measurement fields and recalculates the list; it deliberately keeps the assembled/separated diagram view. Use Separate pieces to reopen an assembled view. Reload restores the initial sizes and separated view. Measurements exist only in the page unless you download the text file; nothing is uploaded.
