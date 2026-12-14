# Turnpiece Studio — clay size planner

Open index.html with styles.css, script.js and assets beside it. No build, account or service is required. The page follows the system light/dark preference.

1. Choose a cup, vase or dish. This sets example fired dimensions; test-bar measurements stay with your draft.
2. Enter the dimensions you want after firing, in millimetres. Enter the wet and fired lengths between the same marks on your own test bar. The initial 100 → 88 mm bar is an illustrative example.
3. Calculate the wet dimensions. An 80 × 90 mm target with that sample bar produces a 91 × 103 mm making guide, rounded up to whole millimetres.
4. Edit the draft or choose another form. The previous making card stays unchanged until a valid calculation replaces it. Invalid measurements preserve that card. Reset restores the selected form's example and sample bar, without erasing the card.
5. Select the readonly making-card text to keep a copy. Nothing is sent or persisted after refresh.

Diameter accepts 20–500 mm; height 10–500 mm; wet test length 10–500 mm. Fired length must be positive and shorter, with loss no greater than 25%. These are planner bounds, not clay specifications. Wet dimension = desired fired dimension ÷ (fired test length ÷ wet test length). This estimates body dimensions only, not handles, capacity, weight, glaze suitability or distortion.
Wet guides always round upwards without subtracting an allowance. A positive shrinkage below 0.1% is shown as <0.1%, not zero. For a 500 mm wet bar fired to 499.9 mm, an 80 × 90 mm target therefore needs an 81 × 91 mm whole-millimetre guide. This conservative rounding can add almost one millimetre.
Drafts and the last making card live only in this page's memory. Reload begins with the cup example and an empty card. Reset changes the draft only; it does not erase the current card. Browser history may restore an already open page. Use Tab and arrow keys to choose a form, enter measurements, calculate and reset; the readonly card text can be selected and copied with the keyboard.

The noscript text includes the formula, while the notes and form descriptions remain readable. Calculations need JavaScript. Use the studio's own clay and firing guidance and check a test firing before making the final piece.

Keep all licenses and attribution notices. eidova.css is the unchanged host adapter; it still uses the atlas layout for Eidova's real content. Do not copy the standalone pottery copy into Eidova's product pages.
