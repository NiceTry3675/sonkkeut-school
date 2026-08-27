# -*- coding: utf-8 -*-
"""Vercel 서버리스 진입점.

Vercel 은 api/ 아래의 모든 .py 를 함수 라우트로 취급하므로,
실제 백엔드 패키지는 server/ 에 두고 여기서는 앱만 노출한다.
vercel.json 의 rewrite 가 /api/* 전부를 이 함수로 보낸다
(리라이트는 원래 경로를 보존하므로 FastAPI 의 /api/... 라우트와 그대로 맞는다).
"""

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from server.main import app  # noqa: E402, F401
