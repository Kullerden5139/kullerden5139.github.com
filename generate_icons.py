import os

try:
    from PIL import Image, ImageDraw, ImageFilter
    HAS_PIL = True
except ImportError:
    HAS_PIL = False

DENSITIES = {
    "mdpi": (48, 108),
    "hdpi": (72, 162),
    "xhdpi": (96, 216),
    "xxhdpi": (144, 324),
    "xxxhdpi": (192, 432),
}

ADAPTIVE_BG_HEX = "#080A0D"
ADAPTIVE_ICON_XML = """<?xml version="1.0" encoding="utf-8"?>
<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">
    <background android:drawable="@color/ic_launcher_background" />
    <foreground android:drawable="@mipmap/ic_launcher_foreground" />
</adaptive-icon>
"""
IC_BG_XML = f"""<?xml version="1.0" encoding="utf-8"?>
<resources>
    <color name="ic_launcher_background">{ADAPTIVE_BG_HEX}</color>
</resources>
"""


def write_adaptive_xmls(res_dir):
    anydpi_dir = os.path.join(res_dir, "mipmap-anydpi-v26")
    os.makedirs(anydpi_dir, exist_ok=True)
    for name in ("ic_launcher.xml", "ic_launcher_round.xml"):
        with open(os.path.join(anydpi_dir, name), "w", encoding="utf-8") as f:
            f.write(ADAPTIVE_ICON_XML)

    values_dir = os.path.join(res_dir, "values")
    os.makedirs(values_dir, exist_ok=True)
    with open(os.path.join(values_dir, "ic_launcher_background.xml"), "w", encoding="utf-8") as f:
        f.write(IC_BG_XML)


def load_fullbleed_and_foreground():
    full_path = None
    for candidate in ("resources/icon-fullbleed.png", "resources/icon.png", "public/app-icon.jpg", "landing-page/assets/logo.png"):
        if os.path.exists(candidate):
            full_path = candidate
            break

    fg_path = "resources/icon-foreground.png" if os.path.exists("resources/icon-foreground.png") else None

    full_img = Image.open(full_path).convert("RGBA") if (HAS_PIL and full_path) else None
    if full_img and full_path == "landing-page/assets/logo.png" and full_img.size == (1024, 1024):
        full_img = full_img.crop((182, 98, 182 + 660, 98 + 660)).resize((1024, 1024), Image.Resampling.LANCZOS)

    fg_img = None
    if HAS_PIL:
        if fg_path:
            fg_img = Image.open(fg_path).convert("RGBA")
        elif full_img:
            fg_bg = full_img.resize((1024, 1024), Image.Resampling.LANCZOS).filter(ImageFilter.GaussianBlur(radius=32))
            fg_mid = full_img.resize((776, 776), Image.Resampling.LANCZOS)
            mask = Image.new("L", (776, 776), 0)
            draw = ImageDraw.Draw(mask)
            draw.ellipse((18, 18, 758, 758), fill=255)
            mask = mask.filter(ImageFilter.GaussianBlur(radius=28))
            fg_img = fg_bg.copy()
            fg_img.paste(fg_mid, ((1024 - 776) // 2, (1024 - 776) // 2), mask)

    return full_img, fg_img, full_path, fg_path


def make_round_icon(img, size):
    resized = img.resize((size, size), Image.Resampling.LANCZOS).convert("RGBA")
    mask = Image.new("L", (size * 4, size * 4), 0)
    draw = ImageDraw.Draw(mask)
    draw.ellipse((0, 0, size * 4 - 1, size * 4 - 1), fill=255)
    mask = mask.resize((size, size), Image.Resampling.LANCZOS)
    out = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    out.paste(resized, (0, 0), mask)
    return out


def process_icons():
    res_dir = "android/app/src/main/res"
    if not os.path.exists(res_dir):
        print("Android res directory not found.")
        return

    write_adaptive_xmls(res_dir)
    print("Updated mipmap-anydpi-v26 adaptive icon XMLs and ic_launcher_background.xml (#080A0D).")

    full_img, fg_img, full_path, fg_path = load_fullbleed_and_foreground()
    if HAS_PIL and full_img:
        print(f"Loaded full-bleed logo from {full_path}")
    if HAS_PIL and fg_img:
        print(f"Loaded adaptive foreground from {fg_path or 'generated from full-bleed logo'}")

    count = 0
    for dpi, (legacy_sz, fg_sz) in DENSITIES.items():
        dpi_dir = os.path.join(res_dir, f"mipmap-{dpi}")
        os.makedirs(dpi_dir, exist_ok=True)

        if HAS_PIL and full_img:
            legacy_out = full_img.resize((legacy_sz, legacy_sz), Image.Resampling.LANCZOS).convert("RGB")
            legacy_out.save(os.path.join(dpi_dir, "ic_launcher.png"), "PNG")
            count += 1

            round_out = make_round_icon(full_img, legacy_sz)
            round_out.save(os.path.join(dpi_dir, "ic_launcher_round.png"), "PNG")
            count += 1

            fg_out = fg_img.resize((fg_sz, fg_sz), Image.Resampling.LANCZOS).convert("RGB")
            fg_out.save(os.path.join(dpi_dir, "ic_launcher_foreground.png"), "PNG")
            count += 1
        elif os.path.exists(os.path.join(dpi_dir, "ic_launcher.png")):
            print(f"PIL unavailable; keeping existing pre-generated PNG icons in {dpi_dir}.")

    print(f"generate_icons.py successfully updated {count} launcher icons.")


if __name__ == "__main__":
    process_icons()
