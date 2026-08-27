export const TAGS = ['요리', '수선', '목공', '농사', '생활'] as const
export type Tag = (typeof TAGS)[number] | (string & {})

/** 지도 핀에 쓰는 태그 이모지. */
export const TAG_EMOJI: Record<string, string> = {
  요리: '🍲',
  수선: '🧵',
  목공: '🪚',
  농사: '🌱',
  생활: '🏡',
}

/** 태그의 일본어 표시명. 5개로 고정이므로 LLM에 맡기지 않는다. */
export const TAG_JA: Record<string, string> = {
  전체: 'すべて',
  요리: '料理',
  수선: 'お直し',
  목공: '木工',
  농사: '農作業',
  생활: '暮らし',
}

/** GET /api/classes 가 돌려주는, 이미 발행된 클래스. */
export interface ClassItem {
  id: string // 'sample-1' | 'user-3'
  teacher: string
  teacher_ja: string
  title: string
  title_ja: string
  subtitle: string
  subtitle_ja: string
  quote?: string
  quote_ja?: string
  intro: string
  intro_ja: string
  curriculum: string[]
  curriculum_ja: string[]
  place: string
  place_ja: string
  capacity: number
  price: number
  tag: Tag
}

/** LLM이 만든, 아직 발행 전 초안. 서버가 normalize_draft로 모양을 보장한다. */
export type ClassDraft = Omit<ClassItem, 'id'> & { suggested?: boolean }

/** 카드가 렌더할 수 있는 최소 형태 — 실제 클래스 또는 미리보기 초안. */
export type CardData = Partial<ClassItem> & { id: string; title: string }

export interface NotificationItem {
  text: string
  text_ja: string
  /** "08월 27일 14:30" — 서버가 미리 포맷한 문자열. 절대 다시 파싱하지 않는다. */
  time: string
}

export interface LangOption {
  label_ko: string
  label_ja: string
  langs: string[]
}

export interface AppConfig {
  has_api_key: boolean
  stt_model: string
  llm_model: string
  tts_model: string
  lang_options: LangOption[]
}
