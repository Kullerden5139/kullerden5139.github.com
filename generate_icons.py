import os

try:
    from PIL import Image
    HAS_PIL = True
except ImportError:
    HAS_PIL = False

def process_icons():
    logo_path = "landing-page/assets/logo.png"
    if not os.path.exists(logo_path):
        if os.path.exists("resources/icon.png"):
            logo_path = "resources/icon.png"
        elif os.path.exists("public/app-icon.jpg"):
            logo_path = "public/app-icon.jpg"
        else:
            logo_path = None

    base_img = None
    if HAS_PIL and logo_path and os.path.exists(logo_path):
        try:
            base_img = Image.open(logo_path).convert("RGBA")
            print(f"Loaded logo from {logo_path}")
        except Exception as e:
            print("Error opening logo:", e)

    res_dir = "android/app/src/main/res"
    target_names = {"ic_launcher.png", "ic_launcher_round.png", "ic_launcher_foreground.png"}

    count = 0
    if os.path.exists(res_dir):
        for root, dirs, files in os.walk(res_dir):
            for file in files:
                if file in target_names:
                    path = os.path.join(root, file)
                    if "mdpi" in root:
                        sz = 48
                    elif "hdpi" in root:
                        sz = 72
                    elif "xhdpi" in root:
                        sz = 96
                    elif "xxhdpi" in root:
                        sz = 144
                    elif "xxxhdpi" in root:
                        sz = 192
                    else:
                        sz = 192

                    if HAS_PIL and base_img:
                        resized = base_img.resize((sz, sz), Image.Resampling.LANCZOS)
                        resized.save(path, "PNG")
                    elif HAS_PIL:
                        img = Image.new("RGBA", (sz, sz), (15, 20, 28, 255))
                        img.save(path, "PNG")
                    else:
                        # Fallback pure python binary PNG writer if PIL is missing locally
                        import struct, zlib
                        def chunk(type_str, data):
                            return struct.pack(">I", len(data)) + type_str + data + struct.pack(">I", zlib.crc32(type_str + data) & 0xffffffff)
                        raw = bytearray()
                        for y in range(sz):
                            raw.append(0)
                            for x in range(sz):
                                raw.extend(b"\x0f\x14\x1c\xff")
                        compressed = zlib.compress(bytes(raw), 9)
                        png = b"\x89PNG\r\n\x1a\n"
                        png += chunk(b"IHDR", struct.pack(">IIBBBBB", sz, sz, 8, 6, 0, 0, 0))
                        png += chunk(b"IDAT", compressed)
                        png += chunk(b"IEND", b"")
                        os.makedirs(os.path.dirname(path), exist_ok=True)
                        with open(path, "wb") as f:
                            f.write(png)

                    print(f"Updated icon: {path} ({sz}x{sz})")
                    count += 1

    print(f"generate_icons.py successfully updated {count} launcher icons.")

if __name__ == "__main__":
    process_icons()
