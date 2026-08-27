import { extForMime } from '../lib/format'
import { localStore } from './store-local'
import type { AppConfig, ClassDraft, ClassItem, NotificationItem } from '../types'

// 개발 중에는 Vite 프록시가, 발표 당일에는 FastAPI 자신이 같은 출처에서 서빙한다.
// 절대 http://127.0.0.1:8000 을 하드코딩하지 않는다.
const BASE = '/api'

// Vercel 빌드에서만 1 로 설정된다 (vercel.json 의 buildCommand).
// 서버리스에는 지속 파일시스템이 없어 클래스·알림을 브라우저에 저장한다.
// AI 호출(STT·생성·TTS)은 모드와 무관하게 항상 서버가 한다.
export const CLIENT_STORE = import.meta.env.VITE_CLIENT_STORE === '1'

export class ApiError extends Error {
  status?: number
  constructor(message: string, status?: number) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}

/** FastAPI 의 {detail: ...} 을 사람이 읽을 한 줄로 눌러 담는다. */
async function detailOf(res: Response): Promise<string> {
  try {
    const body = await res.json()
    const d = body?.detail
    if (typeof d === 'string') return d
    if (Array.isArray(d)) return d.map((x: { msg?: string }) => x?.msg ?? String(x)).join(', ')
  } catch {
    /* JSON 이 아닌 본문 */
  }
  return `${res.status} ${res.statusText}`
}

async function asJson<T>(res: Response): Promise<T> {
  if (!res.ok) throw new ApiError(await detailOf(res), res.status)
  return res.json() as Promise<T>
}

const jsonPost = (path: string, obj: unknown) =>
  fetch(BASE + path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(obj),
  })

export const api = {
  getConfig: () => fetch(`${BASE}/config`).then(asJson<AppConfig>),

  listClasses: () =>
    CLIENT_STORE
      ? localStore.listClasses()
      : fetch(`${BASE}/classes`).then(asJson<{ classes: ClassItem[]; tags: string[] }>),

  createClass: (cls: Omit<ClassItem, 'id'>) =>
    CLIENT_STORE
      ? localStore.createClass(cls)
      : jsonPost('/classes', cls).then(
          asJson<{ class: ClassItem; notification: NotificationItem }>,
        ),

  applyToClass: (id: string) =>
    CLIENT_STORE
      ? localStore.applyToClass(id)
      : fetch(`${BASE}/classes/${encodeURIComponent(id)}/apply`, { method: 'POST' }).then(
          asJson<{ notification: NotificationItem }>,
        ),

  listNotifications: () =>
    CLIENT_STORE
      ? localStore.listNotifications()
      : fetch(`${BASE}/notifications`).then(asJson<{ notifications: NotificationItem[] }>),

  clearNotifications: () =>
    CLIENT_STORE
      ? localStore.clearNotifications()
      : fetch(`${BASE}/notifications`, { method: 'DELETE' }).then(
          asJson<{ notifications: NotificationItem[] }>,
        ),

  async transcribe(blob: Blob, mimeType: string, langs: string[]): Promise<string> {
    const fd = new FormData()
    // 파일명은 실제 mime 에서 파생한다 — 하드코딩 금지.
    fd.append('audio', blob, `interview.${extForMime(mimeType)}`)
    for (const l of langs) fd.append('langs', l) // 반복 form 필드
    // Content-Type 을 직접 설정하지 않는다 — 브라우저가 boundary 를 붙여야 한다.
    const res = await fetch(`${BASE}/transcribe`, { method: 'POST', body: fd })
    return (await asJson<{ transcript: string }>(res)).transcript
  },

  async generate(transcript: string): Promise<ClassDraft> {
    const res = await jsonPost('/generate', { transcript })
    return (await asJson<{ draft: ClassDraft }>(res)).draft
  },

  async tts(text: string): Promise<Blob> {
    const res = await jsonPost('/tts', { text })
    if (!res.ok) throw new ApiError(await detailOf(res), res.status)
    // 타입을 강제한다 — 일부 브라우저의 <audio> 는 octet-stream 을 거부한다.
    return new Blob([await res.arrayBuffer()], { type: 'audio/mpeg' })
  },
}

export const toMessage = (e: unknown) =>
  e instanceof Error ? e.message : String(e ?? 'unknown error')
