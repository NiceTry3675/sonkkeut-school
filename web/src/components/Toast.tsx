import { createContext, useCallback, useContext, useState, type PropsWithChildren } from 'react'
import type { Pair } from '../strings'
import { Bi } from './Bi'

type Kind = 'success' | 'info' | 'warning' | 'error'
interface Item {
  id: number
  kind: Kind
  t: Pair
}

const KIND: Record<Kind, string> = {
  success: 'bg-ok-bg text-ok-fg border-ok-line',
  info: 'bg-info-bg text-info-fg border-info-line',
  warning: 'bg-warn-bg text-warn-fg border-warn-line',
  error: 'bg-bad-bg text-bad-fg border-bad-line',
}

type Push = (t: Pair, kind?: Kind, ms?: number) => void
const Ctx = createContext<Push>(() => {})
// eslint-disable-next-line react-refresh/only-export-components
export const useToast = () => useContext(Ctx)

let seq = 0

/**
 * st.success / st.warning / st.error 대체.
 * Streamlit 에서는 한 번의 rerun 만 살아 있다가 사라졌으므로 자동 소멸이 맞다.
 *
 * 프로젝터용 결정: 우하단이 아니라 하단 중앙, text-xl.
 * 14px 우하단 토스트는 객석 뒷줄에서 보이지 않는다.
 */
export function ToastProvider({ children }: PropsWithChildren) {
  const [items, setItems] = useState<Item[]>([])

  const push = useCallback<Push>((t, kind = 'info', ms) => {
    const id = ++seq
    setItems((v) => [...v, { id, kind, t }])
    window.setTimeout(() => setItems((v) => v.filter((x) => x.id !== id)), ms ?? (kind === 'error' ? 8000 : 5000))
  }, [])

  return (
    <Ctx.Provider value={push}>
      {children}
      <div
        className="pointer-events-none fixed inset-x-0 bottom-6 z-50 flex flex-col items-center gap-2 px-4"
        role="status"
        aria-live="polite"
      >
        {items.map((t) => (
          <div
            key={t.id}
            className={`pointer-events-auto max-w-2xl animate-toast-in rounded-xl border px-6 py-4
                        text-xl font-medium shadow-card ${KIND[t.kind]}`}
          >
            <Bi t={t.t} jaClass="text-current opacity-70" />
          </div>
        ))}
      </div>
    </Ctx.Provider>
  )
}
