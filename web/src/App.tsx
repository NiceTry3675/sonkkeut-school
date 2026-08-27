import { useCallback, useState } from 'react'
import { S } from './strings'
import { useConfig } from './api/queries'
import { Bi } from './components/Bi'
import { Balloons } from './components/Balloons'
import { makeBalloons, type Balloon } from './lib/balloons'
import { Sidebar } from './components/Sidebar'
import { BrowseTab } from './tabs/BrowseTab'
import { SeniorTab } from './tabs/SeniorTab'
import { TeachTab } from './tabs/TeachTab'

type TabId = 'teach' | 'browse' | 'senior'

const TABS: { id: TabId; label: typeof S.tabs.teach }[] = [
  { id: 'teach', label: S.tabs.teach },
  { id: 'browse', label: S.tabs.browse },
  { id: 'senior', label: S.tabs.senior },
]

export default function App() {
  const [active, setActive] = useState<TabId>('teach')
  const [langIndex, setLangIndex] = useState(0)
  const [tag, setTag] = useState('전체')
  const [highlightId, setHighlightId] = useState<string | null>(null)
  const [balloons, setBalloons] = useState<Balloon[] | null>(null)

  const { data: config } = useConfig()
  const langs = config?.lang_options[langIndex]?.langs ?? ['ko']
  const hasKey = config?.has_api_key ?? false

  const onPublished = useCallback((id: string) => {
    // 필터가 걸려 있으면 새 클래스가 안 보일 수 있다. 되돌리고 하이라이트한다.
    setTag('전체')
    setHighlightId(id)
    setBalloons(makeBalloons()) // 이벤트 핸들러 = Math.random 을 불러도 되는 곳
  }, [])

  return (
    <div className="flex min-h-dvh flex-col lg:flex-row">
      <Sidebar config={config} langIndex={langIndex} onLangChange={setLangIndex} />

      <main className="mx-auto w-full max-w-[1400px] flex-1 px-6 py-6">
        <div role="tablist" className="mb-6 flex flex-wrap gap-1 border-b border-line">
          {TABS.map((t) => (
            <button
              key={t.id}
              role="tab"
              id={`tab-${t.id}`}
              aria-selected={active === t.id}
              aria-controls={`panel-${t.id}`}
              onClick={() => setActive(t.id)}
              className={`-mb-px cursor-pointer border-b-2 px-4 py-3 font-semibold transition ${
                active === t.id
                  ? 'border-heart-600 text-heart-700'
                  : 'border-transparent text-ink-soft hover:text-ink'
              }`}
            >
              <Bi t={t.label} jaClass={active === t.id ? 'text-heart-700/70' : ''} />
            </button>
          ))}
        </div>

        {/*
          세 패널을 전부 마운트한 채 hidden 으로 숨긴다.
          Streamlit 은 매 rerun 마다 세 탭 본문을 모두 실행했기 때문에
          transcript / draft / 녹음이 탭 전환에도 살아남았다.
          조건부 렌더로 바꾸면 탭을 잠깐 옮겼다 돌아왔을 때 초안이 날아간다.
        */}
        {TABS.map((t) => (
          <div
            key={t.id}
            role="tabpanel"
            id={`panel-${t.id}`}
            aria-labelledby={`tab-${t.id}`}
            hidden={active !== t.id}
            className={active !== t.id ? 'hidden' : ''}
          >
            {t.id === 'teach' ? (
              <TeachTab langs={langs} hasKey={hasKey} onPublished={onPublished} onLangChange={setLangIndex} />
            ) : t.id === 'browse' ? (
              <BrowseTab tag={tag} onTagChange={setTag} highlightId={highlightId} />
            ) : (
              <SeniorTab hasKey={hasKey} />
            )}
          </div>
        ))}
      </main>

      {balloons ? <Balloons items={balloons} onDone={() => setBalloons(null)} /> : null}
    </div>
  )
}
