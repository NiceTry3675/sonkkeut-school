import { useRef } from 'react'
import { S } from '../strings'
import { ACCEPTED_EXTS, mb, mmss } from '../lib/format'
import { Bi } from '../components/Bi'
import { Button, Callout } from '../components/ui'
import type { Recording, RecorderStatus } from '../hooks/useRecorder'
import { DEMO_RECORDINGS, type DemoRecording } from '../lib/demos'

const FAILURE_MSG: Partial<Record<RecorderStatus, typeof S.recorder.denied>> = {
  denied: S.recorder.denied,
  nodevice: S.recorder.nodevice,
  busy: S.recorder.busy,
  unsupported: S.recorder.unsupported,
  error: S.recorder.empty,
  badfile: S.recorder.badfile,
  toobig: S.recorder.toobig,
}

// 파일 선택창 필터. mime 만 주면 일부 Windows 환경에서 m4a 가 회색으로 나온다.
const ACCEPT = ['audio/*', ...ACCEPTED_EXTS.map((e) => `.${e}`)].join(',')

// 마이크 문제일 때만 "백업 칸에 붙여넣어도 된다"고 안내한다.
// 파일이 잘못된 건 그 자리에서 다시 고르면 되는 문제다.
const MIC_FAILURES: RecorderStatus[] = ['denied', 'nodevice', 'busy', 'unsupported', 'error']

export function Recorder({
  status,
  recording,
  elapsedMs,
  onStart,
  onStop,
  onReset,
  onFile,
  onDemo,
}: {
  status: RecorderStatus
  recording: Recording | null
  elapsedMs: number
  onStart: () => void
  onStop: () => void
  onReset: () => void
  onFile: (file: File) => void
  onDemo: (demo: DemoRecording) => void
}) {
  const fileRef = useRef<HTMLInputElement>(null)
  const failure = FAILURE_MSG[status]

  return (
    <div className="card">
      <p className="mb-3 font-medium text-ink">
        <Bi t={S.teach.recordLabel} />
      </p>

      {status === 'recording' ? (
        <div className="flex flex-wrap items-center gap-4">
          <span className="flex items-center gap-2 text-ink">
            <span className="size-3 animate-pulse rounded-full bg-red-600" />
            <Bi t={S.recorder.recording} />
          </span>
          <span className="text-2xl font-semibold tabular-nums text-ink">{mmss(elapsedMs)}</span>
          <Button variant="primary" onClick={onStop}>
            <Bi t={S.recorder.stop} jaClass="text-current opacity-80" />
          </Button>
        </div>
      ) : status === 'recorded' && recording ? (
        <div className="space-y-3">
          {recording.fileName ? (
            <p className="text-sm text-ink-soft">
              <Bi t={S.recorder.uploaded} />
              <span className="mx-1.5 text-ink-faint">·</span>
              <span className="font-medium text-ink">{recording.fileName}</span>
              <span className="ml-2 text-xs text-ink-faint tabular-nums">
                {mb(recording.blob.size)}
              </span>
            </p>
          ) : null}
          <audio controls src={recording.url} className="w-full" />
          <div className="flex flex-wrap items-center gap-3">
            <Button variant="secondary" onClick={onReset}>
              <Bi t={S.recorder.again} />
            </Button>
            <span className="text-xs text-ink-faint tabular-nums">
              {recording.durationMs > 0 ? `${mmss(recording.durationMs)} · ` : ''}
              {recording.mimeType}
            </span>
          </div>
        </div>
      ) : (
        <div className="flex flex-wrap items-center gap-3">
          <Button
            variant="primary"
            onClick={onStart}
            disabled={status === 'requesting' || status === 'unsupported'}
          >
            <span className="size-3 rounded-full bg-white" aria-hidden="true" />
            <Bi t={S.recorder.start} jaClass="text-current opacity-80" />
          </Button>

          <span className="text-sm text-ink-faint">/</span>

          <Button variant="secondary" onClick={() => fileRef.current?.click()}>
            <Bi t={S.recorder.upload} />
          </Button>
          <input
            ref={fileRef}
            type="file"
            accept={ACCEPT}
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0]
              // 같은 파일을 다시 고를 수 있게 값을 비운다.
              e.target.value = ''
              if (f) onFile(f)
            }}
          />

          {/* 앱에 내장된 시연 녹음본 — 다른 컴퓨터에서도 파일 없이 바로 쓴다.
              선택하면 사이드바 인터뷰 언어까지 자동으로 맞춰진다. */}
          <div className="flex w-full flex-wrap items-center gap-2 border-t border-line pt-3">
            <span className="text-sm font-medium text-ink-soft">
              <Bi t={S.recorder.builtin} />
            </span>
            {DEMO_RECORDINGS.map((d) => (
              <Button key={d.url} variant="ghost" className="border border-line" onClick={() => onDemo(d)}>
                <Bi t={d.label} />
              </Button>
            ))}
          </div>
        </div>
      )}

      {status !== 'recording' && status !== 'recorded' ? (
        <p className="mt-3 text-xs text-ink-faint">
          <Bi t={S.recorder.uploadHint} jaClass="text-ink-faint" />
        </p>
      ) : null}

      {failure ? (
        <Callout kind="error" className="mt-3">
          <p>
            <Bi t={failure} jaClass="text-current opacity-75" />
          </p>
          {MIC_FAILURES.includes(status) ? (
            <p className="mt-1 opacity-80">
              <Bi t={S.recorder.fallbackHint} jaClass="text-current opacity-75" />
            </p>
          ) : null}
        </Callout>
      ) : null}
    </div>
  )
}
