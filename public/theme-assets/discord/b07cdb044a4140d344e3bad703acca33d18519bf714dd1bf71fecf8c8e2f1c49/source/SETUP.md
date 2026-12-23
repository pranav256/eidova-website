# Run Second Count Club

Keep the extracted directory intact and open `index.html` in a current browser. The page loads its styles, script and illustration from nearby files. It needs no installation, account or network connection.

1. Tick Thursday. The group needs a drummer, so this date cannot be chosen.
2. Tick Tuesday and Saturday. Choose Tuesday for a smaller lineup or Saturday for all six players.
3. Download the draft or copy the plain text. Saturday starts at 11:00 London time. The draft includes the arrival time, musicians, practice order and room access.
4. Clear your choices and use **Undo clear** to restore them before your next edit.

Selections live in the open page. Reloading starts a new poll. Nobody receives a message or a booking. Without JavaScript, read the replies, room information and practice notes to make a plan by hand.

## Adapt the poll

Edit the dates and reply lists in `index.html`. A player marked `away` cannot attend. Keep names aligned with the instrument list. Update the role requirements in `script.js` when the lineup changes. The four December dates use London winter time. For summer rehearsals, update the offsets and clock formatting together. Keep durations in minutes and check that they add up to the room reservation.

The standalone loads `discord-tokens.css` before `styles.css`. The separate `eidova.css` file styles the real Eidova host when its theme selector matches. See `DESIGN.md` for the layout and `NOTICE.txt` for attribution.
