# 🧡 손끝 학교 / ゆびさき学校 — MVP 실작동 데모

어르신 음성 인터뷰 → AI가 클래스 페이지 자동 생성 → 동네 클래스 목록·수강 신청 → 어르신용 큰 글씨·음성 알림

모든 화면은 **한국어·일본어 병기**입니다.

- 프론트: Vite + React 19 + TypeScript + Tailwind CSS v4
- 백엔드: FastAPI (OpenAI API 키는 서버에만 있고 브라우저로 절대 나가지 않습니다)

## 처음 한 번만

```bash
python -m venv .venv
```

```bash
.venv\Scripts\python.exe -m pip install -r requirements.txt
```

```bash
npm install
```

```bash
npm --prefix web install
```

`.env` 파일에 키를 한 줄 넣어 주세요.

```
OPENAI_API_KEY=sk-...
```

## 발표 당일 실행 (권장)

빌드해 두면 **프로세스 하나, 포트 하나**로 끝납니다. Node를 띄울 필요가 없고, HMR 사고도 프록시 구간도 없습니다.

```bash
npm run build
```

```bash
npm run start
```

브라우저에서 **http://localhost:8000** 을 엽니다.

> ⚠️ 반드시 `localhost` 로 여세요. `http://192.168.x.x` 같은 LAN 주소는 secure context 가 아니라서
> `navigator.mediaDevices` 자체가 없고, **마이크 녹음이 동작하지 않습니다.**

> ⚠️ 마지막으로 코드를 고쳤다면 `npm run build` 를 다시 돌렸는지 확인하세요.
> `npm run start` 는 `web/dist` 에 있는 것을 그대로 서빙합니다.

## 개발 중 실행

```bash
npm run dev
```

API(:8000)와 Vite 개발 서버(:5173)가 함께 뜹니다. 브라우저는 **http://localhost:5173** 을 엽니다.
`/api` 요청은 Vite 프록시가 `127.0.0.1:8000` 으로 넘기므로 동일 출처이고 CORS 설정이 필요 없습니다.

따로 띄우고 싶다면 (백엔드 로그만 보고 싶을 때):

```bash
.venv\Scripts\python.exe -m uvicorn api.main:app --reload --reload-dir api --host 127.0.0.1 --port 8000
```

```bash
npm --prefix web run dev
```

`--reload-dir api` 는 생략하면 안 됩니다. `watchfiles` 가 없어 uvicorn 이 폴링 감시로 떨어지는데,
지정하지 않으면 `web/node_modules` 수만 개를 초당 네 번 훑고 `classes.json` 이 바뀔 때마다 서버가 재시작합니다.

API 문서(파일 업로드로 STT 단독 테스트 가능): http://localhost:8000/api/docs

## 데모 시연 순서 (발표용)

> ⏱️ **3분 발표용 대사·시간표는 [시연_시나리오.md](시연_시나리오.md)** (한국어·일본어 버전). 아래는 조작 순서 요약입니다.

1. **[선생님 되어보기]** 탭 → `📼 내장 시연 녹음본` 버튼 클릭 (인터뷰 언어까지 자동 설정,
   재생기로 잠깐 들려줘도 좋음). 시간이 넉넉하면 라이브 녹음도 가능
2. **클래스 페이지 만들기** 클릭 → 전사 → 페이지 생성 (여기가 클라이맥스)
3. AI가 제안한 장소·가격을 그 자리에서 고쳐 보인 뒤 **이대로 동네에 올리기**
4. **[동네 클래스]** 탭 → 방금 생긴 클래스 확인 → **수강 신청하기**
5. **[어르신 화면]** 탭 → 큰 글씨 알림 + **음성으로 듣기** 로 마무리

## 인터뷰를 넣는 네 가지 방법

선생님 되어보기 탭에서 아래 중 아무거나 쓰면 됩니다. 뒤로 갈수록 확실한 안전망입니다.

1. **그 자리에서 녹음** — `녹음 시작` 버튼. 가장 자연스럽지만 현장 마이크에 의존합니다.
2. **내장 시연 녹음본** — `📼` 버튼 하나로 로드 + 인터뷰 언어 자동 설정. 배포된 앱에 포함되어
   있어 어느 컴퓨터에서든 파일 없이 동작합니다.
3. **미리 녹음해 둔 파일 올리기** — `🎵 녹음 파일 올리기` 버튼.
   mp3 · m4a · wav · webm · ogg · flac, 25MB 이하.
4. **글로 붙여넣기** — `⌨️ (백업)` 칸. STT를 건너뛰지만 클라이맥스인 페이지 생성은 그대로 보여줍니다.

## 리스크 대비

- **마이크가 불안하면**: 앱에 시연 녹음본 2개(한국어·일본어)가 내장되어 있습니다 —
  `📼 내장 시연 녹음본` 버튼으로 바로 씁니다. 마이크 권한이 거부되거나 장치가 없으면
  붙여넣기 칸이 **저절로 펼쳐집니다.**
- **네트워크까지 불안하면**: [대본.md](대본.md)의 대화 전문을 붙여넣기 칸에 넣으면 STT 없이
  페이지 생성만으로 시연이 됩니다.
- **초기화**: `npm run reset` (또는 `classes.json`, `notifications.json` 삭제). 샘플 클래스 3개만 남습니다.
- **알림만 지우기**: 어르신 화면 탭 아래의 `알림 비우기 (시연 초기화)` 버튼.

### 발표 전 점검

- [ ] `npm install` 은 **행사장 와이파이에서 절대** 하지 마세요. `node_modules` 가 이 기계에 미리 있어야 합니다.
- [ ] `netstat -ano | findstr ":8000"` — 포트가 비어 있는지
- [ ] 사이드바에 `🔑 .env의 API 키를 불러왔어요.` 초록 배지가 보이는지
- [ ] 무대에서 쓸 **정확한 URL** 로 열고 마이크 권한을 "매번 허용"으로 부여 (권한은 출처+포트 단위입니다)
- [ ] 내장 녹음본 2개(🥬 김정순 · 🧵 야마다)로 전 과정 리허설 — 언어는 자동으로 맞춰집니다
  (상세 순서는 [대본.md](대본.md))
- [ ] 마이크 라이브 녹음 경로도 한 번 (녹음 → 생성 → 발행 → 신청 → 음성 재생)
- [ ] 붙여넣기 백업 경로로도 한 번 (대본 전문은 대본.md에)
- [ ] 소리 출력이 행사장 PA로 잡혀 있고 TTS가 실제로 들리는지
- [ ] Windows 집중 지원 끄기, 화면 절전·자동 재부팅 비활성화

## 배포 (Vercel)

**https://sonkkeut-school.vercel.app** — `main` 브랜치에 push 하면 자동 배포됩니다.

배포판과 로컬판의 차이 (알아둘 것):

- **클래스·알림이 브라우저(localStorage)에 저장됩니다.** 서버리스에는 지속 파일시스템이 없지만,
  데모 전 과정이 한 브라우저에서 일어나므로 문제가 없습니다. 기기를 바꾸면 상태도 새로 시작합니다.
- **배포판 초기화**: 알림은 `알림 비우기` 버튼, 전체(클래스 포함)는 브라우저 콘솔에서
  `localStorage.clear()` 후 새로고침.
- **업로드 한도 ~4.5MB** (Vercel 요청 본문 제한). 내장 녹음본(2.8/3.2MB)은 통과하도록
  16kHz 로 맞춰져 있습니다. 직접 올리는 파일은 mp3·m4a 권장.
- HTTPS 라서 **어느 컴퓨터에서든 마이크가 동작**합니다 (localhost 제약 없음).
- URL 을 아는 사람은 누구나 STT·생성·TTS 를 호출해 **API 비용을 쓸 수 있습니다.**
  발표 전까지 URL 을 공개하지 말고, 행사가 끝나면 키를 회전하거나 배포를 내리세요.
- `OPENAI_API_KEY` 는 Vercel 프로젝트 환경변수(Production)에 있습니다. 값을 바꾸면 재배포 필요.

구조: 파이썬 백엔드는 `server/` 패키지이고, `api/index.py` 는 Vercel 진입점(전부를 FastAPI 로
넘기는 셈)입니다. `vercel.json` 의 installCommand 가 파이썬 의존성을 venv 에 직접 설치합니다 —
루트에 package.json 이 있으면 Vercel 이 npm 설치만 하기 때문입니다.

## 비용 감각

시연 1회당 GPT-Transcribe(1~2분) + gpt-5.6-sol + TTS 합쳐 수십 원 수준입니다.

## 구조

```
server/             FastAPI 백엔드 (api/index.py 는 Vercel 진입점)
  config.py         경로·모델·LANG_OPTIONS·SAMPLE_CLASSES·SYSTEM_PROMPT
  store.py          JSON 저장소 (원자적 쓰기 + Lock)
  ai.py             STT / 클래스 생성 / TTS
  main.py           라우트 + 빌드된 프론트 정적 서빙
web/                Vite + React 프론트
  src/strings.ts    모든 UI 문구 {ko, ja} 쌍
  src/tabs/         선생님 되어보기 / 동네 클래스 / 어르신 화면
  src/components/   Bi(병기), ClassCard, Toast, Balloons, ui
  src/hooks/        useRecorder(녹음), useTtsPlayer(음성 재생)
classes.json        등록된 클래스 (자동 생성)
notifications.json  어르신 알림 (자동 생성)
```

## 손대면 안 되는 것들 (실측으로 확인된 제약)

- `gpt-transcribe` 는 `languages`(**복수**, 리스트)를 받습니다. `whisper-1` 은 `language`(단수)입니다.
  `server/ai.py` 의 `STT_MODEL.startswith("gpt-")` 분기를 "정리"하면 한·일 혼합 인식 옵션이 조용히 사라집니다.
- `gpt-5.6-sol` 은 `temperature` 를 거부합니다. `temperature` 나 `max_tokens` 를 추가하지 마세요.
  `response_format={"type": "json_object"}` 는 유지해야 합니다.
- **STT는 컨테이너를 파일명 확장자와 mime 으로 판별합니다.** 브라우저는 `audio/webm;codecs=opus` 를 주는데,
  이걸 `interview.wav` / `audio/wav` 로 보내면 `400 This model does not support the format you provided.` 가 납니다.
  `server/main.py` 의 mime→확장자 매핑과 `web/src/lib/format.ts` 의 `extForMime` 이 이걸 막고 있습니다.
- 어르신 화면의 `1.8rem / line-height 1.5 / 600` 은 디자인 취향이 아니라 제품의 주장입니다. 줄이지 마세요.
- 알림의 `time` 은 서버가 미리 포맷한 문자열(`"08월 27일 14:30"`)입니다.
  자바스크립트에서 `new Date()` 로 다시 파싱하면 `Invalid Date` 가 됩니다. 그대로 출력하세요.
