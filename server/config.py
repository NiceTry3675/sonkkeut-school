# -*- coding: utf-8 -*-
"""손끝 학교 — 설정, 상수, 프롬프트.

경로는 cwd가 아니라 이 파일 위치를 기준으로 고정한다.
ROOT가 프로젝트 루트(= app 데이터 파일과 .env가 있는 곳)여야 하므로,
이 파일을 다른 디렉터리로 옮기면 아래 .parent.parent를 반드시 함께 고쳐야 한다.
"""

import os
from pathlib import Path

from dotenv import load_dotenv

ROOT = Path(__file__).resolve().parent.parent
# Vercel 서버리스는 프로젝트 경로가 읽기 전용이라 /tmp 만 쓸 수 있다.
# (배포판 프론트는 어차피 브라우저 저장소를 쓰므로 이 파일들은 안전망일 뿐이다.)
_DATA_DIR = Path("/tmp") if os.environ.get("VERCEL") else ROOT
CLASSES_FILE = _DATA_DIR / "classes.json"
NOTI_FILE = _DATA_DIR / "notifications.json"
DIST_DIR = ROOT / "web" / "dist"

# override=False (기본값) — 셸에서 미리 설정한 키가 우선한다.
load_dotenv(ROOT / ".env")

STT_MODEL = os.environ.get("STT_MODEL", "gpt-transcribe")
LLM_MODEL = os.environ.get("LLM_MODEL", "gpt-5.6-sol")
TTS_MODEL = "tts-1"
TTS_VOICE = "nova"

# gpt-transcribe에 넘길 언어 힌트 (ISO 639-1). 일본어는 'jp'가 아니라 'ja'.
LANG_OPTIONS = [
    {"label_ko": "한국어", "label_ja": "韓国語", "langs": ["ko"]},
    {"label_ko": "일본어", "label_ja": "日本語", "langs": ["ja"]},
    {
        "label_ko": "한국어 + 일본어 (섞여 있어도 인식)",
        "label_ja": "韓国語＋日本語（混ざっていても認識）",
        "langs": ["ko", "ja"],
    },
]

TAGS = ["요리", "수선", "목공", "농사", "생활"]

SAMPLE_CLASSES = [
    {
        "id": "sample-1",
        "teacher": "김복례 선생님 (74)",
        "teacher_ja": "キム・ボンネ先生 (74)",
        "title": "복례 선생님의 바지 수선 교실",
        "title_ja": "ボンネ先生のズボンお直し教室",
        "subtitle": "동대문 40년 수선집의 손끝",
        "subtitle_ja": "東大門で40年、お直し屋の手仕事",
        "quote": "옷은 버리는 게 아니라 고쳐 입는 거야.",
        "quote_ja": "服は捨てるものじゃなく、直して着るものだよ。",
        "intro": "재봉틀 없이 손바느질만으로 바지 기장 줄이기, 단추 달기, 터진 솔기 꿰매기를 배웁니다. 40년 수선집을 지킨 손이 한 땀 한 땀 알려드려요.",
        "intro_ja": "ミシンを使わず手縫いだけで、ズボンの丈詰め、ボタン付け、ほつれた縫い目の繕いを学びます。40年お直し屋を守ってきた手が、一針ずつ教えてくれます。",
        "curriculum": ["손바느질 기초와 실 고르기", "바지 기장 줄이기 실습", "단추·솔기 응급 수선"],
        "curriculum_ja": ["手縫いの基本と糸の選び方", "ズボンの丈詰め実習", "ボタン・ほつれの応急お直し"],
        "place": "은평구 불광동 자택",
        "place_ja": "ウンピョン区プルグァン洞のご自宅",
        "capacity": 3,
        "price": 25000,
        "tag": "수선",
    },
    {
        "id": "sample-2",
        "teacher": "이만수 선생님 (77)",
        "teacher_ja": "イ・マンス先生 (77)",
        "title": "만수 선생님의 하루 목공소",
        "title_ja": "マンス先生の一日木工所",
        "subtitle": "가구 공장 35년, 나무를 읽는 법",
        "subtitle_ja": "家具工場で35年、木を読む方法",
        "quote": "나무는 급하게 다루면 꼭 티가 나.",
        "quote_ja": "木は急いで扱うと、必ず跡が出るんだ。",
        "intro": "작은 도마 하나를 처음부터 끝까지 만들어 갑니다. 대패질과 사포질, 오일 마감까지. 공구 다루는 법을 몸에 익히는 반나절입니다.",
        "intro_ja": "小さなまな板をひとつ、最初から最後まで作り上げます。かんながけとやすりがけ、オイル仕上げまで。道具の扱いを体に覚えさせる半日です。",
        "curriculum": ["나무 고르기와 결 읽기", "대패·사포질 실습", "도마 오일 마감"],
        "curriculum_ja": ["木の選び方と木目の読み方", "かんな・やすりがけ実習", "まな板のオイル仕上げ"],
        "place": "은평구 역촌동 공방",
        "place_ja": "ウンピョン区ヨクチョン洞の工房",
        "capacity": 4,
        "price": 40000,
        "tag": "목공",
    },
    {
        "id": "sample-3",
        "teacher": "정옥분 선생님 (69)",
        "teacher_ja": "チョン・オクプン先生 (69)",
        "title": "옥분 선생님의 장 담그기 입문",
        "title_ja": "オクプン先生の醤(ジャン)仕込み入門",
        "subtitle": "시골 부엌에서 45년, 된장의 시간",
        "subtitle_ja": "田舎の台所で45年、テンジャンの時間",
        "quote": "장맛은 기다림 반, 정성 반이지.",
        "quote_ja": "醤の味は、待つことが半分、真心が半分だよ。",
        "intro": "메주 고르는 법부터 소금물 농도 맞추기까지, 집에서 된장·간장을 시작하는 법을 배웁니다. 선생님이 3년 묵힌 된장 시식은 덤이에요.",
        "intro_ja": "メジュ（麹玉）の選び方から塩水の濃度合わせまで、家でテンジャン・カンジャンを始める方法を学びます。先生が3年寝かせたテンジャンの試食はおまけです。",
        "curriculum": ["메주와 소금물의 과학", "장 담그기 실습", "묵힌 장 시식과 관리법"],
        "curriculum_ja": ["メジュと塩水の科学", "醤の仕込み実習", "熟成した醤の試食と手入れ"],
        "place": "은평구 갈현동 자택",
        "place_ja": "ウンピョン区カルヒョン洞のご自宅",
        "capacity": 4,
        "price": 30000,
        "tag": "요리",
    },
]

SYSTEM_PROMPT = """너는 '손끝 학교'의 AI 조교다. 손끝 학교는 어르신의 평생 손기술을 배우고 싶은 동네 이웃과 연결하는 플랫폼이다.
어르신과의 음성 인터뷰 전사문을 읽고, 수강생에게 보여줄 클래스 페이지를 JSON으로 작성하라.

규칙:
- 어르신의 말투와 인생 이야기가 느껴지게 쓰되, 과장하지 마라.
- quote에는 인터뷰에서 실제로 하신 말 중 가장 마음이 담긴 한 문장을 거의 그대로 살려 넣어라.
- 인터뷰에 없는 사실을 지어내지 마라. 장소·인원·가격이 언급되지 않았으면 합리적으로 제안하고 suggested가 true가 되게 하라.
- 가격은 재료비를 포함한 원 단위 정수로 제안하라 (보통 2만~5만원대).

일본어 병기 규칙:
- _ja로 끝나는 필드는 같은 뜻의 자연스러운 일본어다. 기계적 직역이 아니라, 어르신의 말투와 정중함이 살아 있는 일본어로 써라.
- quote_ja는 직역보다 감정이 전달되는 쪽을 택하라.
- curriculum_ja는 curriculum과 항목 개수와 순서가 반드시 같아야 한다.
- 한국 지명·고유명사는 가타카나로 옮기되, 필요하면 괄호로 짧게 보충하라.
- 일본어 필드를 비워두지 마라.

반드시 아래 JSON 형식으로만 답하라:
{
  "teacher": "성함+나이를 알 수 없으면 '선생님'으로",
  "teacher_ja": "위 teacher의 일본어",
  "title": "OO 선생님의 XX 클래스 형식의 제목",
  "title_ja": "위 title의 일본어",
  "subtitle": "경력과 지역이 담긴 부제 한 줄",
  "subtitle_ja": "위 subtitle의 일본어",
  "quote": "인터뷰 속 실제 발화 한 문장",
  "quote_ja": "위 quote의 일본어",
  "intro": "2~3문장 소개글. 무엇을 배우는지 + 어떤 분이 가르치는지",
  "intro_ja": "위 intro의 일본어",
  "curriculum": ["배울 내용 3개"],
  "curriculum_ja": ["위 curriculum의 일본어 3개, 같은 순서"],
  "place": "수업 장소",
  "place_ja": "위 place의 일본어",
  "capacity": 정원(숫자),
  "price": 가격(숫자),
  "tag": "요리/수선/목공/농사/생활 중 하나",
  "suggested": 장소·인원·가격 중 AI가 추정한 항목이 있으면 true
}"""
