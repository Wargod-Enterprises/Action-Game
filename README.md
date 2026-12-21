# Action Game

Working title: **Megametroidvania**. A Mega Man-style action platformer with beat-'em-up close combat, Contra intensity, metroidvania exploration and skill-tree progression.

- [Design Doc](Design%20Doc.md): the living design document
- [Combat & Controls](Combat%20%26%20Controls.md): buttons, weapons, melee and weapon switching
- [Brainstorm History](Brainstorm%20History.md): how the idea developed and was split from the Agent game
- [Project Plan](Project%20Plan.md): the code structure, level files, level editor and build order
- [Test room rebuild](test-room.html): the new build, also on the GitHub Pages site (movement so far)
- **Level editor:** a Windows desktop program. Download the latest installer from the [Releases page](https://github.com/Wargod-Enterprises/Action-Game/releases/latest). Levels are kept in `Documents\Megametroidvania\Levels`.
- [Test room (original prototype)](prototype/test-room.html): the reference for the rebuild

Run the tests with `npm test` (Node 20 or newer). `npm run check:browser` also drives the editor and test room in a headless browser (needs Playwright). In `desktop/`, `npm start` runs the desktop app and `npm run check` gives it a test run. To play locally, serve the folder (for example `npm run serve`) and open `test-room.html`.
