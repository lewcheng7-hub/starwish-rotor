from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED
from importlib.metadata import distribution

root = Path(__file__).resolve().parents[1]
out = root / "play" / "support" / "wifi.pyz"
out.parent.mkdir(exist_ok=True, parents=True)
dep = distribution("qrcode")
with ZipFile(out, "w", ZIP_DEFLATED) as z:
    z.write(root / "lan" / "wifi.py", "__main__.py")
    for item in dep.files:
        if item.parts[0] == "qrcode" and item.suffix == ".py" and "tests" not in item.parts:
            z.write(dep.locate_file(item), item.as_posix())
        if item.name == "LICENSE" and "licenses" in item.parts:
            z.write(dep.locate_file(item), "qrcode/LICENSE")
print(out)
