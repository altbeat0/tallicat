# TalliCat

Attendance tracker for college, built to live on a phone's Home Screen and work offline.
https://altbeat0.github.io/tallicat/

No build step and no dependencies. GitHub Pages serves the files as they are.

| File | What it does |
|---|---|
| `logic.js` | Dates and attendance maths, with no screen code |
| `app.js` | Screens, taps and saving |
| `motion.js` | Animation and gestures |
| `cat.js` | The cat: positions, faces and reactions |
| `scenes.js` | What the cat gets up to, and at what hour |
| `lines.js` | Everything the cat says. Add your own lines here |
| `styles.css` | Look |
| `sw.js` | Offline copy of the app |
| `icons/` | App icons and the link preview picture |

## Changing something

1. Edit the files.
2. Run `node --test` to check the maths.
3. Run `node tools/stamp.js`. Without it, phones keep showing the old version.
4. Push to `main`.

Attendance is stored only on each person's phone, under `tallykitten:v2`.

To see one scene, add its name to the address: `?cat=ball`, `pounce`, `box`, `wash`, `chase`, `stroll`, `close`, `hi5`, `away`, `glass`, `fish`, `rain`, `study`, `sleepy`, `coffee`, `binge`, `sad`, `hungry`, `fat`, `fancy`, `gym`, `date`, `drunk`, `sick` or `loo`.

Where you touch the cat matters: ears, nose, cheeks, tail, paws, belly and its things all react differently. Holding, pulling up and pushing down work too. It's all under "taps" in `cat.js`.
