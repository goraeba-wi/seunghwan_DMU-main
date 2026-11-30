// Z-DAY · 하루 카드 (집 · 길 · 거처), 강행군, 카드 일정
// (일반 script 태그로 index.html 의 순서대로 로드. 최상위 const · function 은 모든 파일이 함께 씀)
'use strict';

/* ---------- 하루 카드 (이야기 장면이 없는 날) ----------
 *  카드 한 장 = 하루 (일정의 days 가 2 이상이면 "이틀이 흘렀다" 처럼 표시하고 그만큼 날짜가 지남)
 *  카드 속성: id, rare(희귀: 뽑힐 확률 약 10%), when(조건이 맞을 때만 후보), text(두세 줄), choices(2개)
 *             image · imageFocus(장면에 맞는 사진 키, 없으면 덱 사진)
 *  선택지 속성: text, effects, enabledIf + disabledText, addItem,
 *               result(결과 문구) log(일지 한 줄, 없으면 result 를 씀)
 *               roll: { stat, target, success: { effects, result, log, addItem }, fail: { ... } }
 *                 성공 확률 = 50% + (능력치 - target) × 2% (15% ~ 85%)
 *                 fail.game: 판정에 실패해 위험을 만나면 미니게임으로 이어짐 (playCardGame)
 *                   { type, stat, intro, image(장면 사진 키), fallback, success: { effects, result }, fail: { ... } }
 *                   ⚙️ 시간 제한 끄기면 미니게임 없이 fail 의 effects · result 그대로
 *  결과 문구: 두세 문장. 무엇을 보고 듣고 느꼈는지, 그 뒤에 남은 것까지 ("간신히 · 무사히 · 다행히" 로 정리하지 않기)
 */
const ROLL = { base: 0.5, perPoint: 0.02, min: 0.15, max: 0.85, waitMs: 1300 };
// 판정 확률 보정 (js/survival.js chanceMods): 확률 %p 를 소수로
const CHANCE_MODS = { wounded: -0.15, weak: -0.1, weakAt: 40, hungry: -0.05, fear: -0.1, item: 0.1 };
const RARE_CHANCE = 0.1; // 한 장 뽑을 때 희귀 카드가 나올 확률 (희귀 후보가 있을 때)

const CARD_DECKS = {
  home:   { label: '집',   image: 'door',  imageFocus: '50% 45%', place: 'home',    mood: 'unease' },
  road:   { label: '길',   image: 'escape', place: 'street', mood: 'chase' },
  group:  { label: '거처', image: 'store', place: 'store',   mood: 'warm' },
  solo:   { label: '거처', image: 'cough', place: 'hideout', mood: 'lonely' },
};

const CARDS = [
  // ---------- 길 카드: 경로 전용 (routes: subway 선로 · road 큰길 · roof 옥상. 없으면 큰길) ----------
  {
    id: 'transfer', deck: 'road', routes: ['subway'], image: 'station',
    text: ['환승 통로의 멈춘 에스컬레이터.', '위쪽에서 발을 끄는 소리가 내려온다.'],
    choices: [
      {
        text: '에스컬레이터를 뛰어오른다',
        roll: {
          stat: 'stamina', target: 50,
          success: { effects: { mind: 5 }, result: '숨이 턱까지 차도록 계단을 올랐다. 소리는 반대편 승강장 쪽이었다. 출구 표지판에 체육관 방향 화살표가 붙어 있었다.' },
          fail: { effects: { health: -10 }, result: '중간에 발을 헛디뎌 정강이를 찧었다. 위쪽의 소리가 멈췄다. 숨을 참고 다시 아래로 내려왔다.' },
        },
      },
      { text: '선로로 돌아가 다음 역까지 걷는다', effects: { health: -5, mind: -5 }, result: '레일 사이를 한 시간 넘게 걸었다. 불빛 밖은 끝없이 깜깜했다. 다음 역 계단 앞에서야 숨을 크게 쉬었다.' },
    ],
  },
  {
    id: 'waterTank', deck: 'road', routes: ['roof'], image: 'tent',
    text: ['옥상 물탱크 옆에 빗물 받는 통이 있다.', '뚜껑 틈으로 낙엽이 떠 있다.'],
    choices: [
      { text: '끓여서 마신다', effects: { supply: 8, mind: 3 }, result: '깡통에 물을 담아 끓였다. 흙냄새가 났지만 목이 풀렸다. 남은 물은 페트병 두 개에 나눠 담았다.' },
      { text: '건드리지 않는다', effects: { health: -3 }, result: '혹시 몰라 손대지 않았다. 입술이 갈라진 채 다음 건물로 판자를 놓았다.' },
    ],
  },
  // ---------- 집 카드 ----------
  {
    id: 'delivery', deck: 'home', image: 'door', imageFocus: '50% 45%',
    text: ['휴대폰에 \'주문하신 치킨이 배달 중입니다\' 알림이 떴다.', '사흘 전 주문이다.'],
    choices: [
      {
        text: '문을 열고 확인한다', recall: '사흘 전 시킨 치킨을 확인하러 문을 열었다.', setsFlag: 'openedDelivery',
        roll: {
          stat: 'luck', target: 50,
          success: { effects: { supply: 15 }, result: '현관 앞에 식어 빠진 치킨 상자가 놓여 있었다. 상자 위에 배달 기사의 헬멧이 얹혀 있었다. 기사는 어디에도 없었다.' },
          fail: {
            effects: { health: -15, mind: -8 },
            result: '복도에 서 있던 건 배달 기사가 아니었다. 고개가 한쪽으로 꺾인 채 이쪽을 보고 있었다. 문을 닫고 걸쇠를 건 뒤에도 손이 멈추지 않고 떨렸다.',
            game: {
              type: 'mash', stat: 'stamina', image: 'zombie', intro: '문틈으로 손이 들어왔다! 빠르게 연타해 뿌리쳐라',
              fallback: { stat: '체력', min: 55 },
              success: { effects: { mind: -8 }, result: '문틈으로 들어온 손을 밀어내고 문을 걸어 잠갔다. 복도 쪽에서 손톱 긁는 소리가 오래 이어졌다.' },
              fail: { effects: { health: -15, mind: -10 }, result: '팔을 붙잡혔다가 겨우 뿌리쳤다. 문을 잠그고 나서야 손등이 찢어진 걸 알았다.' },
            },
          },
        },
      },
      { text: '무시한다', effects: { mind: -5 }, result: '밤새 치킨 냄새가 나는 것 같았다. 현관에 코를 대 보면 쇠 냄새뿐이었다. 환청인 걸 알면서도 세 번이나 일어났다.' },
    ],
  },
  {
    id: 'leak', deck: 'home', image: 'chat',
    text: ['윗집 천장에서 물이 샌다.', '깨끗한지는 모르겠다.'],
    choices: [
      { text: '양동이로 받아 끓인다', effects: { supply: 10, mind: -3 }, result: '양동이에 물 떨어지는 소리를 밤새 들었다. 끓인 물에서 쇠 맛이 났다. 그래도 한 컵을 비우자 목이 덜 탔다.' },
      { text: '천장을 막는다', effects: { health: -5, mind: 5 }, result: '의자 위에서 테이프를 감다가 손바닥을 베었다. 피가 천장의 누런 물자국 위로 번졌다. 물소리가 멎자 그제야 숨이 내려갔다.' },
    ],
  },
  {
    id: 'barter', deck: 'home', image: 'chat', when: { not: { flags: ['lost1401'] } }, // 첫 습격에서 박 씨 아저씨를 잃었으면 나오지 않음
    text: ['단톡방에 박 씨 아저씨가 글을 올렸다.', '"약이랑 먹을 거 바꾸실 분."'],
    // 단톡방을 나갔으면 현관 쪽지로
    variants: [{ when: { flags: ['leftChat'] }, text: ['현관문 아래로 쪽지가 들어왔다. 박 씨 아저씨의 글씨다.', '"약이랑 먹을 거 바꾸실 분. 단톡방에 안 보이셔서요."'] }],
    choices: [
      {
        text: '먹을 것을 내준다', setsFlag: 'neighborBond', effects: { supply: -10 }, addItem: 'firstAid',
        enabledIf: { atLeast: { supply: 10 } }, disabledText: '내줄 먹을 게 없다',
        result: '문틈으로 통조림을 내밀었다. 주름진 손이 구급상자를 밀어 넣고 말없이 문을 닫았다. 복도에 마른기침 소리가 오래 맴돌았다.',
      },
      { text: '답하지 않는다', effects: { coop: -5 }, result: '단톡방에 읽음 표시만 하나 늘었다. 한 시간 뒤 아저씨가 \'괜찮습니다\'라고 썼다. 그 뒤로 1401호의 글은 올라오지 않았다.' },
    ],
  },
  {
    id: 'lastNews', deck: 'home', image: 'chat', when: { not: { flags: ['lateStart'] } }, // 정전 전 (11월 7일 낮)만
    text: ['정전 직전, TV가 마지막 뉴스를 내보낸다.'],
    choices: [
      { text: '끝까지 본다', effects: { mind: -8, judgment: 5 }, result: '앵커가 원고를 내려놓고 울기 시작했다. 화면 아래로 대피소 목록이 끝없이 흘러갔다. 우리 동네 이름은 끝내 나오지 않았다.' },
      { text: '끈다', effects: { mind: 5 }, result: '검은 화면에 내 얼굴이 비쳤다. 냉장고 모터 소리마저 멎자 집이 처음 보는 곳처럼 조용했다. 그 조용함이 싫지 않았다.' },
    ],
  },
  {
    id: 'lettuce', deck: 'home', image: 'robbed',
    text: ['베란다에 상추 화분 세 개가 남아 있다.'],
    choices: [
      { text: '뜯어 먹는다', effects: { supply: 6 }, result: '흙을 털고 상추 세 포기를 뜯었다. 소금도 없이 씹었는데 풀 냄새가 입안에 오래 남았다. 베란다에는 빈 화분 세 개만 나란히 남았다.' },
      { text: '물을 주며 키운다', effects: { mind: 8 }, result: '마실 물을 조금 덜어 화분에 부었다. 다음 날 아침, 새 잎 하나가 손톱만큼 올라와 있었다. 그걸 보려고 아침마다 베란다에 나갔다.' },
    ],
  },
  {
    id: 'knock', deck: 'home', image: 'door', imageFocus: '50% 45%', rare: true,
    text: ['새벽, 벽 너머에서 소리가 난다.', '똑똑똑, 쉬고, 똑똑.'],
    choices: [
      { text: '같은 박자로 답한다', setsFlag: 'neighborBond', effects: { mind: 12, coop: 5 }, result: '똑똑똑, 쉬고, 똑똑. 잠시 뒤 벽 너머에서 같은 박자가 돌아왔다. 옆집에도 누군가 살아서, 나처럼 벽에 귀를 대고 있다.' },
      { text: '숨죽인다', effects: { mind: -5 }, result: '소리는 새벽녘에야 멎었다. 그 뒤로는 벽 쪽으로 돌아눕지 못했다. 다음 날 밤에는 아무 소리도 나지 않았다.' },
    ],
  },
  {
    id: 'fridge', deck: 'home', image: 'robbed', when: { flags: ['lateStart'] }, // 정전 뒤 (이틀 더 버틴 날)만
    text: ['정전 이튿날. 냉장고 냄새가 심상치 않다.'],
    choices: [
      { text: '상한 걸 버린다', effects: { supply: -5, health: 5 }, result: '냉장고를 비우는 동안 숨을 참았다. 봉지를 세 겹으로 묶어 베란다 구석에 내놓았다. 아까운 마음보다 속이 편한 쪽이 더 컸다.' },
      {
        text: '아까워서 먹는다', effects: { supply: 6 },
        roll: {
          stat: 'luck', target: 45,
          success: { result: '시큼한 맛을 물로 꾹꾹 눌러 삼켰다. 밤새 배 속이 꾸르륵거렸지만 아침에는 멀쩡했다. 다음부터는 냄새부터 맡아 보기로 했다.' },
          fail: { effects: { health: -18 }, result: '한 시간쯤 지나 식은땀이 났다. 밤새 화장실 바닥에 누워 배를 움켜쥐었다. 아침이 되자 입술이 하얗게 말라 있었다.', log: '상한 반찬을 먹었다. 밤새 배가 아팠다.' },
        },
      },
    ],
  },
  {
    id: 'catCry', deck: 'home', image: 'door', imageFocus: '50% 45%', when: { items: ['cat'] },
    text: ['고양이가 밤새 현관을 보며 운다.'],
    choices: [
      { text: '안아 준다', effects: { mind: 10 }, result: '품에 안자 울음이 그르렁 소리로 바뀌었다. 작은 심장이 빠르게 뛰다가 조금씩 느려졌다. 그 박자를 세다가 잠들었다.' },
      { text: '이불로 덮어 조용히 시킨다', effects: { mind: -3, calm: 5 }, result: '이불 밑에서 고양이가 몇 번 버둥대다 조용해졌다. 현관 너머로 무언가 끌리는 소리가 지나갔다. 고양이가 무엇을 보고 울었는지는 끝내 알 수 없었다.' },
    ],
  },

  // ---------- 길 카드 ----------
  {
    id: 'mart', deck: 'road', image: 'store',
    text: ['셔터가 반쯤 열린 동네 슈퍼.'],
    choices: [
      {
        text: '들어간다',
        roll: {
          stat: 'luck', target: 50,
          success: { effects: { supply: 15 }, result: '선반 아래에 컵라면 한 상자가 깔려 있었다. 계산대 위로 영수증이 길게 늘어져 있었다. 마지막 손님이 무엇을 샀는지는 읽지 않았다.' },
          fail: {
            effects: { health: -18 },
            result: '어둠 속 선반 뒤에서 무언가 일어섰다. 쓰러진 진열대가 정강이를 찍었다. 셔터 밑으로 기어 나온 뒤에야 다리에서 피가 흐르는 걸 알았다.',
            log: '동네 슈퍼에 들어갔다. 선반 뒤에 누가 있었다.',
            game: {
              type: 'hold', stat: 'calm', intro: '선반 뒤에 무언가 있다. 숨을 죽여라! 꾹 누르고 버텨라',
              fallback: { stat: '침착', min: 50 },
              success: { result: '선반 뒤에서 무언가 지나갈 때까지 숨을 참았다. 빈손으로 빠져나왔다.' },
              fail: { effects: { health: -15 }, result: '들켰다. 진열대를 넘어뜨리고 뒷문으로 도망쳤다.' },
            },
          },
        },
      },
      { text: '지나친다', effects: { mind: -3 }, result: '돌아보니 셔터 안이 깜깜했다. 안에 무엇이 있었는지는 모른다. 그 모른다는 것이 한동안 발목을 붙잡았다.' },
    ],
  },
  {
    id: 'alarm', deck: 'road',
    text: ['옆 차의 경보가 갑자기 울린다.'],
    choices: [
      { text: '반대쪽으로 뛴다', effects: { health: -8 }, result: '경보를 등지고 숨이 넘어가도록 뛰었다. 연석에 걸려 무릎이 까졌다. 경보가 멎은 뒤에도 귀가 웅웅 울렸다.' },
      {
        text: '차 밑으로 숨는다',
        roll: {
          stat: 'calm', target: 50,
          success: { effects: { mind: 5 }, result: '기름 냄새 나는 차 밑에서 숨을 참았다. 끌리는 발소리 여럿이 바로 옆을 지나갔다. 소리가 사라진 뒤에도 백까지 세고 나서야 기어 나왔다.' },
          fail: {
            effects: { health: -15, mind: -5 },
            result: '숨소리가 새어 나갔다. 차 밑으로 회색 손이 들어와 발목을 더듬었다. 반대편으로 굴러 나와 뛰는 동안 등 뒤에서 차가 흔들렸다.',
            game: {
              type: 'run', stat: 'stamina', goalLabel: '🏃 골목까지', intro: '들켰다! 좌우 버튼을 번갈아 눌러 달려라',
              fallback: { stat: '체력', min: 50 },
              success: { result: '경보 소리를 향해 좀비들이 모여들었다. 하나같이 고개가 꺾여 있었다. 그 틈에 골목으로 빠져나왔다.' },
              fail: { effects: { health: -15 }, result: '발이 걸려 넘어졌다. 다친 다리를 끌고 담장 밑까지 기어가 숨었다.' },
            },
          },
        },
      },
    ],
  },
  {
    id: 'pharmacy', deck: 'road',
    text: ['셔터가 내려진 약국.', '자물쇠는 녹슬었다.'],
    choices: [
      {
        text: '셔터를 비틀어 연다',
        roll: {
          stat: 'stamina', target: 55,
          success: { addItem: 'firstAid', result: '녹슨 셔터가 비명 같은 소리를 내며 들렸다. 텅 빈 진열대 구석에 구급상자 하나가 남아 있었다. 누가 일부러 두고 간 것처럼 반듯했다.' },
          fail: { effects: { health: -8 }, result: '셔터는 꿈쩍도 하지 않았다. 녹슨 날에 손바닥이 찢어졌다. 붕대 대신 양말을 감고 걸었다.' },
        },
      },
      { text: '포기한다', result: '약국 간판을 한 번 돌아보았다. 유리문에 \'잠시 외출 중\'이라는 쪽지가 붙어 있었다. 약사는 돌아오지 않을 것이다.' },
    ],
  },
  {
    id: 'graffiti', deck: 'road', routes: ['road', 'subway', 'roof'],
    text: ['벽에 붉은 글씨가 있다.', '\'체육관 → 3km 살아 있음\''],
    choices: [
      { text: '화살표를 따라간다', effects: { mind: 8 }, result: '골목을 돌 때마다 같은 붉은 화살표가 나타났다. 누군가 먼저 이 길을 지나갔다. 그것만으로 다리에 힘이 들어갔다.' },
      { text: '함정일 수 있다, 돌아간다', effects: { judgment: 5, health: -5 }, result: '화살표를 등지고 골목 세 개를 돌아갔다. 다리가 납덩이처럼 무거웠다. 누구 손인지 모를 글씨를 따라가는 것보다는 나았다.' },
    ],
  },
  {
    id: 'dog', deck: 'road', routes: ['road', 'subway'],
    text: ['목줄을 단 개가 꼬리를 흔들며 따라온다.'],
    choices: [
      { text: '데려간다', recall: '따라오던 개 콩이를 데려갔다.', setsFlag: 'kongi', effects: { mind: 10, supply: -5 }, result: '먹을 것을 조금 덜어 주자 개가 그릇 바닥까지 핥았다. 밤에는 내 발치에 몸을 말고 잤다. 목줄에 적힌 이름은 \'콩이\'였다.' },
      { text: '쫓아 보낸다', effects: { mind: -8 }, result: '돌을 던지는 시늉을 하자 개가 멈춰 섰다. 모퉁이를 돌 때까지 낑낑대는 소리가 따라왔다. 그 소리가 밤까지 귀에 남았다.' },
    ],
  },
  {
    id: 'shower', deck: 'road', routes: ['road', 'roof'],
    text: ['갑자기 비가 쏟아진다.'],
    choices: [
      { text: '빗물을 받는다', effects: { supply: 10, health: -8 }, result: '빗물로 물통을 다 채웠다. 젖은 옷이 마르지 않아 밤새 이가 덜덜 떨렸다. 새벽에는 이마가 뜨거웠다.' },
      { text: '처마 밑에서 쉰다', effects: { health: 5, supply: -3 }, result: '처마 밑 벽에 등을 붙이고 앉았다. 빗소리가 다른 소리를 모두 덮어 주었다. 오랜만에 꿈도 없이 깊이 잤다.' },
    ],
  },
  {
    id: 'swing', deck: 'road', rare: true,
    text: ['아무도 없는 놀이터.', '그네가 혼자 흔들린다.'],
    choices: [
      {
        text: '다가간다',
        roll: {
          stat: 'luck', target: 50,
          success: { effects: { mind: 8 }, result: '그네 위에 고양이 한 마리가 웅크리고 있었다. 고양이는 나를 한참 보다가 하품을 했다. 놀이터를 나서며 며칠 만에 웃었다.' },
          fail: { effects: { mind: -10 }, result: '가까이 가자 그네가 멈췄다. 바람도 없었고 아무도 없었다. 모래 위의 작은 발자국이 그네 앞에서 끊겨 있었다.' },
        },
      },
      { text: '돌아간다', effects: { mind: -3 }, result: '뒤에서 그네 삐걱거리는 소리가 따라왔다. 골목을 두 번 꺾었는데도 들렸다. 소리가 멎은 건 해가 진 뒤였다.' },
    ],
  },
  {
    id: 'bus', deck: 'road',
    text: ['문이 열린 채 서 있는 시내버스.'],
    choices: [
      {
        text: '버스에서 밤을 보낸다', effects: { health: 10 },
        roll: {
          stat: 'luck', target: 45,
          success: { result: '맨 뒷좌석에 누워 아침까지 잤다. 눈을 뜨니 창밖에 안개가 내려앉아 있었다. 손잡이들이 흔들림 없이 가만히 매달려 있었다.' },
          fail: {
            effects: { mind: -10 },
            result: '밤새 창문을 긁는 소리가 났다. 좌석 사이에 웅크려 귀를 막았지만 손톱 소리는 손바닥을 뚫고 들어왔다. 아침에 보니 유리에 하얀 줄이 수십 개 나 있었다.',
            game: {
              type: 'hold', stat: 'calm', intro: '창밖에 무언가 있다. 숨을 죽여라! 꾹 누르고 버텨라',
              fallback: { stat: '침착', min: 50 },
              success: { result: '좌석 사이에 웅크려 숨을 참았다. 창문을 긁던 소리가 버스 앞쪽으로 옮겨 가더니 멀어졌다. 아침에 보니 유리에 하얀 줄이 수십 개 나 있었다.' },
              fail: { effects: { mind: -10 }, result: '숨을 들이켜는 소리에 긁는 소리가 멈췄다. 창마다 손바닥이 하나씩 붙었다. 해가 뜰 때까지 눈을 감지 못했다.' },
            },
          },
        },
      },
      { text: '계속 걷는다', effects: { health: -8 }, result: '밤새 걸었다. 운동화 안에서 물집이 터졌다. 동이 틀 무렵엔 발이 내 발 같지 않았다.' },
    ],
  },

  // ---------- 거처 카드: 무리 (joinedGroup) ----------
  {
    id: 'ration', deck: 'group',
    text: ['오늘은 내가 배급 당번이다.'],
    choices: [
      { text: '똑같이 나눈다', effects: { coop: 5, mind: 5 }, result: '모두에게 숟가락으로 한 번씩, 같은 양을 떠 주었다. 아무도 불평하지 않았다. 마지막에 받은 꼬마가 고개를 꾸벅 숙였다.' },
      {
        text: '몰래 하나 더 챙긴다', effects: { supply: 8 },
        roll: {
          stat: 'luck', target: 50,
          success: { result: '통조림 하나를 소매 안으로 밀어 넣었다. 아무도 눈치채지 못했다. 밤새 그 무게가 팔에 느껴졌다.' },
          fail: { effects: { coop: -10, mind: -8 }, result: '강 사장이 말없이 내 가방을 봤다. 아무 말도 하지 않아서 더 오래 남았다. 그날 저녁 내 옆자리는 비어 있었다.' },
        },
      },
    ],
  },
  {
    id: 'birthday', deck: 'group',
    text: ['누군가 통조림에 초를 꽂았다.', '강 사장 생일이란다.'],
    choices: [
      { text: '노래를 부른다', effects: { mind: 12 }, result: '목소리를 낮춰 생일 노래를 불렀다. 강 사장이 처음으로 웃었다.' },
      { text: '창가에서 경계를 선다', effects: { judgment: 5 }, result: '창가에서 어두운 거리를 지켰다. 등 뒤로 작은 노랫소리와 박수가 들렸다. 거리에서는 아무것도 움직이지 않았다.' },
    ],
  },
  {
    id: 'generator', deck: 'group',
    text: ['창고 구석에 녹슨 발전기가 있다.'],
    choices: [
      {
        text: '고쳐 본다',
        roll: {
          stat: 'judgment', target: 55,
          success: { effects: { mind: 10 }, result: '시동 줄을 몇 번 당기자 발전기가 기침하듯 돌기 시작했다. 형광등이 깜빡이다 켜졌다. 누군가 박수를 쳤고, 몇 사람은 울었다.' },
          fail: { effects: { health: -8 }, result: '전선을 잇는 순간 불꽃이 튀었다. 손등에 동전만 한 화상이 남았다. 창고에는 탄 냄새만 오래 떠돌았다.' },
        },
      },
      { text: '그냥 둔다', result: '발전기는 구석에서 계속 녹슬었다. 밤마다 그 앞을 지나며 한 번씩 쳐다봤다. 아무도 다시 말을 꺼내지 않았다.' },
    ],
  },
  {
    id: 'supplyRun', deck: 'group',
    text: ['강 사장이 사람을 모은다.', '"두 블록 건너 대형마트, 아직 안 털렸대."'],
    choices: [
      {
        text: '따라간다',
        roll: {
          stat: 'stamina', target: 55,
          success: { effects: { supply: 20 }, result: '카트 두 대를 가득 채워 돌아왔다. 바퀴 소리가 거리에 너무 크게 울려 내내 뒤를 돌아봤다. 문이 닫히고 나서야 다들 웃었다.' },
          fail: {
            effects: { health: -23 },
            result: '마트 주차장에서 좀비들이 쏟아져 나왔다. 카트를 버리고 거처까지 뛰다가 넘어져 정강이가 아스팔트에 쓸렸다. 누군가 내 팔을 붙잡아 끌었다. 주차장에 쏟아진 통조림을 주우러 돌아간 사람은 없었다.',
            game: {
              type: 'run', stat: 'stamina', goalLabel: '🚪 거처 문까지', intro: '마트 주차장에서 좀비들이 쏟아진다! 좌우 버튼을 번갈아 눌러 달려라',
              fallback: { stat: '체력', min: 55 },
              success: { result: '마트 주차장에서 좀비들이 쏟아져 나왔다. 찢어진 출근복 차림으로 발을 끌며 다가왔다. 카트를 버리고 거처까지 뛰었다. 숨이 끊어질 것 같을 때 거처 문이 열렸다.' },
              fail: { effects: { health: -23 }, result: '마트 주차장에서 좀비들이 쏟아져 나왔다. 카트를 버리고 거처까지 뛰다가 넘어져 손바닥이 다 까졌다. 누군가 팔을 붙잡아 끌지 않았다면 일어나지 못했을 것이다.' },
            },
          },
        },
      },
      { text: '남는다', effects: { mind: -5 }, result: '창가에서 일행을 기다렸다. 해 질 무렵 돌아온 사람은 떠난 사람보다 한 명 적었다. 아무도 그 이름을 입에 올리지 않았다.' },
    ],
  },
  // ---------- 거처 카드: 둘만 ----------
  {
    id: 'vending', deck: 'solo',
    text: ['사무실 복도 끝에 자판기가 있다.'],
    choices: [
      {
        text: '부순다',
        roll: {
          stat: 'stamina', target: 50,
          success: { effects: { supply: 12 }, result: '의자로 내리치자 유리가 깨지고 음료와 과자가 쏟아졌다. 민재가 과자 봉지를 품에 안고 웃었다. 깨지는 소리가 복도 끝까지 오래 울렸다.' },
          fail: {
            effects: { health: -8, mind: -5 },
            result: '소리가 너무 컸다. 아래층에서 무언가 계단을 오르는 소리가 났다. 불을 끄고 책상 밑에서 아침을 기다리는 동안 깨진 유리에 팔이 베였다.',
            game: {
              type: 'hold', stat: 'calm', intro: '계단을 오르는 소리. 숨을 죽여라! 꾹 누르고 버텨라',
              fallback: { stat: '침착', min: 50 },
              success: { effects: { mind: -5 }, result: '아래층에서 계단을 오르는 소리가 났다. 불을 끄고 책상 밑에서 숨을 참았다. 발소리는 문 앞에서 한참 서성이다 내려갔다.' },
              fail: { effects: { health: -8, mind: -5 }, result: '숨소리가 새어 나갔다. 문이 덜컹거렸고 민재와 함께 책상을 밀어 막았다. 깨진 유리에 팔이 베인 건 아침에야 알았다.' },
            },
          },
        },
      },
      { text: '참는다', effects: { mind: -3 }, result: '자판기 불빛을 보며 잠들었다. 유리 너머 초코바 포장지가 꿈에 나왔다. 일어나니 배가 더 고팠다.' },
    ],
  },
  {
    id: 'mimic', deck: 'solo',
    text: ['민재가 갑자기 회사 팀장님 성대모사를 한다.'],
    choices: [
      { text: '웃어 준다', recall: '민재의 팀장님 성대모사에 웃어 줬다.', effects: { mind: 10 }, rel: { minjae: 1 }, result: '민재가 팀장님 말투로 "이건 내일까지 되죠?"라고 했다. 배가 아플 때까지 웃었다. 얼마 만에 웃었는지 모르겠다.' },
      { text: '조용히 하라고 한다', effects: { calm: 5, coop: -5 }, result: '민재가 머쓱하게 입을 다물었다. 사무실이 다시 조용해졌다. 둘 다 그 조용함을 오래 견뎠다.' },
    ],
  },
  // ---------- 거처 카드: 공통 ----------
  {
    id: 'photo', deck: 'common', when: { not: { flags: ['leftFriend'] } },
    text: ['민재가 지갑에서 가족사진을 꺼냈다.', '딸은 아내와 대전 처가에 있다고 했다. 사태 날 아침 이후로 연락이 없다.'],
    choices: [
      { text: '이야기를 들어 준다', recall: '민재의 가족사진 이야기를 들어 줬다.', effects: { mind: 8, coop: 5 }, rel: { minjae: 1 }, setsFlag: 'heardPhoto', result: '민재의 딸은 일곱 살이라고 했다. 사진 속 아이는 앞니가 하나 빠져 있었다. 민재는 사진을 지갑에 넣고 그 위를 손바닥으로 꾹 눌렀다.' },
      { text: '먼저 잠든다', effects: { health: 5 }, result: '등을 돌리고 눈을 감았다. 꿈도 꾸지 않고 잤다. 아침에 보니 민재는 사진을 쥔 채 잠들어 있었다.' },
    ],
  },
  {
    id: 'radioVoice', deck: 'common', rare: true, when: { items: ['radio'] }, // 라디오가 있어야 들림
    text: ['라디오에서 잡음 섞인 목소리가 들린다.', '"…여기는 부산…"'],
    choices: [
      { text: '답신을 보낸다', setsFlag: 'knowsBoat', recall: '라디오에 "여기 사람 있다"고 세 번 말했다.', effects: { mind: 10 }, result: '엄마 목소리일 리 없다. 그래도 한참을 귀에 대고 있었다. 송신 버튼을 누르고 "여기 사람 있다"고 세 번 말했다. 한참 뒤 잡음 사이로 대답이 돌아왔다. "…한강 ○○ 선착장, 18일 정오, 부산행 마지막 배…"' },
      { text: '끈다', result: '엄마 목소리일 리 없다. 그래도 한참을 귀에 대고 있었다. 잡음이 끊기자 방이 더 조용해졌다. 꺼지기 직전의 \'부산\'이라는 말이 귀에 남았다. 그 두 글자를 밤새 되뇌었다.' },
    ],
  },
];

// 떠날 결심에서 이틀 더 버티면, 길 카드 1장 대신 강행군 (⑥ 바로 앞)
const MARCH = {
  day: 8, deck: 'road', title: '🥾 강행군',
  text: '쉬지 않고 걸었다. 발바닥이 터졌다.',
  effects: { health: -12 },
};

// 카드 일정. after: 이 장면 뒤에 들어감 (s4 = 상황 ④, decision = 떠날 결심, s6 뒤는 이벤트 다음)
//  deck: home | road | shelter(joinedGroup 이면 무리+공통, 아니면 둘만+공통)
//  days: 이 카드로 지나가는 날 수 (2 이상이면 "이틀이 흘렀다")
//  when: 조건이 맞을 때만 (lateStart 분기)
const CARD_SCHEDULE = [
  { after: 's4', deck: 'home', day: 4 },
  { after: 'decision', deck: 'home', day: 5, when: { flags: ['lateStart'] } },
  { after: 's5', deck: 'road', day: 6, when: { flags: ['destRiver'], not: { flags: ['lateStart'] } } }, // 체육관은 할 일 있는 날 4일 (짧고 선명하게)
  { after: 's5', deck: 'road', day: 7 },
  { after: 's5', kind: 'march', day: 8, when: { flags: ['lateStart'] } },
  { after: 's6', deck: 'shelter', day: 11, days: 4 },
  { after: 's7', deck: 'shelter', day: 19, days: 3 },
];
const DAYS_PASSED = { 2: '이틀이 흘렀다', 3: '사흘이 흘렀다', 4: '나흘이 흘렀다', 5: '닷새가 흘렀다' };

// 빈 놀이터: 집에 두고 온 고양이(catLeft)면 성공 결과가 바뀜
(() => {
  const c = CARDS.find((x) => x.id === 'swing').choices.find((x) => x.text === '다가간다');
  c.variants = [{
    when: { flags: ['catLeft'] },
    roll: { ...c.roll, success: { ...c.roll.success, result: '그네 위에 고양이가 웅크리고 있었다. 우리 집 고양이였다. 이름을 부르자 귀를 쫑긋하더니 골목으로 사라졌다.' } },
  }];
})();
