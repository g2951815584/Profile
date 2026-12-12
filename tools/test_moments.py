# /// script
# requires-python = ">=3.11"
# dependencies = ["pillow==13.0.0", "pillow-heif==1.9.0"]
# ///
"""Run with uv run tools/test_moments.py. All files are temporary."""
import sys
import unittest
from datetime import datetime
from pathlib import Path
from tempfile import TemporaryDirectory

from PIL import Image

sys.dont_write_bytecode = True
from import_moments import publish, read_list


class ImportTest(unittest.TestCase):
    def setUp(self):
        temp = TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.folder = Path(temp.name).resolve()
        self.site = self.folder / "site"
        self.manifest = self.site / "js" / "moments.js"
        self.manifest.parent.mkdir(parents=True)
        self.manifest.write_text('window.MOMENTS = [{"sample":true}];\n')

    def test_privacy_orientation_and_order(self):
        original = self.folder / "private-place 旅行.jpg"
        tags = Image.Exif()
        tags[0x0112] = 6
        tags[0x010F] = "private-camera"
        tags[0x0132] = "2025:03:01 09:10:11"
        tags[0x8825] = {1: "N", 2: (31.0, 12.0, 0.0), 3: "E", 4: (121.0, 24.0, 0.0)}
        Image.new("RGB", (960, 540), "navy").save(
            original, exif=tags, xmp=b"<private-xmp/>", icc_profile=b"private-profile"
        )
        source = original.read_bytes()
        with Image.open(original) as image:
            self.assertEqual(image.getexif().get_ifd(0x8825)[1], "N")
        others = []
        for day in (4, 2, 3):
            file = self.folder / f"private-{day}.png"
            tags[0x0132] = f"2025:03:0{day} 09:10:11"
            Image.new("RGB", (60, day * 10), "green").save(file, exif=tags)
            others.append(file)

        before = datetime.now().isoformat(timespec="minutes")
        self.assertEqual(publish([original, *others], self.site), 4)
        after = datetime.now().isoformat(timespec="minutes")
        items = read_list(self.manifest)
        added_at = items[0]["addedAt"]
        self.assertTrue(before <= added_at <= after)
        self.assertEqual({p["addedAt"] for p in items}, {added_at})
        self.assertEqual([p["width"] for p in items], [40, 30, 20, 540])
        self.assertEqual(original.read_bytes(), source)
        self.assertEqual(publish([original], self.site), 0)
        self.assertEqual(read_list(self.manifest), items)
        for item in items:
            for key in ("src", "thumb"):
                with Image.open(self.site / item[key]) as image:
                    self.assertFalse(image.getexif())
                    self.assertFalse({"exif", "xmp", "icc_profile"} & image.info.keys())
                    self.assertLessEqual(max(image.size), 800 if key == "thumb" else 2400)
        for path in self.site.rglob("*"):
            if path.is_file():
                self.assertNotIn(b"private", path.read_bytes())
                self.assertNotIn(b"2025:03", path.read_bytes())
                self.assertNotIn("private", path.name)

        new = self.folder / "new.png"
        Image.new("RGBA", (31, 31), (255, 0, 0, 128)).save(new)
        self.assertEqual(publish([new], self.site), 1)
        self.assertEqual(read_list(self.manifest)[1:], items)

    def test_bad_input_does_not_publish_partial_batch(self):
        good = self.folder / "one.jpg"
        Image.new("RGB", (128, 96), "red").save(good)
        bad = self.folder / "broken.jpg"
        bad.write_bytes(b"not an image")
        before = self.manifest.read_bytes()
        with self.assertRaises(OSError):
            publish([good, bad], self.site)
        with self.assertRaises(ValueError):
            publish([self.manifest], self.site)
        self.assertEqual(self.manifest.read_bytes(), before)
        self.assertFalse(list(self.site.rglob("*.webp")))


if __name__ == "__main__":
    unittest.main()
