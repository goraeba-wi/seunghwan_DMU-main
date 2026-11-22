import Link from "next/link";
import { articles, series } from "../../site";

// 연재에 속한 글은 연재별로 묶고, 나머지는 한 편씩
const seriesOf = (a: (typeof articles)[number]) => (a as { series?: string }).series;
const singles = articles.filter((a) => !seriesOf(a));
import { DocEnd, DocHead, Photo, docMetadata } from "../ui";

export const metadata = docMetadata("/articles", "/z-day/scenes/day20-gym.webp");

export default function ArticlesPage() {
  return (
    <article className="doc">
      <DocHead
        path="/articles"
        lead="게임을 하기 전이나 한 판을 마친 뒤에 천천히 읽을 수 있는 글을 모았다. 절반은 Z-DAY를 더 깊이 즐기기 위한 글이고, 절반은 게임 밖 현실의 재난에 대비하는 글이다."
      />

      <h2>이 목록에 대하여</h2>
      <p>
        Z-DAY는 좀비 사태가 터진 서울의 오래된 아파트에서 20일을 버티는 짧은 스토리 게임이다. 한 판은 10분 남짓이지만, 그 안에는
        짐 싸기, 식량과 정신력 관리, 이웃과 동료 사이의 선택, 네 갈래의 목적지와 20가지 엔딩이 들어 있다. 이곳의 글은 그 게임을 만든 사람이 직접
        썼다. 게임 이야기는 실제 게임에 들어 있는 규칙만 다루고, 재난 대비 글은 널리 알려진 기본 수칙만 쉬운 말로 옮겼다.
      </p>
      <p>
        게임 글은 처음 하는 사람도 읽을 수 있게 결말을 직접 말하지 않는다. 결정적인 조건은 접어 두었으니, 스스로 찾고 싶다면 펼치지
        않으면 된다. 재난 대비 글은 공식 기관의 안내를 대신하지 않는다. 실제 상황에서는 재난문자와 소방, 지자체, 관리사무소의 안내를
        먼저 따르고, 더 정확한 내용은 국민재난안전포털에서 확인하자.
      </p>

      <h2>글 목록</h2>
      <ul className="doc-articles">
        {singles.map((a) => (
          <li key={a.path}>
            <Link href={a.path}>
              <b>
                <span aria-hidden>{a.icon} </span>
                {a.title}
              </b>
              <span>{a.description}</span>
            </Link>
          </li>
        ))}
      </ul>

      {series.map((s) => {
        const eps = articles.filter((a) => seriesOf(a) === s.id);
        return (
          <section key={s.id} aria-labelledby={`series-${s.id}`}>
            <h2 id={`series-${s.id}`}>
              <span aria-hidden>{s.icon} </span>
              {s.title} <span className="doc-badge">{s.status}</span>
            </h2>
            <p>{s.description}</p>
            <ol className="doc-articles">
              {eps.map((a) => (
                <li key={a.path}>
                  <Link href={a.path}>
                    <b>{a.title}</b>
                    <span>{a.description}</span>
                  </Link>
                </li>
              ))}
            </ol>
          </section>
        );
      })}

      <Photo
        src="/z-day/scenes/day20-gym.webp"
        alt="골목 끝에 헬기 착륙장이 그려진 체육관이 보인다"
        caption="11월 23일 구조 헬기가 내려오는 체육관. 네 갈래의 목적지 가운데 하나다."
      />

      <h2>글마다 무엇을 다루나</h2>
      <h3>🏁 Z-DAY 엔딩 20개 가이드</h3>
      <p>
        체육관 헬기, 한강 구조선, 군 검문소, 남아서 지키는 길까지 네 갈래의 엔딩과 여섯 가지 사망 엔딩을 차례로 소개한다. 엔딩마다 어떤 분위기인지,
        도감의 별이 몇 개인지, 다음 판에서 무엇을 바꿔 보면 좋을지 힌트를 적었다. 결정적인 조건은 접기 안에 숨겨 두어서, 원하는 엔딩만
        골라 펼쳐 볼 수 있다.
      </p>
      <h3>🎯 20일을 버티는 생존 전략</h3>
      <p>
        15초 짐 싸기에서 무엇을 먼저 넣을지, 식량 막대가 깜빡일 때 어떻게 할지, 떠날 결심에서 오늘 떠나는 것과 이틀 더 버티는 것의
        차이, 정신력이 바닥나 패닉이 왔을 때의 위험, 미니게임마다 알아 두면 좋은 요령을 정리했다. 매번 일주일을 넘기지 못한다면 이 글부터
        읽어 보자.
      </p>
      <h3>💡 실제 정전·단수가 오면</h3>
      <p>
        게임 속 아파트처럼 전기와 물이 끊겼을 때 미리 준비해 둘 것, 정전과 단수 중에 할 일, 냉장고 음식을 다루는 기본, 고층 아파트에서
        특히 주의할 점을 다룬다. 확실하게 알려진 기본 수칙만 담았다.
      </p>
      <h3>🧯 아파트 화재 때 알아야 할 대피 요령</h3>
      <p>
        엘리베이터 대신 계단, 낮은 자세, 젖은 천처럼 널리 알려진 대피 수칙과, 밖으로 나갈 수 없을 때 쓸 수 있는 경량 칸막이와 대피
        공간, 평소에 확인해 둘 것을 정리했다.
      </p>
      <h3>🎬 Z-DAY 제작기 (연재 중)</h3>
      <p>
        게임을 만들면서 쓰는 연재다. 1편에서는 1분짜리 생존 테스트가 스토리 게임이 되어 온 과정, AI로 1인칭 장면 사진을 만들며 실패했던
        사례들, 시뮬레이터로 수백 판을 돌리며 생존 루프의 난이도를 맞추고 있는 이야기를 적었다. 다음 편이 나오면 이 목록에 이어서 붙인다.
      </p>

      <h2>어떤 순서로 읽으면 좋을까</h2>
      <p>
        아직 게임을 해 보지 않았다면 먼저 한 판을 해 보길 권한다. 아무 정보 없이 15초 짐 싸기를 해 보고, 어디에서 막혔는지 겪어 본
        뒤에 생존 전략을 읽으면 훨씬 와닿는다. 몇 판을 하고 나서 엔딩 도감에 물음표가 남아 있다면 엔딩 가이드를 펼쳐 보자. 게임이 어떻게
        만들어졌는지 궁금하다면 제작기를, 게임을 하다 &quot;우리 집 손전등은 어디 있지?&quot; 하는 생각이 들었다면 정전·단수와 아파트 화재
        글을 읽어 보자.
      </p>
      <p>
        새 글이 생기면 이 목록과 개발 일지에 함께 기록한다. 틀린 내용이나 더 다뤄 주었으면 하는 주제가 있다면 문의 페이지의 메일로
        알려 주면 고쳐 쓰겠다.
      </p>

      <DocEnd related={["/guide", "/survival-tips"]} />
    </article>
  );
}
