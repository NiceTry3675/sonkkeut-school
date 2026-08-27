import { S } from '../strings'
import { useClearNotifications, useNotifications } from '../api/queries'
import { useTtsPlayer } from '../hooks/useTtsPlayer'
import { Bi } from '../components/Bi'
import { useToast } from '../components/Toast'
import { Button } from '../components/ui'

export function SeniorTab({ hasKey }: { hasKey: boolean }) {
  const { data } = useNotifications()
  const notis = data?.notifications ?? []
  const clear = useClearNotifications()
  const { speak, pendingKey, blocked, error } = useTtsPlayer()
  const toast = useToast()

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <header>
        <h1 className="text-3xl font-bold text-ink">
          <Bi t={S.senior.heading} jaClass="text-2xl" />
        </h1>
        <p className="mt-2 text-ink-soft">
          <Bi t={S.senior.lede} />
        </p>
      </header>

      {notis.length === 0 ? (
        <p className="text-senior-empty py-8 text-center text-ink-faint">
          <Bi t={S.senior.empty} jaClass="text-ink-faint" />
        </p>
      ) : null}

      {/* 최신 5건만. 파일에는 전부 남는다. */}
      {notis.slice(0, 5).map((n, i) => {
        const key = `${n.time}-${i}`
        return (
          <article key={key} className="card-senior">
            {/* React 가 기본 이스케이프한다. dangerouslySetInnerHTML 을 쓰지 말 것 —
                이 텍스트에는 LLM 이 만든 제목이 섞여 있다. */}
            <p className="text-senior font-semibold text-ink">{n.text}</p>
            {n.text_ja && n.text_ja !== n.text ? (
              <p lang="ja" className="text-senior mt-2 font-semibold text-ink-soft">
                {n.text_ja}
              </p>
            ) : null}
            <p className="text-senior-meta mt-3 text-ink-faint">{n.time}</p>

            <Button
              variant="senior"
              fullWidth
              className="mt-5"
              disabled={pendingKey === key}
              onClick={() => {
                if (!hasKey) return toast(S.toast.keyNeeded, 'error')
                void speak(key, n.text)
              }}
            >
              <Bi
                t={pendingKey === key ? S.senior.speaking : S.senior.speakBtn}
                jaClass="text-current opacity-80"
              />
            </Button>

            {/* 브라우저가 자동 재생을 막으면 조용히 실패시키지 않고 눈에 보이게 강등한다. */}
            {blocked?.key === key ? (
              <div className="mt-3 space-y-2">
                <p className="text-senior-meta text-warn-fg">
                  <Bi t={S.senior.blocked} jaClass="text-current opacity-75" />
                </p>
                <audio controls autoPlay src={blocked.url} className="w-full" />
              </div>
            ) : null}

            {error && pendingKey === null && i === 0 ? (
              <p className="text-senior-meta mt-3 text-bad-fg">{S.error.tts(error).ko}</p>
            ) : null}
          </article>
        )
      })}

      {notis.length > 0 ? (
        <Button variant="secondary" disabled={clear.isPending} onClick={() => clear.mutate()}>
          <Bi t={S.senior.clearBtn} />
        </Button>
      ) : null}
    </div>
  )
}
