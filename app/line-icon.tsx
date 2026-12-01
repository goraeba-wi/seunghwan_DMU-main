// 얇은 선 아이콘 (게임 화면 public/z-day/js/icons.js 와 같은 규격: 24×24, 선 1.6, 둥근 끝, currentColor)
//  이모지 대신 메인 · 글 페이지 UI 에 씀

const PATHS: Record<string, string> = {
  book: "M4.5 5.5c2.5-1 5-1 7.5.5v13c-2.5-1.5-5-1.5-7.5-.5z M19.5 5.5c-2.5-1-5-1-7.5.5v13c2.5-1.5 5-1.5 7.5-.5z",
  compass: "M12 3.5a8.5 8.5 0 1 1 0 17a8.5 8.5 0 1 1 0-17z M15.5 8.5l-2 5-5 2 2-5z",
  bag: "M8.5 8V6.5a2 2 0 0 1 2-2h3a2 2 0 0 1 2 2V8 M5.5 10.5A2.5 2.5 0 0 1 8 8h8a2.5 2.5 0 0 1 2.5 2.5V19a1.5 1.5 0 0 1-1.5 1.5H7A1.5 1.5 0 0 1 5.5 19z M9 13.5h6",
  building: "M6 20.5V4.5h8v16 M14 9.5h4v11 M4 20.5h16 M8.5 7.5h3 M8.5 10.5h3 M8.5 13.5h3 M8.5 16.5h3",
  flashlight: "M8 3.5h8v4l-2 3v10h-4v-10l-2-3z M8 7.5h8 M12 13v2",
  hammer: "M13.5 4.5l6 6-2.5 2.5-6-6z M12.2 8.8L4.5 16.5l3 3 7.7-7.7",
  mail: "M4 6.5h16v11H4z M4.5 7l7.5 6 7.5-6",
};

// 글 페이지 주소 → 아이콘
export const PAGE_ICON: Record<string, string> = {
  "/articles": "book",
  "/guide": "compass",
  "/items": "bag",
  "/story": "building",
  "/survival-tips": "flashlight",
  "/devlog": "hammer",
  "/about": "mail",
};

export function LineIcon({ name, className }: { name: string; className?: string }) {
  const d = PATHS[name];
  if (!d) return null;
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.6}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      <path d={d} />
    </svg>
  );
}
