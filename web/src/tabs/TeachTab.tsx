import { useState } from 'react'
import { S } from '../strings'
import { api, toMessage } from '../api/client'
import { usePublishClass } from '../api/queries'
import { isRecorderFailure, useRecorder } from '../hooks/useRecorder'
import { Bi } from '../components/Bi'
import { ClassCard } from '../components/ClassCard'
import { useToast } from '../components/Toast'
import { Button, Callout, Expander, Field, Spinner, TextInput } from '../components/ui'
import { clamp } from '../lib/format'
import { Recorder } from './Recorder'
import type { ClassDraft } from '../types'

type Phase = 'idle' | 'stt' | 'gen'

export function TeachTab({
  langs,
  hasKey,
  onPublished,
}: {
  langs: string[]
  hasKey: boolean
  onPublished: (id: string) => void
}) {
  const [transcript, setTranscript] = useState('')
  const [fallbackText, setFallbackText] = useState('')
  const [draft, setDraft] = useState<ClassDraft | null>(null)
  const [phase, setPhase] = useState<Phase>('idle')
  // null = 사용자가 아직 직접 여닫지 않음. 그동안은 녹음 실패 여부에서 파생한다.
  const [fallbackOpen, setFallbackOpen] = useState<boolean | null>(null)

  const recorder = useRecorder()
  const publish = usePublishClass()
  const toast = useToast()

  // 녹음이 불가능하면 백업 입력칸이 저절로 펼쳐진다 —
  // 포팅에서 가장 값어치 높은 복원력 기능. effect 없이 렌더 중에 파생한다.
  const showFallback = fallbackOpen ?? isRecorderFailure(recorder.status)

  async function onCreate() {
    if (!hasKey) return toast(S.toast.noKey, 'error')
    if (!recorder.recording && !fallbackText.trim()) return toast(S.toast.needInput, 'warning')

    try {
      let text: string
      if (recorder.recording) {
        // 원본과 같은 우선순위: 녹음이 있으면 붙여넣은 글은 무시한다.
        setPhase('stt')
        text = await api.transcribe(
          recorder.recording.blob,
          recorder.recording.mimeType,
          langs,
        )
      } else {
        text = fallbackText.trim()
      }
      setTranscript(text)

      setPhase('gen')
      setDraft(await api.generate(text))
    } catch (e) {
      toast(S.error.generate(toMessage(e)), 'error')
    } finally {
      setPhase('idle')
    }
  }

  function onPublish() {
    if (!draft) return
    const { suggested: _suggested, ...clean } = draft
    void _suggested
    publish.mutate(clean, {
      onSuccess: (r) => {
        setDraft(null) // 전사문과 녹음은 일부러 남긴다 (원본 동작과 동일)
        onPublished(r.class.id)
        toast(S.toast.published, 'success')
      },
      onError: (e) => toast(S.error.generate(toMessage(e)), 'error'),
    })
  }

  const busy = phase !== 'idle'

  return (
    <div className="space-y-5">
      <header>
        <h1 className="text-3xl font-bold text-ink">
          <Bi t={S.teach.heading} jaClass="text-2xl" />
        </h1>
        <p className="mt-2 max-w-4xl leading-relaxed text-ink-soft">
          <Bi t={S.teach.lede} />
        </p>
      </header>

      <Expander title={<Bi t={S.teach.questionsTitle} />}>
        <ol className="list-decimal space-y-2 pl-5 text-ink">
          {S.teach.questions.map((q) => (
            <li key={q.ko}>
              <Bi t={q} />
            </li>
          ))}
        </ol>
      </Expander>

      <Recorder
        status={recorder.status}
        recording={recorder.recording}
        elapsedMs={recorder.elapsedMs}
        onStart={recorder.start}
        onStop={recorder.stop}
        onReset={recorder.reset}
      />

      <Expander
        title={<Bi t={S.teach.fallbackTitle} />}
        open={showFallback}
        onToggle={setFallbackOpen}
      >
        <Field label={<Bi t={S.teach.fallbackLabel} />}>
          <textarea
            rows={6}
            value={fallbackText}
            onChange={(e) => setFallbackText(e.target.value)}
            placeholder={`${S.teach.fallbackPlaceholder.ko}\n${S.teach.fallbackPlaceholder.ja}`}
            className="w-full rounded-lg border border-line bg-surface px-3 py-2.5 leading-relaxed text-ink transition focus:border-heart-400"
          />
        </Field>
      </Expander>

      <div className="space-y-2">
        <Button variant="primary" fullWidth disabled={busy} onClick={onCreate}>
          <Bi t={S.teach.createBtn} jaClass="text-current opacity-80" />
        </Button>
        {busy ? (
          <div className="flex justify-center py-1">
            <Spinner label={<Bi t={phase === 'stt' ? S.spinner.stt : S.spinner.gen} />} />
          </div>
        ) : null}
      </div>

      {transcript ? (
        <Expander title={<Bi t={S.teach.transcriptTitle} />} defaultOpen>
          <p className="leading-relaxed whitespace-pre-wrap text-ink">{transcript}</p>
        </Expander>
      ) : null}

      {draft ? (
        <section className="space-y-4 border-t border-line pt-6">
          <h2 className="text-2xl font-bold text-ink">
            <Bi t={S.teach.previewTitle} jaClass="text-xl" />
          </h2>

          {draft.suggested ? (
            <Callout kind="info">
              <Bi t={S.teach.suggestedInfo} jaClass="text-current opacity-75" />
            </Callout>
          ) : null}

          <div className="grid gap-4 sm:grid-cols-3">
            <Field label={<Bi t={S.teach.placeLabel} />}>
              <TextInput
                value={draft.place}
                onChange={(e) => setDraft({ ...draft, place: e.target.value })}
              />
            </Field>
            <Field label={<Bi t={S.teach.capacityLabel} />}>
              <TextInput
                type="number"
                min={1}
                max={20}
                value={draft.capacity}
                onChange={(e) => setDraft({ ...draft, capacity: Number(e.target.value) })}
                onBlur={(e) =>
                  setDraft({ ...draft, capacity: clamp(Number(e.target.value) || 4, 1, 20) })
                }
              />
            </Field>
            <Field label={<Bi t={S.teach.priceLabel} />}>
              <TextInput
                type="number"
                min={0}
                max={200000}
                step={5000}
                value={draft.price}
                onChange={(e) => setDraft({ ...draft, price: Number(e.target.value) })}
                onBlur={(e) =>
                  setDraft({ ...draft, price: clamp(Number(e.target.value) || 0, 0, 200000) })
                }
              />
            </Field>
          </div>

          <ClassCard cls={{ ...draft, id: 'preview' }} allowApply={false} />

          <Button
            variant="primary"
            fullWidth
            disabled={publish.isPending}
            onClick={onPublish}
          >
            <Bi
              t={publish.isPending ? S.teach.publishing : S.teach.publishBtn}
              jaClass="text-current opacity-80"
            />
          </Button>
        </section>
      ) : null}
    </div>
  )
}
