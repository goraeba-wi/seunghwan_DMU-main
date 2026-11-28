# Z-DAY · 한글 웹폰트 서브셋 (메인 페이지 속도)
#
# 구글 폰트(Black Han Sans · Nanum Pen Script · Gowun Batang)를 통째로 불러오면 한글 조각 파일이 수십 개 내려와서
# 메인 첫 화면이 느려진다. 실제로 쓰는 글자만 남긴 woff2 를 app/fonts/ 에 만들어 next/font/local 로 쓴다.
#
#  - 제목 글꼴(Black Han Sans): app/page.tsx · app/site.ts 의 모든 글자 (메인 문구, 글 페이지 제목 h1)
#  - 손글씨(Nanum Pen Script) · 명조(Gowun Batang): app/page.tsx 의 일지 카드(<article className="journal">) 글자만
#  - 여기에 없는 글자는 다음 글꼴(시스템 글꼴)로 자연스럽게 대체된다.
#
# 글 제목(site.ts)이나 메인 문구를 바꾸면 다시 실행:
#   pip install fonttools brotli
#   python tools/fonts/subset.py <원본 ttf 폴더>
#   (원본: https://github.com/google/fonts 의 ofl/blackhansans · ofl/nanumpenscript · ofl/gowunbatang, OFL 라이선스)
import os, sys
from fontTools import subset

root = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

# 게임 본문 글꼴(Pretendard): 게임(public/z-day)에 나오는 글자만 담아 public/z-day/fonts/ 에 둠
#   python tools/fonts/subset.py game <PretendardVariable.ttf>
#   (원본: https://github.com/orioncactus/pretendard , OFL 라이선스) · 게임 문장을 많이 바꾸면 다시 실행
if len(sys.argv) > 2 and sys.argv[1] == 'game':
    read = lambda p: open(os.path.join(root, p), encoding='utf-8').read()
    chars = set(''.join(chr(c) for c in range(0x20, 0x7f)) + '·…“”‘’「」『』—–~×÷→←↑↓▶◀%')
    for d in ['public/z-day/data', 'public/z-day/js']:
        for f in os.listdir(os.path.join(root, d)):
            if f.endswith('.js'):
                chars |= set(read(os.path.join(d, f)))
    chars |= set(read('public/z-day/index.html'))
    text = ''.join(sorted(c for c in chars if c.isprintable() and (ord(c) < 0x2000 or 0xAC00 <= ord(c) <= 0xD7A3 or 0x3130 <= ord(c) <= 0x318F or 0x2000 <= ord(c) <= 0x22FF or 0xFF00 <= ord(c) <= 0xFFEF)))
    opts = subset.Options()
    opts.flavor = 'woff2'
    opts.layout_features = ['kern', 'liga', 'calt']
    opts.name_IDs = ['*']
    opts.notdef_outline = True
    font = subset.load_font(sys.argv[2], opts)
    s2 = subset.Subsetter(opts)
    s2.populate(text=text)
    s2.subset(font)
    dest = os.path.join(root, 'public', 'z-day', 'fonts', 'pretendard-zday.woff2')
    subset.save_font(font, dest, opts)
    print('pretendard-zday.woff2', len(text), 'chars', os.path.getsize(dest), 'bytes')
    sys.exit(0)

src = sys.argv[1]
read = lambda p: open(os.path.join(root, p), encoding='utf-8').read()
ascii_ = ''.join(chr(c) for c in range(0x20, 0x7f))
home = read('app/page.tsx')
display = set(home + read('app/site.ts') + ascii_ + '·…')
journal = home[home.index('<article className="journal">'):home.index('</article>')]
small = set(journal + '0123456789 ·.,')

jobs = [
    ('BlackHanSans-Regular.ttf', 'black-han-sans-subset.woff2', display),
    ('NanumPenScript-Regular.ttf', 'nanum-pen-subset.woff2', small),
    ('GowunBatang-Regular.ttf', 'gowun-batang-subset.woff2', small),
]
for ttf, out, chars in jobs:
    text = ''.join(sorted(c for c in chars if c.isprintable()))
    opts = subset.Options()
    opts.flavor = 'woff2'
    opts.layout_features = ['*']
    opts.name_IDs = ['*']
    font = subset.load_font(os.path.join(src, ttf), opts)
    s = subset.Subsetter(opts)
    s.populate(text=text)
    s.subset(font)
    dest = os.path.join(root, 'app', 'fonts', out)
    subset.save_font(font, dest, opts)
    print(out, len(text), 'glyphs', os.path.getsize(dest), 'bytes')
