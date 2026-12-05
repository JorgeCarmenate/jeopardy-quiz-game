# Bootleg Jeopardy

A Jeopardy-style quiz game for 2 to 6 teams, played on one shared screen with a host. Not affiliated with the *Jeopardy!* television show.

**Play it:** https://jojequiz.netlify.app/

## Features

- Sample board with two rounds and a final question
- Wagers on hidden "Gambling Time" tiles and on the final question
- Optional picture, GIF or YouTube song snippet for any clue
- Score tracking with manual adjustment and undo
- Synthesized sound effects (no audio files)
- Built-in board editor with JSON import and export

## Built with

HTML, CSS and plain JavaScript, with no build step or installed dependencies. Song snippets use the YouTube IFrame API.

## Running it

From the project folder:

```
python -m http.server 8000
```

Then open `http://localhost:8000`. The page also opens directly from `index.html`, but YouTube snippets will not play that way and they need an internet connection.

## Making your own board

Choose **Edit board**, then **Save board**. Boards are stored in the browser; use **Export JSON** to keep a copy and **Import JSON** to load one.

## Keyboard controls

| Key | Action |
| --- | --- |
| Space | Reveal the answer or continue |
| C / X | Mark correct or wrong |
| S | No answer |
| 1–6 | Choose a team |
| P | Play the song snippet |
| F | Fullscreen |
| M | Mute |
| Esc | Cancel the clue |
