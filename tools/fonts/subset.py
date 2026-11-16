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
