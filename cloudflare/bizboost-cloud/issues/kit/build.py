#!/usr/bin/env python3
"""Build a designed Weekly Boost issue from an edition file.

    python3 kit/build.py editions/<slug>.json [--images DIR] [--out FILE]

A client's "image" (and "cover_image") is either {"id","w","h"} for a picture already on the site, or
{"file": "name.jpg"} for a new one in --images. New pictures are resized, listed in <out>.uploads.json,
and must be uploaded to _nl_images under those ids before the page is published.
"""
import argparse, base64, html, json, re, sys, uuid
from pathlib import Path
KIT = Path(__file__).resolve().parent
sys.path.insert(0, str(KIT))
import games

WORDS = 'Zero One Two Three Four Five Six Seven Eight Nine Ten Eleven Twelve Thirteen Fourteen Fifteen Sixteen Seventeen Eighteen Nineteen Twenty'.split()

SERVICES = [('Find your community', '/communities'), ('Business directory', '/businesses'), ('List your business', '/join'),
            ('Growth Partner programme', '/growth-partner'), ('Contact us', '/contact')]

def text(p): return (KIT / p).read_text(encoding='utf-8')

def table(h1, h2, rows):
    return f'<table class="t"><tr><th>{h1}</th><th>{h2}</th></tr>' + ''.join(f'<tr><td><b>{a}</b></td><td>{b}</td></tr>' for a, b in rows) + '</table>'

def build(edition, images=None, out=None):
    E, uploads = json.loads(Path(edition).read_text(encoding='utf-8')), []
    out = Path(out or f"{E['slug']}.html")
    def picture(key, spec):
        if 'id' in spec: return spec
        from PIL import Image
        im = Image.open(Path(images or '.') / spec['file']).convert('RGB'); im.thumbnail((1000, 1300))
        ident = uuid.uuid5(uuid.NAMESPACE_URL, f"{E['image_key']}-{key}").hex
        path = out.parent / f'{ident}.jpg'; im.save(path, quality=82, optimize=True, progressive=True)
        uploads.append({'id': ident, 'mime': 'image/jpeg', 'path': str(path)})
        return {'id': ident, 'w': im.width, 'h': im.height}
    def img(m, alt, eager=False):
        return f'<img class="art" src="/api/bizboost/newsletter/img/{m["id"]}" width="{m["w"]}" height="{m["h"]}" alt="{html.escape(alt)}"{"" if eager else " loading=lazy"}>'

    clients = E['clients']; n = len(clients)
    for c in clients:
        for k in ('category', 'title', 'alt', 'body_html', 'call_to_action', 'cammy', 'image'):
            assert c.get(k), f"client {c.get('title')!r} is missing {k!r}"
    cards = ''.join(f'<article class="card"><div class="hi"><button type="button" class="cam" aria-label="Cammy"></button><p class="say">{c["cammy"]}</p></div>'
                    f'<p class="kick">SPOTLIGHT {i} OF {n} • {c["category"]}</p><h3>{c["title"]}</h3>{img(picture("client-%s" % re.sub("[^a-z0-9]+", "-", c["title"].lower()), c["image"]), c["alt"])}'
                    f'<p>{c["body_html"]}</p><p class="cta">Call to Action: {c["call_to_action"]}</p></article>' for i, c in enumerate(clients, 1))

    # the four games
    cw = games.crossword(E['crossword'])
    missing = set(E['crossword']) - {w['w'] for w in cw['words']}
    assert not missing, f'crossword could not place: {missing}'
    ws = E['wordsearch']; words = ws['words']
    grid = ws.get('grid') or games.wordsearch(words, ws['seed'])
    where = []
    for w in words:
        at = games.positions(grid, w); assert at, f'word search grid does not contain {w}'
        r, c, d = at[0]
        where.append(f'<b>{w}:</b> Row {r}, Cols {c}–{c+len(w)-1} (across)' if d == 'a' else f'<b>{w}:</b> Col {c}, Rows {r}–{r+len(w)-1} (down)')
    su = games.sudoku(E['sudoku_seed'])
    assert E['quiz'], 'the fourth game (quiz) is required'
    count = WORDS[n] if n < len(WORDS) else str(n)
    word = lambda s: s.replace('{Count_word}', count).replace('{count_word}', count.lower())
    clue = lambda d: ' • '.join(f"{w['n']} {w['w']}" for w in cw['words'] if w['d'] == d)
    key = table('Activity', 'Verified Solution', [('Crossword', '<b>Across:</b> ' + clue('a') + '<br><b>Down:</b> ' + clue('d')), ('Sudoku', 'Use the Check button under the puzzle.'),
                ('SA Quiz', E['quiz_answers']), ('Word Search', ' • '.join(where))] + E['extra_answers'])
    cammy_img = base64.b64encode((KIT / 'cammy.webp').read_bytes()).decode()
    site = 'https://bizboost-sa.online'
    cover = picture('cover', E['cover_image'])
    services = '<ul>' + ''.join(f'<li><a href="{site}{path}" target="_top">{label}</a></li>' for label, path in SERVICES) + '</ul>'
    slots = {
        'description': html.escape(E['description']), 'url': f"{site}/weekly/{E['slug']}", 'share_image': f"{site}/api/bizboost/newsletter/img/{cover['id']}", 'services': services,
        'title': E['title'], 'css': text('style.css').replace('{CAM}', cammy_img), 'header': E['header_html'], 'AUDIO': E['audio_id'],
        'radio_name': E['radio_name'], 'radio_msg': E['radio_message'], 'cover': img(cover, E['cover_alt'], True),
        'caption': E['cover_caption'], 'welcome': word(E['welcome_html']), 'quote': E['quote'],
        'toc': table('Section', 'Featured Content', [(word(a), word(b)) for a, b in E['contents']]), 'editorial': E['editorial_html'],
        'count': str(n), 'cards': cards, 'games_title': E['games_title'], 'games_intro': E['games_intro'], 'ws_title': E['wordsearch_title'],
        'ws_count': str(len(words)), 'quiz_title': E['quiz_title'], 'extras': E['extras_html'], 'key': key, 'closing': E['closing_html'],
        'footer': E['footer'], 'credit': E['music_credit_html'],
        'data': json.dumps({'cw': cw, 'su': su, 'ws': {'grid': grid, 'words': words}, 'quiz': E['quiz']}, ensure_ascii=False),
        'js': text('games.js'), 'radio': text('radio.js'), 'cammy': text('cammy.js'),
    }
    page = re.sub(r'\{(\w+)\}', lambda m: slots[m.group(1)], text('page.html').rstrip('\n'))
    out.write_text(page, encoding='utf-8')
    if uploads: out.with_suffix('.uploads.json').write_text(json.dumps(uploads, indent=1))
    return out, uploads

if __name__ == '__main__':
    a = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    a.add_argument('edition'); a.add_argument('--images'); a.add_argument('--out')
    o, u = build(**vars(a.parse_args()))
    print(o, o.stat().st_size, 'bytes;', len(u), 'new pictures to upload')
