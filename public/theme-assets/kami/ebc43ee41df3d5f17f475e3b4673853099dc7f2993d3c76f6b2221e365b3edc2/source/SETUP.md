# Between Lines: setup

This is a complete single-page fictional journal of translation and small editions. Open `index.html` in a browser or serve this directory with an ordinary static server. No dependency installation, build command, external font, API key or network request is required.

Keep `index.html`, `styles.css`, `script.js` and both `assets/translation-proof*.svg` diagrams together. The relative links to this setup, `DESIGN.md` and `LICENSE.txt` belong to the complete download.

## Interactions

- Follow the issue navigation and opening essay link.
- Open each article title to read its complete text. Native disclosures and all article text work without JavaScript.
- Choose an article type and press **Filter the issue**. The result count updates visibly and through an accessible status message.
- Choose reading time and interest, then press **Build my reading route**. The route is composed locally from the actual articles and their estimated reading times. It opens the selected article even if a filter hid it.
- Filter and route choices stay in the URL for sharing, refresh and Back/Forward. For example, `index.html?type=practice&time=20&interest=language#reading-route` restores a 20-minute route about voice and distance. Following a hidden article clears the filter in both the page and URL.
- Filtering and route controls appear when JavaScript is ready. Without it, all five articles remain available and the reading-route section suggests a manual starting point.
- The prepared list is available in a visibly labeled, selectable text field. It selects on focus for manual copy.
- **Download reading list** prepares a local text file. The interface reports preparation, not a guaranteed browser download. A restricted preview may block downloads; manual copying remains available. No personal data is collected or transmitted.

`eidova.css` is a separate structural appearance adapter for Eidova’s stable server-content slots. It is not needed to run the standalone publication. The adapter has no JavaScript module and no font downloads.

## Verification status

The source and manifest are authored. Source integrity and syntax are checked separately from browser verification. No screenshot or human aesthetic approval is implied by this package. The source pipeline and saved evidence determine current review status.
