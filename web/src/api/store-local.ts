/**
 * 브라우저(localStorage) 저장소 — Vercel 배포용.
 *
 * 서버리스에는 지속되는 파일시스템이 없다. 하지만 이 데모의 전 과정
 * (발행 → 동네 클래스 → 어르신 알림)은 한 브라우저 안에서 일어나므로,
 * 클래스·알림을 브라우저에 저장하면 인스턴스 교체나 콜드스타트와 무관하게
 * 항상 일관된 상태를 보여줄 수 있다. STT·생성·TTS 는 여전히 서버(/api)가 한다.
 *
 * 빌드 시 VITE_CLIENT_STORE=1 이면 client.ts 가 이 구현으로 전환한다.
 */

import { S } from '../strings'
import type { ClassItem, NotificationItem } from '../types'

const CLASSES_KEY = 'sonkkeut.classes.v1'
const NOTIS_KEY = 'sonkkeut.notifications.v1'

// 샘플 3개는 서버 상수가 원본이다. 첫 호출 때 한 번 받아와 메모리에 둔다.
// (서버의 /tmp 에 잡동사니가 있어도 sample-* 만 취한다.)
let samplesCache: ClassItem[] | null = null

async function getSamples(): Promise<ClassItem[]> {
  if (samplesCache) return samplesCache
  const res = await fetch('/api/classes')
  if (!res.ok) throw new Error(`${res.status} ${res.statusText}`)
  const body = (await res.json()) as { classes: ClassItem[] }
  samplesCache = body.classes.filter((c) => c.id.startsWith('sample-'))
  return samplesCache
}

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key)
    return raw ? (JSON.parse(raw) as T) : fallback
  } catch {
    return fallback
  }
}

function writeJson(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch {
    /* 시크릿 모드 등 — 세션 동안 메모리 상태로만 동작해도 데모는 성립한다 */
  }
}

/** 서버 store.py 와 같은 표시용 포맷: "08월 27일 14:30" (0 채움) */
function nowLabel(): string {
  const d = new Date()
  const p = (n: number) => String(n).padStart(2, '0')
  return `${p(d.getMonth() + 1)}월 ${p(d.getDate())}일 ${p(d.getHours())}:${p(d.getMinutes())}`
}

/** 서버와 같은 채번: max(user-N) + 1 */
function nextId(saved: ClassItem[]): string {
  let highest = 0
  for (const c of saved) {
    const m = /^user-(\d+)$/.exec(c.id)
    if (m) highest = Math.max(highest, Number(m[1]))
  }
  return `user-${highest + 1}`
}

function pushNotification(text: string, textJa: string): NotificationItem {
  const noti: NotificationItem = { text, text_ja: textJa || text, time: nowLabel() }
  const notis = readJson<NotificationItem[]>(NOTIS_KEY, [])
  notis.unshift(noti) // 최신이 앞
  writeJson(NOTIS_KEY, notis)
  return noti
}

export const localStore = {
  async listClasses(): Promise<{ classes: ClassItem[]; tags: string[] }> {
    const classes = [...(await getSamples()), ...readJson<ClassItem[]>(CLASSES_KEY, [])]
    const tags = [...new Set(classes.map((c) => c.tag || '생활'))].sort()
    return { classes, tags }
  },

  async createClass(
    cls: Omit<ClassItem, 'id'>,
  ): Promise<{ class: ClassItem; notification: NotificationItem }> {
    const saved = readJson<ClassItem[]>(CLASSES_KEY, [])
    const stored: ClassItem = { ...cls, id: nextId(saved) }
    saved.push(stored)
    writeJson(CLASSES_KEY, saved)
    const t = S.noti.published(stored.title, stored.title_ja || stored.title)
    return { class: stored, notification: pushNotification(t.ko, t.ja) }
  },

  async applyToClass(id: string): Promise<{ notification: NotificationItem }> {
    const { classes } = await this.listClasses()
    const cls = classes.find((c) => c.id === id)
    if (!cls) throw new Error('그 클래스를 찾을 수 없어요.')
    const t = S.noti.applied(cls.title, cls.title_ja || cls.title, cls.capacity ?? '-')
    return { notification: pushNotification(t.ko, t.ja) }
  },

  async listNotifications(): Promise<{ notifications: NotificationItem[] }> {
    return { notifications: readJson<NotificationItem[]>(NOTIS_KEY, []) }
  },

  async clearNotifications(): Promise<{ notifications: NotificationItem[] }> {
    writeJson(NOTIS_KEY, [])
    return { notifications: [] }
  },
}
