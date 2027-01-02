# Run Night Shuttle

Open `index.html` in a browser with JavaScript enabled. Keep `loom.js` and `studio.css` beside the page. The editor works offline and uses the browser’s canvas and download features. No build or account is required.

## Make a loom card

1. Start with Twill, Plain or Steps. Each row is a single pass of the weft, called a pick. The four columns correspond to shafts on a rising-shed loom.
2. Press a key to raise or lower that shaft. Use the arrow keys to move around the plan and Space to toggle. At least one shaft must stay up and one down on each pick.
3. Set the warp and weft colors. Choosing the other yarn’s color swaps them. Show reverse turns the sample over. Reverse picks changes the actual weaving order.
4. Read the eight lines on the loom card. Download the text file or print the page for a paper copy. The card lists the shafts to lift in order and includes any warning about a shaft that never changes position.

Undo covers the last 100 changes. Reloading starts a fresh sample. Download the card first to keep the draft. A sandbox may limit file downloads. The complete card remains readable on the page.

## Adapt the editor

Each number in `patterns` uses four bits for shafts one through four. Keep the eight rows and use values from 1 through 14. The cloth shows twelve threading repeats across and four lift repeats down. The yarn names in `loom.js` match the custom properties in `studio.css`.

`artulo.css` belongs to the Artulo host. Keep it separate from the standalone stylesheet. Retain `LICENSE`, `REGISTRY-LICENSE` and `NOTICE.txt` with the source.
