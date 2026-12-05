# Z-DAY translation glossary (ko → en / zh-Hans / ja)

Z-DAY is a text survival game. A zombie outbreak hits Seoul in November 2026. The player is alone on the 15th floor of an apartment block and has to last 20 days until rescue. The game reads like a survival journal: short, plain, past-tense sentences (Korean 반말 narration, e.g. "~했다"). Keep it terse in every language:
- **en:** short plain past tense ("Rain all night. I ate half a can.").
- **zh:** concise written Simplified Chinese with no filler ("下了一夜雨。吃了半个罐头。").
- **ja:** plain だ/である-style narration ("一晩中雨だった。缶詰を半分食べた。").

UI labels and buttons stay short, because they must fit mobile buttons. English especially should be compact ("Rest", "Explore", "Next"). Dialogue inside quotes stays spoken and natural. Spoken lines are casual, just like the Korean.

## Names (localize exactly like this)
| ko | en | zh | ja |
|---|---|---|---|
| 하린 / 하린이 (little girl) | Harin | 夏琳 | ハリン |
| 민재 (young man, office worker) | Minjae | 敏在 | ミンジェ |
| 박 씨 / 박 씨 아저씨 (neighbor) | Mr. Park | 朴大叔 | パクさん |
| 강 사장 (boat owner) | Boss Kang | 姜老板 | カン社長 |
| 콩이 (dog) | Kongi | 豆豆 | マメ |
| 고양이 (the cat companion) | the cat / Cat (as a name label) | 猫 | 猫 |
| 엄마 | Mom | 妈妈 (in texts: 妈) | 母さん |
| 1301호 / 1402호 | Unit 1301 | 1301室 | 1301号室 |
| 1301호 가족 | the family in 1301 | 1301室的一家 | 1301号室の家族 |
| 아주머니 / 아줌마 / 아저씨 (generic) | the woman / the man / ma'am | 阿姨 / 大叔 | おばさん / おじさん |

## Places and things
| ko | en | zh | ja |
|---|---|---|---|
| 한강 | Han River | 汉江 | 漢江 |
| 부산 | Busan | 釜山 | 釜山 |
| 선착장 | pier | 码头 | 船着き場 |
| 체육관 | gym | 体育馆 | 体育館 |
| 검문소 | checkpoint | 检查站 | 検問所 |
| 대피소 | shelter | 避难所 | 避難所 |
| 구조 헬기 / 헬기 | rescue helicopter / chopper | 救援直升机 / 直升机 | 救助ヘリ / ヘリ |
| 구조선 | rescue boat | 救援船 | 救助船 |
| 방호복 | hazmat suit(s) | 防护服 | 防護服 |
| 좀비 | zombie | 丧尸 | ゾンビ |
| 감염 | infection | 感染 | 感染 |
| 편의점 | convenience store | 便利店 | コンビニ |
| 빨래방 / 세탁소 | laundromat / dry cleaner | 自助洗衣店 / 洗衣店 | コインランドリー / クリーニング屋 |
| 15층 | 15th floor (labels: 15F) | 15楼 | 15階 |
| 옥상 | rooftop | 天台 | 屋上 |
| 비상계단 | emergency stairs | 安全楼梯 | 非常階段 |

## Stats and gauges (keep consistent)
| ko | en | zh | ja |
|---|---|---|---|
| 판단력 / 판단 | Judgment | 判断力 / 判断 | 判断力 / 判断 |
| 체력 | Stamina | 体力 | 体力 |
| 침착성 / 침착함 / 침착 | Calm | 冷静 | 冷静さ / 冷静 |
| 준비성 | Prep | 准备 | 準備 |
| 협동성 / 협동심 / 협동 | Teamwork | 协作 | 協調性 / 協調 |
| 운 | Luck | 运气 | 運 |
| 건강 | Health | 健康 | 体調 |
| 끼니 | Meals | 口粮 | 食事 |
| 정신력 | Mind | 精神 | 精神力 |
| 중상 | serious wound | 重伤 | 重傷 |

## Items
게임기 game console / 游戏机 / ゲーム機 · 공구함 toolbox / 工具箱 / 工具箱 · 구급상자 first-aid kit / 急救箱 / 救急箱 · 긁힌 상처 scratch / 擦伤 / ひっかき傷 · 라디오 radio / 收音机 / ラジオ · 라면 박스 box of ramen / 一箱泡面 / ラーメン箱 · 라면 ramen / 泡面 / ラーメン · 반려묘 pet cat / 宠物猫 / 飼い猫 · 보조배터리 power bank / 充电宝 / モバイルバッテリー · 생수 bottled water / 瓶装水 / ミネラルウォーター · 손전등 flashlight / 手电筒 / 懐中電灯 · 야구 배트 baseball bat / 棒球棍 / 野球バット · 통조림 canned food / 罐头 / 缶詰

## Dates and numbers
- **Game dates:** "11월 {0}일" → "Nov {0}" / "11月{0}日" / "11月{0}日".
- **Full dates:** "2026년 11월 {0}일 {1}요일" → "{1}, Nov {0}, 2026" / "2026年11月{0}日 星期{1}" / "2026年11月{0}日（{1}）". {1} is a one-character weekday that gets translated separately: en Mon…Sun, zh 一二三四五六日, ja 月火水木金土日.
- **Day counts:** "{0}일" (days) → "{0} days" / "{0}天" / "{0}日". "D+7" stays "D+7".
- **Day N labels:** "{0}일째" → "Day {0}" / "第{0}天" / "{0}日目".
- **Number words:** 이틀, 사흘 and the like → two days / 两天 / 二日間, etc.

## Placeholders — MUST follow
- `{0}`, `{1}` and named ones such as `{item}`, `{who}`, `{floor}`, `{when}` and `{code1}` get filled with values at runtime. Keep every one of them exactly, in whatever position suits the grammar. The value has already been translated when it is inserted: it may be a name, a number, an item name or a whole phrase. The `v` field in the input tells you which code expression fills `{0}`, `{1}` and so on, in order.
- `{J}`, `{을}`, `{이}` and `{가}` are Korean particles attached to the previous word. **Remove them** in all three languages.
- If a key is only a fragment, because the sentence is split around HTML or an icon, translate the fragment so it reads naturally around the missing part. The `f` field names the source file. Grep `public/z-day` for the Korean text to see the surrounding code when a fragment is ambiguous.
- Keep emoji, symbols (☠ ★ · → / …), HTML entities and leading or trailing punctuation the way the Korean has them.
- Keep quotes as quotes: en uses "…", zh uses “…”, ja uses 「…」.
- Do not leave any Hangul in the output.
