# TallyKitten

Attendance tracker for college, built to live on a phone's Home Screen and work offline.
https://altbeat0.github.io/tallykitten/

No build step and no dependencies. GitHub Pages serves the files as they are.

| File | What it does |
|---|---|
| `logic.js` | Dates and attendance maths, with no screen code |
| `app.js` | Screens, taps and saving |
| `motion.js` | Animation and gestures |
| `cat.js` | The cat: positions, faces and what it says |
| `styles.css` | Look |
| `sw.js` | Offline copy of the app |
| `icons/` | App icons and the link preview picture |

## Changing something

1. Edit the files.
2. Run `node --test` to check the maths.
3. Run `node tools/stamp.js`. Without it, phones keep showing the old version.
4. Push to `main`.

Attendance is stored only on each person's phone, under `tallykitten:v2`.
