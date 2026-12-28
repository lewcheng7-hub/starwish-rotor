"""Assemble the standalone game, including its offline sharing template."""
from pathlib import Path
import base64
import json
import sys

ROOT = Path(__file__).resolve().parents[1]
SRC = ROOT / "src"
PAGE = ROOT / "play" / "星愿手记_轮盘篇.html"


def text(name):
    return (SRC / name).read_text(encoding="utf-8")


def picture(name):
    raw = (ROOT / "assets" / name).read_bytes()
    if raw[:4] != b"RIFF" or raw[8:12] != b"WEBP":
        raise ValueError(f"Expected a WebP image in {name}")
    return "data:image/webp;base64," + base64.b64encode(raw).decode("ascii")


def assemble():
    parts = text("index.template.html").split("@@BLOCK@@")
    css = text("style.css") + "\n" + text("village.css")
    for name in ("sky.webp", "faces.webp"):
        css = css.replace("@@" + name + "@@", picture(name))
    data = json.loads(text("preset.json"))
    data["images"] = {k: picture(v) for k, v in data["images"].items()}
    blocks = [
        json.dumps(parts, ensure_ascii=False, separators=(",", ":")).replace("<", r"\u003c"),
        css, text("engine.js"), text("icons.js"),
        json.dumps(data, ensure_ascii=False).replace("<", r"\u003c"),
        text("preset.js"), text("ui.js"), text("photos.js"), "\n".join(text(f) for f in ("valley.js", "village-ui.js", "game.js"))
    ]
    return (parts[0] + "".join(x + y for x, y in zip(blocks, parts[1:], strict=True))).encode("utf-8")


if __name__ == "__main__":
    page = assemble()
    if "--check" in sys.argv:
        if page != PAGE.read_bytes():
            raise SystemExit("The playable HTML is out of date. Run python tools/build.py.")
        print("OK: source matches the playable HTML byte for byte.")
    else:
        PAGE.parent.mkdir(exist_ok=True)
        PAGE.write_bytes(page)
        print(PAGE)
