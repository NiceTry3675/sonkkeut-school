import { CLIENT_STORE } from '../api/client'
import { S } from '../strings'
import { Bi } from './Bi'
import { Callout } from './ui'
import type { AppConfig } from '../types'

export function Sidebar({
  config,
  langIndex,
  onLangChange,
}: {
  config?: AppConfig
  langIndex: number
  onLangChange: (i: number) => void
}) {
  const options = config?.lang_options ?? []

  return (
    <aside className="shrink-0 lg:sticky lg:top-0 lg:h-dvh lg:w-[21rem] lg:overflow-y-auto lg:border-r lg:border-line lg:bg-surface">
      <div className="space-y-4 p-6">
        <div>
          <h2 className="text-2xl font-bold text-heart-600">
            🧡 <Bi t={S.app.title} jaClass="text-xl text-heart-700/70" />
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-ink-soft">
            <Bi t={S.app.tagline1} />
            <br />
            <Bi t={S.app.tagline2} />
          </p>
        </div>

        <hr className="border-line" />

        {/* 발표자의 사전 점검 지표. 절대 빼지 말 것. */}
        {config === undefined ? null : config.has_api_key ? (
          <Callout kind="success">
            <Bi t={S.sidebar.keyOk} jaClass="text-current opacity-75" />
          </Callout>
        ) : (
          <Callout kind="error">
            {/* 마크다운 렌더러를 넣지 않는다 — 백틱은 <code> 로 직접 조립한다. */}
            <code className="rounded bg-bad-bg px-1 font-mono">.env</code> 파일에{' '}
            <code className="rounded bg-bad-bg px-1 font-mono">OPENAI_API_KEY=sk-...</code>를 적어
            주세요.
            <span lang="ja" className="mt-1 block opacity-75">
              <code className="rounded px-1 font-mono">.env</code> ファイルに{' '}
              <code className="rounded px-1 font-mono">OPENAI_API_KEY=sk-...</code> を書いてください。
            </span>
          </Callout>
        )}

        <label className="block">
          <span className="mb-1.5 block text-sm font-medium text-ink-soft">
            <Bi t={S.sidebar.langLabel} />
          </span>
          <select
            value={langIndex}
            onChange={(e) => onLangChange(Number(e.target.value))}
            className="w-full cursor-pointer rounded-lg border border-line bg-surface px-3 py-2.5 text-ink transition focus:border-heart-400"
          >
            {options.map((o, i) => (
              <option key={o.label_ko} value={i}>
                {o.label_ko} / {o.label_ja}
              </option>
            ))}
          </select>
          <span className="mt-1.5 block text-xs text-ink-faint">
            <Bi t={S.sidebar.langHelp} jaClass="text-ink-faint" />
          </span>
        </label>

        {CLIENT_STORE ? (
          <button
            onClick={() => {
              // 배포판은 클래스·알림이 브라우저에 저장되므로 이걸로 완전 초기화된다.
              try {
                localStorage.clear()
              } catch {
                /* ignore */
              }
              location.reload()
            }}
            className="w-full cursor-pointer rounded-lg border border-line bg-surface px-3 py-2 text-sm text-ink-soft transition hover:bg-heart-50"
          >
            <Bi t={S.sidebar2.resetBtn} />
          </button>
        ) : null}

        {config ? (
          <p className="text-xs text-ink-faint">
            STT: {config.stt_model} <span className="mx-0.5">·</span> 생성 / 生成:{' '}
            {config.llm_model}
          </p>
        ) : null}
      </div>
    </aside>
  )
}
