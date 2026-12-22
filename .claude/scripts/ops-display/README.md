# Code rain

A full-screen page for a second monitor: what the plan driver and Claude Code
are doing on this PC right now, and what needs Nate.

## Start it

Double-click `start.cmd` in this folder:

```
C:\Users\natha\Projects\nates-apps\.claude\scripts\ops-display\start.cmd
```

It opens http://127.0.0.1:4791 in the browser. Drag that window to the second
monitor and press F11. To stop it, close the window titled *Code rain*. To keep
it handy, right-click `start.cmd` and send it to the desktop as a shortcut.

## Read it

| on screen | means |
|---|---|
| green text falling | an agent is running; the letters are its own latest step |
| frozen red | something needs you: a stopped plan, or a session asking a question |
| a still column of letters | a plan resting until the driver reaches it (dim: on hold for another plan) |
| nothing falling | nothing is running |
| *quiet for N min* | the agent is running but has logged nothing for that long, usually a test suite |
| *No live readings* | the display lost its server; run `start.cmd` again |

The strip along the bottom is every armed plan's rows done. The counts are
`plan-board.mjs`'s own, read without GitHub, so a merge shows once the driver
writes `state.md`.

## What it cannot see

- **A permission prompt.** Claude Code writes nothing to disk while one waits,
  so that session reads as *quiet for N min*, not as red.
- **Steps in plain words.** A command with no description is named by what it
  runs (*Push the branch*), or as *Run a command*. Command text is never shown.
- **Cloud sessions.** Only this PC's.

A worker shows the last stage its commands gave evidence of, and none before that.
An agent that logs nothing for 45 minutes is dropped.

## How it is built

`server.mjs` answers 127.0.0.1 only, and reads the disk every two seconds while
a page is open. `reader.mjs` does the reading, `feed-lib.mjs` every decision, and
`index.html`, `feed.js` and `rain.js` are the page. Nothing here writes a file,
takes a plan's lock, runs a program or uses the network. The checks are in
`apps/character-creator/test/checks/ops-display.mjs`.

`node server.mjs --demo working` (or `busy`, `needs`, `quiet`) shows an invented
scene, and `--once` prints one real reading as JSON.
