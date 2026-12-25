# 스티커 밴드 (Sticker Ensemble)

> 관객의 주문을 듣고, 동물 연주자 스티커를 무대에 붙여 진짜 합주를 완성하는 음악 퍼즐

**플레이:** https://djai32521.github.io/Sticker_Ensemble/
**데모 모드:** https://djai32521.github.io/Sticker_Ensemble/?demo

![스티커 밴드 공연 화면](docs/show_ko.png)

## 주요 기능

| 기능 | 설명 |
|---|---|
| 주문 맞추기 | "소리 합계 6 이하", "가운데는 관악기", "맨 왼쪽은 타악기" 같은 관객 주문을 모두 만족하는 자리를 찾습니다 |
| 소리로 찾는 연주자 | 이름 대신 소리만 들려주는 관객이 있습니다. 음색을 듣고 어떤 악기인지 알아내세요 |
| 라이브 지휘 | 공연 중 뜨는 신호에 맞는 연주자를 눌러 독주를 시킵니다. 빠를수록 점수가 높습니다 |
| 악기 12종 합성 | 드럼, 콩가, 마라카스, 더블베이스, 튜바, 피아노, 우쿨렐레, 아코디언, 트럼펫, 플루트, 바이올린, 실로폰을 음원 파일 없이 WebAudio로 만듭니다 |
| 공연 10개와 도감 | 공연을 통과할 때마다 새 연주자가 들어오고, 별은 공연마다 3개까지 모읍니다 |
| 앙코르 투어 | 늘 풀 수 있는 주문이 새로 만들어지는 끝없는 모드. 하트 3개와 제한 시간으로 최고 점수에 도전합니다 |
| 자유 무대 | 곡 10개를 골라 연주하면서 단원을 바꿔 끼울 수 있습니다 |
| AI 신곡 공연 | 주제를 적으면 Gemini가 가락과 화음을 쓰고, 그 곡으로 새 공연이 열립니다(API 키 필요, 예시 곡은 키 없이 가능) |

## 플레이 방법

1. 관객의 말풍선을 읽습니다. **듣기** 단추가 있으면 눌러서 들어 봅니다.
2. 스티커를 누르거나 끌어서 자리에 붙입니다. 붙인 스티커를 다시 누르면 떨어지고, 다른 자리로 끌면 서로 바뀝니다.
3. 자리가 다 차면 **공연 시작**. 위에 신호가 뜨면 맞는 연주자를 누릅니다(키보드는 자리 번호 1~5).
4. 주문의 60% 이상을 맞추면 통과, 주문을 다 맞추면 별 2개, 독주 신호까지 다 맞추면 별 3개입니다. "모르겠어요"로 악기 이름을 확인하면 그 주문은 50점이고 별은 2개까지입니다.

소리를 들을 수 없을 때도 "모르겠어요" 단추로 끝까지 진행할 수 있습니다.

## 풀 수 있는 주문만 내는 방법

정답 배치를 먼저 뽑은 뒤 그 배치에서 참인 주문만 고릅니다. 정해진 공연 10개는 가능한 배치를 모두 세어 정답이 있는지 확인했습니다.

```js
const target = shuffle(PLAYERS).slice(0, seats);   // 정답 배치
const pool = everyOrderTrueFor(target);            // 그 배치에서 참인 주문만
const orders = shuffle(pool).slice(0, want);
```

## AI 신곡과 API 키

[Google AI Studio](https://aistudio.google.com/apikey)에서 발급한 키를 오른쪽 위 **API 키**에 넣습니다. 키는 이 브라우저의 localStorage에만 저장되고 Gemini API를 부를 때만 쓰입니다. 기본 모델은 `gemini-4-neon`이며 바꿀 수 있습니다. 데모와 예시 곡은 사전에 준비한 것입니다.

## 로컬 실행

```bash
git clone https://github.com/djai32521/Sticker_Ensemble.git
cd Sticker_Ensemble
npx serve .
```

## 파일

```
rules.js   연주자, 곡, 공연, 주문 규칙과 문제 생성
audio.js   악기 합성, 편곡, 믹스
band.js    연주자와 관객 그림(SVG)
app.js     화면, 끌어 붙이기, 공연 진행, Gemini 호출
i18n.js    한국어/영어 문구
```

## 라이선스

MIT

---

**Sticker Ensemble** is a music puzzle. Stick animal players on the stage to satisfy each audience request, then conduct the live show by tapping the player each cue calls for. All twelve instruments are synthesized in the browser. Add `?lang=en` for English.
