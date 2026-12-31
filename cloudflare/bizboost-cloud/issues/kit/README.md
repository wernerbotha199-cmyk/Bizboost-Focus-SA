# The Weekly Boost: weekly template

Approved by Christo on 2026-12-31 as the template for every weekly build. Milestone: the live New Year Edition 2027
(`../editions/new-year-2027.json` builds the current live page, `../new-year-2027.html`). D1 time-travel bookmark of that state:
`00000b20-00000002-00005152-3dca5a2a185c4faa41fe0fedfbc699c9`.

## Rules
- Four interactive games every edition: crossword, word search, sudoku and a fourth (quiz).
- Every client gets Cammy (the purple-jacket chameleon, `cammy.webp`) with a new clever line.
- The radio player stays. Keep the music credit in the footer.
- Share the direct link `/weekly/<slug>`. The page carries the BizBoost favicon, description, share preview and
  links to the site and its services (set `title` and `description` in the edition file).
- Show a preview page first. Publish live only after Christo approves it.

## A new week
1. Copy the latest file in `../editions/` and set `slug`, `image_key`, titles and text. The dated wording
   ("New Year", "2027", welcome, editorial, closing, answers to the brain teaser and riddle) is all in that file.
2. Clients: add or remove entries in `clients`. A new picture is `"image": {"file": "name.jpg"}`.
3. Games: new `crossword` words and clues, `wordsearch` `{"words": [...], "seed": N}` (drop `grid`), a new
   `sudoku_seed`, new `quiz` questions and `quiz_answers`.
4. Build: `python3 kit/build.py editions/<slug>.json --images <folder>` (needs Pillow for new pictures).
   It stops if a game word does not fit or a client is missing something.
5. Preview: put new pictures in `_nl_images` and the page in `_nl_pages` as `<slug>-preview`
   (add a `noindex` meta tag). Send Christo `/weekly/<slug>-preview`.
6. After approval: store the page as `<slug>` and add the `newsletter_editions` row with
   `data.page_url = "/weekly/<slug>"` (patch 010). Deleting that row brings the previous edition back.

`games.py` generates and checks the puzzles; `games.js`, `radio.js`, `cammy.js`, `style.css` and `page.html`
are the page itself.
