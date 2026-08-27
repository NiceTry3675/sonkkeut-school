# -*- coding: utf-8 -*-
"""OpenAI 호출 — STT / 클래스 페이지 생성 / TTS.

실측으로 확인한 제약 (바꾸지 말 것):
- gpt-transcribe 는 languages(복수, 리스트)를 받는다. whisper-1 은 language(단수).
- gpt-5.6-sol 은 temperature 를 거부한다. temperature / max_tokens 를 추가하지 말 것.
- STT는 컨테이너를 파일명 확장자와 mime 으로 판별한다. 라벨이 틀리면 400이다.
  브라우저 MediaRecorder 는 audio/webm;codecs=opus 를 주므로,
  절대 "interview.wav" / "audio/wav" 로 하드코딩하면 안 된다.
"""

import json
import os
import re

from .config import LLM_MODEL, STT_MODEL, SYSTEM_PROMPT, TAGS, TTS_MODEL, TTS_VOICE

# LLM이 채워야 하는 한국어/일본어 텍스트 필드 쌍
_JA_PAIRS = [
    ("teacher", "teacher_ja"),
    ("title", "title_ja"),
    ("subtitle", "subtitle_ja"),
    ("quote", "quote_ja"),
    ("intro", "intro_ja"),
    ("place", "place_ja"),
]


def get_client():
    # BOM·공백 방어: Windows PowerShell 파이프로 등록한 환경변수에는
    # U+FEFF 가 붙어올 수 있고, 그대로 두면 Authorization 헤더 인코딩이 죽는다.
    key = os.environ.get("OPENAI_API_KEY", "").strip().lstrip("﻿").strip()
    if not key:
        return None
    from openai import OpenAI

    return OpenAI(api_key=key)


def transcribe(
    client,
    audio_bytes: bytes,
    langs: list[str] | None = None,
    filename: str = "interview.webm",
    content_type: str = "audio/webm",
) -> str:
    langs = langs or ["ko"]
    # whisper-1로 되돌릴 경우엔 단수만 지원하므로 첫 번째 언어만 쓴다.
    hint = {"languages": langs} if STT_MODEL.startswith("gpt-") else {"language": langs[0]}
    resp = client.audio.transcriptions.create(
        model=STT_MODEL,
        file=(filename, audio_bytes, content_type),
        **hint,
    )
    return resp.text


def _as_int(value, default: int) -> int:
    """'3~4명', '30,000원' 같은 값도 숫자로 끌어낸다."""
    if isinstance(value, bool):
        return default
    if isinstance(value, (int, float)):
        return int(value)
    digits = re.sub(r"[^0-9]", "", str(value or ""))
    return int(digits) if digits else default


def _clamp(n: int, lo: int, hi: int) -> int:
    return max(lo, min(hi, n))


def _as_list(value) -> list[str]:
    """문자열이 오면 감싼다. 그냥 두면 ' → '.join 이 글자 단위로 쪼갠다."""
    if isinstance(value, str):
        return [value] if value.strip() else []
    if isinstance(value, list):
        return [str(v) for v in value if str(v).strip()]
    return []


def normalize_draft(draft: dict) -> dict:
    """LLM 출력이 어떤 모양으로 오든 프론트가 렌더할 수 있는 형태로 만든다."""
    if not isinstance(draft, dict):
        raise ValueError("draft is not an object")

    d = dict(draft)

    d["capacity"] = _clamp(_as_int(d.get("capacity"), 4), 1, 20)
    d["price"] = _clamp(_as_int(d.get("price"), 30000), 0, 200000)
    d["curriculum"] = _as_list(d.get("curriculum"))
    d["curriculum_ja"] = _as_list(d.get("curriculum_ja"))
    # 일본어 커리큘럼 개수가 어긋나면 병기가 어긋난다 — 부족하면 한국어로 메운다.
    if len(d["curriculum_ja"]) != len(d["curriculum"]):
        d["curriculum_ja"] = list(d["curriculum"])

    if d.get("tag") not in TAGS:
        d["tag"] = "생활"

    for ko_key, ja_key in _JA_PAIRS:
        d[ko_key] = str(d.get(ko_key) or "")
        # 일본어가 비면 한국어로 폴백한다. 프론트는 ko == ja 면 구분자를 렌더하지 않는다.
        d[ja_key] = str(d.get(ja_key) or "") or d[ko_key]

    d["suggested"] = bool(d.get("suggested"))

    if not d["title"]:
        raise ValueError("title is empty")
    return d


def generate_class_page(client, transcript: str) -> dict:
    resp = client.chat.completions.create(
        model=LLM_MODEL,
        response_format={"type": "json_object"},
        messages=[
            {"role": "system", "content": SYSTEM_PROMPT},
            {"role": "user", "content": f"인터뷰 전사문:\n{transcript}"},
        ],
    )
    return normalize_draft(json.loads(resp.choices[0].message.content))


def tts(client, text: str) -> bytes:
    resp = client.audio.speech.create(model=TTS_MODEL, voice=TTS_VOICE, input=text)
    return resp.content
