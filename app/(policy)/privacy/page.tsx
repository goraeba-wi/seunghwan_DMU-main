import type { Metadata } from "next";
import { creator, policyPages, siteTitle } from "../../site";

const page = policyPages.find((p) => p.path === "/privacy")!;

export const metadata: Metadata = {
  title: `${page.title} | ${siteTitle}`,
  description: page.description,
  alternates: { canonical: page.path },
};

export default function PrivacyPage() {
  return (
    <>
      <h1>개인정보처리방침</h1>
      <p className="policy-date">시행일: 2026년 11월 23일</p>

      <p>
        {siteTitle}(이하 &lsquo;사이트&rsquo;)는 「개인정보 보호법」을 지키며,
        이용자의 개인정보와 관련된 내용을 다음과 같이 안내합니다.
      </p>

      <h2>1. 수집하는 개인정보</h2>
      <p>
        사이트에는 회원가입, 로그인, 입력 양식이 없으며, 운영자가 이름·연락처 등
        이용자를 알아볼 수 있는 개인정보를 직접 수집하지 않습니다. 이용자가 문의
        메일을 보낸 경우, 메일 주소와 메일 내용은 답장을 보내는 데에만 씁니다.
      </p>

      <h2>2. 브라우저 저장소(localStorage)</h2>
      <p>
        사이트의 게임은 다음 정보를 이용자 브라우저의 저장소(localStorage)에
        저장합니다. 이 정보는 이용자의 기기 안에만 남고 서버로 보내지 않으며,
        운영자도 볼 수 없습니다.
      </p>
      <ul>
        <li>게임 진행 저장 (이어하기)</li>
        <li>엔딩 도감과 최고 생존 기록</li>
        <li>업적(도전 과제)</li>
        <li>설정 (화면 흔들림, 시간 제한, 소리 크기 등)</li>
      </ul>
      <p>
        브라우저의 사이트 데이터(쿠키 및 사이트 데이터)를 지우면 이 정보도 함께
        삭제됩니다.
      </p>

      <h2>3. 광고와 쿠키</h2>
      <p>
        사이트는 운영 비용을 위해 일부 글 페이지에 Google 애드센스 광고를
        게재합니다. 메인 페이지, 게임 화면, 개인정보 관련 페이지에는 광고를 넣지
        않습니다.
      </p>
      <ul>
        <li>
          Google을 포함한 제3자 광고 업체는 쿠키를 사용해 이용자의 이전 방문 기록을
          바탕으로 광고를 게재할 수 있습니다.
        </li>
        <li>
          Google은 광고 쿠키를 사용해 이용자가 이 사이트와 다른 사이트를 방문한 기록을
          바탕으로 이용자에게 광고를 보여줄 수 있습니다.
        </li>
        <li>
          이용자는{" "}
          <a href="https://adssettings.google.com" target="_blank" rel="noopener noreferrer">
            Google 광고 설정
          </a>
          (https://adssettings.google.com)에서 맞춤 광고를 끌 수 있습니다.
        </li>
        <li>
          또한{" "}
          <a href="https://www.aboutads.info" target="_blank" rel="noopener noreferrer">
            www.aboutads.info
          </a>
          에서 제3자 업체의 맞춤 광고 쿠키를 끌 수 있습니다.
        </li>
      </ul>
      <p>
        광고 업체가 쿠키로 처리하는 정보는 각 업체의 개인정보처리방침을 따르며,
        Google의 광고 관련 내용은{" "}
        <a href="https://policies.google.com/technologies/ads" target="_blank" rel="noopener noreferrer">
          Google 광고 정책 안내
        </a>
        에서 확인할 수 있습니다.
      </p>

      <h2>4. Google 애널리틱스</h2>
      <p>
        이 사이트는 Google 애널리틱스를 사용해 방문과 게임 이용에 관한 익명
        통계(방문한 페이지, 게임 진행 단계, 엔딩 등)를 수집합니다. 개인을 식별할
        수 있는 정보는 수집하지 않습니다. 브라우저 설정이나 Google 애널리틱스
        차단 부가기능(
        <a href="https://tools.google.com/dlpage/gaoptout" target="_blank" rel="noopener noreferrer">
          https://tools.google.com/dlpage/gaoptout
        </a>
        )으로 수집을 거부할 수 있습니다.
      </p>

      <h2>5. 자동으로 남는 접속 기록</h2>
      <p>
        사이트를 운영하는 호스팅 서비스가 보안과 안정적인 운영을 위해 IP 주소,
        접속 시간, 브라우저 정보 같은 접속 기록을 자동으로 남길 수 있습니다.
        운영자는 이 기록을 따로 수집하거나 다른 목적으로 이용하지 않습니다.
      </p>

      <h2>6. 이용자의 권리</h2>
      <p>
        개인정보와 관련한 문의, 열람·정정·삭제 요청은 아래 개인정보
        보호책임자에게 메일로 보내 주시면 지체 없이 처리하겠습니다.
      </p>

      <h2>7. 개인정보 보호책임자와 문의처</h2>
      <ul>
        <li>성명: {creator.name}</li>
        <li>
          메일: <a href={`mailto:${creator.email}`}>{creator.email}</a>
        </li>
      </ul>

      <h2>8. 방침의 변경</h2>
      <p>
        이 방침이 바뀌면 시행일과 함께 이 페이지에 알립니다. 이전 방침의 시행일은
        2026년 11월 16일입니다.
      </p>
    </>
  );
}
