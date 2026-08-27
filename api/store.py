# -*- coding: utf-8 -*-
"""클래스·알림 저장소.

파일 형식은 Streamlit 버전과 동일하다 (UTF-8, ensure_ascii=False, indent=2).
README의 "시연 전 classes.json / notifications.json 을 지우면 초기화" 절차를
유지하기 위해, 절대 메모리에 캐시하지 않는다 — 매번 파일에서 읽는다.

FastAPI의 sync 핸들러는 스레드풀에서 진짜 병렬로 실행되므로
읽기-수정-쓰기는 반드시 _LOCK 안에서, 쓰기는 반드시 원자적으로 한다.
"""

import json
import os
import re
import threading
import time
from datetime import datetime
from pathlib import Path

from .config import CLASSES_FILE, NOTI_FILE, SAMPLE_CLASSES

_LOCK = threading.RLock()
_ID_RE = re.compile(r"^user-(\d+)$")

# 저장하지 않는 키. id는 서버가 새로 부여하고, suggested는 초안 전용 플래그다.
_DROP_KEYS = ("id", "suggested")


def load_json(path: Path, default):
    if not path.exists():
        return default
    try:
        return json.loads(path.read_text(encoding="utf-8"))
    except Exception:
        # 반쪽 파일이나 깨진 JSON. 원자적 쓰기를 쓰므로 정상 상황에선 발생하지 않는다.
        return default


def _atomic_write(path: Path, data) -> None:
    """temp 파일에 쓰고 os.replace로 교체. 읽는 쪽이 반쪽 파일을 보지 않게 한다."""
    tmp = path.with_name(f"{path.name}.tmp{os.getpid()}")
    tmp.write_text(json.dumps(data, ensure_ascii=False, indent=2), encoding="utf-8")
    for attempt in range(4):
        try:
            os.replace(tmp, path)  # NTFS 같은 볼륨에서 원자적
            return
        except PermissionError:
            # Windows: 백신·인덱서가 대상 파일을 잠깐 잡고 있을 수 있다.
            if attempt == 3:
                tmp.unlink(missing_ok=True)
                raise
            time.sleep(0.05)


def save_json(path: Path, data) -> None:
    _atomic_write(path, data)


# ---------------------------------------------------------------------------
# 클래스
# ---------------------------------------------------------------------------
def get_classes() -> list[dict]:
    """샘플 3개 + 저장된 클래스. 샘플은 파일에 쓰지 않는다."""
    return SAMPLE_CLASSES + load_json(CLASSES_FILE, [])


def find_class(class_id: str) -> dict | None:
    return next((c for c in get_classes() if c.get("id") == class_id), None)


def _next_class_id(saved: list[dict]) -> str:
    """max(user-N) + 1.

    len(saved)+1 을 쓰면 파일을 손으로 지웠다 다시 채웠을 때 id가 충돌하고,
    중복 id는 프론트의 React key 충돌로 이어진다.
    """
    highest = 0
    for c in saved:
        m = _ID_RE.match(str(c.get("id", "")))
        if m:
            highest = max(highest, int(m.group(1)))
    return f"user-{highest + 1}"


def add_class(cls: dict) -> dict:
    stored = {k: v for k, v in cls.items() if k not in _DROP_KEYS}  # 원본 dict를 변형하지 않는다
    with _LOCK:
        saved = load_json(CLASSES_FILE, [])  # Lock 안에서 재읽기 — 갱신 유실 방지
        stored["id"] = _next_class_id(saved)
        saved.append(stored)
        _atomic_write(CLASSES_FILE, saved)
    return stored


# ---------------------------------------------------------------------------
# 알림
# ---------------------------------------------------------------------------
def get_notifications(limit: int | None = None) -> list[dict]:
    notis = load_json(NOTI_FILE, [])
    return notis[:limit] if limit else notis


def add_notification(text: str, text_ja: str = "") -> dict:
    noti = {
        "text": text,
        "text_ja": text_ja or text,
        # 표시용으로 미리 포맷한 문자열. 프론트는 이걸 절대 다시 파싱하지 않는다.
        "time": datetime.now().strftime("%m월 %d일 %H:%M"),
    }
    with _LOCK:
        notis = load_json(NOTI_FILE, [])
        notis.insert(0, noti)  # 최신이 앞
        _atomic_write(NOTI_FILE, notis)
    return noti


def clear_notifications() -> None:
    with _LOCK:
        _atomic_write(NOTI_FILE, [])


# ---------------------------------------------------------------------------
# 사용자 액션 — 알림 문구가 한 곳에만 존재하도록 여기서 조립한다
# ---------------------------------------------------------------------------
def publish_class(draft: dict) -> tuple[dict, dict]:
    """클래스를 저장하고 '올라갔어요' 알림까지 한 번에 만든다.

    프론트가 두 번 호출하면 '클래스는 저장됐는데 알림이 없는' 반쪽 실패가
    무대에서 그대로 보인다. 서버에서 묶는다.
    """
    saved = add_class(draft)
    title = saved.get("title", "")
    title_ja = saved.get("title_ja") or title
    noti = add_notification(
        f"'{title}'가 동네에 올라갔어요. 신청이 오면 알려드릴게요.",
        f"「{title_ja}」が町に公開されました。申し込みが入ったらお知らせします。",
    )
    return saved, noti


def apply_to_class(class_id: str) -> dict | None:
    cls = find_class(class_id)
    if cls is None:
        return None
    title = cls.get("title", "")
    title_ja = cls.get("title_ja") or title
    capacity = cls.get("capacity", "-")
    return add_notification(
        f"{title}에 새 수강 신청이 들어왔어요. 정원 {capacity}명 중 1명이 채워졌어요.",
        f"{title_ja}に新しい申し込みが入りました。定員{capacity}名のうち1名が埋まりました。",
    )
