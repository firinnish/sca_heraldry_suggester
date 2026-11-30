"""Put the work in progress where the maintainer can try it, or take it away.

    python tools/make_preview.py            make (or refresh) the preview copies
    python tools/make_preview.py --remove   take them away

Copies the pages as they are in these two folders into a preview/ folder of
each, which GitHub Pages serves beside the real site once it is pushed:

    https://shieldpainter.forannan.com/preview/apps/search/
    https://forannan.com/preview/submissions/

The real pages are not touched. The two previews use each other (the preview
walkthrough draws with the preview Shieldpainter, and "Save & add name form"
goes to the preview walkthrough). Search engines are asked to leave them out.
HOW TO USE IT: leave the real files uncommitted (or on a branch), run this,
and commit and push ONLY preview/. Once the maintainer is happy, run it with
--remove and commit the real files and the removal together.

(A page and its preview are the same site to a browser, so they share what
the browser keeps: the design being worked on, the name form's answers.)
"""
import os
import re
import shutil
import stat
import sys

PAINTER = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
WALK = os.path.join(os.path.dirname(PAINTER), 'forannan.com')
COPY = {PAINTER: ['core', 'apps/search', 'apps/searchonly', 'charges', 'kingdom_forms', 'data/taxonomy.csv'],
        WALK: ['submissions']}
SKIP = shutil.ignore_patterns('blank_badge_image.png', '__pycache__', 'ROADMAP.md')
LIVE_PAINTER, LIVE_WALK = 'https://shieldpainter.forannan.com/', 'https://forannan.com/submissions/'
NOINDEX = '<meta name="robots" content="noindex">'


def writable(func, path, _):
    os.chmod(path, stat.S_IWRITE)
    func(path)


def change(path, pairs):
    with open(path, encoding='utf-8', newline='') as f:
        s = f.read()
    for old, new in pairs:
        if old not in s:
            sys.exit(f'{path}: cannot find {old!r}')
        s = s.replace(old, new)
    with open(path, 'w', encoding='utf-8', newline='') as f:
        f.write(s)


def main():
    for root, things in COPY.items():
        out = os.path.join(root, 'preview')
        if os.path.isdir(out):
            shutil.rmtree(out, onerror=writable)
        if '--remove' in sys.argv:
            continue
        for thing in things:
            src, dst = os.path.join(root, *thing.split('/')), os.path.join(out, *thing.split('/'))
            os.makedirs(os.path.dirname(dst), exist_ok=True)
            shutil.copytree(src, dst, ignore=SKIP) if os.path.isdir(src) else shutil.copy2(src, dst)
        for folder, _, files in os.walk(out):
            for name in files:
                if name == 'index.html':
                    path = os.path.join(folder, name)
                    with open(path, encoding='utf-8', newline='') as f:
                        s = f.read()
                    s, n = re.subn(r'(<head[^>]*>|<meta charset="[^"]*" ?/?>)', lambda m: m.group(1) + NOINDEX, s, count=1, flags=re.I)
                    if not n:
                        sys.exit(f'{path}: no head to put the noindex in')
                    with open(path, 'w', encoding='utf-8', newline='') as f:
                        f.write(s)
    if '--remove' in sys.argv:
        print('previews removed')
        return
    change(os.path.join(PAINTER, 'preview', 'apps', 'search', 'index.html'), [(LIVE_WALK + "'", 'https://forannan.com/preview/submissions/' + "'")])
    for page in ('index.html', os.path.join('name', 'index.html')):
        change(os.path.join(WALK, 'preview', 'submissions', page), [("|| '" + LIVE_PAINTER + "'", "|| '" + LIVE_PAINTER + "preview/'")])
    change(os.path.join(WALK, 'preview', 'submissions', 'index.html'), [('href="' + LIVE_PAINTER + 'apps/search/"', 'href="' + LIVE_PAINTER + 'preview/apps/search/"'), ('href="../"', 'href="/"'), ('url("../parchment.webp")', 'url("/parchment.webp")')])
    print('previews made: commit and push preview/ in both folders')


if __name__ == '__main__':
    main()
