import { useCallback, useEffect, useRef, useState } from 'react'
import { api } from '../api/client'

/**
 * st.audio(..., autoplay=True) 대체.
 *
 * Streamlit 은 클릭 직후 동기 리렌더로 <audio autoplay> 를 새로 마운트했기 때문에 됐다.
 * React 에서 `onClick -> await fetch -> new Audio().play()` 를 하면
 * Chrome 의 임시 사용자 활성화 창(~5초)을 넘겨 NotAllowedError 로 조용히 죽는다.
 *
 * 그래서:
 *  1) 클릭 콜스택 안에서 동기적으로 엘리먼트를 만들고 play() 를 건드려 제스처를 소비하고,
 *  2) 같은 엘리먼트를 재사용해 fetch 후 src 만 갈아끼운다. (새로 만들면 실패한다)
 *  3) 그래도 거부되면 에러가 아니라 눈에 보이는 <audio controls> 로 강등한다.
 */
export function useTtsPlayer() {
  const elRef = useRef<HTMLAudioElement | null>(null)
  const cacheRef = useRef(new Map<string, string>()) // text -> object URL
  const [pendingKey, setPendingKey] = useState<string | null>(null)
  const [blocked, setBlocked] = useState<{ key: string; url: string } | null>(null)
  const [error, setError] = useState<string | null>(null)

  const speak = useCallback(async (key: string, text: string) => {
    // (1) 제스처 창 안에서 동기적으로.
    if (!elRef.current) {
      elRef.current = new Audio()
      elRef.current.preload = 'auto'
    }
    const el = elRef.current
    el.pause()
    void el.play().catch(() => {}) // src 가 비어 있어 거부되는 건 정상

    setBlocked(null)
    setError(null)
    setPendingKey(key)
    try {
      let url = cacheRef.current.get(text)
      if (!url) {
        const blob = await api.tts(text) // (2) 비동기 구간
        url = URL.createObjectURL(blob)
        cacheRef.current.set(text, url)
      }
      el.src = url
      await el.play()
    } catch (e) {
      if (e instanceof DOMException && e.name === 'NotAllowedError') {
        const url = cacheRef.current.get(text)
        if (url) setBlocked({ key, url }) // (3) 조용히 실패시키지 않는다
        else setError('재생이 차단되었어요.')
      } else {
        setError(e instanceof Error ? e.message : String(e))
      }
    } finally {
      setPendingKey(null)
    }
  }, [])

  useEffect(() => {
    const cache = cacheRef.current
    return () => {
      elRef.current?.pause()
      // ended 가 아니라 언마운트에서만 해제한다 — 리허설 반복 재생을 위해.
      cache.forEach((url) => URL.revokeObjectURL(url))
      cache.clear()
    }
  }, [])

  return { speak, pendingKey, blocked, error }
}
