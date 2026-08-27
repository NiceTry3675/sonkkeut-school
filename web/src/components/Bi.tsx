import type { Pair } from '../strings'

/**
 * 한국어·일본어 병기. 한 줄에 구분자 `/` 로 잇고, 일본어는 같은 줄에 연하게.
 *
 * ja 가 비었거나 ko 와 같으면 구분자 없이 한국어만 렌더한다 —
 * LLM 이 일본어를 빠뜨려도 화면에 " / " 만 덩그러니 남지 않게.
 */
export function Bi({
  t,
  ko,
  ja,
  jaClass = '',
}: {
  t?: Pair
  ko?: string
  ja?: string
  jaClass?: string
}) {
  const k = t?.ko ?? ko ?? ''
  const j = t?.ja ?? ja ?? ''
  if (!j || j === k) return <>{k}</>
  return (
    <>
      {k}
      <span className="mx-1.5 font-normal text-ink-faint" aria-hidden="true">
        /
      </span>
      <span lang="ja" className={`font-normal text-ink-soft ${jaClass}`}>
        {j}
      </span>
    </>
  )
}

/** 배열 병기 — 커리큘럼처럼 항목이 여럿인 경우. */
export function BiList({ ko, ja, sep = ' → ' }: { ko: string[]; ja?: string[]; sep?: string }) {
  const k = ko.join(sep)
  const j = ja && ja.length === ko.length ? ja.join(sep) : ''
  return <Bi ko={k} ja={j} />
}
