# Framevault

Open `index.html` with `styles.css` and `script.js` in the same folder. No build process, remote service or account is required. The example and formula remain readable with scripting disabled.

Enter the combined bitrate of the cameras in megabits per second, the number of recording hours per day, the retention period, the total number of copies and the usable storage in decimal terabytes. Hours advance in quarter-hour steps. Choose **Calculate storage**. The comparison shows whether one, two or three copies of the same footage fit.

At 100 Mb/s for four hours a day, two copies of 30 days need 10.8 TB. Enter 10.8 TB as the capacity to see an exact fit. Change to three copies to see a 5.4 TB shortfall. **Reset** restores the original 12 TB plan. The calculator runs on this page and reads no drives or project files.

To adapt this for a different studio, update the input defaults and matching no-script example in `index.html`. Keep the field units aligned with `calculate()` in `script.js`. The `eidova.css` adapter belongs to the `studio` foundation. Keep the supplied license files with the source.
