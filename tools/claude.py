#!/usr/bin/env python3
"""Makes the version of Ura that runs inside Claude: the same code in one page, with js/claude.js added.

    python3 tools/claude.py "path/to/Ura private.json" path/to/output/index.html

The page holds the private almanac, so never commit it. Publish it only as a private Claude artifact,
next to the cards/ folder. It needs the capabilities sample, db, user and downloads.
"""
import json, re, sys
from pathlib import Path

root = Path(__file__).resolve().parent.parent
private, out = json.loads(Path(sys.argv[1]).read_text()), Path(sys.argv[2])
if root in out.resolve().parents:
    sys.exit('Choose a folder outside the repository: this page is private.')
read = lambda p: (root / p).read_text()

boot = read('js/boot.js')
files = lambda name: re.findall(r"'([^']+\.js)'", re.search(rf'const {name} = \[(.*?)\];', boot, re.S).group(1))
always = files('ALWAYS')
scripts = ['js/boot.js', always[0], 'js/claude.js', *always[1:], *files('APP')]
inline = lambda code: '<script>\n' + re.sub(r'</(script)', r'<\\/\1', code, flags=re.I) + '\n</script>'
almanac = json.dumps(private['almanac'], ensure_ascii=False, separators=(',', ':')).replace('<', '\\u003c')

page = read('index.html')
page = re.sub(r'\s*<link rel="(?:apple-touch-icon|icon|manifest)"[^>]*>', '', page)
page = re.sub(r'\s*<meta name="(?:apple-|mobile-|robots|referrer)[^>]*>', '', page)
page = re.sub(r'<link rel="stylesheet"[^>]*>', lambda _: '<style>\n' + read('css/style.css') + '</style>', page)
bundle = '\n'.join([inline('window.URA_IN_CLAUDE = true;\nwindow.URA_ALMANAC = ' + almanac + ';'), *(inline(read(p)) for p in scripts)])
page, n = re.subn(r'<script src="js/boot\.js[^"]*"></script>', lambda _: bundle, page)
assert n == 1, 'index.html no longer loads js/boot.js the expected way'
out.parent.mkdir(parents=True, exist_ok=True)
out.write_text(page)
print(out, len(page) // 1024, 'KB')
