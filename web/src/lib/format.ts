/** f"{price:,}원" 과 같은 천 단위 구분. */
export const won = (n: number) => `${new Intl.NumberFormat('ko-KR').format(n)}원`

export const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n))

/**
 * mime -> OpenAI 가 알아보는 확장자.
 * 기본값은 절대 wav 가 아니다. Opus 바이트를 .wav 로 보내면 하드 400이다.
 */
const EXT: Record<string, string> = {
  'audio/webm': 'webm',
  'audio/ogg': 'ogg',
  'audio/oga': 'ogg',
  'audio/mp4': 'm4a',
  'audio/x-m4a': 'm4a',
  'audio/m4a': 'm4a',
  'audio/mpeg': 'mp3',
  'audio/mp3': 'mp3',
  'audio/wav': 'wav',
  'audio/wave': 'wav',
  'audio/x-wav': 'wav',
  'audio/flac': 'flac',
  'audio/x-flac': 'flac',
}

/** 확장자 -> mime. 업로드 파일의 type 이 비거나 octet-stream 일 때 쓴다. */
const MIME: Record<string, string> = {
  webm: 'audio/webm',
  ogg: 'audio/ogg',
  oga: 'audio/ogg',
  m4a: 'audio/mp4',
  mp4: 'audio/mp4',
  mp3: 'audio/mpeg',
  mpga: 'audio/mpeg',
  mpeg: 'audio/mpeg',
  wav: 'audio/wav',
  flac: 'audio/flac',
}

/** OpenAI 전사 엔드포인트가 받는 확장자. 파일 선택창 필터에도 쓴다. */
export const ACCEPTED_EXTS = Object.keys(MIME)

/** "audio/webm;codecs=opus" 처럼 파라미터가 붙어 오므로 반드시 떼고 본다. */
export const baseMime = (m: string) => m.split(';')[0].trim().toLowerCase()

export const extForMime = (m: string) => EXT[baseMime(m)] ?? 'webm'

export const extOf = (filename: string) => {
  const i = filename.lastIndexOf('.')
  return i < 0 ? '' : filename.slice(i + 1).toLowerCase()
}

/**
 * 업로드 파일의 실제 mime 을 정한다.
 * 브라우저가 빈 문자열이나 application/octet-stream 을 주는 경우가 흔하므로,
 * 그때는 확장자를 신뢰한다. 둘 다 모르면 null — 호출부가 거절해야 한다.
 */
export function mimeForFile(file: File): string | null {
  const t = baseMime(file.type || '')
  if (t && EXT[t]) return t
  return MIME[extOf(file.name)] ?? null
}

export const mmss = (ms: number) => {
  const total = Math.floor(ms / 1000)
  const mm = String(Math.floor(total / 60)).padStart(2, '0')
  const ss = String(total % 60).padStart(2, '0')
  return `${mm}:${ss}`
}

export const mb = (bytes: number) => `${(bytes / 1024 / 1024).toFixed(1)}MB`
