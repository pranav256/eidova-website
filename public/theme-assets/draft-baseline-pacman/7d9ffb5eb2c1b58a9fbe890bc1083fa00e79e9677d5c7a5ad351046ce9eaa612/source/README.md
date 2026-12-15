# Blackout Nine — Circuit notebook

Open `index.html` with JavaScript enabled. Keep the files together; fonts, styles and task data work offline. No installation or build is needed.

Compare three recorded input/output observations, choose the rule that explains all of them, then predict an unseen probe. There are three cases. A diagnosis is recorded only when both choices are correct. Switching cases preserves choices in memory. Editing a choice invalidates that case's diagnosis; reset clears that case only. Reloading clears all work. Nothing is sent or connected to real equipment.

The optional offline checks require Node.js with its built-in test runner. Run `node --test task.test.cjs`. They cover truth tables, unique inference, unseen probes, invalid choices, feedback, case drafts and reset isolation. They do not establish browser accessibility or rendered layout acceptance.

The stable catalog ID remains `draft-baseline-pacman`. The Eidova adapter, original token sheet, fonts and notices are unchanged. Read `DESIGN.md` and `NOTICE.txt`. Historical notices may describe the previous showcase.
