"""Turns the drawings in draw.js into small pictures in src/art. Needs Google Chrome and Pillow.
Give it names to redo only those: python3 render.py milk egg"""
import concurrent.futures, functools, http.server, pathlib, random, re, subprocess, sys, tempfile, threading
from PIL import Image

here = pathlib.Path(__file__).parent
out, public = here.parent / 'src' / 'art', here.parent / 'public'
chrome = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
paper = (248, 243, 232)
batch = 30
size = 480

class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *args): pass

server = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=str(here.parent)))
threading.Thread(target=server.serve_forever, daemon=True).start()
names = re.findall(r'^  (\w+): ', (here / 'draw.js').read_text().split('export const art')[1], re.M)
wanted = sys.argv[1:] or names
if unknown := set(wanted) - set(names): sys.exit(f"No drawing called {', '.join(sorted(unknown))}")

def render(start):
    group = names[start:start + batch]
    if not set(group) & set(wanted): return
    with tempfile.TemporaryDirectory() as tmp:
        subprocess.run([chrome, '--headless=new', f'--user-data-dir={tmp}/profile', '--default-background-color=00000000', '--hide-scrollbars',
                        '--virtual-time-budget=20000', f'--window-size={size * 10},{size * 3}', f'--screenshot={tmp}/sheet.png',
                        f'http://127.0.0.1:{server.server_port}/art/index.html?{start}-{start + batch}'], check=True, stderr=subprocess.DEVNULL)
        sheet = Image.open(f'{tmp}/sheet.png').convert('RGBA')
    for i, name in enumerate(group):
        if name not in wanted: continue
        x, y = i % 10 * size, i // 10 * size
        cell = sheet.crop((x, y, x + size, y + size))
        cell = cell.crop(cell.getbbox())
        # Dishes are shown large at the top of a recipe, ingredients never are.
        if not name.startswith('d_'): cell.thumbnail((300, 300))
        cell.save(out / f'{name}.webp', quality=82, method=6)

out.mkdir(exist_ok=True)
with concurrent.futures.ThreadPoolExecutor(4) as pool:
    list(pool.map(render, range(0, len(names), batch)))

# The app icon, and a small tile of paper grain for the background.
leaf = Image.open(out / 'cilantro.webp')
for side in (180, 512):
    icon, sprig = Image.new('RGB', (side, side), paper), leaf.copy().resize((int(leaf.width * side * .76 / leaf.height), int(side * .76)))
    icon.paste(sprig, ((side - sprig.width) // 2, (side - sprig.height) // 2), sprig)
    icon.save(public / f'icon-{side}.png')
random.seed(3)
grain = Image.new('RGB', (220, 220))
grain.putdata([tuple(c + n for c in paper) for n in (random.choice((-5, -2, 0, 0, 0, 1, 3)) for _ in range(220 * 220))])
grain.save(here.parent / 'src' / 'paper.webp', lossless=True)
print(len(wanted), 'pictures')
