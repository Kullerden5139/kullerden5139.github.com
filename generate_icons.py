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
            dx, dy = x - width / 2, y - height / 2
            if (dx*dx + dy*dy) < (width * 0.44)**2:
                raw.extend(b"\xdc\x64\x1e\xff")
            else:
                raw.extend(b"\x0f\x14\x1c\xff")
    
    compressed = zlib.compress(bytes(raw), 9)
    png = b"\x89PNG\r\n\x1a\n"
    png += chunk(b"IHDR", struct.pack(">IIBBBBB", width, height, 8, 6, 0, 0, 0))
    png += chunk(b"IDAT", compressed)
    png += chunk(b"IEND", b"")
    
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, "wb") as f:
        f.write(png)

sizes = {
    "mipmap-mdpi": 48,
    "mipmap-hdpi": 72,
    "mipmap-xhdpi": 96,
    "mipmap-xxhdpi": 144,
    "mipmap-xxxhdpi": 192
}

for folder, sz in sizes.items():
    d = os.path.join("android/app/src/main/res", folder)
    for name in ["ic_launcher.png", "ic_launcher_round.png", "ic_launcher_foreground.png"]:
        create_png(sz, sz, os.path.join(d, name))

print("generate_icons.py successfully created all mipmap launcher PNG icons.")
