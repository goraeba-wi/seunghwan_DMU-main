// Z-DAY · 결과 이미지 카드 (canvas 1080x1350) · 공유 시트 또는 다운로드
// (일반 script 태그로 index.html 의 순서대로 로드. 최상위 const · function 은 모든 파일이 함께 씀)
'use strict';

const CARD = {
  w: 1080, h: 1350,
  paper: '#f4ecd8', paperDark: '#e6d7b4', ink: '#23283a', stamp: '#c3242f',
  tone: { rescued: '#2e7d4f', survived: '#a8650a', dead: '#c3242f' },
  // 엔딩별 배경 사진 (사망은 마지막으로 본 장면)
  photo: { nextHeli: 'heli', allAboard: 'heli', seatLeft: 'heli', boatGone: 'heli', roofNight: 'gym', kimchi: 'pier', lateReply: 'pier', kongiSea: 'pier', camp: 'checkpoint', petLeft: 'checkpoint', ourTown: 'robbed', lastBarricade: 'robbed', alone15: 'robbed' },
  site: 'www.zombisurvival.com/z-day',
};
const CARD_FONT = {
  title: '"Black Han Sans", "ZDay Title", sans-serif',
  body: '"Gowun Batang", "Batang", serif',
  pen: '"Nanum Pen Script", cursive',
  sans: 'system-ui, -apple-system, "Apple SD Gothic Neo", "Malgun Gothic", sans-serif',
};

function cardPhotoKey(endingId) {
  if (CARD.photo[endingId]) return CARD.photo[endingId];
  return (state && state.lastPhoto && SCENE_IMAGES[state.lastPhoto]) ? state.lastPhoto : 'alert';
}

function loadCardImage(key) {
  return new Promise((resolve) => {
    const im = SCENE_IMAGES[key];
    if (!im) { resolve(null); return; }
    const img = new Image();
    const t = setTimeout(() => resolve(null), 4000);
    img.onload = () => { clearTimeout(t); resolve(img); };
    img.onerror = () => { clearTimeout(t); resolve(null); };
    img.src = SCENE_IMG_BASE + im.file;
  });
}

// 게임 글꼴을 canvas 에서 쓰려면 먼저 불러와야 함 (늦으면 시스템 글꼴로)
function loadCardFonts() {
  if (!document.fonts || !document.fonts.load) return Promise.resolve();
  const wanted = [`84px ${CARD_FONT.title}`, `40px ${CARD_FONT.body}`, `46px ${CARD_FONT.pen}`];
  const all = Promise.all(wanted.map((f) => document.fonts.load(f, '생존 Z-DAY').catch(() => null)));
  return Promise.race([all, new Promise((r) => setTimeout(r, 2500))]);
}

// 한 줄 폭에 맞춰 글자 단위로 줄바꿈 (최대 maxLines 줄, 넘치면 …). 영어는 낱말 단위
function wrapText(ctx, text, maxW, maxLines) {
  text = tr(text);
  const lines = [];
  let cur = '';
  for (const ch of (LANG === 'en' ? text.split(/(\s+)/).filter(Boolean) : [...text])) {
    if (ctx.measureText(cur + ch).width > maxW && cur) {
      lines.push(cur);
      cur = ch.trim() ? ch : '';
      if (lines.length === maxLines) break;
    } else cur += ch;
  }
  if (lines.length < maxLines && cur) lines.push(cur);
  else if (lines.length === maxLines && cur) {
    let last = lines[maxLines - 1];
    while (ctx.measureText(`${last}…`).width > maxW && last.length) last = last.slice(0, -1);
    lines[maxLines - 1] = `${last}…`;
  }
  return lines;
}

// 결과 카드 그리기 → Promise<Blob>
async function makeResultCard(r) {
  const e = ENDINGS[r.endingId];
  const { w, h } = CARD;
  const [img] = await Promise.all([loadCardImage(cardPhotoKey(r.endingId)), loadCardFonts()]);
  const cv = document.createElement('canvas');
  cv.width = w;
  cv.height = h;
  const ctx = cv.getContext('2d');
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';

  // 배경: 장면 사진을 꽉 채우고 어둡게
  ctx.fillStyle = '#0b0708';
  ctx.fillRect(0, 0, w, h);
  if (img) {
    const s = Math.max(w / img.naturalWidth, h / img.naturalHeight);
    const iw = img.naturalWidth * s;
    const ih = img.naturalHeight * s;
    const ix = (w - iw) / 2;
    const iy = (h - ih) / 2;
    ctx.drawImage(img, ix, iy, iw, ih);
    // 사진 오른쪽 아래 ✦ 표시 가리기 (장면 사진 레이어와 같은 자리)
    const mx = ix + iw * 0.865;
    const my = iy + ih * 0.9;
    const mark = ctx.createRadialGradient(mx, my, 0, mx, my, iw * 0.12);
    mark.addColorStop(0, 'rgba(4,2,3,0.97)');
    mark.addColorStop(0.4, 'rgba(4,2,3,0.93)');
    mark.addColorStop(1, 'rgba(4,2,3,0)');
    ctx.fillStyle = mark;
    ctx.fillRect(0, 0, w, h);
  }
  ctx.fillStyle = 'rgba(8, 4, 5, 0.6)';
  ctx.fillRect(0, 0, w, h);
  const vg = ctx.createRadialGradient(w / 2, h / 2, h * 0.25, w / 2, h / 2, h * 0.75);
  vg.addColorStop(0, 'rgba(0,0,0,0)');
  vg.addColorStop(1, 'rgba(60,0,6,0.75)');
  ctx.fillStyle = vg;
  ctx.fillRect(0, 0, w, h);

  // 머리: Z-DAY
  ctx.fillStyle = '#fff';
  ctx.shadowColor = 'rgba(255, 51, 68, 0.8)';
  ctx.shadowBlur = 28;
  ctx.font = `92px ${CARD_FONT.title}`;
  ctx.fillText('Z-DAY', w / 2, 150);
  ctx.shadowBlur = 0;

  // 일지 종이 카드 (살짝 기울어짐)
  const cx = 110;
  const cy = 215;
  const cw = w - 220;
  const ch = 960;
  ctx.save();
  ctx.translate(w / 2, cy + ch / 2);
  ctx.rotate(-0.012);
  ctx.translate(-w / 2, -(cy + ch / 2));
  ctx.shadowColor = 'rgba(0,0,0,0.6)';
  ctx.shadowBlur = 40;
  ctx.shadowOffsetY = 14;
  const pg = ctx.createLinearGradient(cx, cy, cx + cw, cy + ch);
  pg.addColorStop(0, '#f7f0de');
  pg.addColorStop(0.55, CARD.paper);
  pg.addColorStop(1, CARD.paperDark);
  ctx.fillStyle = pg;
  ctx.fillRect(cx, cy, cw, ch);
  ctx.shadowColor = 'transparent';
  // 수첩 줄
  ctx.strokeStyle = 'rgba(35, 40, 58, 0.08)';
  ctx.lineWidth = 2;
  for (let y = cy + 80; y < cy + ch - 20; y += 56) { ctx.beginPath(); ctx.moveTo(cx + 40, y); ctx.lineTo(cx + cw - 40, y); ctx.stroke(); }

  const mid = w / 2;
  let y = cy + 100;
  // 결과 배지
  ctx.font = `bold 40px ${CARD_FONT.sans}`;
  ctx.fillStyle = CARD.tone[e.result];
  ctx.fillText(stripEmojiAll(resultBadge(r.endingId)), mid, y); // 배지의 이모지는 빼고 글자만
  y += 160;
  // 엔딩 이모지 · 이름 · 희귀도
  ctx.fillStyle = CARD.ink;
  drawIconCanvas(ctx, e.emoji, mid, y - 44, 120, CARD.ink); // 엔딩 아이콘: 화면과 같은 선 아이콘
  y += 120;
  ctx.font = `84px ${CARD_FONT.title}`;
  ctx.fillText(e.name, mid, y);
  y += 66;
  for (let i = 0; i < e.stars; i += 1) drawIconCanvas(ctx, 'star', mid + (i - (e.stars - 1) / 2) * 44, y - 13, 36, '#d4a24c', true); // 별점: 채운 별은 호박색
  // 생존자 칭호 (손글씨)
  if (r.title) {
    y += 66;
    ctx.font = `52px ${CARD_FONT.pen}`;
    ctx.fillStyle = '#1f3a8a';
    wrapText(ctx, `"${r.title}"`, cw - 120, 1).forEach((line) => ctx.fillText(line, mid, y));
    ctx.fillStyle = CARD.ink;
    y += 104;
  } else y += 120;
  // N일 생존 (0일차 사망은 "첫날을 넘기지 못했다")
  if (!r.duration.count && e.result === 'dead') {
    ctx.font = `60px ${CARD_FONT.title}`;
    ctx.fillStyle = CARD.stamp;
    ctx.fillText('첫날을 넘기지 못했다', mid, y);
    ctx.fillStyle = CARD.ink;
  } else {
  ctx.font = `110px ${CARD_FONT.title}`;
  const num = String(r.duration.count);
  const numW = ctx.measureText(num).width;
  ctx.font = `52px ${CARD_FONT.title}`;
  const unit = '일 생존';
  const unitW = ctx.measureText(unit).width;
  const sx = mid - (numW + 12 + unitW) / 2;
  ctx.textAlign = 'left';
  ctx.fillStyle = CARD.stamp;
  ctx.font = `110px ${CARD_FONT.title}`;
  ctx.fillText(num, sx, y);
  ctx.fillStyle = CARD.ink;
  ctx.font = `52px ${CARD_FONT.title}`;
  ctx.fillText(unit, sx + numW + 12, y);
  }
  ctx.textAlign = 'center';
  // 사인
  if (e.result === 'dead') {
    y += 70;
    ctx.font = `40px ${CARD_FONT.body}`;
    ctx.fillText(`사인: ${e.name}`, mid, y);
  }
  // 운명을 바꾼 순간 1개 (손글씨). 앞의 이모지 · 날짜는 뺌
  const moment = stripEmojiAll(r.moment || '').replace(/^(\p{Extended_Pictographic}️?\s*)+/u, '').replace(/^\d+월 \d+일 · /, '');
  if (moment) {
    y += 80;
    ctx.font = `bold 28px ${CARD_FONT.sans}`;
    ctx.fillStyle = 'rgba(35, 40, 58, 0.6)';
    ctx.fillText('운명을 바꾼 순간', mid, y);
    ctx.font = `50px ${CARD_FONT.pen}`;
    ctx.fillStyle = '#1f3a8a';
    wrapText(ctx, moment, cw - 120, 2).forEach((line) => { y += 56; ctx.fillText(line, mid, y); });
  }
  // 엔딩 도감
  ctx.font = `bold 32px ${CARD_FONT.sans}`;
  ctx.fillStyle = CARD.ink;
  { const t = `엔딩 도감 ${r.found}/${ENDING_ORDER.length}`; const tw = ctx.measureText(t).width; drawIconCanvas(ctx, 'journal', mid - tw / 2 - 26, cy + ch - 67, 34, CARD.ink); ctx.fillText(t, mid + 20, cy + ch - 56); }
  // 도장
  ctx.save();
  ctx.translate(cx + cw - 150, cy + 150);
  ctx.rotate(0.22);
  ctx.strokeStyle = CARD.tone[e.result];
  ctx.fillStyle = CARD.tone[e.result];
  ctx.globalAlpha = 0.75;
  ctx.lineWidth = 6;
  ctx.font = `46px ${CARD_FONT.title}`;
  const stampText = FINAL_JOURNAL.stamps[e.result];
  const stw = ctx.measureText(stampText).width + 44;
  ctx.strokeRect(-stw / 2, -40, stw, 70);
  ctx.fillText(stampText, 0, 14);
  ctx.restore();
  ctx.restore();

  // 맨 아래 주소
  ctx.font = `bold 40px ${CARD_FONT.sans}`;
  ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
  ctx.fillText(CARD.site, w / 2, h - 70);

  return new Promise((resolve) => cv.toBlob((b) => resolve(b), 'image/jpeg', 0.9));
}

// [📸 결과 이미지 저장]: 모바일은 공유 시트(파일 공유가 되면), 아니면 다운로드
async function saveResultCard(r, btn) {
  if (btn) btn.disabled = true;
  try {
    const blob = await makeResultCard(r);
    if (!blob) throw new Error('이미지를 만들지 못함');
    const name = `zday-${r.endingId}-d${r.duration.count}.jpg`; // 언어와 상관없는 이름
    const file = typeof File === 'function' ? new File([blob], name, { type: 'image/jpeg' }) : null;
    const mobile = window.matchMedia('(pointer: coarse)').matches;
    if (mobile && file && navigator.canShare && navigator.canShare({ files: [file] })) {
      try {
        await navigator.share({ files: [file], title: 'Z-DAY' });
        return 'shared';
      } catch (err) {
        if (err && err.name === 'AbortError') return 'cancel';
      }
    }
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
    toast(TEXT.cardSaved);
    return 'downloaded';
  } catch (e) {
    toast(TEXT.cardFailed);
    return 'failed';
  } finally {
    if (btn) btn.disabled = false;
  }
}
