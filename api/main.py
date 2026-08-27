# -*- coding: utf-8 -*-
"""손끝 학교 API.

핸들러는 전부 async def 가 아니라 def 다. OpenAI SDK 호출이 블로킹이라
async 로 선언하면 30초짜리 LLM 호출이 이벤트 루프를 막아 다른 모든 요청
(클래스 목록, 정적 파일)까지 얼어붙는다. 무대에서는 '앱이 죽었다'로 보인다.
plain def 로 두면 FastAPI 가 스레드풀에서 돌려 서버가 살아 있다.
그 대가로 store.py 의 _LOCK 이 필수가 된다.
"""

import json
import os
import re

from fastapi import FastAPI, File, Form, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, Response
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field

from .ai import generate_class_page, get_client, transcribe, tts
from .config import DIST_DIR, LANG_OPTIONS, LLM_MODEL, STT_MODEL, TTS_MODEL
from .store import (
    apply_to_class,
    clear_notifications,
    get_classes,
    get_notifications,
    publish_class,
)

app = FastAPI(
    title="손끝 학교 API",
    # /docs 는 아래 SPA 캐치올이 먹어버린다.
    docs_url="/api/docs",
    openapi_url="/api/openapi.json",
)

# Vite 프록시를 쓰면 동일 출처라 실제로는 발동하지 않는다. 직접 127.0.0.1:8000 을
# 열고 디버깅할 때를 위한 안전망.
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_methods=["*"],
    allow_headers=["*"],
)

MAX_AUDIO = 25 * 1024 * 1024  # OpenAI 업로드 상한

# 브라우저가 보내는 mime -> OpenAI 가 알아보는 확장자.
# 기본값은 절대 wav 가 아니다 — MediaRecorder 는 webm/opus 를 준다.
_EXT = {
    "audio/webm": "webm",
    "audio/ogg": "ogg",
    "audio/oga": "ogg",
    "audio/mp4": "m4a",
    "audio/x-m4a": "m4a",
    "audio/mpeg": "mp3",
    "audio/wav": "wav",
    "audio/wave": "wav",
    "audio/x-wav": "wav",
    "audio/flac": "flac",
}

# 확장자 -> mime. 업로드 파일의 content_type 을 믿을 수 없을 때 쓴다.
_MIME_BY_EXT = {
    "webm": "audio/webm",
    "ogg": "audio/ogg",
    "oga": "audio/ogg",
    "m4a": "audio/mp4",
    "mp4": "audio/mp4",
    "mp3": "audio/mpeg",
    "mpga": "audio/mpeg",
    "mpeg": "audio/mpeg",
    "wav": "audio/wav",
    "flac": "audio/flac",
}

_SK_RE = re.compile(r"sk-[A-Za-z0-9_\-]{8,}")


def _msg(e: Exception) -> str:
    """무대 프로젝터에 API 키가 뜨지 않게 지운 뒤 잘라서 돌려준다."""
    return _SK_RE.sub("sk-***", f"{type(e).__name__}: {e}")[:500]


def _client():
    c = get_client()
    if c is None:
        raise HTTPException(503, "`.env` 파일에 OPENAI_API_KEY를 설정한 뒤 다시 실행해 주세요.")
    return c


# ---------------------------------------------------------------------------
# 설정
# ---------------------------------------------------------------------------
@app.get("/api/config")
def api_config():
    return {
        "has_api_key": bool(os.environ.get("OPENAI_API_KEY")),  # 불리언만, 키는 절대 내보내지 않는다
        "stt_model": STT_MODEL,
        "llm_model": LLM_MODEL,
        "tts_model": TTS_MODEL,
        "lang_options": LANG_OPTIONS,
    }


# ---------------------------------------------------------------------------
# 클래스
# ---------------------------------------------------------------------------
class ClassIn(BaseModel):
    title: str = Field(min_length=1)  # 카드가 직접 인덱싱하는 유일한 필드
    title_ja: str = ""
    teacher: str = "선생님"
    teacher_ja: str = ""
    subtitle: str = ""
    subtitle_ja: str = ""
    quote: str = ""
    quote_ja: str = ""
    intro: str = ""
    intro_ja: str = ""
    curriculum: list[str] = []
    curriculum_ja: list[str] = []
    place: str = ""
    place_ja: str = ""
    capacity: int = 4
    price: int = 30000
    tag: str = "생활"


@app.get("/api/classes")
def api_list_classes():
    classes = get_classes()
    # "전체"는 프론트가 앞에 붙인다. 정렬은 파이썬 sorted() 와 같은 코드포인트 순서.
    return {"classes": classes, "tags": sorted({c.get("tag") or "생활" for c in classes})}


@app.post("/api/classes", status_code=201)
def api_create_class(body: ClassIn):
    cls, noti = publish_class(body.model_dump())
    return {"class": cls, "notification": noti}


@app.post("/api/classes/{class_id}/apply", status_code=201)
def api_apply(class_id: str):
    noti = apply_to_class(class_id)
    if noti is None:
        raise HTTPException(404, "그 클래스를 찾을 수 없어요.")
    return {"notification": noti}


# ---------------------------------------------------------------------------
# 알림
# ---------------------------------------------------------------------------
@app.get("/api/notifications")
def api_list_notifications(limit: int | None = None):
    return {"notifications": get_notifications(limit)}


@app.delete("/api/notifications")
def api_clear_notifications():
    clear_notifications()
    return {"notifications": []}


# ---------------------------------------------------------------------------
# AI
# ---------------------------------------------------------------------------
@app.post("/api/transcribe")
def api_transcribe(audio: UploadFile = File(...), langs: list[str] = Form(default=[])):
    raw = audio.file.read()  # sync 핸들러에서는 await audio.read() 를 쓸 수 없다
    if not raw:
        raise HTTPException(400, "녹음 파일이 비어 있어요.")
    if len(raw) > MAX_AUDIO:
        raise HTTPException(413, "녹음이 너무 길어요. 2분 이내로 다시 녹음해 주세요.")

    # Chrome 은 "audio/webm;codecs=opus" 를 보낸다 — 파라미터를 떼고 봐야 한다.
    ctype = (audio.content_type or "").split(";")[0].strip().lower()
    name = audio.filename or ""
    ext = name.rsplit(".", 1)[-1].lower() if "." in name else ""

    # 업로드한 파일은 브라우저가 빈 문자열이나 application/octet-stream 을 주기도 한다.
    # 그럴 때는 확장자를 신뢰한다. OpenAI 는 파일명 확장자로 컨테이너를 판별한다.
    if ctype not in _EXT:
        ctype = _MIME_BY_EXT.get(ext, "audio/webm")
    if ext not in _MIME_BY_EXT:
        ext = _EXT[ctype]
        name = f"{name or 'interview'}.{ext}"

    try:
        return {"transcript": transcribe(_client(), raw, langs or ["ko"], name, ctype)}
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(502, f"받아쓰기 중 오류가 발생했어요: {_msg(e)}")


class GenerateIn(BaseModel):
    transcript: str = Field(min_length=1)


@app.post("/api/generate")
def api_generate(body: GenerateIn):
    text = body.transcript.strip()
    if not text:
        raise HTTPException(400, "인터뷰 내용이 비어 있어요.")
    try:
        return {"draft": generate_class_page(_client(), text)}
    except HTTPException:
        raise
    except (json.JSONDecodeError, ValueError):
        raise HTTPException(502, "AI 조교의 답이 형식에 맞지 않았어요. 다시 시도해 주세요.")
    except Exception as e:
        raise HTTPException(502, f"생성 중 오류가 발생했어요: {_msg(e)}")


class TtsIn(BaseModel):
    text: str = Field(min_length=1)


@app.post("/api/tts")
def api_tts(body: TtsIn):
    text = body.text.strip()[:4096]  # API 상한
    if not text:
        raise HTTPException(400, "읽어드릴 내용이 없어요.")
    try:
        # SDK 가 이미 전체를 버퍼링했으므로 StreamingResponse 는 이득이 없다.
        return Response(
            content=tts(_client(), text),
            media_type="audio/mpeg",
            headers={"Cache-Control": "no-store"},
        )
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(502, f"음성 생성 오류: {_msg(e)}")


# ---------------------------------------------------------------------------
# 정적 파일 (발표 당일: npm run build 후 이 프로세스 하나만 띄운다)
# 반드시 모든 /api 라우트를 등록한 뒤에 마운트해야 한다.
# ---------------------------------------------------------------------------
if DIST_DIR.is_dir():
    assets = DIST_DIR / "assets"
    if assets.is_dir():
        app.mount("/assets", StaticFiles(directory=assets), name="assets")

    @app.get("/{full_path:path}", include_in_schema=False)
    def spa(full_path: str):
        # 오타난 API 경로에 index.html 을 200으로 돌려주면
        # 프론트가 "Unexpected token '<'" 로 죽는다. 404가 맞다.
        if full_path.startswith("api/"):
            raise HTTPException(404, "Not Found")
        target = (DIST_DIR / full_path).resolve()
        # 컨테인먼트 체크 — ../../.env 같은 경로를 막는다.
        if full_path and target.is_file() and DIST_DIR.resolve() in target.parents:
            return FileResponse(target)
        return FileResponse(DIST_DIR / "index.html")

    print(f"손끝 학교: 빌드된 프론트를 서빙합니다 -> {DIST_DIR}", flush=True)
else:
    print(f"손끝 학교: dev 모드 — {DIST_DIR} 없음. vite dev server(:5173)로 여세요.", flush=True)
