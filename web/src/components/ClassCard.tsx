import { useEffect, useRef } from 'react'
import { S } from '../strings'
import { useApplyToClass } from '../api/queries'
import { useToast } from './Toast'
import { toMessage } from '../api/client'
import { won } from '../lib/format'
import { Bi, BiList } from './Bi'
import { Button, Metric } from './ui'
import type { CardData } from '../types'

export function ClassCard({
  cls,
  allowApply = true,
  highlight = false,
}: {
  cls: CardData
  allowApply?: boolean
  highlight?: boolean
}) {
  const apply = useApplyToClass()
  const toast = useToast()
  const ref = useRef<HTMLElement>(null)

  useEffect(() => {
    if (highlight) ref.current?.scrollIntoView({ behavior: 'smooth', block: 'center' })
  }, [highlight])

  const capacity = cls.capacity
  const price = cls.price ?? 0

  return (
    <article
      ref={ref}
      className={`card transition-shadow ${highlight ? 'ring-2 ring-heart-400' : ''}`}
    >
      <h3 className="text-xl font-bold text-ink">
        <Bi ko={cls.title} ja={cls.title_ja} jaClass="text-lg" />
      </h3>

      <p className="mt-1 text-sm text-ink-soft">
        <Bi ko={cls.teacher || S.card.teacherFallback.ko} ja={cls.teacher_ja} />
        <span className="mx-1.5 text-ink-faint">·</span>
        <Bi ko={cls.subtitle ?? ''} ja={cls.subtitle_ja} />
      </p>

      {cls.quote ? (
        <blockquote className="mt-3 border-l-4 border-heart-200 py-1 pl-3 text-ink-soft italic">
          <Bi ko={`“${cls.quote}”`} ja={cls.quote_ja ? `“${cls.quote_ja}”` : ''} />
        </blockquote>
      ) : null}

      {cls.intro ? (
        <p className="mt-3 leading-relaxed text-ink">
          <Bi ko={cls.intro} ja={cls.intro_ja} />
        </p>
      ) : null}

      {cls.curriculum?.length ? (
        <p className="mt-3 text-sm text-ink">
          <strong className="font-semibold">
            <Bi t={S.card.curriculum} />
          </strong>
          <span className="mx-1">:</span>
          <BiList ko={cls.curriculum} ja={cls.curriculum_ja} />
        </p>
      ) : null}

      <dl className="mt-4 grid grid-cols-3 gap-3 border-t border-line pt-4">
        <Metric
          label={<Bi t={S.card.place} />}
          value={<Bi ko={cls.place || '-'} ja={cls.place_ja} jaClass="text-base" />}
        />
        <Metric
          label={<Bi t={S.card.capacity} />}
          value={
            <Bi
              ko={capacity != null ? `${capacity}명` : '-명'}
              ja={capacity != null ? `${capacity}名` : ''}
              jaClass="text-base"
            />
          }
        />
        <Metric
          label={<Bi t={S.card.price} />}
          value={
            <Bi
              ko={won(price)}
              ja={`${new Intl.NumberFormat('ja-JP').format(price)}ウォン`}
              jaClass="text-base"
            />
          }
        />
      </dl>

      {allowApply ? (
        <Button
          variant="primary"
          fullWidth
          className="mt-4"
          // Streamlit 은 rerun 동안 위젯을 비활성화해 이중 클릭을 막아줬다.
          // React 버튼은 계속 살아 있으므로 직접 막는다.
          disabled={apply.isPending || apply.isSuccess}
          onClick={() =>
            apply.mutate(cls.id, {
              onSuccess: () => toast(S.toast.applied, 'success'),
              onError: (e) => toast(S.error.load(toMessage(e)), 'error'),
            })
          }
        >
          <Bi t={apply.isSuccess ? S.card.applied : S.card.applyBtn} jaClass="text-current opacity-80" />
        </Button>
      ) : null}
    </article>
  )
}
