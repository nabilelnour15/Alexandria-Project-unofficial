"""Builds the material images for the 3D landmarks in public/textures/landmarks/.

Needs numpy, scipy, Pillow and the fonts that come with Windows.
Usage: python scripts/build-landmark-textures.py <folder with the Poly Haven scans>

The scans are nine CC0 materials from polyhaven.com at 1K, saved as
<name>_Diffuse.jpg, <name>_nor_gl.jpg and <name>_arm.jpg (list: SCANS below).
Each is shrunk and its colour moved towards the real building's. The carved
dome pattern, the Library's wall, the granite and the sea are drawn here.

Every material gets <id>-color.webp, <id>-normal.webp and <id>-rough.webp.
"""
import sys
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFont
from scipy import ndimage

SRC = Path(sys.argv[1])
OUT = Path(__file__).resolve().parent.parent / 'public' / 'textures' / 'landmarks'
FONTS = Path('C:/Windows/Fonts')
rng = np.random.default_rng(332)

# id: (scan, target average colour, how far to move towards it, contrast)
SCANS = {
    'limestone': ('sandstone_blocks_05', '#C9AC7E', 0.85, 1.0),
    'ashlar': ('sandstone_blocks_08', '#E6D6B6', 0.95, 1.1),
    'rock': ('rock_face_03', '#A39882', 0.9, 1.0),
    'plaster': ('concrete_wall_003', '#E2DACA', 0.9, 0.5),
    'brick': ('castle_brick_02_red', '#A4543A', 0.8, 0.9),
    'tiles': ('clay_roof_tiles_02', '#B85F3C', 0.7, 0.9),
    'gravel': ('stadium_limestone_gravel_floor', '#C9B48E', 0.8, 1.0),
    'asphalt': ('asphalt_02', '#5B5C5E', 0.8, 0.5),
}


def rgb(hex_colour):
    return np.array([int(hex_colour[i:i + 2], 16) for i in (1, 3, 5)], float) / 255


def save(name, kind, data, size=None, quality=78):
    image = Image.fromarray((np.clip(data, 0, 1) * 255 + 0.5).astype(np.uint8))
    if size:
        image = image.resize(size, Image.LANCZOS)
    OUT.mkdir(parents=True, exist_ok=True)
    image.save(OUT / f'{name}-{kind}.webp', quality=quality, method=6)


def tiling_noise(h, w, slope, seed):
    """Noise that repeats without a seam; a larger slope is smoother."""
    r = np.random.default_rng(seed)
    fy, fx = np.fft.fftfreq(h)[:, None] * h, np.fft.fftfreq(w)[None, :] * w
    f = np.hypot(fy, fx)
    f[0, 0] = 1
    spectrum = np.fft.fft2(r.normal(size=(h, w))) / f ** slope
    spectrum[0, 0] = 0
    n = np.fft.ifft2(spectrum).real
    return n / n.std()


def normals(height, strength):
    """Height map to an OpenGL normal map (green up). Wraps at the edges."""
    dx = (np.roll(height, -1, 1) - np.roll(height, 1, 1)) * strength
    dy = (np.roll(height, -1, 0) - np.roll(height, 1, 0)) * strength
    n = np.dstack([-dx, dy, np.ones_like(height)])
    return n / np.linalg.norm(n, axis=2, keepdims=True) * 0.5 + 0.5


def cavity(height, radius):
    """Negative in hollows, positive on ridges."""
    return height - ndimage.gaussian_filter(height, radius, mode='wrap')


def scan(name):
    source, target, amount, contrast = SCANS[name]
    colour = np.asarray(Image.open(SRC / f'{source}_Diffuse.jpg').convert('RGB'), float) / 255
    mean = colour.mean((0, 1))
    goal = mean * (1 - amount) + rgb(target) * amount
    colour = (colour - mean) * contrast * (goal.mean() / mean.mean()) ** 0.5 + goal
    # Even out broad light and dark areas, which would show as a repeating pattern on a big wall.
    broad = ndimage.gaussian_filter(colour, (45, 45, 0), mode='wrap')
    colour -= (broad - goal) * 0.75
    if name == 'rock':
        colour = colour * 0.45 + colour.mean(2, keepdims=True) * goal / goal.mean() * 0.55
    save(name, 'color', colour, (1024, 1024), 60)
    save(name, 'normal', np.asarray(Image.open(SRC / f'{source}_nor_gl.jpg').convert('RGB'), float) / 255, (1024, 1024), 62)
    rough = np.asarray(Image.open(SRC / f'{source}_arm.jpg').convert('RGB'), float)[..., 1] / 255
    save(name, 'rough', np.dstack([rough] * 3), (512, 512), 50)


def granite():
    """Pink Aswan granite: feldspar, quartz and black mica grains, about 1 m across."""
    s = 1024
    colour = np.empty((s, s, 3))
    # Middle sizes only, so there are grains and no large patches.
    a, b, c = (cavity(tiling_noise(s, s, 0.6, k), 9) for k in (1, 2, 3))
    a, b, c = (ndimage.gaussian_filter(n, 1.5, mode='wrap') for n in (a, b, c))
    a, b, c = (n / n.std() for n in (a, b, c))
    colour[:] = rgb('#B1978A')
    colour[a > 0.55] = rgb('#C6AD9F')
    colour[b > 0.95] = rgb('#A9A39A')
    colour[c > 1.15] = rgb('#584E4A')
    colour = ndimage.gaussian_filter(colour, (0.6, 0.6, 0), mode='wrap')
    colour *= (1 + 0.05 * tiling_noise(s, s, 1.8, 4))[..., None]
    height = 0.5 * tiling_noise(s, s, 1.6, 5) + 0.25 * a
    save('granite', 'color', colour, quality=60)
    save('granite', 'normal', normals(height, 0.45), quality=65)
    save('granite', 'rough', np.dstack([0.68 + 0.06 * b] * 3), (512, 512), 70)


def facade():
    """Four floors of plain flats, 12.8 m square, for the blocks far behind the models. No real building."""
    s, r = 512, np.random.default_rng(12)
    colour, height = Image.new('RGB', (s, s), '#CFC6B4'), Image.new('L', (s, s), 128)
    c, h = ImageDraw.Draw(colour), ImageDraw.Draw(height)
    bay = s // 4
    for row in range(4):
        y = row * bay
        c.rectangle([0, y, s, y + 4], fill='#B5AB99')
        h.rectangle([0, y, s, y + 4], fill=165)
        for col in range(4):
            x = col * bay
            glass = ['#2E3A40', '#3A464A', '#59574F', '#27302F'][r.integers(4)]
            if (row + col * 3) % 3 == 0:
                # A balcony with a door behind it.
                c.rectangle([x + 14, y + 26, x + bay - 14, y + bay - 4], fill='#8D8578')
                c.rectangle([x + 40, y + 34, x + 88, y + bay - 4], fill=glass)
                c.rectangle([x + 8, y + 88, x + bay - 8, y + bay - 2], fill='#DCD4C4')
                h.rectangle([x + 14, y + 26, x + bay - 14, y + 88], fill=40)
                h.rectangle([x + 8, y + 88, x + bay - 8, y + bay - 2], fill=230)
            else:
                c.rectangle([x + 34, y + 34, x + 94, y + 100], fill='#B9B0A0')
                c.rectangle([x + 39, y + 38, x + 89, y + 96], fill=glass)
                h.rectangle([x + 39, y + 38, x + 89, y + 96], fill=50)
                if r.random() < 0.45:
                    c.rectangle([x + 39, y + 38, x + 89, y + 38 + int(r.integers(14, 50))], fill='#8C9A8E')
                c.rectangle([x + 32, y + 100, x + 96, y + 105], fill='#E2DACB')
                if r.random() < 0.4:
                    c.rectangle([x + 98, y + 80, x + 120, y + 98], fill='#E8E6E0')
                    h.rectangle([x + 98, y + 80, x + 120, y + 98], fill=220)
    a = np.asarray(colour, float) / 255 * (1 + 0.05 * tiling_noise(s, s, 1.5, 9))[..., None]
    save('facade', 'color', a, quality=60)
    save('facade', 'normal', normals(np.asarray(height, float) / 255, 1.6), quality=60)
    save('facade', 'rough', np.full((64, 64, 3), 0.9))


def curve(draw, points, width, value):
    draw.line([tuple(p) for p in points], fill=value, width=width, joint='curve')
    r = width / 2
    for x, y in points[:: max(1, len(points) // 40)]:
        draw.ellipse([x - r, y - r, x + r, y + r], fill=value)


def arabesque():
    """Interlaced straps with leaf scrolls between them, like the carving on the mosque's domes."""
    s = 1024
    k = 2
    canvas = Image.new('L', (s * k, s * k), 0)
    d = ImageDraw.Draw(canvas)
    S = s * k
    t = np.linspace(0, 1, 160)

    def tiled(points, width, value):
        for ox in (-S, 0, S):
            for oy in (-S, 0, S):
                curve(d, np.array(points) + [ox, oy], width, value)

    # Leaf scrolls first, so the straps run over them.
    cells = [(x, y) for x in (0, 0.5) for y in (0.25, 0.75)] + [(x, y) for x in (0.25, 0.75) for y in (0, 0.5)]
    for cx, cy in cells:
        for side in (-1, 1):
            for up in (-1, 1):
                a = t * 1.5 * 2 * np.pi
                r = 0.07 * (1 - t * 0.86)
                x = cx + side * (0.078 - np.cos(a) * r) * 0.92
                y = cy + up * (0.078 - np.sin(a) * r)
                tiled(np.c_[x, y] * S, int(0.0125 * S), 135)
                leaf = np.sin(t * np.pi)
                tiled(np.c_[cx + side * leaf * 0.024, cy + up * (0.1 + 0.12 * t)] * S, int(0.012 * S), 150)
        tiled(np.c_[np.full(160, cx), cy + (t - 0.5) * 0.2] * S, int(0.016 * S), 150)
    # Two families of waving straps make pointed cells.
    for phase in (0, 0.5):
        for mirror in (-1, 1):
            y = t
            wave = np.sin(2 * np.pi * (y + phase)) * 0.2 + np.sin(6 * np.pi * (y + phase)) * 0.028
            for shift in (0.0, 0.5, 1.0):
                p = np.c_[(shift + mirror * wave), y] * S
                tiled(p, int(0.046 * S), 235)
                tiled(p, int(0.012 * S), 175)
    height = np.asarray(canvas.resize((s, s), Image.LANCZOS), float) / 255
    height = ndimage.gaussian_filter(height, 1.6, mode='wrap')
    grain = tiling_noise(s, s, 1.0, 9)
    hollow = np.clip(cavity(height, 14), -0.35, 0.35)
    colour = rgb('#D9C196') * (0.93 + 0.55 * hollow + 0.028 * grain + 0.03 * tiling_noise(s, s, 1.9, 10))[..., None]
    save('arabesque', 'color', colour)
    save('arabesque', 'normal', normals(height * 9 + 0.05 * grain, 1.0), quality=84)
    save('arabesque', 'rough', np.dstack([0.88 - 0.1 * height] * 3), (512, 512), 70)


def library():
    """The Library's wall: rough-split grey granite blocks cut with signs from many scripts.

    The signs stand in for the real ones and are not a copy of the wall. The
    scripts used follow the site's rule for its own wall of scripts.
    """
    w, h = 4096, 1536  # 96 x 36 m, repeated along the wall
    base = np.zeros((h, w))
    shade = np.zeros((h, w))
    rows = 18
    row_h = h / rows
    for row in range(rows):
        x = -rng.uniform(0, 90)
        while x < w:
            width = rng.uniform(70, 150)
            y0, y1, x0, x1 = int(row * row_h), int((row + 1) * row_h), int(max(0, x)), int(min(w, x + width))
            if x1 > x0:
                ramp = np.linspace(-1, 1, y1 - y0)[:, None] * rng.uniform(-0.7, 0.7) + np.linspace(-1, 1, x1 - x0)[None, :] * rng.uniform(-0.9, 0.9)
                base[y0:y1, x0:x1] = ramp + rng.uniform(-0.8, 0.8)
                shade[y0:y1, x0:x1] = rng.normal(0, 0.014)
                base[y0:y0 + 2, x0:x1] -= 2.2
                base[y0:y1, x0:x0 + 2] -= 2.2
            x += width
    split = 0.85 * tiling_noise(h, w, 1.35, 20) + 0.2 * tiling_noise(h, w, 0.8, 21)

    marks = Image.new('L', (w, h), 0)
    d = ImageDraw.Draw(marks)
    sets = [
        ('times.ttf', 'ΑΒΓΔΕΖΗΘΛΞΠΣΦΨΩαβγδζθλξπσφψωfgRQSaeky&'),
        ('times.ttf', 'ابجدهوزحطيكلمنسعفصقرشتثخذضظغلا'),
        ('seguihis.ttf', '𓀀𓂀𓃀𓄿𓅓𓆑𓇋𓇳𓈖𓉐𓊪𓋹𓌳𓍯𓎛𓏏ⲀⲂⲄⲆⲈⲌⲎⲐⲖⲘⲜⲠⲢⲤⲦⲪⲬⲰϢϤϨϪϬ'),
    ]
    taken = np.zeros((h // 16, w // 16), bool)
    # Lines of small signs, each in one script, following the courses of stone.
    for _ in range(46):
        font, letters = sets[rng.integers(len(sets))]
        size, x = int(rng.uniform(46, 74)), int(rng.integers(8, w - 700))
        y = int(rng.integers(1, rows - 1) * row_h + 8)
        face = ImageFont.truetype(str(FONTS / font), size)
        for _ in range(rng.integers(7, 15)):
            letter = list(letters)[rng.integers(len(letters))]
            x0, y0, x1, y1 = d.textbbox((0, 0), letter, font=face)
            cell = (slice(y // 16, (y + size) // 16 + 1), slice(x // 16, (x + x1 - x0) // 16 + 1))
            if x + x1 - x0 > w - 8 or taken[cell].any():
                break
            taken[cell] = True
            d.text((x - x0, y + (size - y1 + y0) / 2 - y0), letter, font=face, fill=255)
            x += x1 - x0 + int(size * 0.4)
    # The largest are mostly picture signs, Coptic, Arabic and Greek.
    for size, count in ((230, 16), (150, 46), (92, 130), (58, 190)):
        placed = tries = 0
        while placed < count and tries < count * 30:
            tries += 1
            font, letters = sets[rng.choice(3, p=(0.2, 0.3, 0.5))]
            letters = letters[:-13] if size > 90 and letters.endswith('&') else letters
            letter = list(letters)[rng.integers(len(letters))]
            face = ImageFont.truetype(str(FONTS / font), int(size * rng.uniform(0.8, 1.2)))
            x0, y0, x1, y1 = d.textbbox((0, 0), letter, font=face)
            gw, gh = x1 - x0, y1 - y0
            if gw < 8 or gh < 8:
                continue
            x, y = rng.integers(8, w - gw - 8), rng.integers(8, max(9, h - gh - 8))
            cell = (slice(y // 16, (y + gh) // 16 + 1), slice(x // 16, (x + gw) // 16 + 1))
            if taken[cell].any():
                continue
            taken[cell] = True
            d.text((x - x0, y - y0), letter, font=face, fill=255)
            placed += 1
    cut = ndimage.gaussian_filter(np.asarray(marks, float) / 255, 1.1)
    height = base * 1.1 + split * (1 - 0.8 * cut) * 1.6 - cut * 7
    grey = 0.56 + shade + 0.022 * np.clip(split, -2.5, 2.5) + 0.018 * tiling_noise(h, w, 0.2, 22) + 0.12 * cut
    grey -= 0.16 * np.clip(-cavity(ndimage.gaussian_filter(base, 0.7), 4), 0, 1.5)
    grey *= 1 + 0.03 * tiling_noise(h, w, 1.9, 23)
    colour = np.dstack([grey * 0.985, grey, grey * 0.995])
    save('library', 'color', colour, quality=74)
    save('library', 'normal', normals(height, 0.42), quality=54)
    save('library', 'rough', np.dstack([0.86 - 0.16 * cut] * 3), (1024, 384), 60)


def sea():
    """Wind waves from random swells, as a repeating normal map."""
    s = 1024
    fy, fx = np.fft.fftfreq(s)[:, None] * s, np.fft.fftfreq(s)[None, :] * s
    k = np.hypot(fx, fy)
    k[0, 0] = 1
    wind = np.array([0.86, 0.5])
    facing = (fx * wind[0] + fy * wind[1]) / k
    power = np.exp(-(5.0 / k) ** 2) / k ** 3.6 * (0.25 + facing ** 2) * np.exp(-(k / 260) ** 2)
    r = np.random.default_rng(77)
    height = np.fft.ifft2(np.fft.fft2(r.normal(size=(s, s))) * np.sqrt(power)).real
    height /= height.std()
    save('sea', 'normal', normals(height, 2.1), quality=68)


if __name__ == '__main__':
    with ProcessPoolExecutor(4) as pool:
        jobs = [pool.submit(f) for f in (library, arabesque, granite, facade, sea)] + [pool.submit(scan, name) for name in SCANS]
        for job in jobs:
            job.result()
    files = sorted(OUT.glob('*.webp'))
    for f in files:
        print(f'{f.stat().st_size / 1024:7.0f} KB  {f.name}')
    print(f'{sum(f.stat().st_size for f in files) / 1e6:.2f} MB in {len(files)} files')
