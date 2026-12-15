# Wattcase

Open `index.html` in a browser. Enable JavaScript to use the interactive controls. Select a full battery’s capacity and choose how much to reserve. Enter whole watts between zero and 200 for each device. A zero turns a channel off. The display updates as you edit. Reset settings restores the 100 Wh example and its 30 W load.

`power.js` estimates usable energy from capacity and reserve, then divides by constant load. It rounds down to the nearest minute. Real runtime varies with temperature, battery condition, changing load and conversion losses. This local planner stores no settings and connects to no equipment.

When adding a battery option, keep its value in watt-hours and check the longest time at a one-watt load. Try all devices at zero to exercise the empty state.
