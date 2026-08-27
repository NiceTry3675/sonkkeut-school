import { useEffect } from 'react'
import type { Balloon } from '../lib/balloons'

/**
 * st.balloons() 대체. 라이브러리 없이 이모지 + CSS transform 만 쓴다.
 * 원본 Streamlit 도 문자 그대로 떠오르는 풍선이었다.
 */
export function Balloons({ items, onDone }: { items: Balloon[]; onDone: () => void }) {
  useEffect(() => {
    const t = window.setTimeout(onDone, 3400)
    return () => window.clearTimeout(t)
  }, [onDone])

  return (
    <div className="pointer-events-none fixed inset-0 z-40 overflow-hidden" aria-hidden="true">
      {items.map((b) => (
        <span
          key={b.id}
          className="animate-balloon absolute bottom-[-10vh] text-5xl"
          style={
            {
              left: `${b.left}%`,
              animationDelay: `${b.delay}s`,
              animationDuration: `${b.dur}s`,
              '--drift': `${b.drift}px`,
              '--scale': b.scale,
            } as React.CSSProperties
          }
        >
          {b.emoji}
        </span>
      ))}
    </div>
  )
}
