#!/usr/bin/env python3
"""Build test/: a second copy of the game's code that Amber can open next to the live game.

    python3 tools/make_test_area.py

Live game:  <site>/                (untouched by this)
Test game:  <site>/test/           (this branch's css/, js/ and data/, with the test look and the
                                    staged 3D models switched on)

How it works: test/index.html sets <base href="../">, so every picture, model and sound still comes
from the live assets/ folder (nothing is duplicated: the copy is about 3 MB), while the stylesheets
and scripts are loaded from test/. Saves are shared with the live game (same site, same save keys).

Art that is new on this branch (committed here, not on origin/main) and named in css/, js/ or data/
is copied to test/assets/... and the test copy's own code points there. So the live assets/ folder
gets no new files either, and the test game still shows the new art.

In the test game:
  - the polish look is on           (add ?polish=0 to see the current look)
  - every staged model is shown     (add ?model=none to see the drawings; a model is "staged" when its
                                     registry entry is 'pending' and its .glb exists)
Run this again after changing css/, js/ or data/ on the branch, then commit test/.
"""
import os, re, shutil, subprocess, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'test')

def staged_models():
    src = open(os.path.join(ROOT, 'data/characterModels.js'), encoding='utf-8').read()
    ids = []
    for cid, glb in re.findall(r"^\s*(\w+):\s*\{[^\n]*?status:\s*'pending',\s*glb:\s*'([^']+)'", src, re.M):
        if os.path.exists(os.path.join(ROOT, glb)): ids.append(cid)
    return ids

def carry_new_art():
    """Copy art added on this branch into test/assets and point the test copy's code at it.

    New art = files under assets/ that the live game (origin/main) doesn't have: committed on this branch or still
    uncommitted in the working tree. A file MOVED on this branch counts as new at its new path (--no-renames), since
    the live site only has it at the old one. A file is carried when the test copy's code names it, either in full
    ('assets/intro/feed/soft_glam.webp') or by its folder in a template ('assets/portraits/loveloop/${id}.webp').
    """
    def git(*a):
        r = subprocess.run(['git', '-C', ROOT, *a], capture_output=True, text=True)
        if r.returncode: sys.exit('git ' + ' '.join(a) + ' failed: ' + r.stderr.strip())
        return [p for p in r.stdout.split('\n') if p]
    new_art = sorted(set(git('diff', '--name-only', '--no-renames', '--diff-filter=A', 'origin/main', '--', 'assets') +
                         git('ls-files', '--others', '--exclude-standard', '--', 'assets')))
    new_art = [p for p in new_art if os.path.isfile(os.path.join(ROOT, p))]
    by_dir = {}
    for p in new_art: by_dir.setdefault(os.path.dirname(p), []).append(p)
    texts = [os.path.join(d, f) for folder in ('css', 'js', 'data') for d, _, fs in os.walk(os.path.join(OUT, folder))
             for f in fs if f.endswith(('.js', '.css')) and 'vendor' not in d]
    carried = 0
    def carry(p):
        nonlocal carried
        dst = os.path.join(OUT, p)
        if not os.path.exists(dst):
            os.makedirs(os.path.dirname(dst), exist_ok=True); shutil.copy2(os.path.join(ROOT, p), dst); carried += 1
    for t in texts:
        src = open(t, encoding='utf-8').read(); out = src
        for p in new_art:
            if p in out:
                out = out.replace(p, 'test/' + p); carry(p)
        for d, files in by_dir.items():          # a path built from a template: its folder, then ${...}
            needle = d + '/${'
            if needle in out:
                out = out.replace(needle, 'test/' + needle)
                for p in files: carry(p)
        if out != src: open(t, 'w', encoding='utf-8').write(out)
    return carried

def main():
    if os.path.isdir(OUT): shutil.rmtree(OUT)
    os.makedirs(OUT)
    for folder in ('css', 'js', 'data'):
        shutil.copytree(os.path.join(ROOT, folder), os.path.join(OUT, folder), ignore=shutil.ignore_patterns('__pycache__', '*.map'))
    carried = carry_new_art()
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
    # Its own save (ChatGPT's QA, Dec 13). The test copy is on the same site as the live game, so the two shared one
    # save: progress made while testing landed in the real game. Here every key the game stores is kept under
    # "test:". The first visit copies the live save in, so a tester starts where they were; after that the two are
    # separate. Runs before any game code.
    swap('<meta name="robots" content="noindex" />', """<meta name="robots" content="noindex" />
  <script>
  (function(){
    var P = 'test:', S = Storage.prototype, get = S.getItem, set = S.setItem, del = S.removeItem;
    try{
      var ls = window.localStorage;
      if(get.call(ls, P + 'seeded') === null){
        var keys = []; for(var i = 0; i < ls.length; i++) keys.push(ls.key(i));
        keys.forEach(function(k){ if(k && k.indexOf('slts') === 0 && get.call(ls, P + k) === null) set.call(ls, P + k, get.call(ls, k)); });
        set.call(ls, P + 'seeded', '1');
      }
      var mine = function(st, k){ return st === ls && String(k).indexOf(P) !== 0; };
      S.getItem = function(k){ return get.call(this, mine(this, k) ? P + k : k); };
      S.setItem = function(k, v){ return set.call(this, mine(this, k) ? P + k : k, v); };
      S.removeItem = function(k){ return del.call(this, mine(this, k) ? P + k : k); };
    }catch(e){}
  })();
  </script>""")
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
    print(f'test/ built: {size / 1e6:.1f} MB, {carried} new art files carried in test/assets, '
          f'staged models on by default: {", ".join(ids) or "none"}')

if __name__ == '__main__':
    main()
