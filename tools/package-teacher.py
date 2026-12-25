"""Build the teacher ZIP from the same assets as the site."""
from pathlib import Path
from subprocess import run
from zipfile import ZipFile, ZIP_DEFLATED

root = Path(__file__).resolve().parent.parent
for script in ("build.mjs", "build-guide.mjs"):
    run(["node", "tools/" + script], cwd=root, check=True)
dist = root / "dist"
target = dist / "元气课堂-教师试用包.zip"
with ZipFile(target, "w", ZIP_DEFLATED, compresslevel=9) as z:
    for name in ("老师先看这里.html", "元气课堂.html", "示例题库.txt"):
        z.write(dist / name, name)
with ZipFile(target) as z:
    assert z.testzip() is None
    assert z.read("元气课堂.html") == (root / "site/dist/offline.html").read_bytes()
print(target.name, target.stat().st_size)
