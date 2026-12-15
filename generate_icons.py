import os
import struct
import zlib

def create_png(width, height, path):
    def chunk(type_str, data):
        return struct.pack(">I", len(data)) + type_str + data + struct.pack(">I", zlib.crc32(type_str + data) & 0xffffffff)
    
    raw = bytearray()
    for y in range(height):
        raw.append(0)
        for x in range(width):
            # Dark atmospheric background for splash screens (RGB: 15, 20, 28)
            raw.extend(b"\x0f\x14\x1c\xff")
    
    compressed = zlib.compress(bytes(raw), 9)
    png = b"\x89PNG\r\n\x1a\n"
    png += chunk(b"IHDR", struct.pack(">IIBBBBB", width, height, 8, 6, 0, 0, 0))
    png += chunk(b"IDAT", compressed)
    png += chunk(b"IEND", b"")
    
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, "wb") as f:
        f.write(png)

# 1. Generate Mipmap Launcher Icons
sizes_mipmap = {
    "mipmap-mdpi": 48,
    "mipmap-hdpi": 72,
    "mipmap-xhdpi": 96,
    "mipmap-xxhdpi": 144,
    "mipmap-xxxhdpi": 192
}

for folder, sz in sizes_mipmap.items():
    d = os.path.join("android/app/src/main/res", folder)
    for name in ["ic_launcher.png", "ic_launcher_round.png", "ic_launcher_foreground.png"]:
        create_png(sz, sz, os.path.join(d, name))

# 2. Generate Splash PNGs for all drawable folders
# Standard splash dimensions (portrait and landscape variants)
drawable_folders = [
    "drawable",
    "drawable-port-mdpi", "drawable-port-hdpi", "drawable-port-xhdpi", "drawable-port-xxhdpi", "drawable-port-xxxhdpi",
    "drawable-land-mdpi", "drawable-land-hdpi", "drawable-land-xhdpi", "drawable-land-xxhdpi", "drawable-land-xxxhdpi"
]

for folder in drawable_folders:
    d = os.path.join("android/app/src/main/res", folder)
    if "land" in folder:
        w, h = 960, 640
    else:
        w, h = 640, 960
    create_png(w, h, os.path.join(d, "splash.png"))

print("generate_icons.py successfully created valid PNG icons and splash screens.")
