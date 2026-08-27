import type { Pair } from '../strings'

/**
 * 앱에 내장된 시연용 인터뷰 녹음본.
 * 파일은 web/public/demo/ 에 있어 빌드 시 dist/ 로 복사되고,
 * 개발 중엔 Vite 가, 발표 당일엔 FastAPI 정적 서빙이 그대로 내보낸다.
 * 다른 컴퓨터에서도 별도 파일 없이 버튼 하나로 쓸 수 있다.
 */
export interface DemoRecording {
  url: string
  /** 녹음기에 표시될 파일명 (사람용, 한글 OK — URL 은 ASCII 로 분리) */
  fileName: string
  /**
   * api/config.py 의 LANG_OPTIONS 순서와 맞춘 인덱스.
   * 0 = 한국어, 1 = 일본어, 2 = 혼합. 선택 시 사이드바 언어를 이 값으로 자동 설정한다.
   */
  langIndex: number
  label: Pair
  langLabel: Pair
}

export const DEMO_RECORDINGS: DemoRecording[] = [
  {
    url: '/demo/interview_kimchi_ko.wav',
    fileName: '김정순_김치_한국어.wav',
    langIndex: 0,
    label: { ko: '🥬 김정순 · 김치 (한국어)', ja: '🥬 キム・ジョンスン｜キムチ（韓国語）' },
    langLabel: { ko: '한국어', ja: '韓国語' },
  },
  {
    url: '/demo/interview_sewing_ja.wav',
    fileName: '야마다_재봉_일본어.wav',
    langIndex: 1,
    label: { ko: '🧵 야마다 · 재봉 (일본어)', ja: '🧵 山田｜裁縫（日本語）' },
    langLabel: { ko: '일본어', ja: '日本語' },
  },
]
