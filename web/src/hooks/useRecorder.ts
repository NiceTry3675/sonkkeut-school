import { useCallback, useEffect, useRef, useState } from 'react'
import { mimeForFile } from '../lib/format'

export type RecorderStatus =
  | 'unsupported'
  | 'idle'
  | 'requesting'
  | 'recording'
  | 'recorded'
  | 'denied'
  | 'nodevice'
  | 'busy'
  | 'error'
  | 'badfile'
  | 'toobig'

export interface Recording {
  blob: Blob
  url: string
  mimeType: string
  durationMs: number
  /** 업로드한 파일이면 그 이름. 직접 녹음한 경우 undefined. */
  fileName?: string
}

/** OpenAI 업로드 상한. 백엔드도 같은 값으로 막지만, 올리기 전에 알려주는 편이 낫다. */
export const MAX_AUDIO_BYTES = 25 * 1024 * 1024

/**
 * 브라우저마다 지원하는 컨테이너가 다르다. 추측하지 말고 물어본다.
 * Chrome/Edge/Firefox -> webm(opus), Safari -> mp4, 구형 Firefox -> ogg(opus).
 */
const CANDIDATES = [
  'audio/webm;codecs=opus',
  'audio/webm',
  'audio/mp4;codecs=mp4a.40.2',
  'audio/mp4',
  'audio/ogg;codecs=opus',
]

/**
 * navigator.mediaDevices 는 secure context 밖(예: http://192.168.x.x)에서 아예 undefined 다.
 * TS 타입은 항상 존재한다고 보므로, 런타임 검사를 typeof 로 쓴다.
 */
const canRecord = () =>
  typeof navigator !== 'undefined' &&
  typeof navigator.mediaDevices?.getUserMedia === 'function' &&
  typeof MediaRecorder !== 'undefined'

export function useRecorder() {
  const [status, setStatus] = useState<RecorderStatus>(() => (canRecord() ? 'idle' : 'unsupported'))
  const [recording, setRecording] = useState<Recording | null>(null)
  const [elapsedMs, setElapsedMs] = useState(0)

  const recRef = useRef<MediaRecorder | null>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const chunksRef = useRef<Blob[]>([])
  const urlRef = useRef<string | null>(null)
  const startedRef = useRef(0)
  const timerRef = useRef<number | null>(null)

  const stopTracks = useCallback(() => {
    streamRef.current?.getTracks().forEach((t) => t.stop()) // 브라우저 마이크 표시등 끄기
    streamRef.current = null
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current)
      timerRef.current = null
    }
  }, [])

  const revoke = useCallback(() => {
    if (urlRef.current) {
      URL.revokeObjectURL(urlRef.current)
      urlRef.current = null
    }
  }, [])

  const start = useCallback(async () => {
    if (!canRecord()) {
      setStatus('unsupported')
      return
    }
    setStatus('requesting')
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        // 행사장 마이크에서 인식률 차이가 크다.
        audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
      })
      streamRef.current = stream

      const preferred = CANDIDATES.find((t) => MediaRecorder.isTypeSupported?.(t))
      const rec = new MediaRecorder(stream, preferred ? { mimeType: preferred } : undefined)
      // 권위는 브라우저에 있다. blob.type 은 일부 Firefox 에서 비어 있다.
      const actual = rec.mimeType || preferred || 'audio/webm'

      chunksRef.current = []
      rec.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data)
      }
      rec.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: actual })
        stopTracks()
        revoke()
        if (blob.size === 0) {
          setStatus('error')
          return
        }
        urlRef.current = URL.createObjectURL(blob)
        setRecording({
          blob,
          url: urlRef.current,
          mimeType: actual,
          durationMs: Date.now() - startedRef.current,
        })
        setStatus('recorded')
      }

      recRef.current = rec
      startedRef.current = Date.now()
      setElapsedMs(0)
      timerRef.current = window.setInterval(
        () => setElapsedMs(Date.now() - startedRef.current),
        250,
      )
      rec.start(1000) // 타임슬라이스 — 긴 인터뷰가 하나의 거대한 버퍼가 되지 않게
      setStatus('recording')
    } catch (e) {
      stopTracks()
      const name = e instanceof DOMException ? e.name : ''
      if (name === 'NotAllowedError' || name === 'SecurityError') setStatus('denied')
      else if (name === 'NotFoundError' || name === 'DevicesNotFoundError') setStatus('nodevice')
      else if (name === 'NotReadableError' || name === 'TrackStartError') setStatus('busy')
      else setStatus('error')
    }
  }, [revoke, stopTracks])

  const stop = useCallback(() => {
    if (recRef.current?.state === 'recording') recRef.current.stop()
  }, [])

  /**
   * 미리 녹음해 둔 파일을 그대로 쓴다. 마이크가 막힌 현장에서의 두 번째 안전망.
   * 확장자·mime 처리는 녹음 경로와 완전히 동일하므로 별도 분기가 필요 없다.
   */
  const loadFile = useCallback(
    async (file: File) => {
      const mimeType = mimeForFile(file)
      if (!mimeType) {
        setStatus('badfile')
        return
      }
      if (file.size > MAX_AUDIO_BYTES) {
        setStatus('toobig')
        return
      }

      if (recRef.current?.state === 'recording') recRef.current.stop()
      stopTracks()
      revoke()

      const url = URL.createObjectURL(file)
      urlRef.current = url

      // 길이는 알아낼 수 있으면 보여주고, 못 알아내도 진행을 막지 않는다.
      const durationMs = await new Promise<number>((resolve) => {
        const probe = new Audio()
        const done = (ms: number) => {
          probe.removeAttribute('src')
          resolve(ms)
        }
        probe.preload = 'metadata'
        probe.onloadedmetadata = () =>
          done(Number.isFinite(probe.duration) ? Math.round(probe.duration * 1000) : 0)
        probe.onerror = () => done(0)
        probe.src = url
      })

      setRecording({ blob: file, url, mimeType, durationMs, fileName: file.name })
      setElapsedMs(0)
      setStatus('recorded')
    },
    [revoke, stopTracks],
  )

  const reset = useCallback(() => {
    revoke()
    setRecording(null)
    setElapsedMs(0)
    setStatus(canRecord() ? 'idle' : 'unsupported')
  }, [revoke])

  useEffect(
    () => () => {
      if (recRef.current?.state === 'recording') recRef.current.stop()
      stopTracks()
      revoke()
    },
    [revoke, stopTracks],
  )

  return { status, recording, elapsedMs, start, stop, reset, loadFile }
}

/** 녹음이 불가능한 상태인가 — 백업 입력칸을 강제로 펼쳐야 하는 상황. */
export const isRecorderFailure = (s: RecorderStatus) =>
  s === 'denied' || s === 'nodevice' || s === 'busy' || s === 'unsupported' || s === 'error'
