# LogicLab

Solve and learn Karnaugh maps in 3D and the Quine-McCluskey (QM) method, for 2 to 5 variables. It runs in the browser, installs like an app and works offline.

## What it does

The **K-map / QM** switch at the top changes every section: Solve, Learn and Practice.

**QM method**
- Works through SOP without don't cares, SOP with don't cares, and POS.
- Shows each step: group by 1s, join pairs, fours and eights, the prime implicant chart, essential rows, Petrick's method when it is needed, and the answer.
- In practice, join the rows and pick from the chart yourself. Hints outline the next rows with a dotted line.

**Solve**
- Fill in a question like `Σm(...) + d(...)`: only the cell numbers. Or tap the map, or use a truth table, minterms, maxterms or an expression.
- Get the shortest SOP and POS answers. Tap a term to see why each letter stays or drops out.
- See the gate circuit, and how many gates grouping saves.
- Copy or save **Verilog** and **VHDL** for your map: dataflow, gates, truth table and a self-checking testbench.
- See the 3D map from above, drag to turn it, or stack the layers of a 5-variable map to see which cells are neighbours.

**Learn**
- Nine topics taught in short visual steps: bits to flip, switches, and maps where groups draw themselves. Questions come after, when you ask for them.
- Practice that adapts to speed and accuracy.
- A check of your own groups, which names the first thing to fix.
- A full course in 3D: 40 topics in five modules, from number systems to counters, with 10 to 15 slides each. Tap the blocks, drag through the animations and try the small challenges.
- Topics open in order. Four right answers out of five in a topic's quiz open the next one. To jump ahead, tap a locked topic and pass five questions on everything before it.
- Light, dark and automatic mode, in Settings.
- Targeted practice, "Find the mistake" and reviews on day 1, 3 and 7.
- A truth table that folds into a map, a tube and a ring.

**Lab**
- A 3D digital IC trainer kit: 15 inputs, 15 outputs, six ZIF sockets, clocks, mono pulse, 2-digit display and breadboard. The parts are modelled in millimetres from their usual drawings, and the ICs are drawn larger so that the pins can be read.
- The breadboard works: 50 columns with joined rows and rails, for ICs, LEDs, resistors, a 7-segment display and wires. The variable supply turns from 0 to 5 V.
- **Guided practice.** Build any circuit on the empty kit, one move at a time. A recorded voice says each move and why, a dotted line shows the wire, a wrong move is explained, and then you test the outputs row by row. **Show me** does one move for you.
- The twelve lab programs, in 33 circuits. Each has its own slides, from the theory and the pins to every wire. Then you build it yourself, with dotted lines as hints.
- **Find the fault.** Practice kit: one hidden fault, a logic probe, and new cords, ICs and LEDs to fix it with. My real kit: say which row is wrong on your own kit, touch the pins it asks for with a probe or a multimeter, and it tells you what to repair. It covers every lab program and works offline.
- Lab tests that you put together: choose the programs, the time, and an empty kit, ICs in place or a circuit with a fault. Marks are out of 10 for each circuit.
- "My function" and "Build in lab" turn any function that fits into a circuit of 74-series ICs.

- **Courses.** 15 modules with 121 short lessons, from binary digits to registers and counters. The lessons have pictures, maps and questions that are checked, and every module ends with a test.
- **Animated classes.** Every lesson has a class: a teacher explains it on a board, with captions and a recorded voice, and stops for you to answer the questions. Module 7 also has a full class on video.
- **Hands-on activities.** Each module has something to try: switches, gates, maps to fill in, an adder, flip-flops and counters.

## Kiki, the guide

A small K-shaped character that walks over the page, points at things and talks. Say "Hey Kiki", press the character, or type. On a phone, one press starts listening and a second press opens the chat. She opens pages, topics and lab programs, puts a question into the solver, explains each group, and finds the first wrong point of a lab circuit. These work without the internet when typed. In Practice, and in Solve under "I group", she checks the answer: she circles every mistake, says what is wrong and how to correct it, and talks with the student until the answer is right. The mistakes themselves come from the exact checker in `js/core.js` and `js/coach.js`, so a right answer is never called wrong.

Kiki is also a lab instructor. Ask her to "build a mod 6 counter" or any other circuit made from the ideas of the lab manual, and she puts it on the 3D kit wire by wire, with the reason for each part and a test of every output. `js/maker.js` turns a circuit into ICs, pins and wires and tests it on the simulated kit before it is shown; Gemini plans only the circuits that are not known there. `js/atlas.js` lists every part of the website and of the 3D kit, so she knows what "the blue holder" is and where to find it.

Her voice is read by a Google live speech model, with four voices and a mood for each line. Without a key she uses the voice of the device. Other questions go to Google Gemini, in English or an Indian language. She answers only about digital electronics and this website. K-map answers always come from the app's own solver. She can use only the steps on a fixed list, and she asks before she clears anything.

- **One key for each person:** on the first visit a card shows three pictures of how to make a free key in Google AI Studio, and takes it with one button. It stays in that browser. The card can be skipped.
- **One key for everyone:** run `server/relay.js` as a Cloudflare Worker, keep the key there as a secret, and put the Worker's address into `RELAY` in `js/kikibrain.js`. Never put a key in this repository.

Google's terms ask that people who use the Gemini API are 18 or over, and on the free plan Google may use the questions to improve its products. On a computer she listens through the speech service of the browser. On a phone a small neural network in the website (`js/kikiwake.js`, 16 KB of weights in `js/kikiname.js`) hears "Hey Kiki" on the device itself, without the internet. Only what is said after the name is recorded, and Gemini writes it down with the same key. Other talk never leaves the phone.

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

Use the **Install** button. In Chrome and Edge it opens the browser's own install prompt when the browser allows it. In other browsers, including Safari, it shows the steps for that device. The address with `?install` at the end opens one install screen; use it for QR codes and posters.

## Tests

```
node test/core.test.js
node test/learn.test.js
node test/decks.test.js
node test/lab.test.js
node test/fault.test.js
node test/guide.test.js
node test/kiki.test.js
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
| `js/vector.js`, `js/glyphs.js` | Sharp lettering and lines in 3D, made from letter outlines |
| `js/guide.js` | Guided practice: the next move, its words and its recording |
| `tools/lab-voice.py` | Records the guided lines into `voice/lab/`. Run it after you change any of their words |
| `js/fault.js`, `js/labfix.js` | Hidden faults, the search for a fault, and its screens |
| `js/stage.js` | The Three.js stage for the slides |
| `js/splash.js` | The opening scene |
| `js/qm.js` | QM tables, chart and work pad |
| `js/learn.js` | Skills, questions, scoring, reviews |
| `js/draw.js` | Flat map, circuit and picture export |
| `js/roll.js` | Rolls the map into a pipe and a doughnut |
| `js/scene.js` | 3D board and folding map (Three.js) |
| `js/kiki.js`, `js/kikibrain.js`, `js/kikikey.js` | The guide: her body, voice and actions, and what she knows |
| `server/relay.js` | Optional relay that keeps the Gemini key secret |
| `js/app.js` | Screens, saved data and install button |
| `js/courses.js`, `js/lessons.js` | The Courses tab, and the words and pictures of its lessons |
| `js/classes.js`, `js/playground.js` | The animated classes, and the activities of each module |
| `voice/class/`, `video/` | The recorded lines of the classes, and the class video |
| `tools/class-voice.py` | Records the lines of the classes again after a lesson changes |
| `sw.js`, `manifest.webmanifest` | Offline use and installation |

## Third-party parts

The voices of the classes and of the guided practice were recorded with Kokoro-82M (Apache 2.0).

Three.js 0.180 (MIT) and the IBM Plex fonts (SIL Open Font License). Their licences are in `js/vendor` and `fonts`. The "Hey Kiki" listener was trained on synthetic speech from Kokoro (Apache 2.0) and eSpeak NG, public domain recordings of the Mycroft community, and the Free Spoken Digit Dataset (CC BY-SA 4.0).
