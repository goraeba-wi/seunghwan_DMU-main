import type { Metadata } from "next";
import { creator, policyPages, siteTitle } from "../../site";

const page = policyPages.find((p) => p.path === "/privacy-disclosure")!;

export const metadata: Metadata = {
  title: `${page.title} | ${siteTitle}`,
  description: page.description,
  alternates: { canonical: page.path },
};

const rows = [
  { label: "운영자가 수집하는 항목", value: "없음 (문의 메일을 보낸 경우 메일 주소와 내용)" },
  { label: "이용 목적", value: "문의 메일에 답장" },
  { label: "보유·이용 기간", value: "답장을 마친 뒤 지체 없이 삭제" },
  {
    label: "브라우저 저장소 (localStorage)",
    value: "게임 진행 저장(이어하기), 엔딩 도감, 업적, 설정. 이용자 기기에만 저장되고 서버로 보내지 않음. 브라우저 데이터를 지우면 삭제",
  },
  {
    label: "쿠키 사용",
    value: "있음. 글 페이지의 Google 애드센스 광고에서 Google 등 제3자 광고 업체가 광고 쿠키를 사용할 수 있음",
  },
  {
    label: "Google 애널리틱스",
    value: "방문과 게임 이용에 관한 익명 통계(방문한 페이지, 게임 진행 단계, 엔딩 등) 수집. 개인 식별 정보 없음. 거부: https://tools.google.com/dlpage/gaoptout",
  },
  {
    label: "맞춤 광고 끄기",
    value: "Google 광고 설정(https://adssettings.google.com), www.aboutads.info",
  },
  { label: "광고가 없는 페이지", value: "메인, 게임 화면(/z-day), 개인정보처리방침, 개인정보공시" },
  { label: "제3자 제공 · 처리 위탁", value: "운영자가 개인정보를 제공하거나 위탁하지 않음" },
];

export default function PrivacyDisclosurePage() {
  return (
    <>
      <h1>개인정보공시</h1>
      <p className="policy-date">기준일: 2026년 11월 23일</p>

      <p>{siteTitle}의 개인정보 처리 현황을 다음과 같이 공개합니다.</p>

      <table>
        <tbody>
          {rows.map((row) => (
            <tr key={row.label}>
              <th scope="row">{row.label}</th>
              <td>{row.value}</td>
            </tr>
          ))}
          <tr>
            <th scope="row">개인정보 보호책임자</th>
            <td>
              {creator.name} (
              <a href={`mailto:${creator.email}`}>{creator.email}</a>)
            </td>
          </tr>
        </tbody>
      </table>

      <p>
        자세한 내용은 <a href="/privacy">개인정보처리방침</a>에서 확인할 수
        있습니다.
      </p>
    </>
  );
}
