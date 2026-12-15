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
            # Dark atmospheric background (RGB: 15, 20, 28)
            raw.extend(b"\x0f\x14\x1c\xff")
    
    compressed = zlib.compress(bytes(raw), 9)
    png = b"\x89PNG\r\n\x1a\n"
    png += chunk(b"IHDR", struct.pack(">IIBBBBB", width, height, 8, 6, 0, 0, 0))
    png += chunk(b"IDAT", compressed)
    png += chunk(b"IEND", b"")
    
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, "wb") as f:
        f.write(png)

# Scan android/app/src/main/res recursively using os.walk
res_dir = "android/app/src/main/res"
target_files = {"ic_launcher.png": 192, "ic_launcher_round.png": 192, "ic_launcher_foreground.png": 192, "splash.png": 640}

count = 0
if os.path.exists(res_dir):
    for root, dirs, files in os.walk(res_dir):
        for file in files:
            if file in target_files:
                path = os.path.join(root, file)
                # determine appropriate dimension based on folder or filename
                if "land" in root:
                    w, h = 960, 640
                elif "mdpi" in root:
                    w, h = (48 if "mipmap" in root else 320), (48 if "mipmap" in root else 480)
                elif "hdpi" in root:
                    w, h = (72 if "mipmap" in root else 480), (72 if "mipmap" in root else 720)
                elif "xhdpi" in root:
                    w, h = (96 if "mipmap" in root else 640), (96 if "mipmap" in root else 960)
                elif "xxhdpi" in root:
                    w, h = (144 if "mipmap" in root else 960), (144 if "mipmap" in root else 1440)
                elif "xxxhdpi" in root:
                    w, h = (192 if "mipmap" in root else 1280), (192 if "mipmap" in root else 1920)
                else:
                    w, h = target_files[file], target_files[file]

                create_png(w, h, path)
                print(f"Updated valid PNG: {path} ({w}x{h})")
                count += 1

print(f"generate_icons.py successfully scanned and updated {count} image files across res/ directories.")
