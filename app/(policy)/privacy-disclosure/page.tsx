import type { Metadata } from "next";
import Link from "next/link";
import { creator, siteTitle } from "../../site";

export const metadata: Metadata = {
  title: `개인정보공시 | ${siteTitle}`,
};

const rows = [
  { label: "수집 항목", value: "없음" },
  { label: "수집 방법", value: "없음" },
  { label: "이용 목적", value: "해당 없음" },
  { label: "보유·이용 기간", value: "해당 없음" },
  { label: "제3자 제공", value: "없음" },
  { label: "처리 위탁", value: "없음" },
  { label: "쿠키 사용", value: "없음" },
];

export default function PrivacyDisclosurePage() {
  return (
    <>
      <h1>개인정보공시</h1>
      <p className="policy-date">기준일: 2026년 10월 26일</p>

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
        자세한 내용은 <Link href="/privacy">개인정보처리방침</Link>에서 확인할
        수 있습니다.
      </p>
    </>
  );
}
