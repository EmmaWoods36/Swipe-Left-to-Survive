#!/usr/bin/env python3
"""Build test/: a second copy of the game's code that Amber can open next to the live game.

    python3 tools/make_test_area.py

Live game:  <site>/                (untouched by this)
Test game:  <site>/test/           (this branch's css/, js/ and data/, with the test look and the
                                    staged 3D models switched on)

How it works: test/index.html sets <base href="../">, so every picture, model and sound still comes
from the live assets/ folder (nothing is duplicated: the copy is about 3 MB), while the stylesheets
and scripts are loaded from test/. Saves are shared with the live game (same site, same save keys).

In the test game:
  - the polish look is on           (add ?polish=0 to see the current look)
  - every staged model is shown     (add ?model=none to see the drawings; a model is "staged" when its
                                     registry entry is 'pending' and its .glb exists)
Run this again after changing css/, js/ or data/ on the branch, then commit test/.
"""
import os, re, shutil, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'test')

def staged_models():
    src = open(os.path.join(ROOT, 'data/characterModels.js'), encoding='utf-8').read()
    ids = []
    for cid, glb in re.findall(r"^\s*(\w+):\s*\{[^\n]*?status:\s*'pending',\s*glb:\s*'([^']+)'", src, re.M):
        if os.path.exists(os.path.join(ROOT, glb)): ids.append(cid)
    return ids

def main():
    if os.path.isdir(OUT): shutil.rmtree(OUT)
    os.makedirs(OUT)
    for folder in ('css', 'js', 'data'):
        shutil.copytree(os.path.join(ROOT, folder), os.path.join(OUT, folder), ignore=shutil.ignore_patterns('__pycache__', '*.map'))
    html = open(os.path.join(ROOT, 'index.html'), encoding='utf-8').read()
    ids = staged_models()
    models = ','.join(f'{i}:{i}' for i in ids)

    def swap(old, new, count=1):
        nonlocal html
        if html.count(old) != count: sys.exit(f'index.html changed: expected {count}x {old!r}, found {html.count(old)}')
        html = html.replace(old, new)

    swap('<meta charset="UTF-8" />', '<meta charset="UTF-8" />\n  <base href="../" />\n  <meta name="robots" content="noindex" />')
    swap('<title>Swipe Left to Survive v2</title>', '<title>Swipe Left to Survive v2 (TEST)</title>')
    swap('href="css/game.css', 'href="test/css/game.css')
    swap('href="css/polish.css', 'href="test/css/polish.css')
    swap('src="js/main.js', 'src="test/js/main.js')
    swap("import('./js/polish/polish.js", "import('./test/js/polish/polish.js")
    # the switch: in the test game the look and the staged models are on unless asked otherwise
    start = html.index('  <script>try{var q=new URLSearchParams(location.search).get(\'polish\')')
    end = html.index('</script>', start) + len('</script>')
    staged = (f"if(!p.has('model')){{ p.set('model', {models!r}); history.replaceState(null, '', location.pathname + '?' + p.toString() + location.hash); }}"
              if models else '')
    html = html[:start] + f'''  <script>
    // TEST GAME defaults (tools/make_test_area.py): polish look on, staged 3D models shown.
    try{{
      var p = new URLSearchParams(location.search);
      if(p.get('polish') !== '0') document.documentElement.classList.add('polish');
      {staged}
    }}catch(e){{}}
  </script>''' + html[end:]
    open(os.path.join(OUT, 'index.html'), 'w', encoding='utf-8').write(html)
    size = sum(os.path.getsize(os.path.join(d, f)) for d, _, fs in os.walk(OUT) for f in fs)
    print(f'test/ built: {size / 1e6:.1f} MB, staged models on by default: {", ".join(ids) or "none"}')

if __name__ == '__main__':
    main()
