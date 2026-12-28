# K-map Studio

Solve and learn Karnaugh maps in 3D and the Quine-McCluskey (QM) method, for 2 to 6 variables. It runs in the browser, installs like an app and works offline.

## What it does

The **K-map / QM** switch at the top changes every section: Solve, Learn, Practice, Exam and Daily.

**QM method**
- Works through SOP without don't cares, SOP with don't cares, and POS.
- Shows each step: group by 1s, join pairs, fours and eights, the prime implicant chart, essential rows, Petrick's method when it is needed, and the answer.
- In practice, join the rows and pick from the chart yourself. Hints outline the next rows with a dotted line.

**Solve**
- Fill in a question like `F(A, B, C, D) = Σm(...) + d(...)`: only the variables and cell numbers. Or tap the map, or use a truth table, minterms, maxterms or an expression.
- Get the shortest SOP and POS answers. Tap a term to see why each letter stays or drops out.
- See the gate circuit, and how many gates grouping saves.
- Copy or save **Verilog** and **VHDL** for your map: dataflow, gates, truth table and a self-checking testbench.
- Turn the 3D map, or stack the layers of a 5 or 6-variable map to see which cells are neighbours.

**Learn**
- Ten topics taught in short visual steps: bits to flip, switches, and maps where groups draw themselves. Questions come after, when you ask for them.
- A placement quiz that finds the first gap, and practice that adapts to speed and accuracy.
- A check of your own groups, which names the first thing to fix.
- A full course in 3D: 40 topics in five modules, from number systems to counters, with 10 to 15 slides each. Tap the blocks, drag through the animations and try the small challenges.
- Topics open in order. Four right answers out of five in a topic's quiz open the next one. To jump ahead, tap a locked topic and pass five questions on everything before it.
- Light, dark and automatic mode, in Settings.
- Targeted practice, "Find the mistake", reviews on day 1, 3 and 7, timed exams and a daily puzzle.
- A truth table that folds into a map, a tube and a ring.

**Lab**
- A 3D digital IC trainer kit: 15 inputs, 15 outputs, six ZIF sockets, clocks, mono pulse, 2-digit display and breadboard. The parts are modelled in millimetres from their usual drawings, and the ICs are drawn larger so that the pins can be read.
- The breadboard works: 50 columns with joined rows and rails, for ICs, LEDs, resistors, a 7-segment display and wires. The variable supply turns from 0 to 5 V.
- The twelve lab programs, in 33 circuits. Each has its own slides, from the theory and the pins to every wire. Then you build it yourself, with dotted lines as hints.
- **Find the fault.** Practice kit: one hidden fault, a logic probe, and new cords, ICs and LEDs to fix it with. My real kit: say which row is wrong on your own kit, touch the pins it asks for with a probe or a multimeter, and it tells you what to repair. It covers every lab program and works offline.
- Lab tests that you put together: choose the programs, the time, and an empty kit, ICs in place or a circuit with a fault. Marks are out of 10 for each circuit.
- "My function" and "Build in lab" turn any function that fits into a circuit of 74-series ICs.

## Run it

There is no build step. Serve the folder with any web server:

```
python3 -m http.server 8000
```

Then open http://localhost:8000.

## Publish it

On GitHub, open **Settings > Pages**, choose **Deploy from a branch**, then **main** and **/ (root)**. Browsers offer to install the app only from an `https` address or `localhost`.

When you release a change, raise `VERSION` in `sw.js` so installed copies update.

## Install it

Use the **Install** button. In Chrome and Edge it opens the browser's own install prompt when the browser allows it. In other browsers, including Safari, it shows the steps for that device.

## Tests

```
node test/core.test.js
node test/learn.test.js
node test/decks.test.js
node test/lab.test.js
node test/fault.test.js
```

The solver is compared with a second method on all 65,535 four-variable maps that contain a 1. If `iverilog` and `ghdl` are installed, the generated Verilog and VHDL are also compiled and simulated.

## Files

| Path | What it holds |
| --- | --- |
| `js/core.js` | Solver, grouping checks, expression parser, Verilog and VHDL |
| `js/decks.js` | What each 3D slide shows, and the circuits behind it |
| `js/course.js`, `js/course2.js` | The slides of the five course modules |
| `js/quiz.js` | Topic quizzes and entrance quizzes |
| `js/icons.js` | Icons and topic signs |
| `js/lab.js`, `js/labwork.js` | What the ICs do, checking, and the lab programs |
| `js/parts.js`, `js/kit.js`, `js/labui.js` | Solid models of the parts, the trainer kit in 3D, and the lab screens |
| `js/fault.js`, `js/labfix.js` | Hidden faults, the search for a fault, and its screens |
| `js/stage.js` | The Three.js stage for the slides |
| `js/splash.js` | The opening scene |
| `js/qm.js` | QM tables, chart and work pad |
| `js/learn.js` | Skills, questions, scoring, reviews, exam marking, daily puzzle |
| `js/draw.js` | Flat map, circuit and picture export |
| `js/scene.js` | 3D board and folding map (Three.js) |
| `js/app.js` | Screens, saved data and install button |
| `sw.js`, `manifest.webmanifest` | Offline use and installation |

## Third-party parts

Three.js 0.180 (MIT) and the IBM Plex fonts (SIL Open Font License). Their licences are in `js/vendor` and `fonts`.
