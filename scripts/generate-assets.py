from pathlib import Path
import struct
import zlib

ROOT = Path(__file__).resolve().parents[1] / "public"
BLUE = (37, 99, 235, 255)
WHITE = (255, 255, 255, 255)
CYAN = (103, 232, 249, 255)


def blank(width, height, color):
    return bytearray(color * width * height)


def pixel(image, width, height, x, y, color):
    if 0 <= x < width and 0 <= y < height:
        offset = (y * width + x) * 4
        image[offset:offset + 4] = bytes(color)


def rect(image, width, height, x, y, w, h, color, radius=0):
    for py in range(max(0, y), min(height, y + h)):
        for px in range(max(0, x), min(width, x + w)):
            if radius:
                cx = min(max(px, x + radius), x + w - radius - 1)
                cy = min(max(py, y + radius), y + h - radius - 1)
                if (px - cx) ** 2 + (py - cy) ** 2 > radius ** 2:
                    continue
            pixel(image, width, height, px, py, color)


def circle(image, width, height, cx, cy, radius, color):
    for y in range(max(0, cy - radius), min(height, cy + radius + 1)):
        for x in range(max(0, cx - radius), min(width, cx + radius + 1)):
            if (x - cx) ** 2 + (y - cy) ** 2 <= radius ** 2:
                pixel(image, width, height, x, y, color)


def line(image, width, height, x1, y1, x2, y2, thickness, color):
    steps = max(abs(x2 - x1), abs(y2 - y1), 1)
    for step in range(steps + 1):
        x = round(x1 + (x2 - x1) * step / steps)
        y = round(y1 + (y2 - y1) * step / steps)
        circle(image, width, height, x, y, max(1, thickness // 2), color)


def polygon(image, width, height, points, color):
    points = [(round(x), round(y)) for x, y in points]
    min_y = max(0, min(point[1] for point in points))
    max_y = min(height - 1, max(point[1] for point in points))
    for y in range(min_y, max_y + 1):
        intersections = []
        for index, (x1, y1) in enumerate(points):
            x2, y2 = points[(index + 1) % len(points)]
            if (y1 <= y < y2) or (y2 <= y < y1):
                intersections.append(round(x1 + (y - y1) * (x2 - x1) / (y2 - y1)))
        intersections.sort()
        for index in range(0, len(intersections), 2):
            if index + 1 < len(intersections):
                for x in range(intersections[index], intersections[index + 1] + 1):
                    pixel(image, width, height, x, y, color)


def rounded_canvas(size, inset=0):
    image = blank(size, size, (0, 0, 0, 0))
    rect(image, size, size, inset, inset, size - 2 * inset, size - 2 * inset, BLUE, max(2, size // 4))
    return image


def draw_mark(image, size, scale=1.0):
    center = size / 2
    thickness = max(2, round(size * 0.075 * scale))
    left = round(size * (0.5 - 0.26 * scale))
    right = size - left
    top = round(size * (0.5 - 0.11 * scale))
    bottom = round(size * (0.5 + 0.11 * scale))
    line(image, size, size, left, top, right - thickness, top, thickness, WHITE)
    polygon(image, size, size, [
        (right - thickness, top - thickness * 1.2),
        (right + thickness, top),
        (right - thickness, top + thickness * 1.2),
    ], WHITE)
    line(image, size, size, right, bottom, left + thickness, bottom, thickness, WHITE)
    polygon(image, size, size, [
        (left + thickness, bottom - thickness * 1.2),
        (left - thickness, bottom),
        (left + thickness, bottom + thickness * 1.2),
    ], WHITE)
    circle(image, size, size, round(center), round(center), max(2, round(size * 0.035 * scale)), CYAN)


FONT = {
    "A": ["01110","10001","10001","11111","10001","10001","10001"],
    "B": ["11110","10001","10001","11110","10001","10001","11110"],
    "C": ["01111","10000","10000","10000","10000","10000","01111"],
    "D": ["11110","10001","10001","10001","10001","10001","11110"],
    "E": ["11111","10000","10000","11110","10000","10000","11111"],
    "F": ["11111","10000","10000","11110","10000","10000","10000"],
    "G": ["01111","10000","10000","10111","10001","10001","01111"],
    "H": ["10001","10001","10001","11111","10001","10001","10001"],
    "I": ["11111","00100","00100","00100","00100","00100","11111"],
    "J": ["00111","00010","00010","00010","10010","10010","01100"],
    "K": ["10001","10010","10100","11000","10100","10010","10001"],
    "L": ["10000","10000","10000","10000","10000","10000","11111"],
    "M": ["10001","11011","10101","10101","10001","10001","10001"],
    "N": ["10001","11001","10101","10011","10001","10001","10001"],
    "O": ["01110","10001","10001","10001","10001","10001","01110"],
    "P": ["11110","10001","10001","11110","10000","10000","10000"],
    "Q": ["01110","10001","10001","10001","10101","10010","01101"],
    "R": ["11110","10001","10001","11110","10100","10010","10001"],
    "S": ["01111","10000","10000","01110","00001","00001","11110"],
    "T": ["11111","00100","00100","00100","00100","00100","00100"],
    "U": ["10001","10001","10001","10001","10001","10001","01110"],
    "V": ["10001","10001","10001","10001","10001","01010","00100"],
    "W": ["10001","10001","10001","10101","10101","10101","01010"],
    "X": ["10001","10001","01010","00100","01010","10001","10001"],
    "Y": ["10001","10001","01010","00100","00100","00100","00100"],
    "Z": ["11111","00001","00010","00100","01000","10000","11111"],
    "0": ["01110","10001","10011","10101","11001","10001","01110"],
    "1": ["00100","01100","00100","00100","00100","00100","01110"],
    "2": ["01110","10001","00001","00010","00100","01000","11111"],
    "3": ["11110","00001","00001","01110","00001","00001","11110"],
    ".": ["00000","00000","00000","00000","00000","00110","00110"],
    "·": ["00000","00100","00100","00000","00100","00100","00000"],
}


def text(image, width, height, value, x, y, scale, color, spacing=1):
    cursor = x
    for char in value.upper():
        glyph = FONT.get(char)
        if glyph:
            for gy, row in enumerate(glyph):
                for gx, bit in enumerate(row):
                    if bit == "1":
                        rect(image, width, height, cursor + gx * scale, y + gy * scale, scale, scale, color)
            cursor += 5 * scale + spacing * scale
        else:
            cursor += 3 * scale
    return cursor


def png_bytes(width, height, image):
    def chunk(name, data):
        body = name + data
        return struct.pack(">I", len(data)) + body + struct.pack(">I", zlib.crc32(body) & 0xffffffff)
    rows = bytearray()
    stride = width * 4
    for y in range(height):
        rows.append(0)
        rows.extend(image[y * stride:(y + 1) * stride])
    return b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", struct.pack(">2I5B", width, height, 8, 6, 0, 0, 0)) + chunk(b"IDAT", zlib.compress(bytes(rows), 9)) + chunk(b"IEND", b"")


def save_png(path, width, height, image):
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_bytes(png_bytes(width, height, image))


def create_icon(size, safe=False):
    image = rounded_canvas(size)
    draw_mark(image, size, .58 if safe else .76)
    return image


def create_og():
    width, height = 1200, 630
    image = blank(width, height, (247, 249, 252, 255))
    rect(image, width, height, 0, 0, 16, height, BLUE)
    rect(image, width, height, 810, -100, 520, 760, (237, 243, 255, 255), 250)
    rect(image, width, height, 915, 50, 200, 200, BLUE, 46)
    mark = rounded_canvas(200)
    draw_mark(mark, 200, .65)
    for y in range(200):
        for x in range(200):
            index = (y * 200 + x) * 4
            alpha = mark[index + 3]
            if alpha:
                pixel(image, width, height, 915 + x, 50 + y, tuple(mark[index:index + 4]))
    text(image, width, height, "DOPECURRENCY", 78, 196, 8, (23, 36, 58, 255), 1)
    text(image, width, height, "CURRENCY CONVERSION", 80, 288, 4, (37, 99, 235, 255), 1)
    text(image, width, height, "REFERENCE RATES", 80, 372, 3, (99, 113, 137, 255), 1)
    text(image, width, height, "CLEAR RATES. CONFIDENT MOVES.", 80, 510, 2, (99, 113, 137, 255), 1)
    # Currency tokens make the artwork useful as a compact social preview.
    rect(image, width, height, 898, 334, 224, 66, (255, 255, 255, 255), 16)
    text(image, width, height, "USD", 920, 359, 4, (23, 36, 58, 255), 1)
    text(image, width, height, "EUR", 1040, 359, 4, (37, 99, 235, 255), 1)
    return image


ROOT.mkdir(parents=True, exist_ok=True)
icon_dir = ROOT / "icons"
for size in [72, 96, 128, 144, 152, 192, 384, 512]:
    save_png(icon_dir / ("icon-" + str(size) + ".png"), size, size, create_icon(size))
for size in [192, 512]:
    save_png(icon_dir / ("maskable-" + str(size) + ".png"), size, size, create_icon(size, True))
save_png(ROOT / "apple-touch-icon.png", 180, 180, create_icon(180))
save_png(ROOT / "og-image.png", 1200, 630, create_og())

favicon_png = png_bytes(32, 32, create_icon(32))
header = struct.pack("<HHH", 0, 1, 1)
entry = struct.pack("<BBBBHHII", 32, 32, 0, 0, 1, 32, len(favicon_png), 22)
(ROOT / "favicon.ico").write_bytes(header + entry + favicon_png)
print("Generated PWA icons, Apple touch icon, OG artwork, and PNG-backed favicon.")
