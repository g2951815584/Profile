# /// script
# requires-python = ">=3.11"
# dependencies = ["pillow==13.0.0", "pillow-heif==1.9.0"]
# ///
"""Create public WebP copies locally. Never copy the original into the site."""

import hashlib
import json
import sys
from datetime import datetime
from io import BytesIO
from pathlib import Path
from tempfile import TemporaryDirectory

from PIL import Image, ImageOps
from pillow_heif import register_heif_opener

register_heif_opener()
ROOT = Path(__file__).resolve().parents[1]
PREFIX = "window.MOMENTS = "


def read_list(path):
    text = path.read_text(encoding="utf-8-sig").strip()
    if not text.startswith(PREFIX):
        raise ValueError("Unexpected js/moments.js format; no changes made.")
    return json.loads(text.removeprefix(PREFIX).removesuffix(";"))


def local_order(image, path):
    """Only used to sort one batch; capture times stay private."""
    try:
        exif = image.getexif()
        stamp = exif.get_ifd(0x8769).get(0x9003) or exif.get(0x9003) or exif.get(0x0132)
        return datetime.strptime(stamp, "%Y:%m:%d %H:%M:%S")
    except (TypeError, ValueError, OSError, KeyError):
        return datetime.fromtimestamp(path.stat().st_mtime)


def encode(pixels, quality):
    buffer = BytesIO()
    pixels.save(buffer, "WEBP", quality=quality, method=5)
    data = buffer.getvalue()
    # Accept only a single opaque WebP pixel chunk. Reject metadata and trailing bytes.
    size = int.from_bytes(data[16:20], "little")
    if (data[:4] != b"RIFF" or data[8:16] != b"WEBPVP8 "
            or len(data) != 20 + size + size % 2):
        raise ValueError("Unexpected WebP content. Import cancelled.")
    return data


def prepare(path, stage):
    with Image.open(path, formats=["JPEG", "PNG", "WEBP", "HEIF", "AVIF"]) as source:
        order = local_order(source, path)
        # Apply camera rotation before discarding the orientation tag.
        ImageOps.exif_transpose(source, in_place=True)
        source.thumbnail((2400, 2400), Image.Resampling.LANCZOS)
        pixels = Image.new("RGB", source.size, "white")
        if source.has_transparency_data:
            rgba = source.convert("RGBA")
            pixels.paste(rgba, mask=rgba.getchannel("A"))
        else:
            pixels.paste(source.convert("RGB"))

    full = encode(pixels, 86)
    key = hashlib.sha256(full).hexdigest()[:24]
    (stage / f"{key}.webp").write_bytes(full)
    width, height = pixels.size
    pixels.thumbnail((800, 800), Image.Resampling.LANCZOS)
    (stage / f"{key}-sm.webp").write_bytes(encode(pixels, 80))
    return order, {
        "src": f"assets/moments/{key}.webp",
        "thumb": f"assets/moments/{key}-sm.webp",
        "width": width, "height": height, "title": "", "alt": "",
    }


def publish(paths, root=ROOT):
    manifest = root / "js" / "moments.js"
    existing = [item for item in read_list(manifest) if not item.get("sample")]
    seen = {item["src"] for item in existing}
    added_at = datetime.now().isoformat(timespec="minutes")
    additions = []
    with TemporaryDirectory(dir=root) as temp:
        stage = Path(temp)
        for path in paths:
            path = path.resolve(strict=True)
            if path.is_relative_to(root):
                raise ValueError("Move originals outside the website before importing.")
            if not path.is_file():
                raise ValueError("Select photo files, not folders.")
            order, item = prepare(path, stage)
            if item["src"] not in seen:
                seen.add(item["src"])
                item["addedAt"] = added_at
                additions.append((order, item))
        if not additions:
            return 0

        additions.sort(key=lambda pair: pair[0], reverse=True)
        ordered = [item for _, item in additions] + existing
        data = json.dumps(ordered, ensure_ascii=False, indent=2)
        updated = stage / "moments.js"
        updated.write_text(f"{PREFIX}{data};\n", encoding="utf-8")

        target = root / "assets" / "moments"
        target.mkdir(parents=True, exist_ok=True)
        for file in stage.glob("*.webp"):
            file.replace(target / file.name)
        updated.replace(manifest)
    return len(additions)


if __name__ == "__main__":
    if len(sys.argv) < 2:
        sys.exit("Usage: uv run tools/import_moments.py PHOTO [PHOTO ...]")
    try:
        count = publish([Path(arg) for arg in sys.argv[1:]])
    except (OSError, ValueError, Image.DecompressionBombError) as error:
        sys.exit(f"Import failed: {error}")
    print(f"Added {count} new photo(s). Refresh the homepage to view Moments.")
