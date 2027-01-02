# Five Elbows

Open `index.html` in a browser with the other files alongside it. Enable JavaScript to use the interactive controls. Choose any three corners of a two by two square. Undo a selection or a whole piece, or move the missing square to try another board.

The array holes in elbows.js contains the missing squares, counted from zero across each row. Any index from zero through fifteen has a solution.

The standalone experience works offline. `artulo.css` supplies the separate appearance for the Artulo website. Keep the records named in `NOTICE.txt` with the source.

An invalid group of three squares is cleared with a retry message and does not consume a piece. Undo removes the latest selected square before removing a completed piece. Start over clears this board; Move the gap clears it and advances to the next gap. Tab and Enter or Space operate each available square. Reload returns to the first board with no pieces; progress is not saved.
