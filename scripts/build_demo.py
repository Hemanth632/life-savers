"""Build the self-contained GitHub Pages demo from the local application."""
from datetime import date
from pathlib import Path
import json
import shutil
import sys
import tempfile

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
import app


def main():
    output = ROOT / "docs"
    with tempfile.TemporaryDirectory() as temp:
        database = Path(temp) / "seed.sqlite3"
        app.initialize(database)
        data = app.snapshot(database)
    today = date.today()
    for rows in data.values():
        for row in rows:
            for field in ("created_at", "day"):
                if field in row:
                    row[field] = (date.fromisoformat(row[field]) - today).days
    seed = "window.LIFE_SAVERS_SEED = " + json.dumps(data, ensure_ascii=False) + ";\n"
    adapter = (ROOT / "demo" / "adapter.js").read_text(encoding="utf-8")
    (output / "demo-data.js").write_text(seed + adapter, encoding="utf-8")
    html = (ROOT / "static" / "index.html").read_text(encoding="utf-8")
    html = html.replace('href="/styles.css"', 'href="./styles.css"')
    html = html.replace('<script src="/app.js" defer></script>',
                        '<link rel="stylesheet" href="./demo.css">\n  <script src="./demo-data.js" defer></script>\n  <script src="./app.js" defer></script>')
    html = html.replace('Sample data · Local only', 'Sample data · Browser only')
    html = html.replace('</div>\n      </div>\n    </aside>',
                        '</div>\n        <button class="demo-reset" id="reset-demo">Reset sample data</button>\n      </div>\n    </aside>')
    html = html.replace('<div class="top-actions">', '<div class="top-actions"><span class="demo-label">Interactive demo</span>')
    html = html.replace('      <main id="content"', '      <div class="demo-notice">Use fictional data only. Visits and requests are for demonstration.</div>\n      <main id="content"')
    (output / "index.html").write_text(html, encoding="utf-8")
    for name in ("app.js", "styles.css"):
        shutil.copyfile(ROOT / "static" / name, output / name)
    shutil.copyfile(ROOT / "demo" / "demo.css", output / "demo.css")
    (output / ".nojekyll").touch()


if __name__ == "__main__":
    main()
