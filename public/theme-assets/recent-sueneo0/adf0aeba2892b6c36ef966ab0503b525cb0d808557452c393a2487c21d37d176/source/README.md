# One Wingbeat

Open `index.html` in a browser with JavaScript enabled. The drawings and controls work offline.

Pull the paper, tap a neighbouring print or use **Previous frame** and **Next frame**. With the viewer focused, the arrow keys move one frame and Home and End go to the ends of the strip. The two triangles point to the current print. Mark its highest and lowest turns in either order. **Start over** clears the two marks and returns to the third print.

The array in `app.js` holds the captions and the three ink paths for each wing. Each print mirrors one wing around the fixed body. If you change the sequence, check the turning points against the visible tips and update the answers, hints and frame count together.

Keep the license, token excerpt and notice with redistributed copies. `artulo.css` is the separate host adapter.

An incorrect mark gives an earlier/later hint without completing that answer. The highest tips are at frame 02 and the lowest at frame 06. Start over appears after a correct mark; before that, Previous/Next or Home/End let you revisit a frame. Reload clears all marks. There is no uploaded video, remote analysis or saved progress.
