import { useMemo, useState } from 'react'
import { S } from '../strings'
import { useClasses } from '../api/queries'
import { Bi } from '../components/Bi'
import { ClassCard } from '../components/ClassCard'
import { NeighborhoodMap } from '../components/NeighborhoodMap'
import { TAG_JA } from '../types'
import type { ClassItem } from '../types'

// 모듈 상수 — 매 렌더마다 새 배열을 만들면 아래 useMemo 가 항상 다시 돈다.
const EMPTY: ClassItem[] = []

type View = 'list' | 'map'

export function BrowseTab({
  tag,
  onTagChange,
  highlightId,
}: {
  tag: string
  onTagChange: (t: string) => void
  highlightId: string | null
}) {
  const { data, isPending, error } = useClasses()
  const classes = data?.classes ?? EMPTY
  const [view, setView] = useState<View>('list')
  const [selectedId, setSelectedId] = useState<string | null>(null)

  // 원본은 옵션 목록에만 기본값 '생활'을 쓰고 필터에는 안 써서
  // '생활'을 골라도 절대 매칭되지 않는 버그가 있었다. 양쪽을 통일한다.
  const tags = useMemo(
    // Python sorted() 와 같은 코드포인트 순서. localeCompare('ko') 는 순서가 달라진다.
    () => ['전체', ...[...new Set(classes.map((c) => c.tag || '생활'))].sort()],
    [classes],
  )
  const shown = tag === '전체' ? classes : classes.filter((c) => (c.tag || '생활') === tag)

  // Streamlit 의 cols[i % 2] 는 독립된 두 세로 스택이지, 행 우선 그리드가 아니다.
  const columns = useMemo(
    () => [shown.filter((_, i) => i % 2 === 0), shown.filter((_, i) => i % 2 === 1)],
    [shown],
  )

  // 지도에서 고른 클래스. 아직 아무것도 안 골랐으면 방금 발행한 클래스를 보여준다.
  const mapSelected =
    shown.find((c) => c.id === selectedId) ?? shown.find((c) => c.id === highlightId) ?? null

  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <h1 className="text-3xl font-bold text-ink">
          <Bi t={S.browse.heading} jaClass="text-2xl" />
        </h1>

        <div role="tablist" aria-label="보기 방식" className="flex rounded-xl border border-line bg-surface p-1">
          {(
            [
              ['list', S.browse.viewList],
              ['map', S.browse.viewMap],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              role="tab"
              aria-selected={view === id}
              onClick={() => setView(id)}
              className={`cursor-pointer rounded-lg px-4 py-1.5 text-sm font-semibold transition ${
                view === id ? 'bg-heart-600 text-white' : 'text-ink-soft hover:bg-heart-50'
              }`}
            >
              <Bi t={label} jaClass={view === id ? 'text-white opacity-80' : ''} />
            </button>
          ))}
        </div>
      </header>

      <div role="radiogroup" aria-label={S.browse.tagLabel.ko} className="flex flex-wrap gap-2">
        <span className="self-center pr-1 text-sm font-medium text-ink-soft">
          <Bi t={S.browse.tagLabel} />
        </span>
        {tags.map((t) => (
          <button
            key={t}
            role="radio"
            aria-checked={tag === t}
            onClick={() => onTagChange(t)}
            className={`cursor-pointer rounded-full border px-4 py-1.5 text-sm font-medium transition ${
              tag === t
                ? 'border-heart-600 bg-heart-600 text-white'
                : 'border-line bg-surface text-ink hover:bg-heart-50'
            }`}
          >
            <Bi ko={t} ja={TAG_JA[t] ?? ''} jaClass={tag === t ? 'text-white opacity-80' : ''} />
          </button>
        ))}
      </div>

      {error ? (
        <p className="text-bad-fg">{String(error)}</p>
      ) : isPending ? (
        <p className="text-ink-faint">…</p>
      ) : shown.length === 0 ? (
        <p className="py-8 text-center text-ink-faint">
          <Bi t={S.browse.empty} />
        </p>
      ) : view === 'map' ? (
        <div className="space-y-5">
          <NeighborhoodMap
            classes={shown}
            selectedId={mapSelected?.id ?? null}
            highlightId={highlightId}
            onSelect={setSelectedId}
          />
          {mapSelected ? (
            <div className="mx-auto max-w-2xl">
              <ClassCard cls={mapSelected} highlight={mapSelected.id === highlightId} />
            </div>
          ) : null}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 md:items-start">
          {columns.map((col, ci) => (
            <div key={ci} className="flex flex-col gap-5">
              {col.map((c) => (
                <ClassCard key={c.id} cls={c} highlight={c.id === highlightId} />
              ))}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
