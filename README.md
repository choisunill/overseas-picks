# 해외에선 뭐가 유명할까?

일본과 미국에서 뭘 쓰고, 먹고, 어디로 가는지 한국어로 보여 줍니다. 해외여행을 가거나 직구하는 사람을 위해 만들었습니다.

- 나라를 누르고 주제를 고르면 이름, 현지 이름, 추천하는 이유가 나옵니다.
- 같은 질문을 한국어로 물었을 때 안 나온 것에는 "한국 추천엔 없어요"가 붙습니다.
- 담아 두면 현지 이름이 크게 모여서 가게에서 그대로 보여 줄 수 있습니다. 목록은 쓰는 사람의 기기에만 저장됩니다.
- 몇 개는 어떻게 유명해졌는지 이야기를 볼 수 있습니다.

## 자료

AI 답 출처: [GenRank.com](https://www.genrank.com) API v2

같은 뜻의 질문을 일본어, 영어(북미), 한국어로 물은 AI 답을 씁니다. 답 두 편 이상에 나온 이름을 많이 나온 순서로 다섯 개까지 보여 줍니다. 판매 순위가 아닙니다. 추천 이유는 외국어 답을 읽고 한국어로 줄여 적었습니다. 이야기는 각 쪽에 적은 글을 읽고 새로 썼습니다.

쓴 API 경로 (`scripts/api.mjs`)

- `GET /api/v2/runs?language=` 새로 잰 주가 있는지 확인
- `GET /api/v2/questions/{slug}/results?language=&week=` 정한 주의 답 받기

받은 답의 원문은 올리지 않고, 이름이 나온 횟수(`data/counts.json`)만 올립니다.

## 돌리기

Node 20 이상이면 됩니다. 외부 패키지가 없습니다.

```
npm run build
npm start        # http://localhost:4175
npm test
npm run check    # 크롬으로 눌러 보며 점검
```

새 답을 받으려면 `GENRANK_API_KEY` 환경 변수를 넣고 `npm run fetch && npm run count`를 돌립니다. 이미 받은 답은 다시 받지 않습니다. 받기에 실패하면 지난 자료로 보여 주고 화면에 알립니다. GitHub Actions가 매주 월요일에 새 달 자료가 있는지 봅니다.

## 파일

- `src/questions.js` 주제, 이름, 추천 이유
- `src/stories.js` 유명해진 이야기
- `src/local.js` 현지 이름 고침
- `scripts/` 받기, 세기, 만들기, 점검
