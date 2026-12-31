# Games for designed issues

Christo's rule: every edition carries four interactive games (crossword, word search, sudoku and one more).
The built-in newsletter template already builds its own. A designed issue (`data.page_url`) must include them:
`games.py` generates and checks the puzzles, `games.js` makes them playable (`window.BBGAMES`).
