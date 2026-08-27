import { S } from '../strings'
import { mmss } from '../lib/format'
import { Bi } from '../components/Bi'
import { Button, Callout } from '../components/ui'
import type { Recording, RecorderStatus } from '../hooks/useRecorder'

const FAILURE_MSG: Partial<Record<RecorderStatus, typeof S.recorder.denied>> = {
  denied: S.recorder.denied,
  nodevice: S.recorder.nodevice,
  busy: S.recorder.busy,
  unsupported: S.recorder.unsupported,
  error: S.recorder.empty,
}

export function Recorder({
  status,
  recording,
  elapsedMs,
  onStart,
  onStop,
  onReset,
}: {
  status: RecorderStatus
  recording: Recording | null
  elapsedMs: number
  onStart: () => void
  onStop: () => void
  onReset: () => void
}) {
  const failure = FAILURE_MSG[status]

  return (
    <div className="card">
      <p className="mb-3 font-medium text-ink">
        <Bi t={S.teach.recordLabel} />
      </p>

      {status === 'recording' ? (
        <div className="flex items-center gap-4">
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
          <audio controls src={recording.url} className="w-full" />
          <div className="flex items-center gap-3">
            <Button variant="secondary" onClick={onReset}>
              <Bi t={S.recorder.again} />
            </Button>
            <span className="text-xs text-ink-faint tabular-nums">
              {mmss(recording.durationMs)} · {recording.mimeType}
            </span>
          </div>
        </div>
      ) : (
        <Button
          variant="primary"
          onClick={onStart}
          disabled={status === 'requesting' || status === 'unsupported'}
        >
          <span className="size-3 rounded-full bg-white" aria-hidden="true" />
          <Bi t={S.recorder.start} jaClass="text-current opacity-80" />
        </Button>
      )}

      {failure ? (
        <Callout kind="error" className="mt-3">
          <p>
            <Bi t={failure} jaClass="text-current opacity-75" />
          </p>
          <p className="mt-1 opacity-80">
            <Bi t={S.recorder.fallbackHint} jaClass="text-current opacity-75" />
          </p>
        </Callout>
      ) : null}
    </div>
  )
}
