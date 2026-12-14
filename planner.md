---
published: false
---

# Chart Club 홈페이지 작업 기록

## 할 일

## 2026-12-14 (ChatVille 브라우저 체험판)

### 한 일

- [x] ChatVille 소개 페이지(한국어·영어·일본어) 첫 화면에 '브라우저에서 플레이' 버튼과 체험판 안내를 넣었다. 프로그램 목록의 ChatVille도 브라우저 게임 체험판으로 표시한다. 최근 반영한 것에 브라우저 체험판, 마을 소식, 두 공원과 함께 하는 여가를 더했다.
- [x] `/chatville/game/`에 ChatVille 웹 빌드를 처음 올렸다(게임 저장소 `ea4892b`). 같은 날 시작 화면 문구와 AI 연결 안내를 방문자에게 맞게 다듬은 `0154408` 빌드로 바꿨다. 파일은 게임 저장소(`DukiChoi/ChatVille`)의 `tools/package-pages.mjs`가 만들고 최신과 바로 이전 빌드만 남긴다(목록은 `chatville/game/runtime-versions.json`).
- [x] 세 언어의 플레이 버튼과 게임 폴더 구성(필요한 파일, 파일마다 100MB 미만, `config.js`에 키 없음)을 보는 `tests/chatville-play.test.mjs`를 더했다.

### 배포 상태

- [ChatVille 체험판](https://duki-programming.github.io/chatville/game/)은 게임 저장소 `0154408`에서 만든 빌드이고, 바로 이전 빌드(`ea4892b`)의 파일도 남아 있다.
- AI 서버(Cloudflare Worker `chatville-core`)는 아직 배포 전이다. 그동안 주민은 마을 규칙대로 생활하고, 서버를 배포하면 게임을 다시 올리지 않아도 `config.js`의 주소로 붙는다.

### 메모

- `chatville/game/`의 파일은 이 저장소에서 직접 고치지 않는다. 게임 저장소의 `doc/웹배포.md` 순서대로 다시 묶어 올린다.
- `tests/lounge-plays.test.mjs`의 'explicit lounge click' 검사는 이 변경 전부터 실패한다(5b8c96e에서도 같다).

## 2026-12-13 (게임 1.1.16)

### 한 일

- [x] 차트 퀴즈 완료 화면과 복기 창에서 ‘다시 재생’ 버튼만 초록색 바탕에 짙은 글씨로 바꿨다.
- [x] 옥상 마천루가 강 건너 건물 앞에 보이도록 순서를 고치고 진입 효과음을 복원했다. 엘리베이터 안의 조명과 유리문, 안내 위치를 다듬고 2층 복도에 모니터 반사광과 얼굴 음영을 더했다.
- [x] 걸어갈 때 캐릭터와 이름표가 한 픽셀씩 흔들리던 현상을 줄였다. 다른 플레이어와 직원, 옥상의 건물도 각각 화면 픽셀에 맞춰 움직인다.
- [x] 걸을 때 보이는 바닥과 배경 떨림을 줄이고 1층 차트 퀴즈 오락기를 옆 장롱과 정렬했다. 옥상 마천루의 불빛을 추가하고 진입·비웃기 감정표현을 다듬었다.
- [x] 퀴즈 완료 후 문제 이동, 정답 종목명, 이더리움 문제와 봉 간격 버튼을 추가했다. 배율 선택과 플레이어·직원 충돌도 수정했다.

### 배포 상태

- [웹 게임](https://duki-programming.github.io/chartclub/game/)의 최신 빌드는 `chart1116f`이고 직전 빌드 `chart1116e`도 보존한다.

## 2026-11-25 (안드로이드 앱 1.1.2)

### 한 일

- [x] 한국어·영어·일본어 소개 페이지의 안드로이드 다운로드 버튼과 설치 안내가 같은 공식 APK 1.1.2를 가리키도록 했다.

### 배포 상태

- GitHub Pages 배포 대상은 `/chartclub/`, `/chartclub/en/`, `/chartclub/ja/`의 안드로이드 다운로드 버튼이다. [공식 앱 릴리스](https://github.com/Duki-Programming/duki-programming.github.io/releases/tag/chart-club-v1.1.2)
