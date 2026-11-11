"""tools/logo/*.svg 로 파비콘·앱 아이콘을 만든다. (헤드리스 Chrome 으로 렌더링)

사용: python tools/logo/build_icons.py
"""
import base64, json, re, struct, subprocess, tempfile, urllib.parse
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
LOGO = Path(__file__).resolve().parent
CHROME = r"C:\Program Files\Google\Chrome\Application\chrome.exe"

# (원본 svg, 크기, 저장 경로) — None 이면 ico 안에만 들어감
JOBS = [
    ("zday-logo.svg", 16, None),
    ("zday-logo.svg", 32, None),
    ("zday-logo.svg", 48, None),
    ("zday-logo.svg", 192, ROOT / "public/icon-192.png"),
    ("zday-logo.svg", 512, ROOT / "public/icon-512.png"),
    # iOS 는 모서리를 직접 둥글게 깎으므로 꽉 찬 정사각형을 씀
    ("zday-logo-square.svg", 180, ROOT / "public/apple-touch-icon.png"),
]


def render():
    srcs = {n: "data:image/svg+xml," + urllib.parse.quote((LOGO / n).read_text("utf-8"))
            for n in {j[0] for j in JOBS}}
    jobs = [[n, s] for n, s, _ in JOBS]
    html = f"""<!doctype html><body><pre id=o></pre><script>
const srcs = {json.dumps(srcs)}, jobs = {json.dumps(jobs)};
(async () => {{
  const out = [];
  for (const [n, s] of jobs) {{
    const img = new Image(); img.src = srcs[n]; await img.decode();
    const c = document.createElement('canvas'); c.width = c.height = s;
    const g = c.getContext('2d'); g.imageSmoothingQuality = 'high';
    g.drawImage(img, 0, 0, s, s);
    out.push(c.toDataURL('image/png'));
  }}
  document.getElementById('o').textContent = 'BEGIN' + JSON.stringify(out) + 'END';
}})();
</script>"""
    with tempfile.TemporaryDirectory() as d:
        page = Path(d) / "r.html"
        page.write_text(html, "utf-8")
        dom = subprocess.run([CHROME, "--headless=new", "--disable-gpu", "--virtual-time-budget=5000",
                              "--dump-dom", page.as_uri()], capture_output=True, text=True,
                             encoding="utf-8").stdout
    urls = json.loads(re.search(r'BEGIN(\["data:.*?\])END', dom, re.S).group(1))
    return [base64.b64decode(u.split(",", 1)[1]) for u in urls]


def ico(pngs):
    """PNG 를 그대로 담은 ICO (Vista 이후 모든 브라우저 지원)"""
    head = struct.pack("<HHH", 0, 1, len(pngs))
    offset = 6 + 16 * len(pngs)
    entries, body = b"", b""
    for size, data in pngs:
        entries += struct.pack("<BBBBHHII", size % 256, size % 256, 0, 0, 1, 32, len(data), offset)
        offset += len(data)
        body += data
    return head + entries + body


pngs = render()
for (_, size, path), data in zip(JOBS, pngs):
    if path:
        path.write_bytes(data)
        print("wrote", path.relative_to(ROOT), size)
(ROOT / "app/favicon.ico").write_bytes(ico([(s, d) for (_, s, p), d in zip(JOBS, pngs) if p is None]))
print("wrote app/favicon.ico 16/32/48")
